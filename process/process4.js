'use strict';
// 미션 7: 6~7단계 (부적합 처리, 공정능력 평가)
(() => {
const U = window.PU, G = () => window.PROC_GEN, S = () => PROC_STD, { esc, fb, table } = U;

// 6단계: 격리된 부적합품 처리 순서 · 재작업품 혼입 함정
U.views[5] = () => {
  const run = U.run, a = run.ans;
  const h = '<div class="card"><h2>7-6. 부적합품 처리</h2>' +
    '<p class="muted">격리 구역에 보류품이 이동되었습니다. 현장에는 이미 재작업을 마친 팔레트 1개(48개)가 합격품 팔레트 옆에 있습니다.</p>' +
    '<label>① 부적합품 식별·격리' + U.sel('ncA', [['', '선택'], ['red', '적색 라벨 부착 후 격리 구역으로 이동'], ['mark', '현장에 두고 "확인중" 메모만 부착'], ['mix', '합격품 팔레트 뒤쪽에 임시 보관']]) + '</label>' +
    '<label>② 보류품 처리 방법' + U.sel('ncB', [['', '선택'], ['sort', '전수 선별 후 양품만 재검사 합격 처리, 불량은 폐기·재작업'], ['ship', '출하 일정이 급하니 샘플 검사 후 일괄 출하'], ['scrap', '검사 없이 전량 폐기']]) + '</label>' +
    '<label>③ 재작업 완료 팔레트' + U.sel('ncC', [['', '선택'], ['recheck', '재검사 후 합격 확인된 것만 합격품으로 이동'], ['move', '재작업했으므로 바로 합격품 팔레트에 합침'], ['tag', '재작업 표기만 하고 별도 보관']]) + '</label>' +
    '<p><button class="primary" data-act="check6">처리 제출</button></p></div>';
  return h + (run.fb6 || '');
};
U.checks.check6 = () => {
  const run = U.run, a = run.ans;
  if (!a.ncA || !a.ncB || !a.ncC) return fb('bad', '3개 항목을 모두 선택하세요.');
  const rule = [['ncA', 'red', '적색 라벨과 격리 구역은 오인 사용을 막는 기본 원칙입니다.', '식별과 격리가 불충분하면 합격품과 섞여 유출됩니다.'],
    ['ncB', 'sort', '전수 선별 후 양품만 재검사로 되살리는 것이 맞습니다.', '샘플 검사 후 일괄 출하나 검사 없는 폐기는 부적합입니다. 선별이 원칙입니다.'],
    ['ncC', 'recheck', '재작업품은 반드시 재검사 합격 후에 합격품으로 이동합니다.', '재작업품이 합격품에 섞이면 이력이 사라지고 클레임 때 추적이 불가능합니다.']];
  let out = '', c = 0;
  rule.forEach(r => { const ok = a[r[0]] === r[1]; if (ok) c++; out += fb(ok ? 'good' : 'bad', ok ? r[2] : r[3]); });
  if (a.ncC === 'move') run.mixRework = true;
  run.score.push({ s: 6, c, t: 3 }); U.save(); return out + U.next('다음: 공정능력 평가');
};

// 7단계: Cp/Cpk 계산 후 대책 판단
U.views[6] = () => {
  const run = U.run, cap = G().evalChart(run.sc).cap, h0 = S().chars[0];
  const h = '<div class="card"><h2>7-7. 공정능력 평가 (홀 직경)</h2><div class="doc">규격 ' + h0.low + ' ~ ' + h0.high + ' mm · 군 ' + run.sc.chart.groups.length + '개, 측정 ' + cap.n + '개<br>평균 x̄ = ' + cap.mean + ' · 표준편차 s = ' + cap.sd + '<br>Cpk = min[(USL − x̄)/3s, (x̄ − LSL)/3s]. 양산 목표 Cpk ≥ ' + S().cpk.target + '</div>' +
    '<label>Cpk 값을 입력하세요 (소수 둘째 자리)<input type="number" step="0.01" data-k="cpkIn" value="' + esc(run.ans.cpkIn || '') + '" style="width:140px"></label>' +
    '<label>조치 판단' + U.sel('capV', [['', '선택'], ['release', '양산 유지(목표 충족)'], ['conditional', '조건부 유지: 검사 강화 + 개선 계획 수립'], ['sort', '전수 선별 병행 + 즉시 공정 개선']]) + '</label>' +
    '<p><button class="primary" data-act="check7">평가 제출</button></p></div>';
  return h + (run.fb7 || '');
};
U.checks.check7 = () => {
  const run = U.run, a = run.ans, cap = G().evalChart(run.sc).cap; if (a.cpkIn === undefined || a.cpkIn === '' || !a.capV) return fb('bad', 'Cpk 값과 조치 판단을 모두 입력하세요.');
  const calcOk = Math.abs(Number(a.cpkIn) - cap.cpk) <= 0.05, want = G().cpkAction(cap.cpk), actOk = a.capV === want;
  const msg = { release: 'Cpk가 목표 이상이면 정상 관리하며 관리도를 계속 모니터링합니다.', conditional: '1.00 ≤ Cpk < 1.33이면 조건부입니다. 검사 빈도를 높이고 개선 계획과 기한을 세웁니다. "곧 개선"이라며 방치하면 안 됩니다.', sort: 'Cpk 1.00 미만이면 불량 발생이 예상됩니다. 전수 선별을 병행하며 즉시 공정을 개선합니다.' };
  let out = fb(calcOk ? 'good' : 'bad', calcOk ? 'Cpk 계산 정확 (' + cap.cpk + ').' : '계산이 다릅니다. 정답은 ' + cap.cpk + ' (x̄ ' + cap.mean + ', s ' + cap.sd + '). 치우침을 반영해 한쪽 거리가 짧은 쪽을 쓰세요.');
  out += fb(actOk ? 'good' : 'bad', (actOk ? '조치 판단 적절. ' : '조치 판단 재검토. ') + msg[want]);
  if (cap.cpk < S().cpk.caution && !actOk) run.capLeak = true;
  run.score.push({ s: 7, c: (calcOk ? 1 : 0) + (actOk ? 1 : 0), t: 2 });
  U.save(); return out + '<p><button class="primary" data-act="finish">결과 보기</button></p>';
};
})();
