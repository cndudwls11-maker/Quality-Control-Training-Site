'use strict';
// 미션 7: 2~3단계 (초물검사, 용접 품질 확인)
(() => {
const U = window.PU, G = () => window.PROC_GEN, S = () => PROC_STD, { esc, fb, table } = U;
const sel2 = (k, a, b) => U.sel(k, [['', '선택'], a, b]);

U.views[1] = () => {
  const run = U.run, sc = run.sc, rows = sc.fa.rows.map(r => { const c = S().chars.find(x => x.id === r.id);
    return '<tr><td>' + esc(c.name) + (c.special ? ' ★' : '') + '</td><td>' + c.low + ' ~ ' + c.high + ' ' + c.unit + '</td>' +
      r.v.map(v => '<td class="' + (v < c.low || v > c.high ? 'out' : '') + '">' + v + '</td>').join('') + '</tr>'; });
  const h = '<div class="card"><h2>7-2. 초물검사 (금형 교체 후 첫 5개)</h2>' +
    '<p class="muted">★ = 특별특성. ' + (sc.fa.startedBeforeApproval ? '<b>현장 상황: 초물 결과 확인 전에 프레스가 이미 가동되어 약 120개가 생산되었습니다.</b>' : '현장 상황: 초물 결과를 기다리며 프레스는 대기 중입니다.') + '</p>' +
    table(['특성', '도면 공차', '#1', '#2', '#3', '#4', '#5'], rows) +
    '<label>초물 판정' + sel2('faV', ['approve', '승인(양산 진행)'], ['reject', '불승인(조정 후 재제작)']) + '</label>' +
    '<p><button class="primary" data-act="check2">초물 판정 제출</button></p></div>';
  return h + (run.fb2 || '');
};
U.checks.check2 = () => {
  const run = U.run, v = run.ans.faV; if (!v) return fb('bad', '초물 판정을 선택하세요.');
  const ev = G().evalFirstArticle(run.sc), ok = v === ev.verdict, why = ev.bad.length ? '<br>근거: ' + esc(ev.bad.join(' / ')) : '';
  run.score.push({ s: 2, c: ok ? 1 : 0, t: 1 });
  let out;
  if (ok) out = fb('good', '초물 판정 적절.' + why + (ev.verdict === 'reject' ? ' 설비를 조정한 뒤 초물을 다시 제작합니다.' : ''));
  else if (ev.verdict === 'reject') { out = fb('bad', '불량이 있는 초물을 승인했습니다(유출 위험).' + why); run.faLeak = true; }
  else out = fb('bad', '이상이 없는 초물을 불승인했습니다. 불필요한 라인 정지는 생산 손실입니다.');
  if (run.sc.fa.startedBeforeApproval) { out += fb('bad', '승인 전에 생산된 약 120개는 <b>보류 후 검사</b>가 필요합니다. 초물 승인 전 양산은 절차 위반입니다.'); run.preApprovalRun = true; }
  U.save(); return out + U.next('다음: 용접 품질 확인');
};

U.views[2] = () => {
  const run = U.run, w = run.sc.weld, min = S().weld.minNugget;
  const rows = w.nugget.map((n, i) => '<tr><td>' + (i + 1) + '</td><td class="' + (n < min ? 'out' : '') + '">' + n + '</td><td>' + (w.interfacial[i] ? '계면 파단' : '모재 파단') + '</td></tr>');
  const h = '<div class="card"><h2>7-3. 점용접 품질 확인</h2><div class="doc"><b>기준(예시)</b> 너깃 직경 ≥ ' + min + ' mm (' + esc(S().weld.rule) + ') · 치즐 시험은 모재 파단이어야 합격<br>용접 전류 기록: ' + esc(w.current) + '<br>외관(비드·스패터): 정상</div><p></p>' +
    table(['시편', '너깃 직경(mm)', '치즐 시험'], rows) +
    '<label>용접 판정' + sel2('wV', ['accept', '합격'], ['reject', '불합격(조건 조정)']) + '</label>' +
    '<p><button class="primary" data-act="check3">용접 판정 제출</button></p></div>';
  return h + (run.fb3 || '');
};
U.checks.check3 = () => {
  const run = U.run, v = run.ans.wV; if (!v) return fb('bad', '용접 판정을 선택하세요.');
  const ev = G().evalWeld(run.sc), ok = v === ev.verdict; run.score.push({ s: 3, c: ok ? 1 : 0, t: 1 });
  const out = fb(ok ? 'good' : 'bad', (ok ? '판정 적절. ' : '판정 오류. ') + (ev.bad.length ? esc(ev.bad.join(' / ')) + ' → 외관이 정상이어도 너깃 부족은 강도 부족입니다. 전류를 보정해 재시험하고, 마지막 정상 시험 이후 용접품을 보류합니다.' : '너깃과 치즐 시험 모두 기준 충족.'));
  if (!ok && ev.verdict === 'reject') run.weldLeak = true;
  U.save(); return out + U.next('다음: 정기검사·관리도');
};
})();
