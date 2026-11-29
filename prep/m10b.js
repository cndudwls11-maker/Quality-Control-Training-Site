'use strict';
// 미션 10 (2/3): 8D 앞 단계 (초기 대응, Fishbone, 5WHY)
(() => {
const P = window.PP, { esc, fb, table } = P;
const SC = [['cust', '고객사 재고 선별 지원'], ['transit', '수송 중 재고 회수'], ['ours', '사내 완제품 재고 선별'], ['wip', '공정 재공품 선별'], ['since', '마지막 양품 확인 이후 생산 LOT 추적·격리'], ['swap', '불량 신고된 개수만 양품으로 교환하고 종결'], ['ship', '재고가 있으니 선별 없이 출하 계속']];
const SCOK = ['cust', 'transit', 'ours', 'wip', 'since'];
const NM = { man: 'Man', machine: 'Machine', material: 'Material', method: 'Method' };
const why = (key, name) => ({
  name, view: (st, sc) => '<p class="muted">' + (key === 'occ' ? '<b>발생 원인</b>: 왜 불량이 만들어졌는가' : '<b>유출 원인</b>: 왜 불량이 검출되지 않고 고객에게 갔는가') + '. 각 질문에 가장 근본에 가까운 답을 고르세요.</p>' +
    sc[key].map((w, i) => '<label>' + (i + 1) + 'WHY. ' + esc(w.q) + P.sel(key + i, [['', '선택'], ...w.opts.map(o => [o, o])]) + '</label>').join(''),
  check: (st, sc) => { const a = P.ans(); if (sc[key].some((w, i) => !a[key + i])) return { html: '모든 질문에 답하세요.' }; let k = 0, out = '';
    sc[key].forEach((w, i) => { if (a[key + i] === w.ans) k++; else out += fb('bad', (i + 1) + 'WHY 정답: ' + esc(w.ans)); });
    if (k < 3) P.flag(key + 'Cause', (key === 'occ' ? '발생' : '유출') + ' 원인 분석이 근본 원인에 이르지 못함');
    return { c: k, t: 3, html: out || fb('good', (key === 'occ' ? '발생' : '유출') + ' 원인을 시스템 원인까지 파고들었습니다.') }; }
});
const S1 = { name: 'D1~D3 초기 대응', view: (st, sc) => '<div class="msg">ABC모터스 SQE: "' + esc(sc.ty.sym) + '. 24시간 내 초기 회신과 봉쇄 계획을 보내 주세요."</div>' +
  (sc.leakLot ? '<p class="muted">참고: 이 불량은 LOT ' + esc(sc.leakLot) + ' 계열과 관련될 수 있습니다.</p>' : '') +
  '<label>① 초기 회신 기한' + P.sel('tm', [['', '선택'], ['24h', '24시간 이내'], ['3d', '3일 이내'], ['1w', '원인 분석이 끝난 뒤 1주일 이내']]) + '</label><p><b>② 봉쇄 조치 (맞는 것을 모두 선택)</b></p>' + SC.map(s => P.chk('sc', s[0], s[1])).join('<br>'),
  check: (st, sc) => { const a = P.ans(), g = P.vals('sc'); if (!a.tm) return { html: '초기 회신 기한을 선택하세요.' }; let k = 0, out = '';
    if (a.tm === '24h') k++; else { out += fb('bad', '초기 회신은 통상 24시간 이내입니다.'); P.flag('d1tm', '초기 회신을 24시간 내에 하지 않음'); }
    SC.forEach(s => { const need = SCOK.includes(s[0]); if (need === g.includes(s[0])) k++; else { out += fb('bad', esc(s[1]) + (need ? ': 봉쇄에 포함해야 합니다.' : ': 잘못된 대응입니다. 유출 범위를 모르는 상태에서 일부만 교환하면 재유출됩니다.')); P.flag('d3_' + s[0], need ? '봉쇄 범위 누락: ' + s[1] : '잘못된 봉쇄 대응 선택'); } });
    return { c: k, t: 1 + SC.length, html: out || fb('good', '24시간 회신과 봉쇄 범위가 적절합니다.') }; } };
const S2 = { name: 'D4 원인 후보 (Fishbone)', view: (st, sc) => '<p class="muted">Fishbone으로 도출한 원인 후보입니다. 불량과 관련된 후보와 관련 없는 후보를 구분하세요 (4M 분류 표시).</p>' +
  table(['원인 후보', '4M', '판단'], sc.cand.map((c, i) => '<tr><td>' + esc(c[0]) + '</td><td>' + NM[c[1]] + '</td><td>' + P.sel('c' + i, [['', '선택'], ['y', '관련 있음'], ['n', '관련 없음']]) + '</td></tr>')),
  check: (st, sc) => { const a = P.ans(); if (sc.cand.some((c, i) => !a['c' + i])) return { html: '모든 후보를 판단하세요.' }; let k = 0, out = '';
    sc.cand.forEach((c, i) => { if (a['c' + i] === (c[2] ? 'y' : 'n')) k++; else { out += fb('bad', esc(c[0]) + ': ' + (c[2] ? '이번 불량과 관련된 원인입니다 (발생 또는 유출).' : '이번 불량과 관련 없습니다. 근거 없는 추정은 대책 낭비입니다.')); if (c[2]) P.flag('cand' + i, '관련 원인 후보를 제외함: ' + c[0]); } });
    return { c: k, t: sc.cand.length, html: out || fb('good', '원인 후보를 정확히 분류했습니다.') }; } };
window.M10.S = [S1, S2, why('occ', 'D4 5WHY 발생 원인'), why('esc', 'D4 5WHY 유출 원인')];
})();
