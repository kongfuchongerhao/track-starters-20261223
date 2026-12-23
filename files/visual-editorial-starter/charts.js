// visual-editorial 起手模板：内联 SVG 图形生成（零依赖、无外部资源）
// 规范：skills/tracks/visual-editorial/SKILL.md —— 禁 PIL 纯色文字墙，
// 必须 >=2 个高信息密度内联 SVG；单色 + 1 个点缀色；300px 缩略图可读
// （标签字号下限、stat callout 大字号）。所有文本先转义，防注入/破版。

export const SPOT = '#c00000'; // 编辑红，唯一点缀色
export const INK = '#1a1a1a';
export const PAPER = '#f7f3ea';

export const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// 柱状对比图：data=[{label,value}]，highlight 下标用点缀色，其余墨色
export function barChart(data, { w = 560, h = 260, highlight = -1, unit = '' } = {}) {
  if (!data.length) throw new Error('barChart: empty data');
  const max = Math.max(...data.map((d) => d.value));
  if (!(max > 0)) throw new Error('barChart: max must be > 0');
  const padL = 8, padB = 34, padT = 30;
  const bw = (w - padL * 2) / data.length;
  const bars = data.map((d, i) => {
    const bh = ((h - padB - padT) * d.value) / max;
    const x = padL + i * bw + bw * 0.18, y = h - padB - bh;
    const fill = i === highlight ? SPOT : INK;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${bh.toFixed(1)}" fill="${fill}"/>`
      + `<text x="${(x + bw * 0.32).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="17" font-weight="700" fill="${fill}">${esc(d.value)}${esc(unit)}</text>`
      + `<text x="${(x + bw * 0.32).toFixed(1)}" y="${h - 12}" text-anchor="middle" font-size="14" fill="${INK}">${esc(d.label)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" xmlns="http://www.w3.org/2000/svg">`
    + `<line x1="${padL}" y1="${h - padB}" x2="${w - padL}" y2="${h - padB}" stroke="${INK}" stroke-width="2"/>${bars}</svg>`;
}

// 趋势折线：points=[{label,value}]，末点点缀色大圆 + 数值标注
export function lineChart(points, { w = 560, h = 240, unit = '' } = {}) {
  if (points.length < 2) throw new Error('lineChart: need >=2 points');
  const vals = points.map((p) => p.value);
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const pad = 36, padB = 32;
  const X = (i) => pad + ((w - pad * 2) * i) / (points.length - 1);
  const Y = (v) => h - padB - ((h - padB - 34) * (v - lo)) / span;
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.value).toFixed(1)}`).join(' ');
  const dots = points.map((p, i) => {
    const last = i === points.length - 1;
    return `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.value).toFixed(1)}" r="${last ? 6 : 3.5}" fill="${last ? SPOT : INK}"/>`
      + `<text x="${X(i).toFixed(1)}" y="${h - 10}" text-anchor="middle" font-size="13" fill="${INK}">${esc(p.label)}</text>`
      + (last ? `<text x="${X(i).toFixed(1)}" y="${(Y(p.value) - 14).toFixed(1)}" text-anchor="middle" font-size="18" font-weight="700" fill="${SPOT}">${esc(p.value)}${esc(unit)}</text>` : '');
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" xmlns="http://www.w3.org/2000/svg">`
    + `<path d="${path}" fill="none" stroke="${INK}" stroke-width="2.5"/>${dots}</svg>`;
}

// 事件时间线：events=[{date,title}]，横轴 + 交替上下标注，防重叠靠交替
export function timeline(events, { w = 1120, h = 190 } = {}) {
  if (!events.length) throw new Error('timeline: empty');
  const pad = 70, y = h / 2;
  const X = (i) => events.length === 1 ? w / 2 : pad + ((w - pad * 2) * i) / (events.length - 1);
  const items = events.map((e, i) => {
    const up = i % 2 === 0, ty = up ? y - 34 : y + 52, dy = up ? y - 56 : y + 74;
    return `<circle cx="${X(i).toFixed(1)}" cy="${y}" r="6" fill="${SPOT}"/>`
      + `<line x1="${X(i).toFixed(1)}" y1="${y}" x2="${X(i).toFixed(1)}" y2="${up ? y - 22 : y + 22}" stroke="${INK}"/>`
      + `<text x="${X(i).toFixed(1)}" y="${dy}" text-anchor="middle" font-size="14" font-weight="700" fill="${SPOT}">${esc(e.date)}</text>`
      + `<text x="${X(i).toFixed(1)}" y="${ty}" text-anchor="middle" font-size="15" fill="${INK}">${esc(e.title)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" xmlns="http://www.w3.org/2000/svg">`
    + `<line x1="24" y1="${y}" x2="${w - 24}" y2="${y}" stroke="${INK}" stroke-width="2"/>${items}</svg>`;
}

// 热点简图：等距投影点位（lon/lat -> xy），不是精确地图，只标事件坐标
export function hotspotMap(points, { w = 560, h = 320 } = {}) {
  if (!points.length) throw new Error('hotspotMap: empty');
  for (const p of points) {
    if (!(p.lon >= -180 && p.lon <= 180 && p.lat >= -90 && p.lat <= 90)) {
      throw new Error(`hotspotMap: bad coords ${p.label}`);
    }
  }
  const X = (lon) => ((lon + 180) / 360) * w;
  const Y = (lat) => ((90 - lat) / 180) * h;
  // 经纬网格（30°），给读者坐标参照，墨水量低
  let grid = '';
  for (let lon = -150; lon < 180; lon += 30) grid += `<line x1="${X(lon)}" y1="0" x2="${X(lon)}" y2="${h}" stroke="${INK}" stroke-opacity="0.12"/>`;
  for (let lat = -60; lat < 90; lat += 30) grid += `<line x1="0" y1="${Y(lat)}" x2="${w}" y2="${Y(lat)}" stroke="${INK}" stroke-opacity="0.12"/>`;
  const dots = points.map((p) =>
    `<circle cx="${X(p.lon).toFixed(1)}" cy="${Y(p.lat).toFixed(1)}" r="7" fill="${SPOT}"/>`
    + `<text x="${(X(p.lon) + 11).toFixed(1)}" y="${(Y(p.lat) + 5).toFixed(1)}" font-size="15" font-weight="700" fill="${INK}">${esc(p.label)}</text>`,
  ).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" xmlns="http://www.w3.org/2000/svg">`
    + `<rect width="${w}" height="${h}" fill="none" stroke="${INK}"/>${grid}${dots}</svg>`;
}

// Stat callout：大数字 + 小号大写标签（300px 缩略图仍可读）
export function statCallout(value, label) {
  return `<div class="stat"><div class="stat-num">${esc(value)}</div>`
    + `<div class="stat-label">${esc(label).toUpperCase()}</div></div>`;
}
