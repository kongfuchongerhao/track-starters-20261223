import assert from 'node:assert';
import { barChart, lineChart, timeline, hotspotMap, statCallout, esc, SPOT } from './charts.js';
import { validateNews, checkLayout, checkLineLength, fontsReady } from './validate.js';

let groups = 0;
const ok = (name, fn) => { const r = fn(); if (r?.then) return r.then(() => { groups++; console.log('ok -', name); }); groups++; console.log('ok -', name); };

ok('charts emit svg, spot color once-role, text escaped', () => {
  const bar = barChart([{ label: '<b>A</b>', value: 5 }, { label: 'B', value: 9 }], { highlight: 1 });
  assert(bar.startsWith('<svg') && bar.includes(SPOT) && !bar.includes('<b>A</b>'));
  assert(bar.includes('&lt;b&gt;'));
  const line = lineChart([{ label: 'x', value: 1 }, { label: 'y', value: 4 }]);
  assert(line.includes('<path') && line.includes('>4<'));
  assert.throws(() => barChart([])); assert.throws(() => lineChart([{ label: 'x', value: 1 }]));
  assert(esc(`a&"<>'`) === 'a&amp;&quot;&lt;&gt;&#39;');
  assert(statCallout('48', 'stories').includes('STORIES'));
});

ok('timeline alternates, hotspotMap validates coords', () => {
  const tl = timeline([{ date: 'd1', title: 't1' }, { date: 'd2', title: 't2' }, { date: 'd3', title: 't3' }]);
  assert((tl.match(/<circle/g) || []).length === 3);
  const map = hotspotMap([{ label: 'Tokyo', lon: 139.7, lat: 35.7 }, { label: 'NYC', lon: -74, lat: 40.7 }]);
  assert(map.includes('Tokyo') && map.includes('NYC'));
  assert.throws(() => hotspotMap([{ label: 'bad', lon: 999, lat: 0 }]));
});

ok('validateNews: stale / future / missing source all rejected', () => {
  const today = '2026-12-11';
  assert.deepEqual(validateNews([{ title: 'a', date: today, source: 'Reuters' }], { today }), []);
  assert(validateNews([{ title: 'old', date: '2023-05-01', source: 'X' }], { today }).length === 1);
  assert(validateNews([{ title: 'f', date: '2026-12-12', source: 'X' }], { today }).length === 1);
  assert(validateNews([{ title: 'n', date: today, source: ' ' }], { today }).length === 1);
  assert(validateNews([], { today }).length >= 1);
});

ok('checkLayout: overflow / >500KB / <2 svg rejected; line length band', () => {
  assert.deepEqual(checkLayout({ scrollHeight: 1600, viewportHeight: 1600, bytes: 300 * 1024, svgCount: 3, textChars: 5000 }), []);
  assert(checkLayout({ scrollHeight: 1700, viewportHeight: 1600, bytes: 1, svgCount: 3, textChars: 1 }).length === 1);
  assert(checkLayout({ scrollHeight: 1, viewportHeight: 1600, bytes: 600 * 1024, svgCount: 3, textChars: 1 }).length === 1);
  assert(checkLayout({ scrollHeight: 1, viewportHeight: 1600, bytes: 1, svgCount: 1, textChars: 1 }).length === 1);
  assert.deepEqual(checkLineLength(60), []); assert(checkLineLength(30).length === 1);
});

await ok('fontsReady times out instead of hanging', async () => {
  const fake = { fonts: { ready: new Promise(() => {}) } };
  assert.equal(await fontsReady(fake, 30), 'timeout');
  assert.equal(await fontsReady({}, 30), 'no-fonts-api');
});

console.log(`selftest: all ${groups} groups passed`);
