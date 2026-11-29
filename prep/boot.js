'use strict';
// 모든 미션 스크립트가 로드된 뒤 시작한다.
(() => {
  const P = window.PP, q = Number(new URLSearchParams(location.search).get('m')) || 0;
  const names = ['0 오리엔테이션', '1 신규 프로젝트', '2 PFMEA', '3 관리계획서', '4 측정시스템', '5 PPAP'];
  document.getElementById('tabs').innerHTML = names.map((n, i) => '<a href="index.html?m=' + i + '" class="' + (i === q ? 'on' : '') + '">' + n + '</a>').join('');
  P.boot();
})();
