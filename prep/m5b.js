'use strict';
// 미션 5 (2/2): 초기 공정능력(Ppk), PSW 작성·제출 결정, 시나리오 생성
(() => {
const P = window.PP, { esc, fb, table } = P, M = window.PPAP5, f = M.f;
const H = M.DIM[0], N = 30;
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const sdev = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const VN = { ok: 'Ppk 1.67 이상 (합격)', cond: 'Ppk 1.33~1.67 (조건부, 고객 협의)', ng: 'Ppk 1.33 미만 (불합격)' };
const S3 = {
  name: '초기 공정능력', view: (st, sc) => '<p class="muted">홀 직경(SC) 30개 연속 샘플입니다. 규격 ' + H.lo + ' ~ ' + H.hi + '. 초기 공정능력 기준(AIAG): Ppk 1.67 이상 합격, 1.33~1.67 고객 협의, 1.33 미만 불합격.</p>' +
    '<div class="doc">' + sc.p.map(x => f(x, 3)).join(' · ') + '<br><br>평균 X̄ = <b>' + f(sc.pm, 4) + '</b> · 표준편차 s = <b>' + f(sc.ps, 4) + '</b></div>' +
    '<label>Ppk = min(USL−X̄, X̄−LSL) / 3s = ' + P.num('ppk', 90, '0.01') + '</label><label>판정' + P.sel('b', [['', '선택'], ['ok', '합격'], ['cond', '조건부'], ['ng', '불합격']]) + '</label>',
  check: (st, sc) => { const a = P.ans(); if (a.ppk === undefined || a.ppk === '' || !a.b) return { html: 'Ppk와 판정을 입력하세요.' };
    const w = M.band(sc.pk), r1 = Math.abs(a.ppk - sc.pk) <= 0.03, r2 = a.b === w;
    if (!r2 && w !== 'ok' && a.b === 'ok') P.flag('ppkPass', 'Ppk 1.67 미만인 공정을 합격으로 판정');
    return { c: (r1 ? 1 : 0) + (r2 ? 1 : 0), t: 2, html: fb(r1 ? 'good' : 'bad', r1 ? 'Ppk 정확 (' + f(sc.pk, 2) + ').' : 'Ppk 정답 ' + f(sc.pk, 2) + ' (치우친 쪽 공차 폭 ÷ 3s).') + fb(r2 ? 'good' : 'bad', (r2 ? '판정 적절: ' : '판정 재검토: ') + VN[w]) }; }
};
const need = sc => sc.def.length || sc.isirNg || M.band(sc.pk) === 'ng' ? 'hold' : M.band(sc.pk) === 'cond' ? 'interim' : 'submit';
const S4 = {
  name: 'PSW 작성·제출 결정', view: (st, sc) => '<div class="doc"><b>PSW(부품 제출 보증서)</b> · 품번 HB-BRK-2301 · 도면 Rev.' + sc.rev + '<br>서류 보완 필요 ' + sc.def.length + '건 · ISIR ' + (sc.isirNg ? 'NG 있음' : '전항목 OK') + ' · Ppk ' + f(sc.pk, 2) + '</div>' +
    '<label>① 제출 사유' + P.sel('why', [['', '선택'], ['new', '신규 부품 제출'], ['eng', '엔지니어링 변경'], ['tool', '금형 이설']]) + '</label>' +
    '<label>② 제출 레벨' + P.sel('lv', [['', '선택'], ['1', 'Level 1'], ['3', 'Level 3'], ['5', 'Level 5']]) + '</label>' +
    '<label>③ PSW 선언란' + P.sel('dec', [['', '선택'], ['meets', '모든 요구사항 충족, 서명'], ['dev', '편차 사항을 기재하고 서명'], ['nosign', '서명하지 않음']]) + '</label>' +
    '<label>④ 제출 결정' + P.sel('go', [['', '선택'], ['submit', '지금 제출'], ['interim', '잠정 승인(Interim) 요청과 개선계획서 첨부 후 제출'], ['hold', '제출 보류, 결함 시정 후 재제출']]) + '</label>',
  check: (st, sc) => { const a = P.ans(); if (!a.why || !a.lv || !a.dec || !a.go) return { html: '4개 항목을 모두 선택하세요.' };
    const w = need(sc), wd = { submit: 'meets', interim: 'dev', hold: 'nosign' }[w]; let c = 0, out = '';
    [['why', 'new', '신규 부품이므로 "신규 부품 제출"입니다.'], ['lv', '3', 'RFQ가 Level 3를 요구했습니다.'], ['dec', wd, 'PSW 선언은 실제 상태와 일치해야 합니다.'], ['go', w, '']].forEach(x => { const ok = a[x[0]] === x[1]; if (ok) c++; else out += fb('bad', x[2] || '현재 상태의 올바른 결정은 "' + { submit: '지금 제출', interim: '잠정 승인 요청 제출', hold: '제출 보류' }[w] + '"입니다.'); });
    if (a.dec === 'meets' && w !== 'submit') P.flag('pswFalse', '결함이 있는데 PSW에 "모든 요구사항 충족"으로 서명함');
    if (a.go === 'submit' && w === 'hold') P.flag('pswSubmit', '결함 있는 PPAP 패키지를 제출함(반려·신뢰 하락)');
    const rej = a.go === 'submit' && w === 'hold' ? fb('bad', '고객이 서류를 검토해 <b>반려</b>합니다. 일정이 14일 이상 지연되고 신뢰가 하락합니다.') : '';
    return { c, t: 4, html: out + rej || fb('good', 'PSW와 제출 결정이 적절합니다.') }; }
};
P.reg(5, {
  title: '초도품·PPAP 제출 (ISIR·PSW)', info: sc => '도면 Rev.' + sc.rev + ' · PPAP Level 3',
  gen: seed => {
    const r = P.rng(seed * 31 + 5), rev = P.pick(r, ['C', 'D']), nd = P.pick(r, [0, 0, 0, 0, 0, 1, 1, 2]), def = [];
    while (def.length < nd) { const d = P.pick(r, M.DEF).i; if (!def.includes(d)) def.push(d); }
    const memo = {}; def.forEach(i => { memo[i] = { 9: '재질 시험일 2026-01 (도면 Rev.' + rev + ' 개정 이전)', 7: 'MSA 연구 완료, 측정기 교정 만료일 2026-03-01', 6: '관리계획서 Rev.A (도면 개정 반영 안 됨)', 11: '외부 시험실 인정 범위: 화학 성분만', 8: 'ISIR 샘플 3개' }[i]; });
    const isirNg = r() < 0.15, bad = isirNg ? P.pick(r, M.DIM).id : '';
    const v = {}; M.DIM.forEach(d => { v[d.id] = Array.from({ length: M.NS }, () => { let x = P.normal(r, d.c, d.sd); x = Math.min(d.hi === 99 ? 99 : d.hi - 0.01, Math.max(d.lo + 0.01, x)); return Number(x.toFixed(2)); });
      if (d.id === bad) v[d.id][P.int(r, 0, M.NS - 1)] = Number((d.hi === 99 ? d.lo - 0.15 : d.hi + 0.04).toFixed(2)); });
    const kind = P.pick(r, ['ok', 'ok', 'cond', 'cond', 'ng']), sdv = { ok: 0.016, cond: 0.0215, ng: 0.03 }[kind];
    const p = Array.from({ length: N }, () => Number(P.normal(r, 10.0 + P.normal(r, 0, 0.003), sdv).toFixed(3)));
    const pm = mean(p), ps = sdev(p);
    return { rev, def, memo, v, isirNg, p, pm, ps, pk: Math.min(H.hi - pm, pm - H.lo) / (3 * ps) };
  },
  steps: [M.S1, M.S2, S3, S4],
  extra: () => P.fb('', '미션 5 결과는 양산 단계에서 관리계획서·초기 공정능력의 근거가 됩니다. 반려나 거짓 서명은 심사(미션 11)에서 문제가 됩니다.')
});
})();
