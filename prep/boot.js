'use strict';
// 모든 미션 스크립트가 로드된 뒤 시작한다.
(() => {
  const P = window.PP, q = Number(new URLSearchParams(location.search).get('m')) || 0;
  const names = [[0, '0 오리엔테이션'], [1, '1 신규 프로젝트'], [13, 'DIA·PIA'], [14, 'DFMEA'], [15, 'DV'], [2, '2 PFMEA'], [3, '3 관리계획서'], [4, '4 측정시스템'], [16, 'PV'], [17, 'PRA'], [5, '5 PPAP'], [18, 'SRA'], [9, '9 4M 변경'], [10, '10 클레임 8D'], [11, '11 심사'], [12, '12 최종 리포트']];
  document.getElementById('tabs').innerHTML = names.map(n => '<a href="index.html?m=' + n[0] + '" class="' + (n[0] === q ? 'on' : '') + '">' + n[1] + '</a>').join('');
  P.boot();
})();
