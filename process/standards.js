'use strict';
// 교육용 예시 기준입니다. 실제 업무에서는 고객 도면, 사내 관리계획서(Control Plan)가 우선합니다.
const PROC_STD = {
  part: { no: 'HB-BRK-2301', name: '도어 힌지 브래킷 (프레스 + 점용접)', rev: 'C', thickness: 2.6 },
  line: { name: 'PRESS-03 → WELD-02', pcsPerGroup: 60, groups: 25, shiftTotal: 1500 },
  // 검사 특성 (low/high = 도면 공차)
  chars: [
    { id: 'hole', name: '홀 직경', nominal: 10.0, low: 9.9, high: 10.1, unit: 'mm', method: '비전 측정기, 0.001mm', special: true },
    { id: 'flange', name: '플랜지 높이', nominal: 25.0, low: 24.7, high: 25.3, unit: 'mm', method: '하이트 게이지', special: false },
    { id: 'flat', name: '평탄도', nominal: 0, low: 0, high: 0.5, unit: 'mm', method: '정반 + 틈새 게이지', special: false }
  ],
  // 점용접: 너깃 직경 하한 4√t (교육용 예시)
  weld: { minNugget: 6.4, rule: '4√t (t=2.6mm → 약 6.4mm)', chisel: ['모재 파단(Plug pull-out)', '계면 파단(Interfacial)'] },
  // 관리도 기준(안정 공정에서 산정된 값) - 홀 직경, n=5
  chart: { n: 5, cl: 10.0, rbar: 0.0465, A2: 0.577, D3: 0, D4: 2.114, d2: 2.326 },
  cpk: { target: 1.33, caution: 1.0 },
  gages: [
    { id: 'VM01', name: '비전 측정기 VM-01', due: '2026-12-01' },
    { id: 'HG05', name: '하이트 게이지 HG-05', due: '2026-04-10' }
  ]
};
const PROC_LIMITS = (() => {
  const c = PROC_STD.chart;
  return { ucl: c.cl + c.A2 * c.rbar, lcl: c.cl - c.A2 * c.rbar, uclR: c.D4 * c.rbar, lclR: c.D3 * c.rbar, sigma: c.rbar / c.d2 };
})();

if (typeof module !== 'undefined') module.exports = { PROC_STD, PROC_LIMITS };
