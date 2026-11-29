'use strict';
// 미션 14: DFMEA 작성 (설계 고장모드 분류, 심각도, 조치 우선순위, 설계 조치)
// 평가 기준은 교육용으로 단순화한 것이며 AIAG-VDA 원문표와 같지 않다.
(() => {
const P = window.PP, { esc, fb, table } = P;
const DM = [
  { id: 'd1', fn: '충돌 하중 지지', mode: '보강 리브 부족으로 하중 시 변형', eff: '도어 처짐, 안전 성능 저하', cat: 'D', sRng: [8, 9], act: '보강 리브 추가·판 두께 상향' },
  { id: 'd2', fn: '재질 강도 확보', mode: '소재 강도 사양 미달 선정(SAPH400)', eff: '피로 파손', cat: 'D', sRng: [8, 9], act: '소재를 SAPH440으로 변경' },
  { id: 'd3', fn: '힌지 핀 체결', mode: '체결 홀 공차 설정이 너무 좁음', eff: '조립 간섭, 라인 정지', cat: 'D', sRng: [6, 7], act: '공차 재설정·스택업 해석' },
  { id: 'd4', fn: '내식성 확보', mode: '방청 사양이 사용 환경에 부족', eff: '조기 부식', cat: 'D', sRng: [5, 6], act: '도금·방청 사양 상향' },
  { id: 'd5', fn: '용접부 강도', mode: '용접 너깃 전류 저하', eff: '용접부 이탈', cat: 'P', sRng: [10, 10], act: '' },
  { id: 'd6', fn: '홀 위치 정밀도', mode: '금형 마모로 홀 변형', eff: '조립 위치 불량', cat: 'P', sRng: [6, 7], act: '' },
  { id: 'd7', fn: '외관 품질', mode: '버(Burr) 발생', eff: '작업자 상해, 외관 불량', cat: 'P', sRng: [4, 5], act: '' }
];
const AP = (s, o, d) => s >= 9 ? (o * d >= 10 ? 'H' : 'M') : s >= 7 ? (o * d >= 30 ? 'H' : o * d >= 12 ? 'M' : 'L') : (o * d >= 60 ? 'M' : 'L');
const APN = { H: '높음(H)', M: '중간(M)', L: '낮음(L)' };
P.reg(14, {
  title: 'DFMEA 작성', info: sc => sc.rows.length + '개 고장모드 · 설계(DFMEA)와 공정(PFMEA) 구분 · 교육용 기준',
  gen: seed => {
    const r = P.rng(seed * 19 + 14), ord = DM.map((m, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => DM[x[1]]);
    let rows = ord.slice(0, 6); if (!rows.some(m => m.cat === 'D')) rows[0] = DM[0]; if (rows.filter(m => m.cat === 'D').length < 3) rows = DM.filter(m => m.cat === 'D').slice(0, 3).concat(rows.filter(m => m.cat === 'P').slice(0, 3));
    rows = rows.map(m => { const s = P.int(r, m.sRng[0], m.sRng[1]), o = P.int(r, 2, 7), d = P.int(r, 2, 8); return { ...m, s, o, d, ap: AP(s, o, d) }; });
    return { rows, ds: rows.filter(m => m.cat === 'D') };
  },
  steps: [
    { name: '설계·공정 구분', view: (st, sc) => '<div class="msg">설계팀장: "DFMEA는 설계 자체의 약점을 찾고, 공정 원인은 PFMEA로 넘깁니다. 각 고장모드가 어디서 다룰 항목인지 구분해 주세요."</div>' +
      table(['기능', '고장모드', '영향', '다룰 문서'], sc.rows.map((m, i) => '<tr><td>' + esc(m.fn) + '</td><td>' + esc(m.mode) + '</td><td>' + esc(m.eff) + '</td><td>' + P.sel('c' + i, [['', '선택'], ['D', 'DFMEA(설계 원인)'], ['P', 'PFMEA(공정 원인)']]) + '</td></tr>')),
      check: (st, sc) => { const a = P.ans(); if (sc.rows.some((m, i) => !a['c' + i])) return { html: '모든 행을 선택하세요.' };
        let c = 0, out = ''; sc.rows.forEach((m, i) => { if (a['c' + i] === m.cat) c++; else { out += fb('bad', '<b>' + esc(m.mode) + '</b>: ' + (m.cat === 'D' ? '설계 사양·공차·재질 선정의 문제이므로 DFMEA 대상입니다.' : '제조 공정 변동이 원인이므로 PFMEA 대상입니다.')); P.flag('cls' + m.id, m.mode + '의 설계/공정 원인을 혼동함'); } });
        return { c, t: sc.rows.length, html: out || fb('good', '설계와 공정 원인을 정확히 구분했습니다.') }; } },
    { name: '심각도 평가', view: (st, sc) => '<p class="muted">영향의 심각도(S)를 1~10으로 입력하세요. (안전·법규 10, 고객 라인 정지·주요 기능 상실 7~9, 성능 저하 4~6)</p>' +
      table(['기능', '고장모드', '영향', 'S(내 평가)'], sc.rows.map((m, i) => '<tr><td>' + esc(m.fn) + '</td><td>' + esc(m.mode) + '</td><td>' + esc(m.eff) + '</td><td>' + P.num('s' + i, 60, 1) + '</td></tr>')),
      check: (st, sc) => { const a = P.ans(); if (sc.rows.some((m, i) => !(a['s' + i] >= 1 && a['s' + i] <= 10))) return { html: '심각도를 모두 1~10 사이로 입력하세요.' };
        let c = 0, out = ''; sc.rows.forEach((m, i) => { if (Math.abs(a['s' + i] - m.s) <= 1) c++; else { out += fb('bad', '<b>' + esc(m.mode) + '</b> 심각도는 ' + m.s + ' 전후입니다. 영향: ' + esc(m.eff)); if (m.s >= 9) P.flag('dsLow', '안전 관련 설계 고장의 심각도를 낮게 평가함'); } });
        return { c, t: sc.rows.length, html: out || fb('good', '심각도 평가가 적절합니다.') }; } },
    { name: '조치 우선순위', view: (st, sc) => '<p class="muted">팀이 합의한 S·O·D입니다. 조치 우선순위(AP)를 판정하세요. S≥9: O×D≥10 H / S 7~8: O×D≥30 H, ≥12 M / S≤6: O×D≥60 M, 그 외 L (교육용)</p>' +
      table(['고장모드', 'S', 'O', 'D', 'AP'], sc.rows.map((m, i) => '<tr><td>' + esc(m.mode) + '</td><td>' + m.s + '</td><td>' + m.o + '</td><td>' + m.d + '</td><td>' + P.sel('ap' + i, [['', '선택'], ['H', '높음(H)'], ['M', '중간(M)'], ['L', '낮음(L)']]) + '</td></tr>')),
      check: (st, sc) => { const a = P.ans(); if (sc.rows.some((m, i) => !a['ap' + i])) return { html: '모든 행의 AP를 선택하세요.' };
        let c = 0, out = ''; sc.rows.forEach((m, i) => { if (a['ap' + i] === m.ap) c++; else { out += fb('bad', '<b>' + esc(m.mode) + '</b>: ' + APN[m.ap] + ' (S' + m.s + ', O×D=' + m.o * m.d + ')'); if (m.ap === 'H') P.flag('dapMiss', '조치 필요한 설계 고장(' + m.mode + ')을 낮게 분류함'); } });
        return { c, t: sc.rows.length, html: out || fb('good', 'AP를 모두 정확히 판정했습니다.') }; } },
    { name: '설계 조치·PFMEA 전개', view: (st, sc) => '<p class="muted">설계 원인 항목마다 가장 적절한 조치를 고르세요. 설계 변경(예방)이 시험 추가(검출)보다 우선입니다. 공정 원인 항목은 PFMEA로 넘길 특성인지 체크하세요.</p>' +
      table(['설계 고장모드', 'AP', '조치'], sc.ds.map(m => '<tr><td>' + esc(m.mode) + '</td><td>' + m.ap + '</td><td>' + P.sel('a_' + m.id, [['', '선택'], ['des', '설계 변경: ' + m.act], ['test', '시험 항목만 추가'], ['none', '현행 유지']]) + '</td></tr>')) +
      '<h3>PFMEA로 전개할 항목 (공정 원인)</h3>' + sc.rows.filter(m => m.cat === 'P').map(m => '<div>' + P.chk('pf', m.id, m.mode) + '</div>').join(''),
      check: (st, sc) => { const a = P.ans(); if (sc.ds.some(m => !a['a_' + m.id])) return { html: '설계 항목의 조치를 모두 선택하세요.' };
        const ps = sc.rows.filter(m => m.cat === 'P'), got = P.vals('pf'); let c = 0, out = '', t = sc.ds.length + ps.length;
        sc.ds.forEach(m => { if (a['a_' + m.id] === 'des') c++; else { out += fb('bad', '<b>' + esc(m.mode) + '</b>: 시험만 추가하거나 유지하면 설계 약점이 남습니다. ' + esc(m.act) + '가 우선입니다.'); P.flag('dact_' + m.id, m.mode + '에 설계 변경 조치를 세우지 않음'); } });
        ps.forEach(m => { if (got.includes(m.id)) c++; else { out += fb('bad', '<b>' + esc(m.mode) + '</b>: 공정 원인이므로 PFMEA(미션 2)로 전개해야 합니다.'); P.flag('pfx_' + m.id, m.mode + '을 PFMEA로 전개하지 않음'); } });
        return { c, t, html: out || fb('good', '설계 조치와 PFMEA 전개를 모두 맞혔습니다. DFMEA의 특별특성은 PFMEA와 관리계획서로 이어집니다.') }; } }
  ]
});
})();
