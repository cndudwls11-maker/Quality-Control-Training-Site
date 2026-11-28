'use strict';
// 미션 7: 4단계 (Xbar-R 관리도 해석)
(() => {
const U = window.PU, G = () => window.PROC_GEN, S = () => PROC_STD, { esc, fb } = U;
const RN = () => G().RULE_NAME;

// SVG 관리도 (외부 라이브러리 없음). series: 값 배열, flagged: 신호 군 번호 Set
U.chartSvg = (title, series, cl, ucl, lcl, flagged) => {
  const W = 700, H = 170, L = 46, R = 10, T = 14, B = 22, n = series.length;
  const lo = Math.min(lcl, ...series), hi = Math.max(ucl, ...series), pad = (hi - lo) * 0.08;
  const y = v => T + (H - T - B) * (1 - (v - (lo - pad)) / (hi - lo + 2 * pad));
  const x = i => L + (W - L - R) * i / (n - 1);
  const line = (v, col, dash, lab) => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + col + '" stroke-dasharray="' + dash + '"/>' +
    '<text x="2" y="' + (y(v) + 4) + '" font-size="10" fill="' + col + '">' + lab + ' ' + v.toFixed(3) + '</text>';
  const pts = series.map((v, i) => x(i) + ',' + y(v)).join(' ');
  const dots = series.map((v, i) => '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="' + (flagged.has(i) ? 5 : 3) + '" fill="' + (flagged.has(i) ? '#b3391f' : '#2454d6') + '"/>' +
    '<text x="' + x(i) + '" y="' + (H - 6) + '" font-size="9" text-anchor="middle" fill="#5a6b85">' + (i + 1) + '</text>').join('');
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(title) + '" style="width:100%;max-width:' + W + 'px"><text x="' + L + '" y="10" font-size="11" font-weight="700">' + esc(title) + '</text>' +
    line(ucl, '#b3391f', '5 3', 'UCL') + (lcl > lo - pad ? line(lcl, '#b3391f', '5 3', 'LCL') : '') + line(cl, '#16754f', '0', 'CL') +
    '<polyline points="' + pts + '" fill="none" stroke="#2454d6"/>' + dots + '</svg>';
};
const OPTS = [['point', '관리한계 이탈 점이 있다'], ['run', '중심선 한쪽에 연속 7점'], ['trend', '연속 7점 상승 또는 하강'], ['range', 'R 관리도 한계 이탈(산포 증가)'], ['mixture', '연속 8점이 ±1σ 밖(혼합)']];

U.views[3] = () => {
  const run = U.run, ch = run.sc.chart, L = PROC_LIMITS, C = S().chart;
  const means = ch.groups.map(g => g.mean), ranges = ch.groups.map(g => g.range);
  const h = '<div class="card"><h2>7-4. 정기검사 · Xbar-R 관리도 (홀 직경)</h2>' +
    '<p class="muted">60개마다 5개씩 측정, 25군. 관리한계는 안정 공정 데이터(R̄=' + C.rbar + ', A2=' + C.A2 + ', D4=' + C.D4 + ')로 산정됨: UCL/LCL = ' + C.cl + ' ± ' + (C.A2 * C.rbar).toFixed(4) + ', R UCL = ' + L.uclR.toFixed(3) + '</p>' +
    U.chartSvg('Xbar 관리도', means, C.cl, L.ucl, L.lcl, new Set()) + U.chartSvg('R 관리도', ranges, C.rbar, L.uclR, 0, new Set()) +
    '<h3>관찰된 이상 신호를 모두 선택하세요 (없으면 선택하지 마세요)</h3>' +
    OPTS.map(o => '<label style="font-weight:400"><input type="checkbox" data-c="' + o[0] + '"' + ((run.ans.sig || []).includes(o[0]) ? ' checked' : '') + '> ' + o[1] + '</label>').join('') +
    '<p><button class="primary" data-act="check4">해석 제출</button></p></div>';
  return h + (run.fb4 || '');
};
U.checks.check4 = () => {
  const run = U.run, ev = G().evalChart(run.sc), mine = run.ans.sig || [];
  const miss = ev.rules.filter(r => !mine.includes(r)), extra = mine.filter(r => !ev.rules.includes(r));
  const c = miss.length + extra.length === 0 ? 1 : 0;
  run.score.push({ s: 4, c, t: 1 }); run.chartMiss = miss.length > 0;
  const gs = run.sc.chart.groups, fl = new Set(ev.signals.map(s => s.idx)), L = PROC_LIMITS, C = S().chart;
  let out = '';
  if (c) out += fb('good', ev.rules.length ? '신호를 모두 정확히 찾았습니다: ' + esc(ev.rules.map(r => RN()[r]).join(' / ')) : '이상 신호가 없는 안정 상태입니다. 불필요한 개입(과잉 조정)을 하지 않는 것도 중요한 판단입니다.');
  miss.forEach(r => out += fb('bad', '놓친 신호: <b>' + esc(RN()[r]) + '</b>. 한계 안이어도 패턴 규칙에 해당하면 이상으로 봅니다.'));
  extra.forEach(r => out += fb('bad', '실제로는 없는 신호입니다: ' + esc(RN()[r]) + '. 정상 변동을 이상으로 보면 과잉 대응이 됩니다.'));
  if (ev.signals.length) out += '<p class="muted">빨간 점은 신호가 확정된 군입니다(첫 신호 ' + (ev.first + 1) + '번 군).</p>' + U.chartSvg('Xbar (신호 표시)', gs.map(g => g.mean), C.cl, L.ucl, L.lcl, fl) + U.chartSvg('R (신호 표시)', gs.map(g => g.range), C.rbar, L.uclR, 0, fl);
  U.save(); return out + U.next('다음: 이상 대응');
};
})();
