'use strict';
// 교육용 예시 기준입니다. 실제 업무에서는 고객 도면, 사내 검사기준서, 협력사 협약서가 우선합니다.
const IQC_STD = {
  part: { no: 'HB-BRK-2301', name: '도어 힌지 브래킷용 열연강판 코일', grade: 'SAPH440 (KS D 3862 / JIS G 3113 계열)' },
  supplier: { name: '대성스틸', grade: 'B', note: '최근 6개월 입고 PPM 850, 변경점 통보 1건 지연' },
  nominal: { thickness: 2.6, width: 1000 },
  // 검사 항목: type=measure(수치), doc(성적서), visual(외관)
  items: [
    { id: 'thk', name: '두께', unit: 'mm', low: 2.45, high: 2.75, method: '마이크로미터(0.01mm), 폭 방향 25mm 안쪽 3점 중 최솟값', gage: 'MIC', special: false },
    { id: 'wid', name: '폭', unit: 'mm', low: 998, high: 1006, method: '강철자·버니어 캘리퍼스', gage: 'VER', special: false },
    { id: 'ys', name: '항복강도(성적서)', unit: 'MPa', low: 305, high: 440, method: '성적서 확인', doc: true, special: true },
    { id: 'ts', name: '인장강도(성적서)', unit: 'MPa', low: 440, high: 560, method: '성적서 확인', doc: true, special: true },
    { id: 'el', name: '연신율(성적서)', unit: '%', low: 30, high: 60, method: '성적서 확인', doc: true, special: true },
    { id: 'hard', name: '경도 HRB (입고 시험)', unit: 'HRB', low: 68, high: 90, method: '로크웰 경도계, 시료당 1점', gage: 'HRB', special: false }
  ],
  chem: { P: 0.040, S: 0.040 },
  visual: ['녹·산화', '찍힘·긁힘', '에지 크랙', '코일 변형(텔레스코프)', '라벨·포장 상태'],
  gages: [
    { id: 'MIC', name: '마이크로미터 MIC-03', due: '2026-12-15', ok: true },
    { id: 'MIC2', name: '마이크로미터 MIC-07', due: '2026-03-02', ok: false },
    { id: 'VER', name: '버니어 캘리퍼스 VER-11', due: '2027-01-20', ok: true },
    { id: 'HRB', name: '로크웰 경도계 HRB-01', due: '2026-10-08', ok: true }
  ],
  // 사용자의 AQL 선택지: 중요도별 예시 (치수=Major, 외관=Minor)
  aqlChoice: { major: 1.0, minor: 2.5 }
};

// Ac 값 수열과 AQL별 Ac=2 가 되는 시료 수(교육용 규칙 구현)
const AQL_SEQ = [0, 1, 2, 3, 5, 7, 10, 14, 21];
const AQL_AC2_N = { 0.65: 125, 1.0: 80, 1.5: 50, 2.5: 32, 4.0: 20 };
const SAMPLE_SIZES = [2, 3, 5, 8, 13, 20, 32, 50, 80, 125, 200, 315, 500, 800, 1250];
const LOT_LIMITS = [8, 15, 25, 50, 90, 150, 280, 500, 1200, 3200, 10000, 35000, 150000, 500000, Infinity];

function aqlPlan(lotSize, aql) {
  if (!AQL_AC2_N[aql]) throw new Error('지원하지 않는 AQL: ' + aql);
  if (lotSize < 2) return { letter: '-', n: lotSize, ac: 0, re: 1, full: true };
  const idx = LOT_LIMITS.findIndex(l => lotSize <= l);
  const letter = 'ABCDEFGHJKLMNPQ'[idx];
  let n = SAMPLE_SIZES[idx];
  const i2 = SAMPLE_SIZES.indexOf(AQL_AC2_N[aql]);
  // 해당 AQL에서 Ac=0 이 시작되는 시료 수보다 작으면 화살표 규칙에 따라 그 시료 수로 올림
  const first0 = SAMPLE_SIZES[i2 - 2];
  if (n < first0) n = first0;
  const si = SAMPLE_SIZES.indexOf(n);
  const ac = AQL_SEQ[Math.min(Math.max(si - (i2 - 2), 0), AQL_SEQ.length - 1)];
  if (n >= lotSize) return { letter, n: lotSize, ac: 0, re: 1, full: true };
  return { letter, n, ac, re: ac + 1, full: false };
}

if (typeof module !== 'undefined') module.exports = { IQC_STD, aqlPlan };
