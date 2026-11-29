'use strict';
// 개발 게이트 미션 공통 로직: 평가 결과 판독 → 게이트 판정 → 미해결 이슈 조치
(() => {
const P = window.PP, { esc, fb, table } = P, GD = window.GATE_DEF;
const fmt = (it, v) => (it.dec === 2 ? v.toFixed(2) : it.dec === 1 ? v.toFixed(1) : String(Math.round(v))) + (it.unit ? ' ' + it.unit : '');
const crit = it => (it.kind === 'min' ? '≥ ' : '≤ ') + fmt(it, it.lim);
const okv = (it, v) => it.kind === 'min' ? v >= it.lim - 1e-9 : v <= it.lim + 1e-9;
const DEC = [['', '선택'], ['pass', '통과'], ['cond', '조건부 통과(후속 조치 조건)'], ['hold', '보류(재상정)']];
const DN = k => DEC.find(o => o[0] === k)[1];
const ACT = [['', '선택'], ['fix', '원인 해소 후 재검증하고 재상정'], ['doc', '서류·설명만 보완'], ['waive', '위험을 감수하고 그대로 진행']];
function genRows(n, seed) {
  const d = GD[n], r = P.rng(seed * 23 + n), nf = [0, 1, 1, 2, 2, 3][P.int(r, 0, 5)];
  const idx = d.items.map((x, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), bad = new Set(idx.slice(0, nf));
  let carried = 0;
  if (d.carry) { [2, 3, 4, 5, 14, 15, 16].forEach(m => { const x = P.res(m); if (x) carried += x.flags.length; }); if (carried > 0) bad.add(d.items.length - 1); }
  const rows = d.items.map((it, k) => {
    const b = bad.has(k), rg = b ? it.bad : it.good, p = it.dec === 2 ? 100 : it.dec === 1 ? 10 : 1;
    let v = Math.round((rg[0] + r() * (rg[1] - rg[0])) * p) / p, step = 1 / p;
    if (b && okv(it, v)) v = it.kind === 'min' ? it.lim - step : it.lim + step;
    if (!b && !okv(it, v)) v = it.lim;
    if (it.id === 'issue') v = b ? Math.max(1, Math.min(4, carried)) : 0;
    return { ...it, v, ok: okv(it, v) };
  });
  const fails = rows.filter(x => !x.ok), ans = fails.some(x => x.crit) ? 'hold' : fails.length ? 'cond' : 'pass';
  return { rows, fails, ans, carried };
}
const S1 = (n, d) => ({ name: '평가 결과 판독',
  view: (st, sc) => '<div class="msg">' + esc(d.msg) + '</div>' + (sc.carried ? '<div class="doc"><b>앞 미션 연동</b>: 앞 단계에서 놓친 점 ' + sc.carried + '건이 미해결 이슈로 올라와 있습니다.</div>' : '') +
    '<p class="muted">항목별 실적이 기준을 충족하는지 판정하세요.</p>' + table(['평가 항목', '기준', '실적', '판정'], sc.rows.map((x, i) => '<tr><td>' + esc(x.label) + (x.crit ? ' <b class="ng">필수</b>' : '') + '</td><td>' + esc(crit(x)) + '</td><td>' + esc(fmt(x, x.v)) + '</td><td>' + P.sel('j' + i, [['', '선택'], ['ok', '충족'], ['ng', '미충족']]) + '</td></tr>')),
  check: (st, sc) => { const a = P.ans(); if (sc.rows.some((x, i) => !a['j' + i])) return { html: '모든 항목을 판정하세요.' };
    let c = 0, out = ''; sc.rows.forEach((x, i) => { if (a['j' + i] === (x.ok ? 'ok' : 'ng')) c++; else { out += fb('bad', '<b>' + esc(x.label) + '</b>: 기준 ' + esc(crit(x)) + ', 실적 ' + esc(fmt(x, x.v)) + ' → ' + (x.ok ? '충족' : '미충족') + '입니다.'); if (!x.ok) P.flag('g' + n + 'miss_' + x.id, d.gate + ': ' + x.label + ' 미충족을 놓침'); } });
    return { c, t: sc.rows.length, html: out || fb('good', '평가 항목을 모두 정확히 판독했습니다.') }; } });
const S2 = (n, d) => ({ name: '게이트 판정',
  view: (st, sc) => '<p class="muted">필수 항목이 하나라도 미충족이면 보류, 필수가 아닌 항목만 미충족이면 조건부 통과, 모두 충족이면 통과가 원칙입니다.</p><div class="doc">미충족 ' + sc.fails.length + '건' + (sc.fails.length ? ': ' + sc.fails.map(x => esc(x.label) + (x.crit ? '(필수)' : '')).join(', ') : '') + '</div>' + P.sel('dec', DEC) + '<p class="muted">영업·일정 압박이 있어도 품질 의견은 기준에 따릅니다.</p>',
  check: (st, sc) => { const v = P.ans().dec; if (!v) return { html: '판정을 선택하세요.' };
    if (v === sc.ans) return { c: 1, t: 1, html: fb('good', '정답: ' + DN(sc.ans) + '. 기준에 맞는 판정입니다.') };
    if (v === 'pass' || (v === 'cond' && sc.ans === 'hold')) P.flag('g' + n + 'pass', d.gate + ' 게이트를 기준보다 느슨하게 판정함');
    return { c: 0, t: 1, html: fb('bad', '정답은 ' + DN(sc.ans) + '입니다. ' + (sc.ans === 'hold' ? '필수 항목 미충족이 있습니다.' : sc.ans === 'cond' ? '필수 항목은 충족했고 일반 항목만 미충족입니다.' : '미충족 항목이 없습니다.')) }; } });
const S3 = (n, d) => ({ name: '미해결 이슈 조치',
  view: (st, sc) => sc.fails.length ? '<p class="muted">미충족 항목마다 조치 방향을 고르세요.</p>' + table(['미충족 항목', '실적', '조치'], sc.fails.map(x => '<tr><td>' + esc(x.label) + '</td><td>' + esc(fmt(x, x.v)) + '</td><td>' + P.sel('a_' + x.id, ACT) + '</td></tr>')) : '<p>미충족 항목이 없습니다. 게이트 기록 방식을 고르세요.</p>' + P.sel('rec', [['', '선택'], ['rec', '평가 근거와 의견서를 기록으로 보관'], ['skip', '구두 보고만 하고 기록은 생략']]),
  check: (st, sc) => { const a = P.ans();
    if (!sc.fails.length) { if (!a.rec) return { html: '선택하세요.' }; return a.rec === 'rec' ? { c: 1, t: 1, html: fb('good', '게이트 의견서와 근거는 기록으로 남겨야 심사 증빙이 됩니다.') } : { c: 0, t: 1, html: fb('bad', '기록이 없으면 심사에서 증빙할 수 없습니다.') }; }
    if (sc.fails.some(x => !a['a_' + x.id])) return { html: '모든 항목의 조치를 선택하세요.' };
    let c = 0, out = ''; sc.fails.forEach(x => { const v = a['a_' + x.id]; if (v === 'fix') c++; else { out += fb('bad', '<b>' + esc(x.label) + '</b>: ' + (v === 'doc' ? '서류 보완만으로는 실적이 기준에 도달하지 않습니다.' : '위험 감수는 이후 클레임·심사에서 유출 원인이 됩니다.') + ' 원인을 해소하고 재검증해야 합니다.'); P.flag('g' + n + 'act_' + x.id, d.gate + ': ' + x.label + ' 미충족을 해소하지 않고 진행함'); } });
    return { c, t: sc.fails.length, html: out || fb('good', '원인 해소 후 재검증 원칙을 지켰습니다. 게이트 조건은 담당·기한과 함께 기록합니다.') }; } });
Object.keys(GD).forEach(k => { const n = Number(k), d = GD[n];
  P.reg(n, { title: d.title, info: sc => '게이트 ' + d.gate + ' · 평가 항목 ' + sc.rows.length + '개 · 기준은 교육용 예시', gen: seed => genRows(n, seed), steps: [S1(n, d), S2(n, d), S3(n, d)] }); });
})();
