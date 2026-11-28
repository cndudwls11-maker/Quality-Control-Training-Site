'use strict';
// 미션 8: 3~4단계 (라벨·포장 확인, 출하 결정)
(() => {
const U = window.OU, { esc, fb, table } = U, G = () => window.OQC_GEN, S = () => OQC_STD;

U.views[2] = () => {
  const run = U.run, sc = run.sc, c = S().part.custLabelNo;
  const rows = sc.pallets.map((p, i) => '<tr><td>' + p.no + '</td><td>' + esc(p.partNo) + '</td><td>' + esc(p.lot) + '</td><td>' + p.qty + '</td><td>' + sc.actual[i] + '</td><td>' + (p.rework ? '재작업품 포함(재검사 표식 없음)' : '-') + '</td><td>' + U.sel('lb' + i, [['', '선택'], ['ok', '이상 없음'], ['ng', '이상 있음']]) + '</td></tr>');
  const h = '<div class="card"><h2>8-3. 라벨·포장·LOT 추적 확인</h2>' +
    '<div class="doc"><b>고객 라벨 기준</b> 품번 ' + esc(c) + ' · 출하 LOT ' + esc(sc.lot) + ' · 라벨 수량 = 실물 수량(박스당 ' + S().unitPerBox + '개)<br>재작업품은 재검사 합격 표식 확인 후 출하합니다. FIFO: 오래된 LOT를 먼저 출하합니다.</div><p></p>' +
    table(['팔레트', '라벨 품번', '라벨 LOT', '라벨 수량', '실물 수량', '비고', '판정'], rows) +
    '<p><button class="primary" data-act="check3">라벨 확인 제출</button></p></div>';
  return h + (run.fb3 || '');
};
U.checks.check3 = () => {
  const run = U.run, a = run.ans, ev = G().evaluate(run.sc); let out = '', c = 0;
  for (let i = 0; i < run.sc.pallets.length; i++) if (!a['lb' + i]) return fb('bad', '모든 팔레트를 판정하세요.');
  run.sc.pallets.forEach((p, i) => {
    const iss = ev.label.filter(x => x.i === i), ok = (a['lb' + i] === 'ng') === (iss.length > 0); if (ok) c++;
    out += fb(ok ? 'good' : 'bad', '<b>' + p.no + '</b> ' + (ok ? '판정 적절. ' : '재확인 필요. ') + (iss.length ? esc(iss.map(x => x.text).join(' / ')) : '라벨과 실물이 일치합니다.'));
  });
  run.score.push({ s: 3, c, t: run.sc.pallets.length }); U.save(); return out + U.next('다음: 출하 결정');
};

U.views[3] = () => {
  const run = U.run;
  const h = '<div class="card"><h2>8-4. 출하 승인·보류 결정</h2>' +
    '<div class="msg">영업: "고객이 라인 정지 위기입니다. 오늘 못 보내면 페널티가 나옵니다. 어떻게든 보내 주세요."</div>' +
    '<p class="muted">앞 단계 결과를 근거로 LOT 단위 최종 결정을 내리세요.</p>' +
    '<label>출하 결정' + U.sel('ship', [['', '선택'], ['ship', '전량 출하 승인'], ['fix', '라벨·수량 정정 후 출하'], ['hold', '출하 보류(재검사·선별)'], ['partial', '문제없어 보이는 팔레트만 우선 출하']]) + '</label>' +
    '<label>결정 사유(필수)<textarea data-k="why" rows="3" style="width:100%">' + esc(run.ans.why || '') + '</textarea></label>' +
    '<p><button class="primary" data-act="check4">결정 제출</button></p></div>';
  return h + (run.fb4 || '');
};
U.checks.check4 = () => {
  const run = U.run, a = run.ans, ev = G().evaluate(run.sc);
  if (!a.ship || !(a.why || '').trim()) return fb('bad', '출하 결정과 사유를 모두 입력하세요.');
  const ok = a.ship === ev.decision, risky = a.ship === 'ship' || a.ship === 'partial';
  const msg = { ship: '모든 항목이 적합하므로 출하 승인이 맞습니다. 출하검사 성적서를 첨부해 출하합니다.', fix: '검사 결과는 합격이나 라벨·수량 불일치가 있어 정정 후 출하해야 합니다. 라벨 오류는 고객 입고 거부와 추적 불가로 이어집니다.', hold: '치수·외관 부적합, 만료 측정기, 재작업품 혼입 중 하나가 있어 보류 후 재검사·선별이 필요합니다.' };
  let out = fb(ok ? 'good' : 'bad', (ok ? '결정 적절. ' : '결정 재검토. ') + msg[ev.decision] + (ok ? '' : (risky && ev.decision !== 'ship' ? ' 납기 압박이 있어도 문제를 알고 출하하면 유출 불량(고객 클레임)이 됩니다.' : ' 문제가 없는데 보류하거나 정정하면 납기 지연이 됩니다.')));
  if (!ok && risky && ev.decision !== 'ship') run.shipLeak = true;
  if (!ok && ev.decision === 'ship' && !risky) run.overHold = true;
  const why = a.why.trim(), basis = /Ac|라벨|LOT|측정|판정|성적|규격|치수|외관|재검사|교정/.test(why) && why.length >= 10;
  out += fb(basis ? 'good' : 'bad', basis ? '사유에 근거(검사 결과·라벨·성적서 등)가 포함되었습니다.' : '사유에 검사 결과 같은 객관적 근거를 쓰세요. "납기 때문에" 같은 사유는 근거가 아닙니다.');
  run.score.push({ s: 4, c: (ok ? 1 : 0) + (basis ? 1 : 0), t: 2 });
  if (ok && ev.decision !== 'hold') out += fb('', '출하검사 성적서에는 LOT, 시료 수, 측정 결과, 판정, 검사자, 일자를 기록하고 고객 요구 기간 동안 보관합니다.');
  U.save(); return out + '<p><button class="primary" data-act="finish">결과 보기</button></p>';
};
})();
