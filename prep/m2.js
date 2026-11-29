'use strict';
// 미션 2: PFMEA 작성 (고장모드, S·O·D, RPN, 조치 우선순위)
// 평가표는 교육용으로 단순화한 것이며 AIAG-VDA 원문표와 같지 않다.
(() => {
const P = window.PP, { esc, fb, table } = P;
const MODES = [
  { id: 'm1', proc: '블랭킹', mode: '소재 두께 규격 미달', eff: '성형 균열, 강도 부족', cause: '코일 두께 편차', sRng: [6, 8], ctrl: '수입검사 두께 측정' },
  { id: 'm2', proc: '피어싱', mode: '홀 직경 공차 이탈', eff: '힌지 핀 조립 불가, 고객 라인 정지', cause: '펀치 마모', sRng: [7, 8], ctrl: '초·중·종물 치수 검사' },
  { id: 'm3', proc: '피어싱', mode: '홀 위치 이탈', eff: '조립 위치 불량', cause: '금형 가이드 마모', sRng: [6, 7], ctrl: '초물 검사' },
  { id: 'm4', proc: '벤딩', mode: '플랜지 높이 불량', eff: '체결 간섭', cause: '스프링백 편차', sRng: [5, 6], ctrl: '하이트게이지 검사' },
  { id: 'm5', proc: '점용접', mode: '용접 너깃 부족', eff: '충돌 시 용접부 이탈(안전)', cause: '전류 저하, 전극 마모', sRng: [10, 10], ctrl: '파괴시험(치즐) 주기 검사' },
  { id: 'm6', proc: '점용접', mode: '용접 위치 이탈', eff: '강도 저하', cause: '지그 위치 틀어짐', sRng: [7, 8], ctrl: '지그 점검, 외관 검사' },
  { id: 'm7', proc: '방청 처리', mode: '방청 도막 부족', eff: '출하 후 녹 발생', cause: '약품 농도 저하', sRng: [4, 5], ctrl: '약품 농도 일일 점검' }
];
const AP = (s, o, d) => s >= 9 ? (o * d >= 10 ? 'H' : 'M') : s >= 7 ? (o * d >= 30 ? 'H' : o * d >= 12 ? 'M' : 'L') : (o * d >= 60 ? 'M' : 'L');
const APN = { H: '높음(H): 필수 조치', M: '중간(M): 조치 권장', L: '낮음(L)' };
const S1 = {
  name: '고장모드 파악', view: (st, sc) => '<div class="msg">APQP 팀장: "PFMEA를 시작합니다. 공정별로 어떤 고장이 나올지 먼저 정리해 봅시다."</div>' +
    '<p class="muted">공정, 고장모드, 영향이 맞는지 확인하세요. 마지막 행은 영향이 다른 고장모드의 것으로 바뀌어 있을 수 있습니다.</p>' +
    table(['공정', '고장모드', '고장 영향', '원인', '현재 관리', '짝 일치'], sc.rows.map((m, i) => '<tr><td>' + esc(m.proc) + '</td><td>' + esc(m.mode) + '</td><td>' + esc(sc.swap[i]) + '</td><td>' + esc(m.cause) + '</td><td>' + esc(m.ctrl) + '</td><td>' + P.sel('mt' + i, [['', '선택'], ['ok', '맞음'], ['ng', '영향이 안 맞음']]) + '</td></tr>')),
  check: (st, sc) => { const a = P.ans(); if (sc.rows.some((m, i) => !a['mt' + i])) return { html: '모든 행을 확인하세요.' };
    let c = 0, out = ''; sc.rows.forEach((m, i) => { const w = sc.swap[i] === m.eff ? 'ok' : 'ng', ok = a['mt' + i] === w; if (ok) c++; else out += fb('bad', esc(m.mode) + ': ' + (w === 'ng' ? '영향이 다른 고장모드의 것으로 바뀌어 있습니다. 원래 영향: ' + esc(m.eff) : '짝이 맞는 행입니다.')); });
    return { c, t: sc.rows.length, html: out || fb('good', '고장모드와 영향의 연결을 정확히 확인했습니다.') }; }
};
const S2 = {
  name: 'S·O·D 평가', view: (st, sc) => '<p class="muted">심각도(S)를 1~10으로 입력하세요. O·D는 다음 단계에서 팀 합의값이 주어집니다. RPN = S×O×D.</p>' +
    table(['고장모드', '영향', 'S(내 평가)'], sc.rows.map((m, i) => '<tr><td>' + esc(m.mode) + '</td><td>' + esc(m.eff) + '</td><td>' + P.num('s' + i, 60, 1) + '</td></tr>')) +
    '<div class="doc">참고 기준 — S: 10 안전·법규, 7~8 고객 라인 정지·주요 기능 상실, 4~6 성능 저하, 1~3 경미.</div>',
  check: (st, sc) => { const a = P.ans(); if (sc.rows.some((m, i) => !(a['s' + i] >= 1 && a['s' + i] <= 10))) return { html: '심각도를 모두 1~10 사이로 입력하세요.' };
    let c = 0, out = ''; sc.rows.forEach((m, i) => { const ok = Math.abs(a['s' + i] - m.s) <= 1; if (ok) c++; else { out += fb('bad', '<b>' + esc(m.mode) + '</b> 심각도는 ' + m.s + ' 전후입니다. ' + (m.s >= 9 ? '안전·법규 영향은 10이며 낮출 수 없습니다.' : '영향(' + esc(m.eff) + ')의 결과로 판단하세요.')); if (m.s >= 9) P.flag('sLow', '안전 관련 고장의 심각도를 낮게 평가함'); } });
    return { c, t: sc.rows.length, html: out || fb('good', '심각도 평가가 적절합니다.') }; }
};
const S3 = {
  name: '조치 우선순위', view: (st, sc) => '<p class="muted">팀이 합의한 S·O·D입니다. 조치 우선순위(AP)를 판단하세요. S≥9는 O·D가 낮아도 조치 대상입니다. RPN이 낮아도 심각도가 높은 항목을 놓치면 안 됩니다.</p>' +
    table(['고장모드', 'S', 'O', 'D', 'RPN', '조치 우선순위'], sc.rows.map((m, i) => '<tr><td>' + esc(m.mode) + '</td><td>' + m.s + '</td><td>' + m.o + '</td><td>' + m.d + '</td><td>' + m.rpn + '</td><td>' + P.sel('ap' + i, [['', '선택'], ['H', '높음(H)'], ['M', '중간(M)'], ['L', '낮음(L)']]) + '</td></tr>')) +
    '<div class="doc">교육용 AP 규칙 — S≥9: O×D≥10이면 H, 아니면 M / S 7~8: O×D≥30 H, ≥12 M, 그 외 L / S≤6: O×D≥60 M, 그 외 L</div>',
  check: (st, sc) => { const a = P.ans(); if (sc.rows.some((m, i) => !a['ap' + i])) return { html: '모든 행의 AP를 선택하세요.' };
    let c = 0, out = ''; sc.rows.forEach((m, i) => { const ok = a['ap' + i] === m.ap; if (ok) c++; else { out += fb('bad', '<b>' + esc(m.mode) + '</b>: ' + APN[m.ap] + ' (S' + m.s + ', O×D=' + m.o * m.d + ')'); if (m.ap === 'H' && a['ap' + i] !== 'H') P.flag('apMiss', '조치가 필요한 고장모드(' + m.mode + ')를 낮은 우선순위로 분류함'); } });
    return { c, t: sc.rows.length, html: out || fb('good', '조치 우선순위를 모두 정확히 판정했습니다.') }; }
};
const ACT = [['', '선택'], ['prev', '예방: 원인 제거 (금형 수명 관리, 전류 모니터링 등)'], ['det', '검출: 검사 주기 단축'], ['train', '작업자 교육만 실시'], ['none', '현행 유지']];
const S4 = {
  name: '권고 조치 선택', view: (st, sc) => { const hs = sc.rows.filter(m => m.ap === 'H');
    return '<p class="muted">AP가 H인 항목마다 가장 적절한 조치를 고르세요.</p>' + (hs.length ? table(['고장모드', '원인', '권고 조치'], hs.map(m => '<tr><td>' + esc(m.mode) + '</td><td>' + esc(m.cause) + '</td><td>' + P.sel('ac_' + m.id, ACT) + '</td></tr>')) : '<p>이번 시나리오에는 H 항목이 없습니다. 제출하세요.</p>'); },
  check: (st, sc) => { const a = P.ans(), hs = sc.rows.filter(m => m.ap === 'H'); if (hs.some(m => !a['ac_' + m.id])) return { html: '모든 항목의 조치를 선택하세요.' };
    if (!hs.length) return { c: 1, t: 1, html: fb('good', 'H 항목이 없습니다. 다만 S가 높은 항목은 계속 모니터링합니다.') };
    let c = 0, out = ''; hs.forEach(m => { const v = a['ac_' + m.id], ok = v === 'prev'; if (ok) c++; else { out += fb('bad', '<b>' + esc(m.mode) + '</b>: ' + (v === 'det' ? '검출 강화는 보조 수단이며, 발생도를 낮추는 예방 조치가 우선입니다.' : '교육이나 현행 유지만으로는 재발을 막지 못합니다. 원인을 제거하는 예방 조치가 우선입니다.')); P.flag('act_' + m.id, m.mode + '에 예방 조치를 세우지 않음'); } });
    return { c, t: hs.length, html: out || fb('good', '예방 우선 원칙을 지켰습니다. 조치 후에는 O·D를 재평가합니다.') }; }
};
P.reg(2, {
  title: 'PFMEA 작성', info: sc => sc.rows.length + '개 고장모드 · 평가 기준은 교육용 예시',
  gen: seed => {
    const r = P.rng(seed * 17 + 2), n = P.int(r, 5, 6), ord = MODES.map((m, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => MODES[x[1]]).slice(0, n);
    if (!ord.some(m => m.id === 'm5')) ord[ord.length - 1] = MODES[4];
    const rows = ord.map(m => { const s = P.int(r, m.sRng[0], m.sRng[1]), o = P.int(r, 2, 7), d = P.int(r, 2, 8); return { ...m, s, o, d, rpn: s * o * d, ap: AP(s, o, d) }; });
    const swap = rows.map(m => m.eff); swap[n - 1] = rows[0].eff;
    return { rows, swap };
  },
  steps: [S1, S2, S3, S4]
});
})();
