'use strict';
// 미션 3: 관리계획서(Control Plan) 작성 - PFMEA 결과 연결, 방법·주기·대응계획
(() => {
const P = window.PP, { esc, fb, table } = P;
const ITEMS = [
  { id: 'c1', proc: '수입', ch: '소재 두께 2.45~2.75', cls: 'N', meth: 'mic', freq: 'lot', react: 'seg', why: '코일 LOT마다 마이크로미터로 확인하고, 이탈 시 LOT를 격리합니다.' },
  { id: 'c2', proc: '피어싱', ch: '홀 직경 Φ10.0±0.1', cls: 'SC', meth: 'vis', freq: 'h1', react: 'stop', why: '특별특성은 정밀한 측정기와 짧은 주기가 필요하며, 이탈 시 정지 후 선별합니다.' },
  { id: 'c3', proc: '벤딩', ch: '플랜지 높이 25.0±0.3', cls: 'N', meth: 'hg', freq: 'h2', react: 'seg', why: '일반 특성은 하이트게이지로 2시간마다 확인하면 충분합니다.' },
  { id: 'c4', proc: '점용접', ch: '너깃 직경 ≥ 6.4', cls: 'CC', meth: 'chisel', freq: 'h1', react: 'stop', why: '안전 특성은 파괴시험을 짧은 주기로 하고, 이탈 시 즉시 정지 후 마지막 양품 이후 전수 선별합니다.' },
  { id: 'c5', proc: '방청', ch: '방청 도막 5~12㎛', cls: 'N', meth: 'mag', freq: 'sh', react: 'seg', why: '도막 두께는 교대마다 두께계로 확인합니다.' }
];
const METH = [['', '선택'], ['mic', '마이크로미터'], ['vis', '비전 측정기'], ['hg', '하이트게이지'], ['chisel', '치즐(파괴) 시험'], ['mag', '와전류 두께계'], ['eye', '육안 확인']];
const FREQ = [['', '선택'], ['h1', '1시간마다 5개'], ['h2', '2시간마다 5개'], ['sh', '교대당 1회 5개'], ['lot', 'LOT마다 샘플링(AQL)'], ['once', '월 1회']];
const REACT = [['', '선택'], ['stop', '라인 정지, 마지막 양품 이후 전수 선별'], ['seg', '해당 LOT 격리, 선별 후 재검사'], ['note', '기록만 하고 계속 생산']];
const STEP = (name, key, opts, hint) => ({
  name, view: (st, sc) => '<p class="muted">' + hint + '</p>' + table(['공정', '관리 특성', '구분', 'PFMEA AP', '선택'], sc.items.map(x => '<tr><td>' + esc(x.proc) + '</td><td>' + esc(x.ch) + '</td><td>' + (x.cls === 'N' ? '일반' : x.cls) + '</td><td>' + (x.ap ? '<b class="ng">' + x.ap + '</b>' : '-') + '</td><td>' + P.sel(key + x.id, opts) + '</td></tr>')),
  check: (st, sc) => { const a = P.ans(); if (sc.items.some(x => !a[key + x.id])) return { html: '모든 행을 선택하세요.' };
    let c = 0, out = ''; sc.items.forEach(x => { const ok = a[key + x.id] === x[key === 'm_' ? 'meth' : key === 'f_' ? 'freq' : 'react']; if (ok) c++; else { out += fb('bad', '<b>' + esc(x.ch) + '</b>: ' + esc(x.why)); if (x.cls !== 'N' || x.ap) P.flag(key + x.id, x.ch + '의 관리계획을 불충분하게 세움'); } });
    return { c, t: sc.items.length, html: out || fb('good', '모두 적절합니다.') }; }
});
P.reg(3, {
  title: '관리계획서 작성', info: sc => 'PFMEA(미션 2) 결과 ' + (sc.linked ? '연동됨' : '미완료, 기본값 사용') + ' · 개정 Rev.A',
  gen: seed => { const r2 = P.res(2), r14 = P.res(14), r = r2 || r14, flags = (r2 ? r2.flags : []).concat(r14 ? r14.flags : []), ap = x => x.id === 'c4' && flags.some(f => f.startsWith('act_m5') || f === 'apMiss' || f === 'pfx_d5') ? 'H' : x.id === 'c2' && flags.some(f => f.startsWith('act_m2')) ? 'H' : '';
    return { linked: !!r, items: ITEMS.map(x => ({ ...x, ap: ap(x) })) }; },
  steps: [
    STEP('측정 방법 선택', 'm_', METH, '특성에 맞는 측정 방법을 선택하세요. 공차 대비 측정기 분해능은 1/10 이하가 원칙이고, 육안은 정량 특성에 쓰지 않습니다.'),
    STEP('검사 주기 선택', 'f_', FREQ, '특별특성(CC·SC)은 일반 특성보다 짧은 주기로 관리합니다. PFMEA에서 H였던 항목은 더 강화합니다.'),
    STEP('이상 시 대응 계획', 'r_', REACT, '이상 발생 시 대응 계획입니다. 안전·특별특성은 즉시 정지와 전수 선별이 원칙입니다.')
  ]
});
})();
