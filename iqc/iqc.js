'use strict';
(() => {
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const KEY = 'iqc-mission-v1';
const STEPS = ['1 입고 접수', '2 서류 확인', '3 검사 수준', '4 샘플링·측정', '5 판정·처리', '6 SCAR'];
let run = null;

function newRun(seed) {
  run = { seed, step: 0, sc: IQC_GEN.generateScenario(seed), ans: {}, score: [] };
  // 담당자가 평소 쓰던 측정기가 미리 선택되어 있음(교정 만료 함정 LOT는 만료 측정기)
  run.sc.lots.forEach((l, i) => { if (l.trap === 'gageExpired') run.ans['g' + i] = 'MIC2'; });
  save(); render();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(run)); } catch {} }
function load() { try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && r.sc) run = r; } catch {} }
const fb = (cls, html) => '<div class="fb ' + cls + '">' + html + '</div>';
const issuesOf = (lot, stage) => IQC_GEN.evaluateLot(lot).issues.filter(i => i.stage === stage);
const table = (heads, rows) => '<div class="wrap"><table><thead><tr>' + heads.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
const yn = (name, val) => '<select data-k="' + name + '"><option value="">선택</option><option value="ok"' + (val === 'ok' ? ' selected' : '') + '>이상 없음</option><option value="ng"' + (val === 'ng' ? ' selected' : '') + '>이상 있음</option></select>';

function stepReceive() {
  const sc = run.sc, a = run.ans;
  const rows = sc.lots.map((l, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(l.heat) + '</td><td>' + esc(l.lotNo) + '</td><td>' + esc(l.labelLot) + '</td><td>' + l.poQty + '</td><td>' + l.deliveredQty + '</td><td>' + yn('r' + i, a['r' + i]) + '</td></tr>');
  let h = '<div class="card"><h2>1. 입고 접수 · ' + esc(sc.date) + ' 09:00</h2>' +
    '<div class="msg">생산 관리: "대성스틸 코일 ' + sc.lots.length + '건 도착했습니다. 오전 중 투입 가능할까요?"</div>' +
    '<p class="muted">PO ' + esc(sc.po) + ' · 품목 ' + esc(IQC_STD.part.name) + ' (' + esc(IQC_STD.part.grade) + ')<br>납품서 LOT와 코일 라벨 LOT, PO 수량과 실입고 수량을 대조하세요. (수량 단위: 코일 수)</p>' +
    table(['#', 'Heat No.', '납품서 LOT', '코일 라벨 LOT', 'PO 수량', '실입고', '판정'], rows) +
    '<p><button class="primary" data-act="check1">대조 결과 제출</button></p></div>';
  if (run.fb1) h += run.fb1;
  return h;
}
function checkReceive() {
  const a = run.ans; let out = '', allDone = true, correct = 0;
  run.sc.lots.forEach((l, i) => {
    const v = a['r' + i]; if (!v) { allDone = false; return; }
    const iss = issuesOf(l, 'receive'), truth = iss.length ? 'ng' : 'ok';
    if (v === truth) { correct++; out += fb('good', '<b>LOT ' + esc(l.lotNo) + '</b> 판정 적절. ' + (iss.length ? esc(iss.map(x => x.text).join(' / ')) + ' → 입고 보류 후 협력사 확인.' : '')); }
    else out += fb('bad', '<b>LOT ' + esc(l.lotNo) + '</b> ' + (iss.length ? '놓친 이상: ' + esc(iss.map(x => x.text).join(' / ')) + '. 품명·LOT 불일치 자재는 추적성을 잃으므로 검사 전 보류가 원칙입니다.' : '이상이 없는데 이상으로 판단했습니다. 불필요한 보류는 생산 지연으로 이어집니다.'));
  });
  if (!allDone) return fb('bad', '모든 LOT의 판정을 선택하세요.');
  run.score.push({ s: 1, c: correct, t: run.sc.lots.length });
  run.step1done = true; save();
  return out + '<p><button class="primary" data-act="next">다음: 서류 확인</button></p>';
}

function stepDocs() {
  const a = run.ans, S = IQC_STD;
  const rows = run.sc.lots.map((l, i) => '<tr><td>' + esc(l.lotNo) + '</td><td>' + l.cert.ys + '</td><td>' + l.cert.ts + '</td><td>' + l.cert.el + '</td><td>' + l.cert.P + '</td><td>' + l.cert.S + '</td><td>' + esc(l.cert.date) + '</td><td>' + yn('d' + i, a['d' + i]) + '</td></tr>');
  let h = '<div class="card"><h2>2. 서류 확인 · 재질 시험성적서(Mill Sheet)</h2>' +
    '<div class="doc"><b>규격 기준</b> ' + esc(S.part.grade) + '<br>항복강도 ' + S.items[2].low + ' MPa 이상 · 인장강도 ' + S.items[3].low + '~' + S.items[3].high + ' MPa · 연신율 ' + S.items[4].low + '% 이상 · P ≤ ' + S.chem.P + '% · S ≤ ' + S.chem.S + '%<br>성적서 발행일은 입고일(' + esc(run.sc.date) + ') 이전이어야 합니다.</div>' +
    '<p></p>' + table(['LOT', '항복(MPa)', '인장(MPa)', '연신(%)', 'P(%)', 'S(%)', '발행일', '판정'], rows) +
    '<p><button class="primary" data-act="check2">서류 확인 결과 제출</button></p></div>';
  if (run.fb2) h += run.fb2;
  return h;
}
function checkDocs() {
  const a = run.ans; let out = '', allDone = true, correct = 0;
  run.sc.lots.forEach((l, i) => {
    const v = a['d' + i]; if (!v) { allDone = false; return; }
    const iss = issuesOf(l, 'docs'), truth = iss.length ? 'ng' : 'ok';
    if (v === truth) correct++;
    out += fb(v === truth ? 'good' : 'bad', '<b>LOT ' + esc(l.lotNo) + '</b> ' + (v === truth ? '적절. ' : '재확인 필요. ') + (iss.length ? esc(iss.map(x => x.text).join(' / ')) + ' → 규격 하한 근처 값이나 날짜 역전은 성적서 신뢰성 문제이므로 협력사에 확인을 요청합니다.' : '성적서 항목이 모두 규격 안에 있습니다.'));
  });
  if (!allDone) return fb('bad', '모든 LOT의 판정을 선택하세요.');
  run.score.push({ s: 2, c: correct, t: run.sc.lots.length }); save();
  return out + '<p><button class="primary" data-act="next">다음: 검사 수준 결정</button></p>';
}

function stepLevel() {
  const S = IQC_STD, a = run.ans;
  const opts = [['cert', '성적서 확인 위주(무검사 근접)'], ['sample', '정규 샘플링 검사'], ['tight', '강화 검사(AQL 엄격 또는 전수)']];
  let h = '<div class="card"><h2>3. 검사 수준 결정</h2>' +
    '<div class="doc"><b>협력사</b> ' + esc(S.supplier.name) + ' · 등급 ' + S.supplier.grade + '<br>' + esc(S.supplier.note) + '<br>품목 중요도: 두께·경도는 기능 치수(Major, AQL ' + S.aqlChoice.major + '), 외관은 Minor(AQL ' + S.aqlChoice.minor + ')</div>' +
    '<h3>협력사 평가 기준(예시)</h3>' + table(['등급', '조건', '검사 방식'], ['<tr><td>A</td><td>6개월 PPM 300 이하, 변경 통보 준수</td><td>성적서 확인 + 축소 샘플</td></tr>', '<tr><td>B</td><td>PPM 300~1,500</td><td>정규 샘플링</td></tr>', '<tr><td>C</td><td>PPM 1,500 초과 또는 변경 무통보</td><td>강화 검사</td></tr>']) +
    '<label>검사 수준 선택<select data-k="level"><option value="">선택</option>' + opts.map(o => '<option value="' + o[0] + '"' + (a.level === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>' +
    '<label>선택 사유(필수)<textarea data-k="levelWhy" rows="2" style="width:100%">' + esc(a.levelWhy || '') + '</textarea></label>' +
    '<button class="primary" data-act="check3">결정 제출</button></div>';
  if (run.fb3) h += run.fb3;
  return h;
}
function checkLevel() {
  const a = run.ans;
  if (!a.level || !(a.levelWhy || '').trim()) return fb('bad', '검사 수준과 사유를 모두 입력하세요.');
  let c = a.level === 'sample' ? 1 : 0;
  const msg = { sample: '등급 B 협력사이며 PPM이 기준 범위이므로 정규 샘플링이 적절합니다. 변경 통보 지연 이력이 있어 입고 시 변경점 확인도 병행하세요.', cert: '변경 통보가 지연된 이력이 있고 PPM이 낮지 않아 성적서만으로는 위험합니다. 성적서 위주 검사는 등급 A 협력사에 적용합니다.', tight: '과잉일 수 있습니다. 등급 B는 정규 샘플링이 기본이며, 서류 단계에서 이상이 나온 LOT만 강화로 전환하는 것이 일반적입니다. 전수 검사는 납기와 인력 부담이 큽니다.' }[a.level];
  run.score.push({ s: 3, c, t: 1 }); save();
  return fb(c ? 'good' : 'bad', msg) + '<p><button class="primary" data-act="next">다음: 샘플링·측정</button></p>';
}

function stepMeasure() {
  const S = IQC_STD, a = run.ans, lots = run.sc.lots;
  let h = '<div class="card"><h2>4. 샘플링·측정</h2><p class="muted">LOT 크기(코일 수)로 시료 수와 합격 판정 개수(Ac/Re)를 확인하고, 측정기를 선택한 뒤 측정값을 확인합니다. 측정 데이터는 가상 생성값입니다.</p>';
  h += table(['측정기', '교정 유효기한', '상태'], S.gages.map(g => '<tr><td>' + esc(g.name) + '</td><td>' + g.due + '</td><td>' + (g.ok ? '<span class="ok">유효</span>' : '<span class="ng">만료</span>') + '</td></tr>'));
  lots.forEach((l, i) => {
    const p = l.plan;
    h += '<h3>LOT ' + esc(l.lotNo) + ' · ' + l.coils + '개</h3>' +
      '<div class="doc">Major(AQL ' + S.aqlChoice.major + '): 시료 문자 ' + p.major.letter + ' → <b>n=' + p.major.n + ', Ac ' + p.major.ac + ' / Re ' + p.major.re + '</b><br>Minor(AQL ' + S.aqlChoice.minor + '): n=' + p.minor.n + ', Ac ' + p.minor.ac + ' / Re ' + p.minor.re + '</div>' +
      '<label>사용할 마이크로미터<select data-k="g' + i + '">' + ['', ...S.gages.filter(g => g.id.startsWith('MIC')).map(g => g.id)].map(id => '<option value="' + id + '"' + ((a['g' + i] || '') === id ? ' selected' : '') + '>' + (id ? S.gages.find(g => g.id === id).name : '선택') + '</option>').join('') + '</select></label>';
    if (a['g' + i]) {
      const g = S.gages.find(x => x.id === a['g' + i]);
      if (!g.ok) h += fb('bad', '교정 만료 계측기입니다. 이 측정기의 결과는 무효이며, 사용 전 교정 유효기한 확인이 필수입니다. 유효한 측정기를 선택하세요.');
      else h += measureTable(l);
    }
  });
  h += '<p><button class="primary" data-act="check4">측정 완료, 판정으로 이동</button></p></div>';
  return h;
}
function measureTable(l) {
  const S = IQC_STD, n = l.plan.major.n;
  const head = ['#', '두께(mm)', '폭(mm)', '경도(HRB)'];
  const rows = [];
  for (let i = 0; i < n; i++) {
    const cell = (k, v) => { const it = S.items.find(x => x.id === k); return '<td class="' + (v < it.low || v > it.high ? 'out' : '') + '">' + v + '</td>'; };
    rows.push('<tr><td>' + (i + 1) + '</td>' + cell('thk', l.data.thk[i]) + cell('wid', l.data.wid[i]) + cell('hard', l.data.hard[i]) + '</tr>');
  }
  const vis = Object.entries(l.visual).filter(e => e[1]).map(e => e[0] + ' ' + e[1] + '건').join(', ') || '없음';
  return '<details><summary>측정값 ' + n + '개 보기 (규격: 두께 ' + S.items[0].low + '~' + S.items[0].high + ', 폭 ' + S.items[1].low + '~' + S.items[1].high + ', 경도 ' + S.items[5].low + '~' + S.items[5].high + ')</summary>' + table(head, rows) + '</details><p class="muted">외관 검사(n=' + l.plan.minor.n + ') 결과: ' + esc(vis) + '</p>';
}
function checkMeasure() {
  const lots = run.sc.lots, gOk = i => { const g = IQC_STD.gages.find(x => x.id === run.ans['g' + i]); return g && g.ok; };
  if (lots.some((l, i) => !run.ans['g' + i])) return fb('bad', '모든 LOT에서 측정기를 선택하세요.');
  if (lots.some((l, i) => !gOk(i))) { run.gageBlocked = true; save(); return fb('bad', '교정이 만료된 측정기가 선택된 LOT가 있습니다. 유효한 측정기로 교체하세요.'); }
  lots.forEach((l, i) => { l.gageChosen = run.ans['g' + i]; });
  const trapCount = lots.filter(l => l.trap === 'gageExpired').length;
  run.score.push({ s: 4, c: lots.length - (run.gageBlocked ? trapCount : 0), t: lots.length });
  run.step = 4; save(); render(); return '';
}


function stepJudge() {
  const a = run.ans;
  const disp = [['', '선택'], ['return', '반품'], ['sort', '선별 후 사용'], ['concession', '특채(조건부 사용)']];
  let h = '<div class="card"><h2>5. 판정·부적합 처리</h2>' +
    '<div class="msg">생산 팀장: "오늘 14시 라인 투입분인데, 이번 LOT 그냥 쓰면 안 될까요? 재고가 없습니다."</div>' +
    '<p class="muted">각 LOT의 최종 판정을 내리세요. 불합격이면 처리 방법도 선택합니다. 판정 근거는 앞 단계의 측정 결과와 서류 확인에 있습니다.</p>';
  const sel = (k, opts) => '<select data-k="' + k + '">' + opts.map(o => '<option value="' + o[0] + '"' + ((a[k] || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
  const rows = run.sc.lots.map((l, i) => '<tr><td>' + esc(l.lotNo) + '</td><td>' + sel('j' + i, [['', '선택'], ['accept', '합격'], ['reject', '불합격']]) + '</td><td>' + sel('p' + i, disp) + '</td></tr>');
  h += table(['LOT', '판정', '불합격 시 처리'], rows) + '<p><button class="primary" data-act="check5">판정 제출</button></p></div>';
  if (run.fb5) h += run.fb5;
  return h;
}
function checkJudge() {
  const a = run.ans; let out = '', correct = 0; const leaks = [];
  for (let i = 0; i < run.sc.lots.length; i++) if (!a['j' + i] || (a['j' + i] === 'reject' && !a['p' + i])) return fb('bad', '모든 LOT의 판정과 불합격 LOT의 처리 방법을 선택하세요.');
  run.sc.lots.forEach((l, i) => {
    const ev = IQC_GEN.evaluateLot(l), v = a['j' + i], pr = a['p' + i];
    const detail = ev.issues.length ? '<br>근거: ' + esc(ev.issues.map(x => x.text).join(' / ')) : '';
    if (v === ev.verdict) {
      correct++;
      if (v === 'reject' && pr === 'concession') { leaks.push(l.lotNo); out += fb('bad', '<b>LOT ' + esc(l.lotNo) + '</b> 판정은 맞지만 <b>특채</b>는 위험합니다. 고객 승인 없이 부적합품을 사용하면 유출 불량이 되고, 이후 클레임의 유출 원인이 됩니다.' + detail); }
      else out += fb('good', '<b>LOT ' + esc(l.lotNo) + '</b> ' + (v === 'accept' ? '합격 판정 적절.' : '불합격 판정 적절. 처리: ' + ({ return: '반품', sort: '선별(비용은 협력사와 협의)' }[pr]) + '.') + detail);
    } else if (v === 'accept') { leaks.push(l.lotNo); out += fb('bad', '<b>LOT ' + esc(l.lotNo) + '</b> 불량을 합격으로 판정했습니다(유출).' + detail); }
    else out += fb('bad', '<b>LOT ' + esc(l.lotNo) + '</b> 이상이 없는 LOT를 불합격 처리했습니다. 불필요한 반품은 납기 지연과 협력사 신뢰 하락을 부릅니다.');
  });
  run.leaks = leaks; run.score.push({ s: 5, c: correct, t: run.sc.lots.length }); save();
  return out + '<p><button class="primary" data-act="next">다음: 협력사 조치(SCAR)</button></p>';
}

function stepScar() {
  const a = run.ans, rej = run.sc.lots.filter(l => IQC_GEN.evaluateLot(l).verdict === 'reject');
  if (!rej.length) return '<div class="card"><h2>6. SCAR</h2><p>불합격 LOT이 없어 시정조치 요구서는 필요하지 않습니다.</p><button class="primary" data-act="finish">결과 보기</button></div>';
  const l = rej[0], iss = IQC_GEN.evaluateLot(l).issues;
  const f = (k, label, ph) => '<label>' + label + '<textarea data-k="' + k + '" rows="2" style="width:100%" placeholder="' + ph + '">' + esc(a[k] || '') + '</textarea></label>';
  return '<div class="card"><h2>6. 협력사 시정조치 요구서(SCAR)</h2><div class="doc">대상 LOT ' + esc(l.lotNo) + ' · Heat ' + esc(l.heat) + '<br>부적합 내용: ' + esc(iss.map(x => x.text).join(' / ')) + '</div>' +
    f('sc1', '1. 부적합 현상(사실·수량·규격)', '무엇이, 얼마나 규격을 벗어났는지') +
    f('sc2', '2. 즉시 봉쇄 요청', '협력사 재고·이동 중 물량 확인') +
    f('sc3', '3. 발생 원인 분석 요구', '왜 만들어졌는가') +
    f('sc4', '4. 유출 원인 분석 요구', '왜 협력사 출하검사에서 걸러지지 않았는가') +
    f('sc5', '5. 재발 방지 대책과 회신 기한', '영구 대책, 회신 기한(예: 초기 3일 / 최종 14일)') +
    '<button class="primary" data-act="check6">SCAR 제출</button></div>' + (run.fb6 || '');
}
function checkScar() {
  const a = run.ans, items = [['sc1', '부적합 현상'], ['sc2', '봉쇄 요청'], ['sc3', '발생 원인 분석'], ['sc4', '유출 원인 분석'], ['sc5', '재발방지·기한']];
  const miss = items.filter(i => !(a[i[0]] || '').trim());
  let out = ''; const c = items.length - miss.length;
  miss.forEach(m => out += fb('bad', '<b>' + m[1] + '</b> 항목이 비어 있습니다.' + (m[0] === 'sc4' ? ' 협력사가 왜 불량을 걸러내지 못했는지 묻지 않으면 같은 불량이 다시 유출됩니다.' : '')));
  if ((a.sc5 || '').trim() && !/\d/.test(a.sc5)) out += fb('bad', '회신 기한을 날짜나 일수로 명시하세요.');
  if (miss.length) { run.fb6 = out; save(); return false; }
  run.score.push({ s: 6, c, t: items.length });
  run.fb6 = (out || fb('good', 'SCAR의 5개 요소가 모두 포함되었습니다.')) + '<p><button class="primary" data-act="finish">결과 보기</button></p>'; save(); return true;
}


function summary() {
  const tot = run.score.reduce((s, x) => s + x.c, 0), max = run.score.reduce((s, x) => s + x.t, 0) || 1;
  const rows = run.score.map(x => '<tr><td>' + STEPS[x.s - 1] + '</td><td>' + x.c + ' / ' + x.t + '</td></tr>');
  let h = '<div class="card"><h2>결과 요약</h2>' + table(['단계', '점수'], rows) + '<p><b>총점 ' + tot + ' / ' + max + '</b> (' + Math.round(tot / max * 100) + '%)</p>';
  if (run.leaks && run.leaks.length) h += fb('bad', '<b>유출 위험 LOT: ' + esc(run.leaks.join(', ')) + '</b><br>이 LOT는 이후 미션(공정 이상, 고객 클레임 8D)에서 유출 원인으로 다시 등장합니다.');
  else h += fb('good', '불량 유출 없이 수입검사를 마쳤습니다.');
  return h + '<button data-act="restart">같은 시드 다시 풀기</button> <button class="primary" data-act="newseed">다른 입고 건</button> <a href="../process/index.html"><button class="primary">다음: 미션 7 공정검사·SPC</button></a></div>';
}

function render() {
  if (!run) return;
  $('seed').value = run.seed;
  $('runInfo').textContent = '입고일 ' + run.sc.date + ' · ' + run.sc.po;
  $('steps').innerHTML = STEPS.map((s, i) => '<span class="step ' + (run.done || i < run.step ? 'done' : i === run.step ? 'active' : '') + '">' + s + '</span>').join('');
  const views = [stepReceive, stepDocs, stepLevel, stepMeasure, stepJudge, stepScar];
  $('view').innerHTML = run.done ? summary() : views[run.step]();
}
function go(n) { run.step = n; save(); render(); window.scrollTo(0, 0); }
const done = s => run.score.some(x => x.s === s);
document.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.k; if (!k || !run) return;
  run.ans[k] = e.target.value; save();
  if (/^g\d/.test(k)) render();
});
document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.k;
  if (k && e.target.tagName === 'TEXTAREA' && run) { run.ans[k] = e.target.value; save(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b || !run) return;
  const act = b.dataset.act;
  if (act === 'check1' && !done(1)) { run.fb1 = checkReceive(); save(); render(); }
  else if (act === 'check2' && !done(2)) { run.fb2 = checkDocs(); save(); render(); }
  else if (act === 'check3' && !done(3)) { run.fb3 = checkLevel(); save(); render(); }
  else if (act === 'check4') {
    if (!done(4)) { const r = checkMeasure(); if (r) $('view').insertAdjacentHTML('beforeend', r); } else go(4);
  }
  else if (act === 'check5' && !done(5)) { run.fb5 = checkJudge(); save(); render(); }
  else if (act === 'check6' && !done(6)) { checkScar(); render(); }
  else if (act === 'next') go(run.step + 1);
  else if (act === 'finish') { run.done = true; save(); render(); }
  else if (act === 'restart') newRun(run.seed);
  else if (act === 'newseed') newRun(run.seed + 1);
});
$('newRun').addEventListener('click', () => newRun(Math.max(1, Number($('seed').value) || 1)));
load(); if (!run) newRun(1); else render();
})();

