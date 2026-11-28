'use strict';
// 미션 7 엔진: 진행·저장·이벤트·결과 요약
(() => {
const U = window.PU, { $, esc, fb, table } = U;

function newRun(seed) {
  const leakLots = U.leakLots();
  U.run = { seed, step: 0, sc: window.PROC_GEN.generateScenario(seed, { leakLots }), ans: {}, score: [] };
  U.save(); render();
}
function load() { try { const r = JSON.parse(localStorage.getItem(U.KEY)); if (r && r.sc) U.run = r; } catch {} }

function summary() {
  const run = U.run, tot = run.score.reduce((s, x) => s + x.c, 0), max = run.score.reduce((s, x) => s + x.t, 0) || 1;
  const rows = run.score.map(x => '<tr><td>' + U.STEPS[x.s - 1] + '</td><td>' + x.c + ' / ' + x.t + '</td></tr>');
  let h = '<div class="card"><h2>미션 7 결과 요약</h2>' + table(['단계', '점수'], rows) + '<p><b>총점 ' + tot + ' / ' + max + '</b> (' + Math.round(tot / max * 100) + '%)</p>';
  const risks = [];
  if (run.faLeak) risks.push('불량 초물을 승인함');
  if (run.preApprovalRun) risks.push('초물 승인 전 양산이 진행됨');
  if (run.weldLeak) risks.push('용접 너깃 부족을 놓침');
  if (run.chartMiss) risks.push('관리도 이상 신호를 놓침');
  if (run.scopeNarrow) risks.push('격리 범위를 좁게 잡음');
  if (run.mixRework) risks.push('재작업품을 합격품에 혼입함');
  if (run.capLeak) risks.push('Cpk 1.0 미만을 방치함');
  h += risks.length ? fb('bad', '<b>유출 위험 요인 ' + risks.length + '건</b><br>' + risks.map(esc).join('<br>') + '<br>이 선택은 출하검사(미션 8)와 고객 클레임 8D에서 유출 원인으로 다시 등장합니다.') : fb('good', '공정에서 불량 유출 요인 없이 마쳤습니다.');
  if (run.sc.leak.length) h += fb('', '미션 6에서 특채한 LOT ' + esc(run.sc.leak.join(', ')) + '가 이 시나리오의 공정 변동에 반영되었습니다.');
  try { localStorage.setItem('proc-mission-result', JSON.stringify({ risks, scopeNarrow: !!run.scopeNarrow, mixRework: !!run.mixRework, weldLeak: !!run.weldLeak, faLeak: !!run.faLeak, capLeak: !!run.capLeak, chartMiss: !!run.chartMiss, lot: run.sc.prodLot, seed: run.seed })); } catch {}
  return h + '<button data-act="restart">같은 시드 다시 풀기</button> <button class="primary" data-act="newseed">다른 생산 건</button> <a href="../oqc/index.html"><button class="primary">다음: 미션 8 출하검사</button></a></div>';
}

function render() {
  const run = U.run; if (!run) return;
  $('seed').value = run.seed;
  $('runInfo').textContent = run.sc.date + ' · ' + run.sc.wo + ' · LOT ' + run.sc.prodLot;
  $('steps').innerHTML = U.STEPS.map((s, i) => '<span class="step ' + (run.done || i < run.step ? 'done' : i === run.step ? 'active' : '') + '">' + s + '</span>').join('');
  $('view').innerHTML = run.done ? summary() : U.views[run.step]();
}
function go(n) { U.run.step = n; U.save(); render(); window.scrollTo(0, 0); }

document.addEventListener('change', e => {
  const t = e.target, run = U.run; if (!run) return;
  if (t.dataset && t.dataset.c) { const s = new Set(run.ans.sig || []); t.checked ? s.add(t.dataset.c) : s.delete(t.dataset.c); run.ans.sig = [...s]; U.save(); return; }
  const k = t.dataset && t.dataset.k; if (!k) return;
  run.ans[k] = t.value; U.save();
});
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.k; if (k && e.target.tagName === 'INPUT' && U.run) { U.run.ans[k] = e.target.value; U.save(); } });
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'), run = U.run; if (!b || !run) return;
  const act = b.dataset.act, m = /^check(\d)$/.exec(act);
  if (m) {
    const n = Number(m[1]); if (U.done(n)) return;
    const r = U.checks[act](); run['fb' + n] = r; U.save(); render();
  }
  else if (act === 'next') go(run.step + 1);
  else if (act === 'finish') { run.done = true; U.save(); render(); }
  else if (act === 'restart') newRun(run.seed);
  else if (act === 'newseed') newRun(run.seed + 1);
});
$('newRun').addEventListener('click', () => newRun(Math.max(1, Number($('seed').value) || 1)));
window.PU.boot = () => { load(); if (!U.run) newRun(1); else render(); };
window.PU.boot();
})();
