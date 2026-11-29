'use strict';
// 미션 5: 초도품·PPAP 제출 (서류 점검, ISIR 치수 판정, 초기 공정능력, PSW 작성)
(() => {
const P = window.PP, { esc, fb, table } = P;
const f = (v, n) => Number(v).toFixed(n);
const EL = ['설계 기록', '승인된 기술 변경 문서', '고객 기술 승인(필요 시)', 'DFMEA', '공정 흐름도', 'PFMEA', '관리계획서', '측정시스템 분석(MSA)', '치수 측정 결과(ISIR)', '재료·성능 시험 결과', '초기 공정능력 연구', '인증 시험실 문서', '외관 승인 보고서(AAR)', '샘플 제품', '마스터 샘플', '검사 보조구', '고객 특정 요구사항 기록', '부품 제출 보증서(PSW)'];
const DEF = [
  { i: 9, why: '재질 성적서의 시험일이 현재 도면 개정(Rev) 이전입니다. 개정 후 재시험이 필요합니다.' },
  { i: 7, why: 'MSA에 쓴 측정기의 교정이 만료되었거나 %GRR이 불합격입니다. 재연구가 필요합니다.' },
  { i: 6, why: '관리계획서 개정 수준이 도면과 맞지 않습니다. 최신 도면 기준으로 개정해야 합니다.' },
  { i: 11, why: '외부 시험실이 ISO/IEC 17025 인정 범위 밖입니다. 인증 시험실 문서가 유효하지 않습니다.' },
  { i: 8, why: 'ISIR 샘플 수가 요구(6개)보다 적습니다. 6개를 측정해 다시 작성해야 합니다.' }
];
const DIM = [
  { id: 'hole', name: '홀 직경 Φ10.0±0.1', lo: 9.9, hi: 10.1, c: 10.0, sd: 0.018 },
  { id: 'fl', name: '플랜지 높이 25.0±0.3', lo: 24.7, hi: 25.3, c: 25.0, sd: 0.05 },
  { id: 'flat', name: '평탄도 ≤ 0.5', lo: 0, hi: 0.5, c: 0.22, sd: 0.05 },
  { id: 'rad', name: 'R부 반경 R3±0.5', lo: 2.5, hi: 3.5, c: 3.0, sd: 0.1 },
  { id: 'nug', name: '용접 너깃 직경 ≥ 6.4', lo: 6.4, hi: 99, c: 7.0, sd: 0.2 }
];
const NS = 6;
const dimOk = (d, vals) => vals.every(v => v >= d.lo && v <= d.hi);
const ppkOf = (m, s) => Math.min(0.1 - (m - 10), m - 10 + 0.1) / (3 * s);
const band = p => p >= 1.67 ? 'ok' : p >= 1.33 ? 'cond' : 'ng';
const S1 = {
  name: '제출 서류 점검', view: (st, sc) => '<div class="msg">고객 SQE: "PPAP Level 3로 제출해 주세요. 서류에 문제가 있으면 반려됩니다."</div>' +
    '<p class="muted">Level 3는 PSW, 제품 샘플과 모든 근거 서류를 제출합니다. 아래 서류 중 <b>보완이 필요한 것</b>을 모두 고르세요 (현재 개정: 도면 Rev.' + sc.rev + ').</p>' +
    table(['#', '요소', '현황 메모', '보완 필요'], EL.map((n, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(n) + '</td><td>' + esc(sc.memo[i] || '완료') + '</td><td>' + P.chk('need', String(i), '보완') + '</td></tr>')),
  check: (st, sc) => { const g = P.vals('need'); let c = 0, out = '';
    EL.forEach((n, i) => { const bad = sc.def.includes(i), pick = g.includes(String(i)), ok = bad === pick; if (ok) c++;
      else if (bad) { out += fb('bad', '<b>' + esc(n) + '</b>: ' + esc(DEF.find(d => d.i === i).why)); P.flag('doc' + i, 'PPAP 서류 결함 놓침: ' + n); }
      else out += fb('bad', '<b>' + esc(n) + '</b>은(는) 문제가 없는 서류입니다. 불필요한 보완은 일정을 지연시킵니다.'); });
    return { c, t: EL.length, html: out || fb('good', '서류 결함을 정확히 찾았습니다.') }; }
};
const S2 = {
  name: 'ISIR 치수 판정', view: (st, sc) => '<p class="muted">ISIR(초도품 검사 성적서)입니다. 샘플 ' + NS + '개의 측정값에서 규격을 벗어난 값이 있으면 그 특성은 NG입니다.</p>' +
    table(['특성', '규격', ...Array.from({ length: NS }, (_, i) => 'S' + (i + 1)), '판정'], DIM.map(d => '<tr><td>' + esc(d.name) + '</td><td>' + (d.hi === 99 ? '≥ ' + d.lo : d.lo + ' ~ ' + d.hi) + '</td>' + sc.v[d.id].map(x => '<td>' + f(x, 2) + '</td>').join('') + '<td>' + P.sel('j_' + d.id, [['', '선택'], ['ok', 'OK'], ['ng', 'NG']]) + '</td></tr>')),
  check: (st, sc) => { const a = P.ans(); if (DIM.some(d => !a['j_' + d.id])) return { html: '모든 특성을 판정하세요.' };
    let c = 0, out = ''; DIM.forEach(d => { const w = dimOk(d, sc.v[d.id]) ? 'ok' : 'ng', ok = a['j_' + d.id] === w; if (ok) c++;
      else { out += fb('bad', '<b>' + esc(d.name) + '</b>: ' + (w === 'ng' ? '규격을 벗어난 샘플이 있습니다. 한 개라도 이탈하면 NG입니다.' : '모든 샘플이 규격 안입니다.')); if (w === 'ng') P.flag('isir_' + d.id, 'ISIR 규격 이탈을 합격 처리: ' + d.name); } });
    return { c, t: DIM.length, html: out || fb('good', 'ISIR 판정이 모두 정확합니다.') }; }
};
window.PPAP5 = { EL, DEF, DIM, NS, S1, S2, f, dimOk, ppkOf, band };
})();
