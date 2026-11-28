'use strict';
// 미션 8 출하검사: 코어 + 1~2단계 (3~4단계는 oqc2.js)
window.OU = (() => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const KEY = 'oqc-mission-v1';
  const U = { $, esc, KEY, STEPS: ['1 샘플링 계획', '2 측정·판정', '3 라벨·포장', '4 출하 결정'], run: null, views: [], checks: {} };
  U.fb = (cls, html) => '<div class="fb ' + cls + '">' + html + '</div>';
  U.table = (heads, rows) => '<div class="wrap"><table><thead><tr>' + heads.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  U.sel = (k, opts) => '<select data-k="' + k + '">' + opts.map(o => '<option value="' + o[0] + '"' + ((U.run.ans[k] || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
  U.done = s => U.run.score.some(x => x.s === s);
  U.save = () => { try { localStorage.setItem(KEY, JSON.stringify(U.run)); } catch {} };
  U.carry = () => { try { return JSON.parse(localStorage.getItem('proc-mission-result')) || null; } catch { return null; } };
  U.next = label => '<p><button class="primary" data-act="next">' + label + '</button></p>';
  return U;
})();

(() => {
const U = window.OU, { esc, fb, table } = U, G = () => window.OQC_GEN, S = () => OQC_STD;

U.views[0] = () => {
  const run = U.run, sc = run.sc, a = run.ans;
  const h = '<div class="card"><h2>8-1. 출하 LOT 확인과 샘플링 계획 · ' + esc(sc.date) + '</h2>' +
    '<div class="msg">물류팀: "' + esc(sc.po) + ' ' + esc(S().part.cust) + ' 납품분 ' + sc.lotSize + '개(LOT ' + esc(sc.lot) + ') 포장 완료, 오늘 17시 트럭 출발입니다."</div>' +
    (sc.carried ? '<div class="doc"><b>미션 7 연동</b>: 공정 단계에서의 선택(격리 범위, 재작업 관리, 이상 신호 대응 등)이 이 LOT의 품질에 반영되어 있습니다.</div>' : '') +
    '<p class="muted">품번 ' + esc(S().part.no) + ' · 치수는 Major(AQL ' + S().aql.major + '), 외관은 Minor(AQL ' + S().aql.minor + '). 표(ISO 2859-1 계열 교육용 구현)에서 시료 수와 Ac를 구하세요.</p>' +
    '<div class="grid2"><label>치수 시료 수 n<input type="number" data-k="nMaj" value="' + esc(a.nMaj || '') + '"></label><label>치수 합격판정개수 Ac<input type="number" data-k="acMaj" value="' + esc(a.acMaj || '') + '"></label>' +
    '<label>외관 시료 수 n<input type="number" data-k="nMin" value="' + esc(a.nMin || '') + '"></label><label>외관 합격판정개수 Ac<input type="number" data-k="acMin" value="' + esc(a.acMin || '') + '"></label></div>' +
    '<p><button class="primary" data-act="check1">샘플링 계획 제출</button></p></div>';
  return h + (run.fb1 || '');
};
U.checks.check1 = () => {
  const run = U.run, a = run.ans, p = run.sc.plan;
  if (['nMaj', 'acMaj', 'nMin', 'acMin'].some(k => a[k] === undefined || a[k] === '')) return fb('bad', '4개 값을 모두 입력하세요.');
  const f = [['치수 n', a.nMaj, p.major.n], ['치수 Ac', a.acMaj, p.major.ac], ['외관 n', a.nMin, p.minor.n], ['외관 Ac', a.acMin, p.minor.ac]];
  let c = 0, out = '';
  f.forEach(x => { const ok = Number(x[1]) === x[2]; if (ok) c++; out += fb(ok ? 'good' : 'bad', x[0] + ': ' + (ok ? '정확 (' + x[2] + ')' : '정답 ' + x[2] + ' (입력 ' + esc(x[1]) + ')')); });
  run.score.push({ s: 1, c, t: 4 }); U.save(); return out + U.next('다음: 측정·판정');
};

U.views[1] = () => {
  const run = U.run, sc = run.sc, p = sc.plan, gg = S().gages.find(x => x.id === sc.gage);
  const rows = sc.data.hole.map((v, i) => { const f = sc.data.flange[i], ho = v < 9.9 || v > 10.1, fo = f < 24.7 || f > 25.3;
    return '<tr><td>' + (i + 1) + '</td><td class="' + (ho ? 'out' : '') + '">' + v + '</td><td class="' + (fo ? 'out' : '') + '">' + f + '</td></tr>'; });
  const vis = Object.entries(sc.visual).map(e => '<tr><td>' + esc(e[0]) + '</td><td>' + e[1] + '</td></tr>');
  const h = '<div class="card"><h2>8-2. 측정·외관 검사와 LOT 판정</h2>' +
    '<div class="doc">측정 기록의 사용 측정기: <b>' + esc(gg.name) + '</b> · 교정 유효기한 ' + esc(gg.due) + ' (검사일 ' + esc(sc.date) + ')<br>교정이 만료된 측정기의 결과는 무효입니다.</div>' +
    '<h3>치수 (시료 ' + p.major.n + '개, Ac ' + p.major.ac + ') · 공차: 홀 9.90~10.10 / 플랜지 24.7~25.3</h3>' +
    '<details open><summary>측정값 보기</summary>' + table(['#', '홀 직경(mm)', '플랜지 높이(mm)'], rows) + '</details>' +
    '<h3>외관 불량 (시료 ' + p.minor.n + '개, Ac ' + p.minor.ac + ')</h3>' + table(['유형', '불량 수'], vis) +
    '<label>LOT 판정' + U.sel('v2', [['', '선택'], ['accept', '합격'], ['reject', '불합격']]) + '</label>' +
    '<p><button class="primary" data-act="check2">판정 제출</button></p></div>';
  return h + (run.fb2 || '');
};
U.checks.check2 = () => {
  const run = U.run, a = run.ans, ev = G().evaluate(run.sc);
  if (!a.v2) return fb('bad', 'LOT 판정을 선택하세요.');
  const truth = ev.issues.length ? 'reject' : 'accept';
  let out = '', c = 0;
  if (ev.issues.some(x => x.code === 'gage')) out += fb('', '측정기 교정이 만료되어 이 측정 결과로는 합격 판정을 할 수 없습니다. 교정 유효한 측정기로 재측정한 뒤 판정합니다.');
  if (a.v2 === truth) { c++; out += fb('good', '판정 적절. ' + (ev.issues.length ? esc(ev.issues.map(x => x.text).join(' / ')) : '치수·외관 모두 Ac 이내.')); }
  else if (truth === 'reject') { out += fb('bad', '불량 LOT를 합격 처리했습니다(유출). ' + esc(ev.issues.map(x => x.text).join(' / '))); run.leak = true; }
  else out += fb('bad', '문제없는 LOT를 불합격 처리했습니다. 납기 지연을 부릅니다.');
  run.score.push({ s: 2, c, t: 1 }); U.save(); return out + U.next('다음: 라벨·포장 확인');
};
})();
