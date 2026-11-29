'use strict';
// 미션 9 (1/2): 4M 변경 데이터
(() => {
const T4 = [['', '선택'], ['man', 'Man 작업자'], ['machine', 'Machine 설비·금형'], ['material', 'Material 재료'], ['method', 'Method 방법']];
const DOCS = [['pfmea', 'PFMEA'], ['cp', '관리계획서'], ['wi', '작업표준서'], ['flow', '공정흐름도'], ['train', '교육·인증 기록'], ['msa', 'MSA']];
const POOL = [
  { id: 'op', t: 'man', txt: '점용접 숙련 작업자 퇴사, 신규 작업자 투입', notify: 'no', docs: ['wi', 'train'], ver: 'first', ppap: 'none', why: '작업자 교체는 교육·인증과 초물 확인으로 관리합니다. 고객 통보는 보통 불필요합니다.' },
  { id: 'weldm', t: 'machine', txt: '점용접기 노후 교체 (제조사·모델 변경)', notify: 'yes', docs: ['pfmea', 'cp', 'wi', 'msa'], ver: 'full', ppap: 'partial', why: '새 설비는 공정능력이 달라질 수 있어 고객 통보와 재검증이 필요합니다.' },
  { id: 'die', t: 'machine', txt: '피어싱 금형을 타 공장으로 이설', notify: 'yes', docs: ['pfmea', 'cp', 'flow', 'wi'], ver: 'full', ppap: 'full', why: '금형 이설은 대표적인 PPAP 재제출 사유입니다.' },
  { id: 'oil', t: 'material', txt: '방청유 공급처 변경 (동등 사양)', notify: 'yes', docs: ['cp', 'wi'], ver: 'first', ppap: 'partial', why: '재료 변경은 동등 사양이어도 고객 통보와 관련 시험 확인이 필요합니다.' },
  { id: 'amp', t: 'method', txt: '용접 전류 조건 +5% 조정', notify: 'yes', docs: ['pfmea', 'cp', 'wi'], ver: 'full', ppap: 'partial', why: '안전 특성(너깃) 관련 공정 조건 변경은 고객 통보와 파괴시험 재확인이 필요합니다.' },
  { id: 'pack', t: 'method', txt: '사내 포장 방법 개선 (적재 단수 변경)', notify: 'no', docs: ['wi'], ver: 'first', ppap: 'none', why: '품질 특성에 영향이 없는 사내 개선은 내부 변경관리로 처리합니다.' }
];
const SUP = { id: 'sup', t: 'material', txt: '협력사 대성스틸이 사전 통보 없이 코일 제조 라인을 변경 (수입검사에서 발견)', notify: 'yes', docs: ['pfmea', 'cp'], ver: 'full', ppap: 'full', why: '무통보 재료 변경은 협력사 변경관리 위반입니다. 고객 통보와 재승인이 필요하고 협력사에 시정을 요구합니다.' };
const VER = [['', '선택'], ['none', '확인 불필요'], ['first', '초도품 치수 확인과 초물 승인'], ['full', '초도품 전 치수, 공정능력, 재료·용접 시험 재확인']];
const PPL = [['', '선택'], ['none', '재제출 불필요 (내부 기록)'], ['partial', '일부 서류와 PSW 재제출'], ['full', 'PPAP 전체 재제출']];
window.M9 = { T4, DOCS, POOL, SUP, VER, PPL };
})();
