'use strict';
// 미션 11 (2/2): 심사 대응 단계
(() => {
const P = window.PP, { esc, fb, table } = P, { Q, EV, REQ, MAJ, DEF, SEV, shuf } = window.M11;
const pastFlags = () => { const out = []; [1, 2, 3, 4, 5, 9, 10, 13, 14, 15, 16, 17, 18].forEach(n => { const m = P.all.m[n]; if (m && m.flags) Object.keys(m.flags).forEach(k => out.push([k, m.flags[k], n])); }); return out; };
P.reg(11, {
  title: '심사 대응 (품질 5스타·BIQS·SQ·IATF 예시)', info: sc => '심사원 질문 ' + sc.q.length + '개 · 증빙 ' + sc.rq.length + '건 · 지적 ' + sc.fd.length + '건',
  gen: seed => {
    const r = P.rng(seed * 43 + 11), pf = shuf(r, pastFlags()).slice(0, 3), fd = pf.map(x => ({ txt: x[1] + ' (미션 ' + x[2] + ')', sev: MAJ.some(m => x[0].startsWith(m)) ? 'major' : 'minor', real: true }));
    shuf(r, DEF).forEach(d => { if (fd.length < 3) fd.push({ txt: d[0], sev: d[1], real: false }); });
    return { q: shuf(r, Q).slice(0, 4).map(x => ({ q: x[0], ans: x[1], opts: shuf(r, x.slice(1)) })), rq: shuf(r, REQ).slice(0, 4), fd, linked: pf.length };
  },
  steps: [
    { name: '심사원 질문', view: (st, sc) => '<div class="msg">심사원: "현장을 둘러보기 전에 몇 가지 여쭙겠습니다."</div><p class="muted">고객사 심사(품질 5스타, BIQS, SQ 등)는 제도마다 평가표가 다릅니다. 여기서는 공통적으로 묻는 내용을 예시로 다룹니다.</p>' +
      sc.q.map((x, i) => '<label>Q' + (i + 1) + '. ' + esc(x.q) + P.sel('q' + i, [['', '선택'], ...x.opts.map(o => [o, o])]) + '</label>').join(''),
      check: (st, sc) => { const a = P.ans(); if (sc.q.some((x, i) => !a['q' + i])) return { html: '모든 질문에 답하세요.' }; let k = 0, out = '';
        sc.q.forEach((x, i) => { if (a['q' + i] === x.ans) k++; else { out += fb('bad', 'Q' + (i + 1) + ' 모범 답변: ' + esc(x.ans)); P.flag('aq' + i, '심사 질문에 절차·증빙 기반으로 답하지 못함: ' + x.q); } });
        return { c: k, t: sc.q.length, html: out || fb('good', '모든 답변이 절차와 증빙에 기반합니다.') }; } },
    { name: '증빙 제시', view: (st, sc) => '<p class="muted">심사원이 요청한 기록에 맞는 문서를 고르세요. 엉뚱한 문서를 내면 신뢰가 떨어지고 질문이 늘어납니다.</p>' +
      sc.rq.map((x, i) => '<label>"' + esc(x[0]) + '"' + P.sel('e' + i, [['', '선택'], ...EV]) + '</label>').join(''),
      check: (st, sc) => { const a = P.ans(); if (sc.rq.some((x, i) => !a['e' + i])) return { html: '모든 요청에 답하세요.' }; let k = 0, out = '';
        sc.rq.forEach((x, i) => { if (a['e' + i] === x[1]) k++; else out += fb('bad', '"' + esc(x[0]) + '" → ' + esc(EV.find(e => e[0] === x[1])[1]) + '를 제시해야 합니다.'); });
        return { c: k, t: sc.rq.length, html: out || fb('good', '요청한 증빙을 정확히 제시했습니다.') }; } },
    { name: '지적사항 분류', view: (st, sc) => '<div class="msg">심사원: "아래 사항이 확인되었습니다. 등급을 어떻게 보시나요?"</div>' + (sc.linked ? '<p class="muted">앞 미션에서 놓친 점이 지적사항으로 나타났습니다.</p>' : '') +
      table(['지적 내용', '등급'], sc.fd.map((x, i) => '<tr><td>' + esc(x.txt) + '</td><td>' + P.sel('s' + i, SEV) + '</td></tr>')),
      check: (st, sc) => { const a = P.ans(); if (sc.fd.some((x, i) => !a['s' + i])) return { html: '모든 지적사항의 등급을 선택하세요.' }; let k = 0, out = '';
        sc.fd.forEach((x, i) => { if (a['s' + i] === x.sev) k++; else out += fb('bad', esc(x.txt) + ': ' + (x.sev === 'major' ? '안전·고객 요구 또는 시스템 전체에 영향을 주므로 Major로 봅니다.' : '단발성이고 영향이 제한적이므로 Minor로 봅니다.')); });
        return { c: k, t: sc.fd.length, html: out || fb('good', '지적 등급 판단이 적절합니다.') }; } },
    { name: '시정조치 회신', view: () => '<label>① 즉시 조치' + P.sel('c1', [['', '선택'], ['ok', '해당 건의 영향 범위를 확인하고 격리·정정'], ['no', '지적된 건만 고치고 영향 범위는 보지 않음']]) + '</label>' +
      '<label>② 원인 분석' + P.sel('c2', [['', '선택'], ['ok', '5WHY로 시스템 원인(절차·관리)까지 분석'], ['no', '담당자 실수로 정리']]) + '</label>' +
      '<label>③ 재발방지' + P.sel('c3', [['', '선택'], ['ok', '절차 개정, 교육, 타 부서 수평전개'], ['no', '담당자에게 주의 조치']]) + '</label>' +
      '<label>④ 회신 방식' + P.sel('c4', [['', '선택'], ['ok', '심사기관이 정한 기한 안에 증빙과 함께 제출'], ['no', '다음 심사 때 구두로 설명']]) + '</label>',
      check: () => { const a = P.ans(); if (!a.c1 || !a.c2 || !a.c3 || !a.c4) return { html: '4개 항목을 모두 선택하세요.' }; let k = 0, out = '';
        [['c1', '영향 범위를 확인하지 않으면 같은 문제가 다른 곳에 남습니다.'], ['c2', '사람 탓으로 끝내면 재발합니다.'], ['c3', '주의 조치는 재발방지가 아닙니다.'], ['c4', '기한과 증빙이 없으면 시정조치로 인정되지 않습니다.']].forEach(x => { if (a[x[0]] === 'ok') k++; else { out += fb('bad', x[1]); P.flag('cr_' + x[0], '시정조치 회신이 불충분함'); } });
        return { c: k, t: 4, html: out || fb('good', '시정조치 회신이 적절합니다.') }; } }
  ],
  extra: () => P.fb('', '심사 결과는 최종 리포트(미션 12)의 심사 대응 역량 점수에 반영됩니다. 품질 5스타·BIQS·SQ의 실제 평가 항목과 배점은 고객사마다 다르며 개정되므로 최신 문서를 확인해야 합니다.')
});
})();
