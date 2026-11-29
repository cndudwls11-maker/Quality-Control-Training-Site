'use strict';
// 미션 1: 신규 프로젝트 착수 (RFQ 검토, 특별특성 지정, APQP 일정)
(() => {
const P = window.PP, { esc, fb, table } = P;
const CAP = 150000; // 연간 설비 능력(개)
const POOL = [
  { id: 'hole', name: '홀 직경 Φ10.0±0.1', note: '힌지 핀 결합부' },
  { id: 'flange', name: '플랜지 높이 25.0±0.3', note: '' },
  { id: 'flat', name: '평탄도 ≤ 0.5', note: '' },
  { id: 'tens', name: '소재 인장강도 440~560 MPa', note: '성형·강성 관련' },
  { id: 'radius', name: 'R부 반경 R3±0.5', note: '' },
  { id: 'burr', name: '버(Burr) 높이 ≤ 0.2', note: '작업자 안전 관련 외관' },
  { id: 'plate', name: '방청 도막 두께 5~12㎛', note: '' }
];
const CLS = [['', '선택'], ['CC', 'CC 안전·법규 특성'], ['SC', 'SC 중요(고객 지정) 특성'], ['N', '일반 특성']];
const DELIV = [
  ['고객 요구사항(VOC) 검토', 1], ['도면·사양 검토와 DFMEA', 2], ['PFMEA와 양산 전 관리계획서', 3],
  ['시험생산(Run@Rate)과 초기공정능력 연구', 4], ['MSA(Gage R&R)와 PPAP 제출', 4], ['양산 피드백 평가와 시정조치', 5]
];
const PH = [['', '선택'], ['1', '1단계 계획·정의'], ['2', '2단계 제품 설계·개발'], ['3', '3단계 공정 설계·개발'], ['4', '4단계 제품·공정 유효성 확인'], ['5', '5단계 피드백·시정조치']];
const fmt = d => d.toISOString().slice(0, 10);
const add = (d, n) => new Date(d.getTime() + n * 86400000);
P.reg(1, {
  title: '신규 프로젝트 착수', info: sc => 'RFQ ' + sc.rfq + ' · SOP ' + sc.sop,
  gen: seed => {
    const r = P.rng(seed * 13 + 1), sop = new Date(Date.UTC(2027, P.int(r, 2, 8), P.int(r, 1, 28)));
    const vol = P.int(r, 8, 22) * 10000, pool = POOL.filter(c => c.id !== 'burr');
    const sc2 = new Set(); while (sc2.size < 2) sc2.add(P.pick(r, pool).id);
    const chars = POOL.map(c => ({ ...c, cls: c.id === 'burr' ? 'CC' : sc2.has(c.id) ? 'SC' : 'N' }));
    chars.push({ id: 'weld', name: '점용접 너깃 직경 ≥ 6.4', note: '도면 주기 5: 충돌 시 힌지 이탈 방지(안전 관련)', cls: 'CC' });
    const ord = chars.map((c, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => chars[x[1]]);
    return { rfq: fmt(add(sop, -P.int(r, 200, 240))), sop: fmt(sop), vol, revRfq: 'C', revDwg: r() < 0.5 ? 'C' : 'D', chars: ord, dl: P.int(r, 20, 45) };
  },
  steps: [
    { name: 'RFQ 요건 확인', view: (st, sc) => '<div class="msg">영업팀: "ABC모터스 RFQ 접수했습니다. 가능 여부 검토해 주세요."</div>' +
      '<div class="doc"><b>RFQ ' + sc.rfq + '</b> · 품번 HB-BRK-2301<br>연간 소요량 ' + sc.vol.toLocaleString() + '개 · SOP ' + sc.sop + '<br>RFQ 기재 도면 개정 Rev.' + sc.revRfq + ' / 첨부 도면 표제란 Rev.' + sc.revDwg + '<br>PPAP 제출: Level 3 (전체 서류 + 샘플), SOP 전 ' + sc.dl + '일 이전 승인 요구</div>' +
      '<p class="muted">우리 라인(PRESS-03→WELD-02) 연간 능력: ' + CAP.toLocaleString() + '개</p>' +
      '<label>① 도면 개정이 일치합니까?' + P.sel('rev', [['', '선택'], ['ok', '일치'], ['ng', '불일치, 고객 확인 필요']]) + '</label>' +
      '<label>② 연간 물량을 소화할 수 있습니까?' + P.sel('cap', [['', '선택'], ['ok', '가능'], ['ng', '능력 부족, 증설 또는 협의 필요']]) + '</label>' +
      '<label>③ PPAP 제출 레벨은?' + P.sel('lv', [['', '선택'], ['1', 'Level 1'], ['3', 'Level 3'], ['5', 'Level 5']]) + '</label>',
      check: (st, sc) => { const a = P.ans(); if (!a.rev || !a.cap || !a.lv) return { html: '3개 항목을 모두 선택하세요.' };
        const w = { rev: sc.revRfq === sc.revDwg ? 'ok' : 'ng', cap: sc.vol <= CAP ? 'ok' : 'ng', lv: '3' }, M = { rev: '도면 개정 불일치는 잘못된 도면으로 개발하는 사고로 이어집니다. 접수 즉시 고객에 확인합니다.', cap: '연간 물량이 설비 능력을 넘으면 증설·외주·납기 협의가 필요합니다.', lv: 'RFQ에 Level 3로 명시되어 있습니다.' };
        let c = 0, out = ''; Object.keys(w).forEach(k => { const ok = a[k] === w[k]; if (ok) c++; else P.flag('rfq' + k, 'RFQ 검토에서 ' + k + ' 항목을 놓침'); out += fb(ok ? 'good' : 'bad', (ok ? '적절. ' : '재확인. ') + M[k]); });
        return { c, t: 3, html: out }; } },
    { name: '특별특성 지정', view: (st, sc) => '<p class="muted">도면에서 뽑은 특성입니다. 안전·법규(CC), 중요(SC), 일반으로 분류하세요. 도면 기호가 없어도 주기에 안전 관련 언급이 있으면 CC입니다.</p>' +
      table(['특성', '도면 표기', '분류'], sc.chars.map(c => '<tr><td>' + esc(c.name) + '</td><td>' + (c.cls === 'SC' ? '◇ SC 기호' : c.cls === 'CC' && c.id !== 'weld' ? '▽ CC 기호, ' : '') + esc(c.note) + '</td><td>' + P.sel('c_' + c.id, CLS) + '</td></tr>')),
      check: (st, sc) => { const a = P.ans(); if (sc.chars.some(c => !a['c_' + c.id])) return { html: '모든 특성을 분류하세요.' };
        let c = 0, out = ''; sc.chars.forEach(x => { const v = a['c_' + x.id], ok = v === x.cls; if (ok) c++; else { out += fb('bad', '<b>' + esc(x.name) + '</b>은 ' + x.cls + '입니다. ' + (x.cls === 'CC' ? '안전 관련 특성을 놓치면 가장 큰 사고로 이어집니다.' : x.cls === 'SC' ? 'SC는 공정능력(Cpk) 관리 대상입니다.' : '불필요한 특별특성 지정은 검사 낭비입니다.')); if (x.cls === 'CC') P.flag('cc_' + x.id, 'CC 특성(' + x.name + ')을 놓침'); else if (x.cls === 'SC' && v === 'N') P.flag('sc_' + x.id, 'SC 특성(' + x.name + ')을 일반으로 분류함'); } });
        return { c, t: sc.chars.length, html: out || fb('good', '특별특성을 모두 정확히 지정했습니다.') }; } },
    { name: 'APQP 일정', view: (st, sc) => {
      const sop = new Date(sc.sop + 'T00:00:00Z'), cand = [-sc.dl - 14, -sc.dl, -sc.dl + 10, -sc.dl - 45].map(n => fmt(add(sop, n))).sort();
      return '<div class="doc">SOP ' + sc.sop + ' · 고객 요구: SOP ' + sc.dl + '일 전 승인, 승인 검토에 14일 소요</div>' +
      '<h3>산출물이 속한 APQP 단계</h3>' + table(['산출물', '단계'], DELIV.map((d, i) => '<tr><td>' + esc(d[0]) + '</td><td>' + P.sel('d' + i, PH) + '</td></tr>')) +
      '<label>PPAP 제출 마감일' + P.sel('due', [['', '선택'], ...cand.map(x => [x, x])]) + '</label>'; },
      check: (st, sc) => { const a = P.ans(); if (DELIV.some((d, i) => !a['d' + i]) || !a.due) return { html: '모든 항목을 선택하세요.' };
        let c = 0, out = ''; DELIV.forEach((d, i) => { if (a['d' + i] === String(d[1])) c++; else out += fb('bad', esc(d[0]) + ': ' + d[1] + '단계입니다.'); });
        const want = fmt(add(new Date(sc.sop + 'T00:00:00Z'), -sc.dl - 14)), ok = a.due === want; if (ok) c++; else P.flag('due', 'PPAP 제출일을 승인 검토 기간 없이 잡음');
        out += fb(ok ? 'good' : 'bad', ok ? '마감일 적절(' + want + ').' : '승인 기한(SOP-' + sc.dl + '일)에서 검토 14일을 더 빼야 합니다. 정답 ' + want + '.');
        return { c, t: DELIV.length + 1, html: out }; } }
  ]
});
})();
