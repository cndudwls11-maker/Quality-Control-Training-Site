'use strict';
// 미션 7: 5단계 (이상 대응 - 라인 정지와 격리 범위)
(() => {
const U = window.PU, G = () => window.PROC_GEN, S = () => PROC_STD, { fb } = U;

U.views[4] = () => {
  const run = U.run, ev = G().evalChart(run.sc);
  const h = '<div class="card"><h2>7-5. 이상 대응 · 라인 정지와 격리 범위</h2>' +
    '<div class="msg">생산 팀장: "아직 한계 안에서 돌아가는데 정지까지 해야 합니까? 출하가 빠듯합니다."</div>' +
    '<p class="muted">검사 간격은 60개 단위입니다. ' + (ev.rules.length ? '관리도에서 이상 신호가 확인되었습니다.' : '관리도에 이상 신호는 없습니다.') + ' 정지 여부와 격리 범위를 결정하세요.</p>' +
    '<label>라인 조치' + U.sel('stopV', [['', '선택'], ['stop', '라인 정지 후 원인 조사'], ['go', '계속 가동, 검사 주기만 단축'], ['hold', '조정 없이 현 상태 유지']]) + '</label>' +
    '<label>격리·보류 범위' + U.sel('scopeV', [['', '선택'], ['none', '격리 없음'], ['one', '마지막 검사 군(60개)만'], ['since', '마지막 정상 검사 이후 생산분 전부'], ['all', '당일 생산분 전체(' + S().line.shiftTotal + '개)']]) + '</label>' +
    '<p><button class="primary" data-act="check5">대응 제출</button></p></div>';
  return h + (run.fb5 || '');
};
U.checks.check5 = () => {
  const run = U.run, a = run.ans, ev = G().evalChart(run.sc);
  if (!a.stopV || !a.scopeV) return fb('bad', '라인 조치와 격리 범위를 모두 선택하세요.');
  const stopOk = ev.stop ? a.stopV === 'stop' : a.stopV !== 'stop';
  const scopeOk = ev.stop ? a.scopeV === 'since' : a.scopeV === 'none';
  let out = '';
  if (ev.stop) {
    out += fb(stopOk ? 'good' : 'bad', stopOk ? '이상 신호 시 정지 후 원인 조사는 적절합니다.' : '이상 신호가 있는데 가동을 이어갔습니다. 부적합이 계속 생산되고 유출 위험이 커집니다.');
    out += fb(scopeOk ? 'good' : 'bad', scopeOk ? '격리 범위 적절. 마지막 정상 검사 이후 생산분은 전부 보류·선별합니다.' : (a.scopeV === 'all' ? '범위가 과합니다. 마지막 정상 검사 시점이 명확하면 그 이후분으로 한정합니다.' : '격리 범위가 좁습니다. 마지막 정상 검사 이후 생산분이 모두 의심 대상이라 좁게 잡으면 유출됩니다.'));
    if (!scopeOk && a.scopeV !== 'all') run.scopeNarrow = true;
  } else {
    out += fb(stopOk ? 'good' : 'bad', stopOk ? '이상 신호가 없어 가동 유지는 적절합니다.' : '신호가 없는데 정지했습니다. 불필요한 정지는 생산 손실입니다.');
    out += fb(scopeOk ? 'good' : 'bad', scopeOk ? '격리가 필요 없는 상태입니다.' : '이상이 없는데 격리했습니다. 과잉 격리는 비용입니다.');
  }
  run.score.push({ s: 5, c: (stopOk ? 1 : 0) + (scopeOk ? 1 : 0), t: 2 });
  U.save(); return out + U.next('다음: 부적합 처리');
};
})();
