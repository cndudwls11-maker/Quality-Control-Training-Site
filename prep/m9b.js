'use strict';
// 미션 9 (2/2): 4M 변경 대응 단계
(() => {
const P = window.PP, { esc, fb, table } = P, { T4, DOCS, POOL, SUP, VER, PPL } = window.M9;
const NM = { man: 'Man', machine: 'Machine', material: 'Material', method: 'Method' };
P.reg(9, {
  title: '4M 변경 대응', info: sc => '변경 신고 ' + sc.ch.length + '건' + (sc.sup ? ' · 협력사 무통보 변경 포함' : ''),
  gen: seed => {
    const r = P.rng(seed * 37 + 9); let leaks = []; try { const x = JSON.parse(localStorage.getItem('iqc-mission-v1')); leaks = (x && x.leaks) || []; } catch {}
    const pool = POOL.slice(), ch = [], n = leaks.length ? 2 : 3;
    while (ch.length < n) ch.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    if (leaks.length) ch.push(SUP); return { ch, sup: leaks.length > 0 };
  },
  steps: [
    { name: '변경 분류·통보', view: (st, sc) => '<div class="msg">생산팀: "이번 달 변경 건입니다. 4M 분류와 고객 통보 여부를 정해 주세요."</div>' +
      table(['변경 내용', '4M 분류', '고객 통보'], sc.ch.map(c => '<tr><td>' + esc(c.txt) + '</td><td>' + P.sel('t_' + c.id, T4) + '</td><td>' + P.sel('n_' + c.id, [['', '선택'], ['yes', '필요'], ['no', '불필요']]) + '</td></tr>')),
      check: (st, sc) => { const a = P.ans(); if (sc.ch.some(c => !a['t_' + c.id] || !a['n_' + c.id])) return { html: '모든 행을 선택하세요.' };
        let k = 0, out = ''; sc.ch.forEach(c => { if (a['t_' + c.id] === c.t) k++; else out += fb('bad', esc(c.txt) + ': ' + NM[c.t] + ' 변경입니다.');
          if (a['n_' + c.id] === c.notify) k++; else { out += fb('bad', esc(c.txt) + ': ' + esc(c.why)); if (c.notify === 'yes') P.flag('4mn_' + c.id, '고객 통보가 필요한 변경을 통보하지 않음: ' + c.txt); } });
        return { c: k, t: sc.ch.length * 2, html: out || fb('good', '분류와 통보 판단이 모두 적절합니다.') }; } },
    { name: '영향 평가', view: (st, sc) => '<p class="muted">변경으로 개정해야 하는 문서를 모두 고르세요. 불필요한 문서까지 고르면 감점입니다.</p>' +
      sc.ch.map(c => '<div class="doc"><b>' + esc(c.txt) + '</b><br>' + DOCS.map(d => P.chk('d_' + c.id, d[0], d[1])).join(' &nbsp; ') + '</div>').join(''),
      check: (st, sc) => { let k = 0, t = 0, out = ''; sc.ch.forEach(c => { const g = P.vals('d_' + c.id); DOCS.forEach(d => { t++; const need = c.docs.includes(d[0]), pick = g.includes(d[0]);
        if (need === pick) k++; else if (need) { out += fb('bad', '<b>' + esc(c.txt) + '</b>: ' + d[1] + ' 개정이 필요합니다.'); P.flag('doc_' + c.id + d[0], '변경 후 ' + d[1] + ' 개정을 놓침'); } else out += fb('bad', '<b>' + esc(c.txt) + '</b>: ' + d[1] + '은(는) 영향이 없습니다.'); }); });
        return { c: k, t, html: out || fb('good', '영향 문서를 정확히 찾았습니다.') }; } },
    { name: '초도품 검증', view: (st, sc) => '<p class="muted">변경 후 첫 생산품의 검증 방법을 고르세요. 과소 검증은 유출, 과잉 검증은 낭비입니다.</p>' + table(['변경 내용', '검증 방법'], sc.ch.map(c => '<tr><td>' + esc(c.txt) + '</td><td>' + P.sel('v_' + c.id, VER) + '</td></tr>')),
      check: (st, sc) => { const a = P.ans(); if (sc.ch.some(c => !a['v_' + c.id])) return { html: '모든 행을 선택하세요.' }; let k = 0, out = '';
        sc.ch.forEach(c => { if (a['v_' + c.id] === c.ver) k++; else { out += fb('bad', '<b>' + esc(c.txt) + '</b>: ' + esc(c.why)); if (c.ver === 'full' && a['v_' + c.id] !== 'full') P.flag('ver_' + c.id, '변경 후 검증이 부족함: ' + c.txt); } });
        return { c: k, t: sc.ch.length, html: out || fb('good', '검증 수준이 적절합니다.') }; } },
    { name: '재승인 판단', view: (st, sc) => table(['변경 내용', '고객 재승인'], sc.ch.map(c => '<tr><td>' + esc(c.txt) + '</td><td>' + P.sel('p_' + c.id, PPL) + '</td></tr>')) +
      '<label>변경 적용 시점' + P.sel('tm', [['', '선택'], ['before', '고객 승인 후 적용'], ['after', '먼저 적용하고 사후 통보']]) + '</label>',
      check: (st, sc) => { const a = P.ans(); if (sc.ch.some(c => !a['p_' + c.id]) || !a.tm) return { html: '모든 항목을 선택하세요.' }; let k = 0, out = '';
        sc.ch.forEach(c => { if (a['p_' + c.id] === c.ppap) k++; else { out += fb('bad', '<b>' + esc(c.txt) + '</b>: ' + esc(c.why)); if (c.ppap !== 'none' && a['p_' + c.id] === 'none') P.flag('pp_' + c.id, '재승인이 필요한 변경을 승인 없이 진행: ' + c.txt); } });
        if (a.tm === 'before') k++; else { out += fb('bad', '고객 승인 전 적용은 무승인 변경입니다. 승인 후 적용이 원칙입니다.'); P.flag('timing', '고객 승인 전에 변경을 적용함'); }
        return { c: k, t: sc.ch.length + 1, html: out || fb('good', '재승인 판단이 적절합니다.') }; } }
  ],
  extra: () => P.fb('', '미통보·무승인 변경은 고객 클레임(미션 10)에서 원인으로 다시 나오고, 심사(미션 11)에서는 변경관리 부적합으로 지적됩니다.' + (P.sc && P.sc.sup ? ' 이번 시나리오는 미션 6의 유출 LOT가 반영되어 협력사 무통보 변경이 포함되었습니다.' : ''))
});
})();
