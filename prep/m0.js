'use strict';
// 미션 0: 오리엔테이션 (회사·직무 소개, 용어 매칭, 난이도 선택)
(() => {
const P = window.PP, { esc, fb } = P;
const TERMS = [
  ['IATF 16949', '자동차 산업 품질경영시스템 국제 규격 (ISO 9001 + 자동차 추가 요구사항)'],
  ['ISO 9001', '업종과 무관하게 쓰는 품질경영시스템 국제 규격'],
  ['APQP', '신제품 개발 단계에서 품질을 사전에 계획하는 5단계 절차'],
  ['PPAP', '양산 전에 고객에게 제출해 부품 승인을 받는 서류 묶음 (ISIR은 초도품 검사 결과서)'],
  ['PSW', 'PPAP 제출 보증서 (제출 사유, 보증 선언, 서명)'],
  ['4M', '사람(Man), 설비(Machine), 재료(Material), 방법(Method) 변경 관리 대상'],
  ['8D', '고객 클레임 등 문제의 원인과 재발 방지를 8단계로 보고하는 방법'],
  ['5WHY', '"왜?"를 반복해 근본 원인에 도달하는 분석 기법'],
  ['SQ', '현대·기아 등 완성차가 협력사 품질 수준을 인증하는 제도 계열'],
  ['Core Tool', 'AIAG 5대 도구: APQP, FMEA, MSA, SPC, PPAP']
];
const ROLES = [
  ['IQC', '협력사에서 들어오는 자재·부품을 검사한다'],
  ['IPQC', '제조 공정 중에 초물·순회 검사와 관리도를 본다'],
  ['OQC', '완제품을 출하 전에 최종 검사한다'],
  ['SQE', '협력사를 심사하고 시정조치를 관리한다'],
  ['CQE', '고객 클레임에 대응하고 8D 보고서를 쓴다'],
  ['QMS', 'IATF·ISO 인증과 내부심사, 문서를 관리한다']
];
const Q = [
  ['IATF 16949 인증의 주된 목적은 무엇입니까?', ['a', '자동차 공급망에서 불량 예방과 변동·낭비 감소를 위한 품질경영시스템 요구', 'b', '완성차 가격을 결정하는 제도', 'c', '근로자 안전만을 위한 규격'], 'a'],
  ['ISO 9001과 IATF 16949의 관계로 알맞은 것은?', ['a', '서로 무관하다', 'b', 'IATF 16949는 ISO 9001에 자동차 추가 요구를 더한 형태이다', 'c', 'ISO 9001이 더 엄격하다'], 'b'],
  ['고객이 요구한 도면의 특별특성은 어떻게 다루어야 합니까?', ['a', '일반 치수와 같은 방식으로 관리', 'b', '관리계획서에 반영하고 공정능력과 검사를 강화해 관리', 'c', '출하검사에서만 확인'], 'b']
];
P.reg(0, {
  title: '오리엔테이션', steps: [
    { name: '회사·직무 소개', view: (st, sc) => {
      const rows = ROLES.map((r, i) => '<tr><td><b>' + r[0] + '</b></td><td>' + P.sel('r' + i, [['', '선택'], ...sc.pr.map(j => [ROLES[j][0], ROLES[j][1]])]) + '</td></tr>');
      return '<div class="msg">팀장: "한빛정공 품질팀에 온 걸 환영합니다. 우리는 ABC모터스에 도어 힌지 브래킷(HB-BRK-2301)을 납품하는 프레스·용접 2차 협력사입니다. 먼저 직무 구분부터 익혀 봅시다."</div>' +
        '<p class="muted">직무명마다 하는 일을 연결하세요.</p>' + P.table(['직무', '하는 일'], rows);
    }, check: () => {
      const a = P.ans(); if (ROLES.some((r, i) => !a['r' + i])) return { html: '모든 직무를 연결하세요.' };
      let c = 0, out = '';
      ROLES.forEach((r, i) => { const ok = a['r' + i] === r[0]; if (ok) c++; else out += fb('bad', '<b>' + r[0] + '</b>: ' + esc(r[1])); });
      return { c, t: ROLES.length, html: out || fb('good', '직무 구분을 모두 맞혔습니다.') };
    } },
    { name: '용어 미리보기', view: (st, sc) => {
      const rows = TERMS.map((t, i) => '<tr><td><b>' + esc(t[0]) + '</b></td><td>' + P.sel('t' + i, [['', '선택'], ...sc.pt.map(j => [String(j), TERMS[j][1]])]) + '</td></tr>');
      return '<p class="muted">채용공고에 자주 나오는 용어입니다. 뜻을 연결하세요.</p>' + P.table(['용어', '뜻'], rows);
    }, check: () => {
      const a = P.ans(); if (TERMS.some((t, i) => a['t' + i] === undefined || a['t' + i] === '')) return { html: '모든 용어를 연결하세요.' };
      let c = 0, out = '';
      TERMS.forEach((t, i) => { if (a['t' + i] === String(i)) c++; else { out += fb('bad', '<b>' + esc(t[0]) + '</b>: ' + esc(t[1])); P.flag('term' + i, t[0] + ' 용어의 뜻을 혼동함'); } });
      return { c, t: TERMS.length, html: out || fb('good', '용어를 모두 맞혔습니다.') };
    } },
    { name: 'IATF·ISO 이해', view: () => Q.map((q, i) => '<h3>' + (i + 1) + '. ' + esc(q[0]) + '</h3>' + P.sel('q' + i, [['', '선택'], ...[0, 2, 4].map(k => [q[1][k], q[1][k + 1]])])).join(''),
      check: () => {
        const a = P.ans(); if (Q.some((q, i) => !a['q' + i])) return { html: '3문항 모두 선택하세요.' };
        let c = 0, out = '';
        Q.forEach((q, i) => { const ok = a['q' + i] === q[2]; if (ok) c++; out += fb(ok ? 'good' : 'bad', (ok ? '정답. ' : '재확인. ') + esc(q[1][q[1].indexOf(q[2]) + 1])); });
        return { c, t: Q.length, html: out };
      } },
    { name: '난이도 선택', view: () => '<p>진행 방식을 고르세요. (현재 미션은 입문 기준으로 힌트가 표시됩니다)</p>' + P.sel('diff', [['', '선택'], ['easy', '입문: 힌트와 해설 상시 표시'], ['pro', '실무: 힌트 최소화, 함정 중심 연습']]) + '<p class="muted">선택은 기록용이며 이후 미션의 힌트 표시에 반영됩니다.</p>',
      check: () => { const d = P.ans().diff; if (!d) return { html: '난이도를 선택하세요.' }; P.all.diff = d; return { c: 1, t: 1, html: fb('good', (d === 'easy' ? '입문' : '실무') + ' 모드로 시작합니다.') }; } }
  ],
  gen: seed => { const sh = n => { const r = P.rng(seed * 7 + n), a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return { pr: sh(ROLES.length), pt: sh(TERMS.length) }; }, info: () => '한빛정공 · ABC모터스 · HB-BRK-2301'
});
})();
