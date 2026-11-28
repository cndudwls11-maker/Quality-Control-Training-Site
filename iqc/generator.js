'use strict';
// 브라우저: standards.js 의 전역 IQC_STD, aqlPlan 사용 / Node: 전역에 주입
if (typeof require !== 'undefined') Object.assign(globalThis, require('./standards.js'));

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function normal(r, mean, sd) { const u = 1 - r(), v = r(); return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const round = (v, d) => Number(v.toFixed(d));
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

const TRAPS = ['lotMismatch', 'qtyShort', 'certTsLow', 'certLate', 'thkOut', 'hardHigh', 'rust', 'gageExpired'];

function makeLot(r, idx, trap, dateStr) {
  const coils = pick(r, [60, 96, 150, 240, 320]);
  const lotNo = 'DS' + dateStr.slice(2).replace(/-/g, '') + '-' + String(10 + idx * 3 + Math.floor(r() * 3));
  const heat = 'H' + (700000 + Math.floor(r() * 99999));
  const lot = { idx, lotNo, labelLot: lotNo, coils, poQty: coils, deliveredQty: coils, heat, trap, gageChosen: 'MIC',
    cert: { ys: round(normal(r, 370, 12), 0), ts: round(normal(r, 485, 10), 0), el: round(normal(r, 38, 2), 1), P: round(0.012 + r() * 0.01, 3), S: round(0.006 + r() * 0.008, 3), date: dateStr },
    data: { thk: [], wid: [], hard: [] }, visual: {} };
  const plan = aqlPlan(coils, IQC_STD.aqlChoice.major);
  const n = plan.n;
  const thkMean = trap === 'thkOut' ? 2.70 : 2.60, thkSd = trap === 'thkOut' ? 0.035 : 0.022;
  for (let i = 0; i < n; i++) {
    lot.data.thk.push(round(normal(r, thkMean, thkSd), 2));
    lot.data.wid.push(round(normal(r, 1002, 1.0), 0));
    lot.data.hard.push(round(normal(r, trap === 'hardHigh' ? 88.5 : 79, trap === 'hardHigh' ? 2.2 : 2.5), 0));
  }
  lot.date = dateStr;
  // 함정 LOT은 합격 판정 개수(Ac)를 확실히 넘도록 이탈 시료를 보장
  const force = (arr, val, count) => { for (let i = 0; i < count && i < arr.length; i++) arr[i] = round(val + r() * 0.04, 2); };
  if (trap === 'thkOut') force(lot.data.thk, 2.76, plan.ac + 1 + Math.floor(r() * 2));
  if (trap === 'hardHigh') force(lot.data.hard, 91, plan.ac + 1);
  if (trap === 'hardHigh') lot.data.hard = lot.data.hard.map(v => Math.round(v));
  const minorPlan = aqlPlan(coils, IQC_STD.aqlChoice.minor);
  IQC_STD.visual.forEach(v => { lot.visual[v] = 0; });
  // 정상 LOT은 외관 불량이 있어도 Ac 이내(0~Ac)로 제한
  let vis = 0;
  for (let i = 0; i < minorPlan.n; i++) if (vis < minorPlan.ac && r() < 0.03) { lot.visual[pick(r, IQC_STD.visual)]++; vis++; }
  if (trap === 'rust') lot.visual['녹·산화'] += minorPlan.ac + 2;
  if (trap === 'lotMismatch') lot.labelLot = lotNo.slice(0, -1) + ((Number(lotNo.slice(-1)) + 1) % 10);
  if (trap === 'qtyShort') lot.deliveredQty = coils - pick(r, [2, 3, 5]);
  if (trap === 'certTsLow') lot.cert.ts = pick(r, [436, 438, 439]);
  if (trap === 'certLate') lot.cert.date = '2026-' + String(Number(dateStr.slice(5, 7))).padStart(2, '0') + '-' + String(Number(dateStr.slice(8)) + 2).padStart(2, '0');
  lot.plan = { major: plan, minor: minorPlan };
  return lot;
}

function generateScenario(seed, lotCount = 3) {
  const r = rng(seed);
  const dateStr = '2026-' + String(3 + Math.floor(r() * 7)).padStart(2, '0') + '-' + String(10 + Math.floor(r() * 15)).padStart(2, '0');
  const traps = [null];
  const pool = TRAPS.slice();
  while (traps.length < lotCount) traps.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  for (let i = traps.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [traps[i], traps[j]] = [traps[j], traps[i]]; }
  const lots = traps.map((t, i) => makeLot(r, i, t, dateStr));
  lots.forEach(l => { if (l.trap === 'gageExpired') l.gageChosen = 'MIC2'; });
  return { seed, date: dateStr, po: 'PO-' + (24000 + Math.floor(r() * 999)), lots };
}

// 정답 판정: 데이터에서 직접 계산 (정답을 따로 저장하지 않음)
function evaluateLot(lot) {
  const issues = [], S = IQC_STD;
  if (lot.labelLot !== lot.lotNo) issues.push({ code: 'lotMismatch', stage: 'receive', text: '납품서 LOT(' + lot.lotNo + ')와 코일 라벨 LOT(' + lot.labelLot + ') 불일치' });
  if (lot.deliveredQty !== lot.poQty) issues.push({ code: 'qtyShort', stage: 'receive', text: 'PO 수량 ' + lot.poQty + ' 대비 실입고 ' + lot.deliveredQty });
  const byId = Object.fromEntries(S.items.map(i => [i.id, i]));
  ['ys', 'ts', 'el'].forEach(k => { const it = byId[k], v = lot.cert[k]; if (v < it.low || v > it.high) issues.push({ code: 'certLow', stage: 'docs', text: it.name + ' ' + v + it.unit + ' 규격(' + it.low + '~' + it.high + ') 이탈' }); });
  if (lot.cert.P > S.chem.P || lot.cert.S > S.chem.S) issues.push({ code: 'chem', stage: 'docs', text: 'P/S 규격 초과' });
  if (lot.cert.date > lot.date) issues.push({ code: 'certLate', stage: 'docs', text: '성적서 발행일(' + lot.cert.date + ')이 입고일(' + lot.date + ')보다 늦음' });
  const gage = S.gages.find(g => g.id === lot.gageChosen);
  if (!gage.ok) issues.push({ code: 'gageExpired', stage: 'measure', text: gage.name + ' 교정 만료(' + gage.due + ') - 측정 결과 무효' });
  ['thk', 'wid', 'hard'].forEach(k => { const it = byId[k], bad = lot.data[k].filter(v => v < it.low || v > it.high).length;
    if (bad > lot.plan.major.ac) issues.push({ code: 'meas_' + k, stage: 'measure', text: it.name + ' 규격 이탈 ' + bad + '개 > Ac ' + lot.plan.major.ac + ' (시료 ' + lot.plan.major.n + ')' }); });
  const vis = Object.values(lot.visual).reduce((a, b) => a + b, 0);
  if (vis > lot.plan.minor.ac) issues.push({ code: 'visual', stage: 'measure', text: '외관 불량 ' + vis + '개 > Ac ' + lot.plan.minor.ac + ' (시료 ' + lot.plan.minor.n + ')' });
  return { issues, verdict: issues.length ? 'reject' : 'accept' };
}

if (typeof module !== 'undefined') module.exports = { generateScenario, evaluateLot, rng };
else window.IQC_GEN = { generateScenario, evaluateLot };
