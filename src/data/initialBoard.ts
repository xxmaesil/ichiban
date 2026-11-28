import type { PrizeDistribution, Ticket, TicketGrade } from '../types/kuji';

/** 기본 제일복권 1세트(80장) A~D 등급 구성 */
export const DEFAULT_PRIZE_DISTRIBUTION: PrizeDistribution[] = [
  { grade: 'A', count: 4 },
  { grade: 'B', count: 10 },
  { grade: 'C', count: 22 },
  { grade: 'D', count: 44 },
];

/** 사전 오픈 카드 확률: C 10%, D 20%, F 30%, E 40% */
function pickPreOpenedGrade(): TicketGrade {
  const roll = Math.random();
  if (roll < 0.1) return 'C';
  if (roll < 0.3) return 'D';
  if (roll < 0.6) return 'F';
  return 'E';
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createInitialTickets(
  distribution: PrizeDistribution[] = DEFAULT_PRIZE_DISTRIBUTION,
  totalTickets?: number
): Ticket[] {
  const unopenedEntries: Array<{ grade: TicketGrade; status: 'unopened' | 'opened' }> =
    distribution.flatMap(({ grade, count }) =>
      Array.from({ length: Math.max(0, Math.floor(count)) }, () => ({
        grade,
        status: 'unopened' as const,
      }))
    );

  const preOpenedCount =
    typeof totalTickets === 'number'
      ? Math.max(0, Math.floor(totalTickets) - unopenedEntries.length)
      : 0;

  const preOpenedEntries: Array<{ grade: TicketGrade; status: 'unopened' | 'opened' }> =
    Array.from({ length: preOpenedCount }, () => ({
      grade: pickPreOpenedGrade(),
      status: 'opened' as const,
    }));

  return shuffle([...unopenedEntries, ...preOpenedEntries]).map((entry, index) => ({
    id: index + 1,
    grade: entry.grade,
    status: entry.status,
  }));
}
