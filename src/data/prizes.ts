import type { PrizeGrade, PrizeInfo } from '../types/kuji';

/** 등급별 기본 상품 목록 (각 등급별로 여러 상품을 등록할 수 있습니다) */
export const PRIZE_CATALOG: Record<PrizeGrade, PrizeInfo[]> = {
  A: [
    {
      id: 'a-1',
      grade: 'A',
      name: '스페셜 메인 피규어',
      subtitle: '최상위 한정판 콜렉터즈 에디션',
    },
  ],
  B: [
    {
      id: 'b-1',
      grade: 'B',
      name: '캐릭터 디오라마 피규어',
      subtitle: '상위 등급 스페셜 피규어',
    },
  ],
  C: [
    {
      id: 'c-1',
      grade: 'C',
      name: '빅 아크릴 스탠드',
      subtitle: '한정 일러스트 아크릴 컬렉션',
    },
  ],
  D: [
    {
      id: 'd-1',
      grade: 'D',
      name: '일러스트 클리어 파일 & 스티커',
      subtitle: '랜덤 데일리 굿즈 세트',
    },
  ],
};
