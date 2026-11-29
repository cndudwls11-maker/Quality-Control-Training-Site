'use strict';
// Part A(미션 0~4) 공통 엔진: 상태 저장, 단계 진행, 채점, 결과 요약
// 시나리오 데이터는 시드에서 매번 같은 값으로 생성(def.gen)하며 저장하지 않는다.
window.PP = (() => {
  const KEY = 'prep-mission-v1';
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const P = { $, esc, KEY, M: {}, all: null, mid: 0, sc: null };
  P.fb = (cls, html) => '<div class="fb ' + cls + '">' + html + '</div>';
  P.table = (heads, rows) => '<div class="wrap"><table><thead><tr>' + heads.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  P.st = () => P.all.m[P.mid];
  P.ans = () => P.st().ans;
  P.sel = (k, opts) => '<select data-k="' + k + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + ((P.ans()[k] || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  P.num = (k, w, step) => '<input type="number" step="' + (step || 'any') + '" data-k="' + k + '" value="' + esc(P.ans()[k] ?? '') + '" style="width:' + (w || 90) + 'px">';
  P.chk = (g, v, label) => '<label style="font-weight:400"><input type="checkbox" data-g="' + g + '" value="' + esc(v) + '"' + ((P.ans()[g] || []).includes(v) ? ' checked' : '') + '> ' + esc(label) + '</label>';
  P.res = n => (P.all.res || {})['m' + n] || null;
  P.save = () => { try { localStorage.setItem(KEY, JSON.stringify(P.all)); } catch {} };
  P.rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  P.normal = (r, m, sd) => { const u = 1 - r(), v = r(); return m + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  P.pick = (r, a) => a[Math.floor(r() * a.length)];
  P.int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  P.flag = (k, msg) => { P.st().flags[k] = msg; };
  P.reg = (n, def) => { P.M[n] = def; };
  P.vals = g => (P.ans()[g] || []);
  function fresh(seed) { return { seed, step: 0, ans: {}, score: [], fb: {}, flags: {}, done: false }; }
  function load() {
    try { const a = JSON.parse(localStorage.getItem(KEY)); if (a && a.m) P.all = a; } catch {}
    if (!P.all) P.all = { diff: 'easy', m: {}, res: {} };
  }
  function start(seed) { P.all.m[P.mid] = fresh(seed); P.sc = P.M[P.mid].gen(seed); P.save(); render(); }
  function summary(def, st) {
    const tot = st.score.reduce((s, x) => s + x.c, 0), max = st.score.reduce((s, x) => s + x.t, 0) || 1, pct = Math.round(tot / max * 100);
    const rows = st.score.map(x => '<tr><td>' + esc(def.steps[x.s].name) + '</td><td>' + x.c + ' / ' + x.t + '</td></tr>');
    const fl = Object.values(st.flags);
    let h = '<div class="card"><h2>미션 ' + P.mid + ' 결과 요약</h2>' + P.table(['단계', '점수'], rows) + '<p><b>총점 ' + tot + ' / ' + max + '</b> (' + pct + '%)</p>';
    h += fl.length ? P.fb('bad', '<b>놓친 점 ' + fl.length + '건</b><br>' + fl.map(esc).join('<br>') + '<br>이 선택은 뒤 미션(수입검사·공정·클레임)에서 다시 등장합니다.') : P.fb('good', '핵심 포인트를 모두 짚었습니다.');
    if (def.extra) h += def.extra(st);
    P.all.res['m' + P.mid] = { pct, flags: Object.keys(st.flags), seed: st.seed }; P.save();
    const NX = { 0: ['index.html?m=1', '미션 1'], 1: ['index.html?m=13', 'DIA·PIA 게이트'], 13: ['index.html?m=14', 'DFMEA 작성'], 14: ['index.html?m=15', 'DV/DVR 게이트'], 15: ['index.html?m=2', 'PFMEA 작성'], 2: ['index.html?m=3', '미션 3'], 3: ['index.html?m=4', '미션 4'], 4: ['index.html?m=16', 'PV/PVR 게이트'], 16: ['index.html?m=17', 'PRA 게이트'], 17: ['index.html?m=5', '미션 5 PPAP'], 18: ['index.html?m=9', '미션 9 4M 변경'], 5: ['../iqc/index.html', '미션 6 수입검사'], 9: ['index.html?m=10', '미션 10'], 10: ['index.html?m=11', '미션 11'], 11: ['index.html?m=12', '미션 12 최종 리포트'] };
    const nx = NX[P.mid] ? '<a href="' + NX[P.mid][0] + '"><button class="primary">다음: ' + NX[P.mid][1] + '</button></a>' : '<a href="../home.html"><button class="primary">미션 목록으로</button></a>';
    return h + '<button data-act="restart">같은 시드 다시 풀기</button> <button data-act="newseed">다른 시나리오</button> ' + nx + '</div>';
  }
  function render() {
    const def = P.M[P.mid], st = P.st(); if (!def || !st) return;
    $('title').textContent = '미션 ' + P.mid + ' · ' + def.title;
    $('seed').value = st.seed; $('runInfo').textContent = def.info ? def.info(P.sc) : '';
    $('steps').innerHTML = def.steps.map((s, i) => '<span class="step ' + (st.done || i < st.step ? 'done' : i === st.step ? 'active' : '') + '">' + (i + 1) + ' ' + esc(s.name) + '</span>').join('');
    if (st.done) { $('view').innerHTML = summary(def, st); return; }
    const s = def.steps[st.step], scored = st.score.some(x => x.s === st.step), last = st.step === def.steps.length - 1;
    let h = '<div class="card"><h2>' + esc(s.name) + '</h2>' + s.view(st, P.sc) + (scored ? '' : '<p><button class="primary" data-act="check">제출</button></p>') + '</div>' + (st.fb[st.step] || '');
    if (scored) h += '<p><button class="primary" data-act="' + (last ? 'finish' : 'next') + '">' + (last ? '결과 보기' : '다음 단계') + '</button></p>';
    $('view').innerHTML = h;
  }
  document.addEventListener('change', e => {
    const t = e.target, st = P.all && P.st(); if (!st || !t.dataset) return;
    if (t.dataset.g) { const s = new Set(st.ans[t.dataset.g] || []); t.checked ? s.add(t.value) : s.delete(t.value); st.ans[t.dataset.g] = [...s]; P.save(); }
    else if (t.dataset.k) { st.ans[t.dataset.k] = t.value; P.save(); }
  });
  document.addEventListener('input', e => { const t = e.target, st = P.all && P.st(); if (st && t.dataset && t.dataset.k && (t.tagName === 'TEXTAREA' || t.type === 'number' || t.type === 'text')) { st.ans[t.dataset.k] = t.value; P.save(); } });
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'), st = P.all && P.st(); if (!b || !st) return;
    const def = P.M[P.mid], act = b.dataset.act;
    if (act === 'check') {
      if (st.score.some(x => x.s === st.step)) return;
      const r = def.steps[st.step].check(st, P.sc);
      if (r.c === undefined) st.fb[st.step] = P.fb('bad', r.html); else { st.score.push({ s: st.step, c: r.c, t: r.t }); st.fb[st.step] = r.html; }
      P.save(); render();
    } else if (act === 'next') { st.step++; P.save(); render(); window.scrollTo(0, 0); }
    else if (act === 'finish') { st.done = true; P.save(); render(); window.scrollTo(0, 0); }
    else if (act === 'restart') start(st.seed);
    else if (act === 'newseed') start(st.seed + 1);
  });
  P.boot = () => {
    load(); const q = Number(new URLSearchParams(location.search).get('m'));
    P.mid = q >= 0 && P.M[q] ? q : 0;
    $('newRun').addEventListener('click', () => start(Math.max(1, Number($('seed').value) || 1)));
    if (!P.st()) start(1); else { P.sc = P.M[P.mid].gen(P.st().seed); render(); }
  };
  return P;
})();
