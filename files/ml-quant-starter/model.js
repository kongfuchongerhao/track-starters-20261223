// ml-quant starter: tabular forecasting half.
// Iron rules baked in (tracks/ml-quant/SKILL.md):
//  - continuous target via log1p, never degrade to 0/1
//  - standardization INSIDE each fold (no global leakage)
//  - Leave-One-Group-Out CV, all thresholds evaluated
//  - weight sign / collinearity audit: pathological fit = refuse
//  - OOF Platt calibration; truncation k chosen by expected official score

export const log1pTarget = (y) => Math.log1p(Math.max(0, y));
export const invLog1p = (z) => Math.expm1(z);

// Ridge regression (normal equations, Gaussian elimination). X rows already standardized.
export function ridgeFit(X, y, lambda = 1.0) {
  const d = X[0].length;
  const A = Array.from({ length: d }, () => new Array(d).fill(0));
  const b = new Array(d).fill(0);
  for (let i = 0; i < X.length; i++) {
    for (let j = 0; j < d; j++) {
      b[j] += X[i][j] * y[i];
      for (let k = 0; k < d; k++) A[j][k] += X[i][j] * X[i][k];
    }
  }
  for (let j = 0; j < d; j++) A[j][j] += lambda;
  // solve A w = b
  for (let c = 0; c < d; c++) {
    let piv = c;
    for (let r = c + 1; r < d; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]]; [b[c], b[piv]] = [b[piv], b[c]];
    const diag = A[c][c] || 1e-12;
    for (let r = 0; r < d; r++) {
      if (r === c) continue;
      const f = A[r][c] / diag;
      for (let k = c; k < d; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  return A.map((row, j) => b[j] / (row[j] || 1e-12));
}

export function standardizer(X) {
  const d = X[0].length, mean = new Array(d).fill(0), sd = new Array(d).fill(0);
  for (const row of X) for (let j = 0; j < d; j++) mean[j] += row[j] / X.length;
  for (const row of X) for (let j = 0; j < d; j++) sd[j] += (row[j] - mean[j]) ** 2 / X.length;
  for (let j = 0; j < d; j++) sd[j] = Math.sqrt(sd[j]) || 1;
  return { mean, sd, apply: (rows) => rows.map((r) => r.map((v, j) => (v - mean[j]) / sd[j])) };
}

// Audit: identical weights => collinear columns; expected-positive feature flipped => pathological.
export function auditWeights(weights, names, expectPositive = []) {
  const problems = [];
  for (let i = 0; i < weights.length; i++)
    for (let j = i + 1; j < weights.length; j++)
      if (Math.abs(weights[i] - weights[j]) < 1e-9 && Math.abs(weights[i]) > 1e-6)
        problems.push(`collinear: ${names[i]} == ${names[j]} (${weights[i].toFixed(4)})`);
  for (const name of expectPositive) {
    const i = names.indexOf(name);
    if (i >= 0 && weights[i] < 0) problems.push(`sign flip: ${name} = ${weights[i].toFixed(4)} < 0`);
  }
  return problems; // non-empty => DO NOT SUBMIT
}

// LOGO-CV: returns OOF predictions (log1p space). groups[i] = week/entity id.
// embargo: drop train rows whose group is within `embargo` of the val group (numeric groups).
export function logoCv(X, yLog, groups, { lambda = 1.0, embargo = 0 } = {}) {
  const uniq = [...new Set(groups)];
  const oof = new Array(X.length).fill(NaN);
  for (const g of uniq) {
    const tr = [], te = [];
    for (let i = 0; i < X.length; i++) {
      if (groups[i] === g) te.push(i);
      else if (!(typeof g === 'number' && Math.abs(groups[i] - g) <= embargo)) tr.push(i);
    }
    if (!tr.length || !te.length) continue;
    const st = standardizer(tr.map((i) => X[i])); // fold-internal only
    const w = ridgeFit(st.apply(tr.map((i) => X[i])), tr.map((i) => yLog[i]), lambda);
    const yMean = tr.reduce((s, i) => s + yLog[i], 0) / tr.length;
    const Xte = st.apply(te.map((i) => X[i]));
    // intercept via train residual mean on standardized space
    const Xtr = st.apply(tr.map((i) => X[i]));
    const resid = tr.map((i, r) => yLog[i] - Xtr[r].reduce((s, v, j) => s + v * w[j], 0));
    const intercept = resid.reduce((a, b) => a + b, 0) / resid.length;
    te.forEach((i, r) => { oof[i] = intercept + Xte[r].reduce((s, v, j) => s + v * w[j], 0); });
    void yMean;
  }
  return oof;
}

// P(hit threshold) from log-space prediction + residual sigma (cold-start friendly).
export function probAbove(predLog, sigma, threshold) {
  const z = (log1pTarget(threshold) - predLog) / (sigma || 1e-9);
  return 0.5 * (1 - erf(z / Math.SQRT2));
}
function erf(x) { // Abramowitz-Stegun 7.1.26
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}

// Platt calibration on OOF (a,b) via simple Newton on log-loss.
export function plattFit(scores, labels) {
  let a = 1, b = 0;
  for (let iter = 0; iter < 50; iter++) {
    let ga = 0, gb = 0, haa = 1e-9, hab = 0, hbb = 1e-9;
    for (let i = 0; i < scores.length; i++) {
      const p = 1 / (1 + Math.exp(-(a * scores[i] + b)));
      const d = p - labels[i], w = p * (1 - p);
      ga += d * scores[i]; gb += d; haa += w * scores[i] ** 2; hab += w * scores[i]; hbb += w;
    }
    const det = haa * hbb - hab * hab || 1e-12;
    a -= (hbb * ga - hab * gb) / det; b -= (haa * gb - hab * ga) / det;
  }
  return { a, b, apply: (s) => 1 / (1 + Math.exp(-(a * s + b))) };
}

// Choose truncation k in [0..maxK] maximizing expected score under a caller-supplied
// official scoring expectation E[Score(L_k)] given sorted-desc probabilities.
export function bestTruncation(probsDesc, expectedScore, maxK = 10) {
  let bestK = 0, bestV = expectedScore(probsDesc, 0);
  for (let k = 1; k <= Math.min(maxK, probsDesc.length); k++) {
    const v = expectedScore(probsDesc, k);
    if (v > bestV) { bestV = v; bestK = k; }
  }
  return { k: bestK, expected: bestV };
}
