'use strict';
// 미션 12: 최종 리포트 (역량 프로필, 약점 분석, 면접 질문 연결)
(() => {
const P = window.PP, { esc, fb } = P;
const COMP = [['spec', '도면·규격 해석', [1, 5]], ['risk', '리스크 분석(DFMEA·PFMEA·관리계획)', [2, 3, 14]], ['stat', '측정·통계', [4, 5]], ['gate', '개발 게이트 판단', [13, 15, 16, 17, 18]], ['chg', '변경 관리', [9]], ['prob', '문제해결(근본원인)', [10]], ['aud', '심사 대응', [11]]];
const ld = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const profile = () => COMP.map(c => { const v = c[2].map(n => P.res(n)).filter(Boolean).map(x => x.pct); return { id: c[0], name: c[1], pct: v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : null }; });
const weakest = () => { const p = profile().filter(x => x.pct !== null); return p.length ? p.reduce((a, b) => b.pct < a.pct ? b : a) : null; };
const IQ = [['신규 금형을 다른 공장으로 옮길 때 어떤 조치를 했습니까?', 'chg'], ['Ppk가 1.5로 나왔을 때 어떻게 판단합니까?', 'stat'], ['클레임 재발방지를 어떻게 확인했습니까?', 'prob'], ['PFMEA에서 심각도 10 항목을 어떻게 관리합니까?', 'risk'], ['도면과 RFQ의 개정이 다르면 어떻게 합니까?', 'spec'], ['고객 심사에서 부적합을 받았을 때 어떻게 대응했습니까?', 'aud'], ['양산 승인(PRA)에서 미해결 이슈가 있을 때 어떻게 판단합니까?', 'gate']];
const bars = p => p.map(x => '<div style="margin:4px 0"><span style="display:inline-block;width:150px">' + esc(x.name) + '</span><span style="display:inline-block;width:240px;background:#e5eefb;border-radius:4px;vertical-align:middle"><span style="display:block;height:14px;border-radius:4px;background:' + (x.pct === null ? '#ccc' : x.pct >= 80 ? '#2a9d5c' : x.pct >= 60 ? '#e0a100' : '#d14343') + ';width:' + (x.pct || 0) + '%"></span></span> ' + (x.pct === null ? '미수행' : x.pct + '점') + '</div>').join('');
const allFlags = () => { const o = []; Object.keys(P.all.m).forEach(n => { const m = P.all.m[n]; if (m && m.flags) Object.values(m.flags).forEach(t => o.push('미션 ' + n + ': ' + t)); }); return o; };
const ext = () => { const pr = ld('proc-mission-result'), oq = ld('oqc-mission-result'), iq = ld('iqc-mission-v1'); return { iqc: ((iq.leaks || []).length), proc: (pr.risks || []).length, oqc: oq.leak ? 1 : 0 }; };
P.reg(12, {
  title: '최종 리포트', info: () => '미션 0~11의 결과를 종합합니다', gen: () => ({}),
  steps: [
    { name: '역량 프로필', view: () => { const p = profile(), e = ext(), w = weakest(); return '<p class="muted">이 화면은 이 브라우저에 저장된 미션 0~5, 9~11의 점수를 평균한 결과입니다. 미션 6~8(수입·공정·출하검사)은 아래 유출 위험으로 표시합니다.</p>' + bars(p) +
      '<div class="doc">유출 위험 요인: 수입검사 ' + e.iqc + '건 · 공정 ' + e.proc + '건 · 출하 ' + e.oqc + '건</div>' +
      (w ? '<label>가장 약한 역량은?' + P.sel('wk', [['', '선택'], ...COMP.map(c => [c[0], c[1]])]) + '</label>' : P.fb('bad', '완료한 미션이 없습니다. 미션 1~5와 9~11을 먼저 진행해 보세요. 이 단계는 선택하지 않고 제출하면 됩니다.')); },
      check: () => { const w = weakest(), a = P.ans(); if (!w) return { c: 1, t: 1, html: fb('', '결과가 없어 이 단계는 기본 점수로 처리합니다.') }; if (!a.wk) return { html: '약한 역량을 선택하세요.' };
        const ok = a.wk === w.id; return { c: ok ? 1 : 0, t: 1, html: fb(ok ? 'good' : 'bad', ok ? '정확합니다. 가장 낮은 영역은 ' + esc(w.name) + '(' + w.pct + '점)입니다.' : '가장 낮은 영역은 ' + esc(w.name) + '(' + w.pct + '점)입니다.') }; } },
    { name: '놓친 점과 면접 질문', view: () => { const fl = allFlags(); return '<h3>내가 놓친 점 ' + fl.length + '건</h3>' + (fl.length ? '<div class="doc">' + fl.slice(0, 15).map(esc).join('<br>') + (fl.length > 15 ? '<br>… 외 ' + (fl.length - 15) + '건' : '') + '</div>' : P.fb('good', '기록된 놓친 점이 없습니다.')) +
      '<h3>면접 질문과 관련 역량 연결</h3>' + IQ.slice(0, 4).map((q, i) => '<label>' + esc(q[0]) + P.sel('iq' + i, [['', '선택'], ...COMP.map(c => [c[0], c[1]])]) + '</label>').join(''); },
      check: () => { const a = P.ans(); if (IQ.slice(0, 4).some((q, i) => !a['iq' + i])) return { html: '모든 질문을 연결하세요.' }; let k = 0, out = '';
        IQ.slice(0, 4).forEach((q, i) => { if (a['iq' + i] === q[1]) k++; else out += fb('bad', esc(q[0]) + ' → ' + esc(COMP.find(c => c[0] === q[1])[1]) + '과(와) 연결됩니다.'); });
        return { c: k, t: 4, html: out || fb('good', '면접 질문과 역량을 정확히 연결했습니다.') }; } }
  ],
  extra: () => { const w = weakest(); return P.fb('', (w ? '다음에는 <b>' + esc(w.name) + '</b>를 중심으로 해당 미션을 다른 시나리오 번호(시드)로 다시 풀어 보세요. ' : '') + '면접에서는 이 사이트의 시나리오를 근거로 "어떤 상황에서 무엇을 판단했는지"를 구체적으로 설명하면 좋습니다. 점수는 교육용 지표이며 실제 역량 평가가 아닙니다.'); }
});
})();
