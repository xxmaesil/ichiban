import type { PrizeDistribution, PrizeGrade, Ticket } from '../types/kuji';

/** 기본 제일복권 1세트(80장) A~D 등급 구성 */
export const DEFAULT_PRIZE_DISTRIBUTION: PrizeDistribution[] = [
  { grade: 'A', count: 4 },
  { grade: 'B', count: 10 },
  { grade: 'C', count: 22 },
  { grade: 'D', count: 44 },
];

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createInitialTickets(
  distribution: PrizeDistribution[] = DEFAULT_PRIZE_DISTRIBUTION
): Ticket[] {
  const grades: PrizeGrade[] = distribution.flatMap(({ grade, count }) =>
    Array.from({ length: count }, () => grade)
  );

  return shuffle(grades).map((grade, index) => ({
    id: index + 1,
    grade,
    status: 'unopened',
  }));
}
