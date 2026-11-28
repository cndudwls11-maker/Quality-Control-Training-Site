'use strict';
// 미션 8 출하검사(OQC): AQL 계산은 ../iqc/standards.js 의 aqlPlan 재사용 (브라우저는 script로 먼저 로드)
if (typeof require !== 'undefined') Object.assign(globalThis, require('../iqc/standards.js'));

// 교육용 예시 기준
const OQC_STD = {
  part: { no: 'HB-BRK-2301', name: '도어 힌지 브래킷', cust: 'ABC모터스', custLabelNo: 'ABC-84110-2301' },
  chars: [
    { id: 'hole', name: '홀 직경', low: 9.9, high: 10.1, unit: 'mm', cls: 'major' },
    { id: 'flange', name: '플랜지 높이', low: 24.7, high: 25.3, unit: 'mm', cls: 'major' }
  ],
  visual: ['버(Burr)', '찍힘·스크래치', '녹·변색', '용접 스패터'],
  aql: { major: 1.0, minor: 2.5 },
  gages: [{ id: 'VM01', name: '비전 측정기 VM-01', due: '2026-12-01' }, { id: 'VM02', name: '비전 측정기 VM-02', due: '2026-02-15' }],
  unitPerBox: 50
};
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function normal(r, m, sd) { const u = 1 - r(), v = r(); return m + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const round = (v, d) => Number(v.toFixed(d)), pick = (r, a) => a[Math.floor(r() * a.length)];
const TRAPS = [null, 'dimOut', 'visualOut', 'labelPart', 'labelLot', 'qtyShort', 'reworkMixed', 'gageExpired'];

// carry: 미션 7 결과 {faLeak, weldLeak, chartMiss, scopeNarrow, mixRework, capLeak}
function generateScenario(seed, carry) {
  const r = rng(seed), S = OQC_STD, c = carry || {};
  const date = '2026-' + String(3 + Math.floor(r() * 7)).padStart(2, '0') + '-' + String(10 + Math.floor(r() * 15)).padStart(2, '0');
  const lotSize = pick(r, [480, 600, 1200, 1500]), lot = 'P' + date.slice(2).replace(/-/g, '') + 'A';
  const carried = c.mixRework ? 'reworkMixed' : (c.scopeNarrow || c.chartMiss || c.faLeak || c.weldLeak || c.capLeak) ? 'dimOut' : null;
  const trap = carried && r() < 0.8 ? carried : pick(r, TRAPS);
  const plan = { major: aqlPlan(lotSize, S.aql.major), minor: aqlPlan(lotSize, S.aql.minor) };
  const n = plan.major.n, data = { hole: [], flange: [] }, visual = {};
  for (let i = 0; i < n; i++) { data.hole.push(round(normal(r, 10.0, 0.022), 3)); data.flange.push(round(normal(r, 25.0, 0.07), 2)); }
  if (trap === 'dimOut') for (let i = 0; i < plan.major.ac + 1 + Math.floor(r() * 2) && i < n; i++) data.hole[i] = round(10.103 + r() * 0.03, 3);
  S.visual.forEach(v => { visual[v] = 0; });
  let vis = 0;
  for (let i = 0; i < plan.minor.n; i++) if (vis < plan.minor.ac && r() < 0.03) { visual[pick(r, S.visual)]++; vis++; }
  if (trap === 'visualOut') visual['버(Burr)'] += plan.minor.ac + 2;
  const boxes = Math.ceil(lotSize / S.unitPerBox), pallets = [];
  for (let p = 0; p < 3; p++) pallets.push({ no: 'PLT-' + (p + 1), partNo: S.part.custLabelNo, lot, qty: p < 2 ? Math.floor(boxes / 3) * S.unitPerBox : lotSize - 2 * Math.floor(boxes / 3) * S.unitPerBox, rework: false });
  const k = Math.floor(r() * 3);
  if (trap === 'labelPart') pallets[k].partNo = S.part.custLabelNo.slice(0, -1) + '7';
  if (trap === 'labelLot') pallets[k].lot = lot.slice(0, -1) + 'B';
  if (trap === 'reworkMixed') pallets[k].rework = true;
  const actual = pallets.map(p => p.qty); if (trap === 'qtyShort') actual[k] -= S.unitPerBox;
  return { seed, date, lot, lotSize, trap, carried: carried && trap === carried ? carried : null, plan, data, visual, pallets, actual, gage: trap === 'gageExpired' ? 'VM02' : 'VM01', po: 'SO-' + (7000 + Math.floor(r() * 999)) };
}

function evaluate(sc) {
  const S = OQC_STD, issues = [], bad = {};
  const g = S.gages.find(x => x.id === sc.gage);
  if (g.due < sc.date) issues.push({ code: 'gage', text: g.name + ' 교정 만료(' + g.due + ') - 측정 결과 무효' });
  S.chars.forEach(c => { bad[c.id] = sc.data[c.id].filter(v => v < c.low || v > c.high).length; });
  const dim = bad.hole + bad.flange, vis = Object.values(sc.visual).reduce((a, b) => a + b, 0);
  if (dim > sc.plan.major.ac) issues.push({ code: 'dim', text: '치수 부적합 ' + dim + '개 > Ac ' + sc.plan.major.ac + ' (시료 ' + sc.plan.major.n + ')' });
  if (vis > sc.plan.minor.ac) issues.push({ code: 'visual', text: '외관 부적합 ' + vis + '개 > Ac ' + sc.plan.minor.ac + ' (시료 ' + sc.plan.minor.n + ')' });
  const label = [];
  sc.pallets.forEach((p, i) => {
    if (p.partNo !== S.part.custLabelNo) label.push({ i, code: 'labelPart', text: p.no + ' 라벨 품번(' + p.partNo + ') 불일치' });
    if (p.lot !== sc.lot) label.push({ i, code: 'labelLot', text: p.no + ' 라벨 LOT(' + p.lot + ')가 출하 LOT(' + sc.lot + ')와 다름' });
    if (sc.actual[i] !== p.qty) label.push({ i, code: 'qtyShort', text: p.no + ' 라벨 수량 ' + p.qty + ' / 실물 ' + sc.actual[i] });
    if (p.rework) label.push({ i, code: 'reworkMixed', text: p.no + ' 재작업품 포함, 재검사 합격 표식 없음' });
  });
  const hold = issues.length > 0 || label.some(x => x.code === 'reworkMixed');
  const decision = hold ? 'hold' : label.length ? 'fix' : 'ship';
  return { issues, label, bad, dim, vis, verdict: issues.length || label.some(x => x.code === 'reworkMixed') ? 'reject' : 'accept', decision };
}
const API = { generateScenario, evaluate, OQC_STD };
if (typeof module !== 'undefined') module.exports = API; else window.OQC_GEN = API;
