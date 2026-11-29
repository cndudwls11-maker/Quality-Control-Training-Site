'use strict';
// 미션 10 (3/3): 영구대책, 종결, 시나리오 생성·등록
(() => {
const P = window.PP, { esc, fb } = P, { TYPES } = window.M10;
const ld = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const shuf = (r, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const HZ = [['sim', '유사 공정·타 모델 점검'], ['doc', '작업표준서·관리계획서·PFMEA 개정'], ['lesson', '교훈사례 공유와 교육'], ['none', '이 라인만 조치하고 마무리']];
const S5 = { name: 'D5~D7 영구대책', view: (st, sc) => { const t = sc.ty; return '<label>① 발생 원인에 대한 영구 대책' + P.sel('of', [['', '선택'], ...sc.ofo.map(x => [x, x])]) + '</label>' +
  '<label>② 유출 원인에 대한 영구 대책' + P.sel('ef', [['', '선택'], ...sc.efo.map(x => [x, x])]) + '</label><p><b>③ 수평전개 (맞는 것을 모두 선택)</b></p>' + HZ.map(x => P.chk('hz', x[0], x[1])).join('<br>'); },
  check: (st, sc) => { const a = P.ans(), g = P.vals('hz'), t = sc.ty; if (!a.of || !a.ef) return { html: '대책 2개를 선택하세요.' }; let k = 0, out = '';
    if (a.of === t.occFix) k++; else { out += fb('bad', '발생 대책 권장: ' + esc(t.occFix) + '. 재교육·전수 선별은 임시 조치이며 재발을 막지 못합니다.'); P.flag('occFix', '발생 원인에 대한 영구 대책이 부적절함'); }
    if (a.ef === t.escFix) k++; else { out += fb('bad', '유출 대책 권장: ' + esc(t.escFix) + '. 검출 체계(관리계획서)를 고치지 않으면 같은 유출이 반복됩니다.'); P.flag('escFix', '유출 원인에 대한 영구 대책이 부적절함'); }
    HZ.forEach(x => { if ((x[0] !== 'none') === g.includes(x[0])) k++; else { out += fb('bad', x[0] === 'none' ? '이 라인만 조치하면 다른 라인에서 같은 불량이 재발합니다.' : '수평전개 항목이 빠졌습니다: ' + x[1]); P.flag('hz_' + x[0], x[0] === 'none' ? '수평전개를 하지 않고 마무리' : '수평전개 누락: ' + x[1]); } });
    return { c: k, t: 6, html: out || fb('good', '영구 대책과 수평전개가 적절합니다.') }; } };
const CL = [['cl', '3m', '효과 확인 없이 종결하면 재발해도 알 수 없습니다.', '효과 확인 없이 클레임을 종결함'], ['rp', '8d', '고객 양식 8D 제출과 고객 승인이 종결 요건입니다.', '고객 승인 없이 클레임을 종결함'], ['lg', 'log', '심사(미션 11)에서 증빙을 요구합니다.', '클레임 대응 증빙을 보존하지 않음']];
const S6 = { name: 'D8 종결', view: () => '<label>① 대책 효과 확인과 종결 시점' + P.sel('cl', [['', '선택'], ['3m', '일정 기간 불량률·공정능력을 추적해 재발 없음을 확인한 뒤 종결'], ['now', '대책을 시행한 즉시 종결'], ['nocheck', '고객이 문의하지 않으면 종결']]) + '</label>' +
  '<label>② 고객 보고' + P.sel('rp', [['', '선택'], ['8d', '8D 보고서를 고객 양식으로 제출하고 고객 승인으로 종결'], ['mail', '메일로 완료 통보']]) + '</label>' +
  '<label>③ 기록 보존' + P.sel('lg', [['', '선택'], ['log', '클레임 대장·개정 문서·효과 확인 자료를 증빙으로 보존'], ['no', '8D 보고서만 보관']]) + '</label>',
  check: () => { const a = P.ans(); if (!a.cl || !a.rp || !a.lg) return { html: '3개 항목을 모두 선택하세요.' }; let k = 0, out = '';
    CL.forEach(x => { if (a[x[0]] === x[1]) k++; else { out += fb('bad', x[2]); P.flag('d8_' + x[0], x[3]); } });
    return { c: k, t: 3, html: out || fb('good', '8D를 올바르게 종결했습니다.') }; } };
P.reg(10, {
  title: '고객 클레임 대응 (8D)', info: sc => '클레임: ' + sc.ty.name + ' · ' + sc.ty.qty + '개',
  gen: seed => {
    const r = P.rng(seed * 41 + 10), pr = ld('proc-mission-result'), oq = ld('oqc-mission-result');
    const key = pr.weldLeak ? 'weld' : (pr.capLeak || pr.faLeak || pr.chartMiss) ? 'hole' : P.pick(r, Object.keys(TYPES)), ty = TYPES[key];
    const mk = l => l.map(w => ({ q: w.q, ans: w.o[0], opts: shuf(r, w.o) }));
    return { key, ty, occ: mk(ty.occ), esc: mk(ty.esc), cand: shuf(r, ty.cand), ofo: shuf(r, [ty.occFix, '작업자 재교육과 주의 환기', '불량 LOT 전수 선별을 계속 실시']), efo: shuf(r, [ty.escFix, '출하검사 샘플 수를 2배로 확대', '검사원 증원']), linked: !!((pr.risks && pr.risks.length) || oq.leak), leakLot: pr.lot || oq.lot || '' };
  },
  steps: [...window.M10.S, S5, S6],
  extra: () => P.fb('', '이 클레임 결과는 심사(미션 11)에서 "재발방지와 수평전개 증빙 요청"으로 다시 나옵니다.' + (P.sc && P.sc.linked ? ' 이번 시나리오는 앞 미션(공정·출하)의 유출 선택이 반영되었습니다.' : ''))
});
})();
