'use strict';
// 미션 7 공통 코어 + 1단계 (2~3단계 process2.js, 4~7단계 process3.js, 시작은 process4.js)
window.PU = (() => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const KEY = 'proc-mission-v1';
  const STEPS = ['1 생산 준비', '2 초물검사', '3 용접 확인', '4 관리도', '5 이상 대응', '6 부적합 처리', '7 공정능력'];
  const U = { $, esc, KEY, STEPS, run: null, views: [], checks: {} };
  U.fb = (cls, html) => '<div class="fb ' + cls + '">' + html + '</div>';
  U.table = (heads, rows) => '<div class="wrap"><table><thead><tr>' + heads.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  U.sel = (k, opts) => '<select data-k="' + k + '">' + opts.map(o => '<option value="' + o[0] + '"' + ((U.run.ans[k] || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
  U.yn = k => U.sel(k, [['', '선택'], ['ok', '이상 없음'], ['ng', '이상 있음']]);
  U.done = s => U.run.score.some(x => x.s === s);
  U.save = () => { try { localStorage.setItem(KEY, JSON.stringify(U.run)); } catch {} };
  U.leakLots = () => { try { const r = JSON.parse(localStorage.getItem('iqc-mission-v1')); return (r && r.leaks) || []; } catch { return []; } };
  U.next = label => '<p><button class="primary" data-act="next">' + label + '</button></p>';
  return U;
})();

(() => {
const U = window.PU, G = () => window.PROC_GEN, S = () => PROC_STD, { esc, fb, table, yn } = U;

U.views[0] = () => {
  const run = U.run, sc = run.sc, rows = G().evalPrep(sc).map((x, i) =>
    '<tr><td>' + esc(x.label) + '</td><td>' + esc(x.detail) + '</td><td>' + yn('p' + i) + '</td></tr>');
  const h = '<div class="card"><h2>7-1. 생산 준비 · ' + esc(sc.date) + ' 07:30</h2>' +
    '<div class="msg">생산 팀장: "' + esc(sc.wo) + ' 시작합니다. 라인(' + esc(S().line.name) + ') 준비됐으니 승인해 주세요."</div>' +
    (sc.leak.length ? '<div class="doc"><b>수입검사 연동</b>: 미션 6에서 특채·유출 처리한 LOT(' + esc(sc.leak.join(', ')) + ')가 투입 대기 중입니다.</div>' : '') +
    '<p class="muted">품번 ' + esc(S().part.no) + ' · 투입 자재와 측정기 상태를 확인하세요. 수입검사 합격 LOT만 투입할 수 있고, 교정이 만료된 측정기는 쓸 수 없습니다.</p>' +
    table(['확인 대상', '현황', '판정'], rows) + '<p><button class="primary" data-act="check1">준비 확인 제출</button></p></div>';
  return h + (run.fb1 || '');
};
U.checks.check1 = () => {
  const run = U.run, a = run.ans, ev = G().evalPrep(run.sc); let out = '', c = 0, all = true;
  ev.forEach((x, i) => { const v = a['p' + i]; if (!v) { all = false; return; }
    const ok = (v === 'ok') === x.ok; if (ok) c++;
    out += fb(ok ? 'good' : 'bad', '<b>' + esc(x.label) + '</b> ' + (ok ? '판정 적절. ' : '재확인 필요. ') + esc(x.detail) +
      (x.ok ? '' : ' → 투입·사용 금지, 합격 확인 전까지 보류합니다.')); });
  if (!all) return fb('bad', '모든 항목의 판정을 선택하세요.');
  run.score.push({ s: 1, c, t: ev.length });
  U.save(); return out + U.next('다음: 초물검사');
};
})();
