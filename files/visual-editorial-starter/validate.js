// 事实核查 + 出图前硬校验（纯函数，可无头自测）
// 铁律：每条新闻必须有具体日期 + 来源机构；旧闻冒充当日 = 一票判负。
// 无可靠当日数据源、日期验不了 -> 弃赛，不硬上。

const DAY = 86400000;

// items=[{title,date:'YYYY-MM-DD',source,body?}]
// window: {today:'YYYY-MM-DD', maxAgeDays} —— 窗口外（太旧/未来）直接报
export function validateNews(items, { today, maxAgeDays = 1, minItems = 1 } = {}) {
  const errors = [];
  if (!Array.isArray(items) || items.length < minItems) {
    errors.push(`items ${items?.length ?? 0} < minItems ${minItems}`);
  }
  const t0 = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(t0)) errors.push(`bad today: ${today}`);
  (items || []).forEach((it, i) => {
    if (!it.title?.trim()) errors.push(`#${i} missing title`);
    if (!it.source?.trim()) errors.push(`#${i} missing source`);
    const d = Date.parse(`${it.date}T00:00:00Z`);
    if (Number.isNaN(d)) { errors.push(`#${i} bad date: ${it.date}`); return; }
    const age = (t0 - d) / DAY;
    if (age < 0) errors.push(`#${i} future-dated: ${it.date}`);
    if (age > maxAgeDays) errors.push(`#${i} stale (${age}d > ${maxAgeDays}d): ${it.date} ${it.title}`);
  });
  return errors; // [] 才许排版
}

// 版面硬校验：溢出零容忍 + 体积目标 215–430KB（>500KB 必须压）
// 入参是渲染后量测值（浏览器里 scrollHeight / 文件 bytes），这里只判阈值
export function checkLayout({ scrollHeight, viewportHeight, bytes, svgCount, textChars }) {
  const errors = [];
  if (scrollHeight > viewportHeight) errors.push(`overflow: scrollHeight ${scrollHeight} > viewport ${viewportHeight}`);
  if (bytes > 500 * 1024) errors.push(`too big: ${bytes}B > 500KB, re-encode JPEG/WebP q88-92`);
  if (svgCount < 2) errors.push(`svgCount ${svgCount} < 2 (pure-text wall banned)`);
  if (!(textChars > 0)) errors.push('no text content');
  return errors;
}

// 行长 45–75 字符（正文栏宽估算）：charsPerLine 超界报，缩略图可读性底线
export function checkLineLength(charsPerLine) {
  return charsPerLine >= 45 && charsPerLine <= 75
    ? [] : [`line length ${charsPerLine} outside 45-75`];
}

// 出图等待字体：fonts.ready 加 3s 超时兜底，防无外网卡死（浏览器侧用）
export async function fontsReady(doc = globalThis.document, timeoutMs = 3000) {
  if (!doc?.fonts?.ready) return 'no-fonts-api';
  return Promise.race([
    doc.fonts.ready.then(() => 'ready'),
    new Promise((r) => setTimeout(() => r('timeout'), timeoutMs)),
  ]);
}
