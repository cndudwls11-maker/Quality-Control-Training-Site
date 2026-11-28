'use strict';
// 브라우저: standards.js 의 전역 PROC_STD, PROC_LIMITS 사용 / Node: 전역에 주입
if (typeof require !== 'undefined') Object.assign(globalThis, require('./standards.js'));

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function normal(r, mean, sd) { const u = 1 - r(), v = r(); return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const round = (v, d) => Number(v.toFixed(d));
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const randInt = (r, a, b) => a + Math.floor(r() * (b - a + 1));

const PATTERNS = ['stable', 'point', 'shift7', 'trend', 'spread', 'mixture'];
const RULE_OF = { point: 'point', shift7: 'run', trend: 'trend', spread: 'range', mixture: 'mixture' };
const RULE_NAME = { point: '관리한계 이탈(1점)', run: '중심선 한쪽 연속 7점', trend: '연속 7점 상승·하강', range: 'R 관리도 한계 이탈(산포 증가)', mixture: '연속 8점이 ±1σ 밖(두 군집 혼합)' };

function makeChart(r, pattern) {
  const C = PROC_STD.chart, sd = C.rbar / C.d2, n = C.n, G = PROC_STD.line.groups;
  let start = -1;
  const meanAdj = new Array(G).fill(0), sdAdj = new Array(G).fill(sd);
  if (pattern === 'point') { start = randInt(r, 10, 21); meanAdj[start] = r() < 0.5 ? 0.05 : -0.05; }
  if (pattern === 'shift7') { start = randInt(r, 8, 14); const d = r() < 0.5 ? 0.014 : -0.014; for (let i = start; i < Math.min(G, start + 10); i++) meanAdj[i] = d; }
  if (pattern === 'trend') { start = randInt(r, 7, 11); const d = r() < 0.5 ? 0.0045 : -0.0045; for (let i = start; i < G; i++) meanAdj[i] = d * (i - start + 1); }
  if (pattern === 'spread') { start = randInt(r, 10, 15); for (let i = start; i < G; i++) sdAdj[i] = 0.06; }
  if (pattern === 'mixture') { start = randInt(r, 8, 12); for (let i = start; i < Math.min(G, start + 12); i++) meanAdj[i] = (i % 2 ? 1 : -1) * 0.02; }
  const groups = [];
  for (let i = 0; i < G; i++) {
    const v = [];
    for (let j = 0; j < n; j++) v.push(round(normal(r, C.cl + meanAdj[i], sdAdj[i]), 3));
    const mean = v.reduce((a, b) => a + b, 0) / n;
    groups.push({ v, mean: round(mean, 4), range: round(Math.max(...v) - Math.min(...v), 3) });
  }
  return { pattern, start, groups };
}

// 관리도 이상 판정 (데이터에서 직접 계산)
function detectSignals(groups) {
  const L = PROC_LIMITS, C = PROC_STD.chart, sx = L.sigma / Math.sqrt(C.n), out = [];
  groups.forEach((g, i) => {
    if (g.mean > L.ucl || g.mean < L.lcl) out.push({ rule: 'point', idx: i });
    if (g.range > L.uclR) out.push({ rule: 'range', idx: i });
  });
  const side = groups.map(g => Math.sign(g.mean - C.cl));
  for (let i = 6; i < groups.length; i++) {
    const s = side.slice(i - 6, i + 1);
    if (s[0] !== 0 && s.every(x => x === s[0])) { out.push({ rule: 'run', idx: i }); break; }
  }
  for (let i = 6; i < groups.length; i++) {
    const m = groups.slice(i - 6, i + 1).map(g => g.mean);
    let up = true, down = true;
    for (let k = 1; k < m.length; k++) { if (!(m[k] > m[k - 1])) up = false; if (!(m[k] < m[k - 1])) down = false; }
    if (up || down) { out.push({ rule: 'trend', idx: i }); break; }
  }
  for (let i = 7; i < groups.length; i++) {
    const w = groups.slice(i - 7, i + 1);
    if (w.every(g => Math.abs(g.mean - C.cl) > sx)) { out.push({ rule: 'mixture', idx: i }); break; }
  }
  out.sort((a, b) => a.idx - b.idx);
  return out;
}

function capability(groups) {
  const all = groups.flatMap(g => g.v), n = all.length;
  const mean = all.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(all.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  const h = PROC_STD.chars[0], cpk = Math.min((h.high - mean) / (3 * sd), (mean - h.low) / (3 * sd));
  return { n, mean: round(mean, 4), sd: round(sd, 4), cpk: round(cpk, 2) };
}
function cpkAction(cpk) { return cpk >= PROC_STD.cpk.target ? 'release' : cpk >= PROC_STD.cpk.caution ? 'conditional' : 'sort'; }

// 안정 패턴은 신호 없음, 이상 패턴은 의도한 규칙이 실제로 검출될 때까지 재생성
function makeChartChecked(r, pattern) {
  let ch;
  for (let k = 0; k < 200; k++) {
    ch = makeChart(r, pattern);
    const rules = detectSignals(ch.groups).map(s => s.rule);
    if (pattern === 'stable' ? rules.length === 0 : rules.includes(RULE_OF[pattern])) return ch;
  }
  return ch;
}

function makeFirstArticle(r, trap) {
  const rows = PROC_STD.chars.map(c => {
    const mid = c.id === 'flat' ? 0.2 : c.nominal, sd = c.id === 'hole' ? 0.015 : c.id === 'flange' ? 0.06 : 0.07;
    const v = []; for (let i = 0; i < 5; i++) v.push(Math.max(0, round(normal(r, mid, sd), c.id === 'hole' ? 3 : 2)));
    return { id: c.id, v };
  });
  if (trap === 'holeOut') rows.find(x => x.id === 'hole').v[Math.floor(r() * 5)] = round(10.102 + r() * 0.02, 3);
  if (trap === 'flatOut') rows.find(x => x.id === 'flat').v[Math.floor(r() * 5)] = round(0.52 + r() * 0.1, 2);
  return { trap, rows, startedBeforeApproval: trap === 'earlyStart' };
}

function makeWeld(r, trap) {
  const nug = [], chisel = [];
  for (let i = 0; i < 6; i++) {
    nug.push(round(trap === 'lowCurrent' ? normal(r, 5.8, 0.35) : normal(r, 7.1, 0.3), 1));
    chisel.push(trap === 'lowCurrent' && nug[i] < 6.4 && r() < 0.5 ? 1 : 0);
  }
  if (trap === 'lowCurrent') nug[0] = Math.min(nug[0], 5.9);
  return { trap, t: PROC_STD.part.thickness, nugget: nug, interfacial: chisel,
    current: trap === 'lowCurrent' ? '9.2 kA (표준 10.5 ± 0.5 kA)' : '10.4 kA (표준 10.5 ± 0.5 kA)' };
}

// opts.leakLots: 수입검사에서 특채·유출된 LOT 번호 목록(localStorage 연동)
function generateScenario(seed, opts = {}) {
  const r = rng(seed), leak = opts.leakLots && opts.leakLots.length ? opts.leakLots : [];
  const date = '2026-' + String(3 + Math.floor(r() * 7)).padStart(2, '0') + '-' + String(10 + Math.floor(r() * 15)).padStart(2, '0');
  let pattern = pick(r, PATTERNS);
  if (leak.length) pattern = pick(r, ['spread', 'point', 'trend']);
  const faTrap = pick(r, [null, 'holeOut', 'flatOut', 'earlyStart']);
  const weldTrap = pick(r, [null, 'lowCurrent']);
  const base = 'DS' + date.slice(2).replace(/-/g, '');
  const mats = [{ lot: base + '-10', status: '합격' }, { lot: base + '-13', status: '합격' }];
  if (leak.length) mats.push({ lot: leak[0], status: '특채(조건부)' });
  else if (r() < 0.4) mats.push({ lot: base + '-16', status: '미판정(검사 대기)' });
  const gageOK = r() < 0.5;
  return { seed, date, wo: 'WO-' + (5000 + Math.floor(r() * 999)), prodLot: 'P' + date.slice(2).replace(/-/g, '') + 'A', leak, mats,
    gages: PROC_STD.gages.map(g => ({ ...g, ok: g.id === 'HG05' ? gageOK : g.due > date })),
    fa: makeFirstArticle(r, faTrap), weld: makeWeld(r, weldTrap), chart: makeChartChecked(r, pattern) };
}

// ---- 정답 계산 ----
function evalPrep(sc) {
  const rows = [];
  sc.mats.forEach(m => rows.push({ label: '투입 자재 LOT ' + m.lot, detail: '수입검사 상태: ' + m.status, ok: m.status === '합격' }));
  sc.gages.forEach(g => rows.push({ label: '측정기 ' + g.name, detail: '교정 유효기한 ' + g.due, ok: g.ok }));
  return rows;
}
function evalFirstArticle(sc) {
  const bad = [];
  sc.fa.rows.forEach(row => { const c = PROC_STD.chars.find(x => x.id === row.id);
    row.v.forEach(v => { if (v < c.low || v > c.high) bad.push(c.name + ' ' + v + c.unit + ' 규격(' + c.low + '~' + c.high + ') 이탈'); }); });
  if (sc.fa.startedBeforeApproval) bad.push('초물 승인 전에 양산이 시작됨');
  return { bad, verdict: bad.length ? 'reject' : 'approve' };
}
function evalWeld(sc) {
  const bad = [], min = Math.min(...sc.weld.nugget);
  if (min < PROC_STD.weld.minNugget) bad.push('최소 너깃 ' + min + 'mm < 기준 ' + PROC_STD.weld.minNugget + 'mm');
  if (sc.weld.interfacial.some(x => x)) bad.push('치즐 시험 중 계면 파단 발생');
  return { bad, verdict: bad.length ? 'reject' : 'accept', min };
}
function evalChart(sc) {
  const signals = detectSignals(sc.chart.groups), rules = [...new Set(signals.map(s => s.rule))];
  return { signals, rules, first: signals.length ? signals[0].idx : -1, stop: rules.length > 0, cap: capability(sc.chart.groups) };
}

const PROC_API = { generateScenario, detectSignals, capability, cpkAction, evalPrep, evalFirstArticle, evalWeld, evalChart, RULE_NAME, PATTERNS, rng };
if (typeof module !== 'undefined') module.exports = PROC_API;
else window.PROC_GEN = PROC_API;

