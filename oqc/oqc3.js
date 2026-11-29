'use strict';
// 미션 8: 엔진 (진행·저장·이벤트·결과 요약)
(() => {
const U = window.OU, { $, fb, table } = U;

function summary() {
  const run = U.run, tot = run.score.reduce((s, x) => s + x.c, 0), max = run.score.reduce((s, x) => s + x.t, 0) || 1;
  const rows = run.score.map(x => '<tr><td>' + U.STEPS[x.s - 1] + '</td><td>' + x.c + ' / ' + x.t + '</td></tr>');
  let h = '<div class="card"><h2>미션 8 결과 요약</h2>' + table(['단계', '점수'], rows) + '<p><b>총점 ' + tot + ' / ' + max + '</b> (' + Math.round(tot / max * 100) + '%)</p>';
  const leak = !!(run.leak || run.shipLeak);
  h += leak ? fb('bad', '<b>불량 유출 가능성</b><br>이 LOT는 고객 클레임(미션 10 8D)에서 유출 원인으로 다시 등장합니다. 8D에서는 "왜 출하검사에서 걸러지지 않았는가"에 답해야 합니다.') : fb('good', '불량 유출 없이 출하 결정을 마쳤습니다.');
  if (run.overHold) h += fb('', '문제가 없는 LOT를 보류·정정해 납기 지연이 발생했습니다. 근거가 충분하면 출하하는 판단도 필요합니다.');
  try { localStorage.setItem('oqc-mission-result', JSON.stringify({ leak, lot: run.sc.lot })); } catch {}
  return h + '<button data-act="restart">같은 시드 다시 풀기</button> <button class="primary" data-act="newseed">다른 출하 건</button> <a href="../prep/index.html?m=18"><button class="primary">다음: SRA 출하 승인 게이트</button></a> <a href="../home.html"><button>미션 목록</button></a></div>';
}
function newRun(seed) { U.run = { seed, step: 0, sc: window.OQC_GEN.generateScenario(seed, U.carry()), ans: {}, score: [] }; U.save(); render(); }
function render() {
  const run = U.run; if (!run) return;
  $('seed').value = run.seed; $('runInfo').textContent = run.sc.date + ' · ' + run.sc.po + ' · LOT ' + run.sc.lot + ' (' + run.sc.lotSize + '개)';
  $('steps').innerHTML = U.STEPS.map((s, i) => '<span class="step ' + (run.done || i < run.step ? 'done' : i === run.step ? 'active' : '') + '">' + s + '</span>').join('');
  $('view').innerHTML = run.done ? summary() : U.views[run.step]();
}
const go = n => { U.run.step = n; U.save(); render(); window.scrollTo(0, 0); };
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.k; if (k && U.run) { U.run.ans[k] = e.target.value; U.save(); } });
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.k; if (k && U.run && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) { U.run.ans[k] = e.target.value; U.save(); } });
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'), run = U.run; if (!b || !run) return;
  const act = b.dataset.act, m = /^check(\d)$/.exec(act);
  if (m) { const n = Number(m[1]); if (U.done(n)) return; run['fb' + n] = U.checks[act](); U.save(); render(); }
  else if (act === 'next') go(run.step + 1);
  else if (act === 'finish') { run.done = true; U.save(); render(); }
  else if (act === 'restart') newRun(run.seed);
  else if (act === 'newseed') newRun(run.seed + 1);
});
$('newRun').addEventListener('click', () => newRun(Math.max(1, Number($('seed').value) || 1)));
try { const r = JSON.parse(localStorage.getItem(U.KEY)); if (r && r.sc) U.run = r; } catch {}
if (!U.run) newRun(1); else render();
})();
