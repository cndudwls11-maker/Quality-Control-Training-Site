'use strict';
// 미션 4: 측정시스템 검증(MSA) - 평균·범위법 Gage R&R (3명 x 10개 x 3회, 1σ 상수)
(() => {
const P = window.PP, { esc, fb, table } = P;
const TOL = 0.2, K1 = 0.5908, K2 = 0.5231, K3 = 0.3146, NP = 10, NR = 3;
const GAGES = [
  { id: 'VM01', name: '비전 측정기 VM-01', res: 0.001, cal: '2026-12-01', ok: true },
  { id: 'CA03', name: '디지털 캘리퍼 CA-03', res: 0.05, cal: '2026-09-15', ok: false, why: '분해능 0.05는 공차 0.2의 25%입니다. 분해능은 공차의 1/10(0.02) 이하여야 합니다.' },
  { id: 'MI07', name: '마이크로미터 MI-07', res: 0.001, cal: '2026-03-01', ok: false, why: '교정 유효기간이 지난 측정기는 사용할 수 없습니다.' }
];
const avg = a => a.reduce((s, x) => s + x, 0) / a.length;
function stats(d) {
  const rb = d.map(ap => avg(ap.map(p => Math.max(...p) - Math.min(...p)))), Rbar = avg(rb);
  const xa = d.map(ap => avg(ap.flat())), Xdiff = Math.max(...xa) - Math.min(...xa);
  const EV = Rbar * K1, AV = Math.sqrt(Math.max(0, (Xdiff * K2) ** 2 - EV * EV / (NP * NR))), GRR = Math.sqrt(EV * EV + AV * AV);
  const pm = Array.from({ length: NP }, (_, j) => avg(d.map(ap => avg(ap[j])))), PV = (Math.max(...pm) - Math.min(...pm)) * K3;
  return { Rbar, Xdiff, EV, AV, GRR, PV, pTol: 600 * GRR / TOL, ndc: Math.floor(1.41 * PV / GRR), xa, rb };
}
const verdict = p => p < 10 ? 'ok' : p <= 30 ? 'cond' : 'ng';
const f = (v, n) => Number(v).toFixed(n);
const S1 = {
  name: '측정기 선정', view: () => '<div class="msg">공정 담당: "홀 직경(Φ10.0±0.1)은 SC입니다. Gage R&R에 쓸 측정기를 정해 주세요."</div>' +
    '<p class="muted">사용 가능한 측정기를 모두 고르세요. 오늘은 2026-11-29입니다.</p>' + GAGES.map(g => P.chk('g', g.id, g.name + ' · 분해능 ' + g.res + ' · 교정만료 ' + g.cal)).join('<br>') +
    '<label>연구 설계' + P.sel('des', [['', '선택'], ['std', '작업자 3명, 부품 10개(공정 범위 대표), 3회 반복'], ['few', '작업자 1명, 부품 3개, 10회 반복']]) + '</label>',
  check: () => { const a = P.ans(), g = P.vals('g'); if (!g.length || !a.des) return { html: '측정기를 하나 이상 고르고 연구 설계를 선택하세요.' };
    let c = 0, out = ''; GAGES.forEach(x => { const ok = g.includes(x.id) === x.ok; if (ok) c++; else { out += fb('bad', '<b>' + esc(x.name) + '</b>: ' + (x.ok ? '사용 가능한 측정기입니다.' : esc(x.why))); if (!x.ok) P.flag('gage_' + x.id, x.name + '(사용 불가)을 선정함'); } });
    const dOk = a.des === 'std'; if (dOk) c++; else out += fb('bad', 'Gage R&R은 작업자 변동을 보기 위해 여러 명, 공정 범위를 대표하는 부품 10개가 필요합니다.');
    return { c, t: GAGES.length + 1, html: out || fb('good', '측정기와 연구 설계가 적절합니다.') }; }
};
const S2 = {
  name: '데이터 계산', view: (st, sc) => '<p class="muted">VM-01로 측정한 값(mm)입니다. 부품별 범위 R(3회 중 최대-최소)이 표시됩니다. 입력하세요: ① 30개 범위 R의 평균 R̄ ② 작업자 평균 중 최대-최소 X̄diff (소수 4자리까지).</p>' +
    table(['부품', ...[0, 1, 2].flatMap(a => ['A' + (a + 1) + ' 1', '2', '3', 'R'])], sc.d[0].map((_, j) => '<tr><td>' + (j + 1) + '</td>' + sc.d.map(ap => ap[j].map(v => '<td>' + f(v, 3) + '</td>').join('') + '<td><b>' + f(Math.max(...ap[j]) - Math.min(...ap[j]), 3) + '</b></td>').join('') + '</tr>')) +
    '<p>작업자 평균 X̄: ' + sc.s.xa.map((v, i) => 'A' + (i + 1) + ' ' + f(v, 4)).join(' · ') + '</p>' +
    '<label>R̄ = ' + P.num('rbar', 110, '0.0001') + '</label><label>X̄diff = ' + P.num('xdiff', 110, '0.0001') + '</label>',
  check: (st, sc) => { const a = P.ans(), s = sc.s; if (a.rbar === undefined || a.rbar === '' || a.xdiff === undefined || a.xdiff === '') return { html: '두 값을 모두 입력하세요.' };
    const r1 = Math.abs(a.rbar - s.Rbar) <= 0.0006, r2 = Math.abs(a.xdiff - s.Xdiff) <= 0.0006;
    return { c: (r1 ? 1 : 0) + (r2 ? 1 : 0), t: 2, html: fb(r1 ? 'good' : 'bad', r1 ? 'R̄ 정확 (' + f(s.Rbar, 4) + ').' : 'R̄ 정답 ' + f(s.Rbar, 4) + ' (30개 R의 평균).') + fb(r2 ? 'good' : 'bad', r2 ? 'X̄diff 정확 (' + f(s.Xdiff, 4) + ').' : 'X̄diff 정답 ' + f(s.Xdiff, 4) + ' (작업자 평균의 최대-최소).') }; }
};
const VN = { ok: '합격', cond: '조건부 합격', ng: '불합격' };
const S3 = {
  name: '합격 판정', view: (st, sc) => { const s = sc.s; return '<div class="doc">EV(반복성) = R̄ × K1(0.5908) = ' + f(s.EV, 4) + '<br>AV(재현성) = √[(X̄diff × K2(0.5231))² − EV²/(10×3)] = ' + f(s.AV, 4) + '<br>GRR = √(EV² + AV²) = ' + f(s.GRR, 4) + '<br>%GRR(공차 대비) = 6×GRR / 공차(' + TOL + ') = <b>' + f(s.pTol, 1) + '%</b> · ndc = ' + s.ndc + '</div>' +
    '<p class="muted">판정 기준: 10% 미만 합격, 10~30% 조건부(중요도·비용 고려, 고객 승인), 30% 초과 불합격.</p><label>판정' + P.sel('v', [['', '선택'], ['ok', '합격'], ['cond', '조건부 합격'], ['ng', '불합격']]) + '</label>'; },
  check: (st, sc) => { const a = P.ans(), w = verdict(sc.s.pTol); if (!a.v) return { html: '판정을 선택하세요.' }; const ok = a.v === w;
    if (!ok && w === 'ng' && a.v !== 'ng') P.flag('grrPass', '%GRR 30% 초과인 측정시스템을 승인함');
    return { c: ok ? 1 : 0, t: 1, html: fb(ok ? 'good' : 'bad', (ok ? '판정 적절. ' : '판정 재검토. ') + '%GRR ' + f(sc.s.pTol, 1) + '% → ' + VN[w] + '입니다.') }; }
};
const EXPL = { eq: '장비 점검·고정구 개선 후 재연구', op: '작업표준서 정비·교육 후 재연구', pass: '합격이므로 그대로 사용 (주기 재검증)' };
const S4 = {
  name: '대책 선택', view: () => '<p class="muted">변동의 주된 원인(EV와 AV 중 큰 쪽)을 판단하고 대책을 고르세요.</p>' +
    '<label>① 주된 원인' + P.sel('src', [['', '선택'], ['ev', '장비 반복성(EV)'], ['av', '작업자 재현성(AV)']]) + '</label>' +
    '<label>② 대책' + P.sel('act', [['', '선택'], ['eq', '장비 점검·고정구 개선, 분해능·청결 확인 후 재연구'], ['op', '측정 작업표준서 정비, 작업자 교육·인증 후 재연구'], ['pass', '그대로 사용하고 공정 개선에 집중'], ['tol', '공차를 넓혀 %GRR을 낮춤']]) + '</label>',
  check: (st, sc) => { const a = P.ans(), s = sc.s; if (!a.src || !a.act) return { html: '두 항목을 선택하세요.' };
    const src = s.EV >= s.AV ? 'ev' : 'av', ok0 = verdict(s.pTol) === 'ok', act = ok0 ? 'pass' : src === 'ev' ? 'eq' : 'op'; let c = 0, out = '';
    if (a.src === src) { c++; out += fb('good', '주된 원인 판단 적절 (EV ' + f(s.EV, 4) + ', AV ' + f(s.AV, 4) + ').'); } else out += fb('bad', '주된 원인은 ' + (src === 'ev' ? '장비 반복성' : '작업자 재현성') + '입니다 (EV ' + f(s.EV, 4) + ', AV ' + f(s.AV, 4) + ').');
    if (a.act === act) { c++; out += fb('good', '대책 적절.'); } else { out += fb('bad', (a.act === 'tol' ? '공차 변경은 고객 사양을 바꾸는 일이라 측정시스템 문제의 해법이 아닙니다. ' : '') + '권장 대책: ' + EXPL[act] + '.'); if (!ok0) P.flag('grrAct', 'Gage R&R 부적합에 맞는 대책을 세우지 않음'); }
    return { c, t: 2, html: out }; }
};
P.reg(4, {
  title: '측정시스템 검증 (Gage R&R)', info: () => '홀 직경 공차 ' + TOL + ' mm · 3명×10개×3회',
  gen: seed => {
    const r = P.rng(seed * 29 + 4), kind = P.pick(r, ['good', 'marg', 'ev', 'av']);
    const sd = { good: 0.0012, marg: 0.0045, ev: 0.012, av: 0.002 }[kind], bias = kind === 'av' ? [-0.015, 0, 0.015] : [-0.0004, 0, 0.0004];
    const parts = Array.from({ length: NP }, () => 10 + P.normal(r, 0, 0.03));
    const d = bias.map(b => parts.map(m => Array.from({ length: NR }, () => Number((m + b + P.normal(r, 0, sd)).toFixed(3)))));
    return { d, s: stats(d) };
  },
  steps: [S1, S2, S3, S4],
  extra: () => P.fb('', '이 결과는 PPAP(미션 5)의 초기 공정능력 신뢰성과 심사 단계의 MSA 증빙으로 이어집니다.')
});
})();
