import { PRIZE_CATALOG } from './prizes';
import type {
  PrizeDistribution,
  PrizeGrade,
  PrizeInfo,
  Ticket,
  TicketGrade,
} from '../types/kuji';

const TICKETS_STORAGE_KEY = 'ichiban-board-tickets-v1';
const VALID_GRADES = new Set<TicketGrade>(['A', 'B', 'C', 'D', 'E', 'F']);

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
  totalTickets?: number,
  prizesByGrade: Record<PrizeGrade, PrizeInfo[]> = PRIZE_CATALOG
): Ticket[] {
  const unopenedEntries: Array<{
    grade: TicketGrade;
    status: 'unopened' | 'opened';
    prizeId?: string;
  }> = distribution.flatMap(({ grade, count }) => {
    const safeCount = Math.max(0, Math.floor(count));
    const gradePrizes = prizesByGrade[grade];
    const shuffledPrizes =
      gradePrizes && gradePrizes.length > 0 ? shuffle(gradePrizes) : [];

    return Array.from({ length: safeCount }, (_, index) => ({
      grade,
      status: 'unopened' as const,
      prizeId:
        shuffledPrizes.length > 0
          ? shuffledPrizes[index % shuffledPrizes.length].id
          : undefined,
    }));
  });

  const preOpenedCount =
    typeof totalTickets === 'number'
      ? Math.max(0, Math.floor(totalTickets) - unopenedEntries.length)
      : 0;

  const preOpenedEntries: Array<{
    grade: TicketGrade;
    status: 'unopened' | 'opened';
    prizeId?: string;
  }> = Array.from({ length: preOpenedCount }, () => ({
    grade: pickPreOpenedGrade(),
    status: 'opened' as const,
  }));

  return shuffle([...unopenedEntries, ...preOpenedEntries]).map((entry, index) => ({
    id: index + 1,
    grade: entry.grade,
    status: entry.status,
    ...(entry.prizeId ? { prizeId: entry.prizeId } : {}),
  }));
}

export function loadSavedTickets(): Ticket[] | null {
  try {
    const raw = window.localStorage.getItem(TICKETS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    const isValid = parsed.every(
      (item): item is Ticket =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'number' &&
        VALID_GRADES.has(item.grade) &&
        (item.status === 'unopened' || item.status === 'opened') &&
        (item.prizeId === undefined || typeof item.prizeId === 'string')
    );

    return isValid ? parsed : null;
  } catch {
    return null;
  }
}

export function saveTickets(tickets: Ticket[]): void {
  try {
    window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    // localStorage 예외 시 메모리 상태만 유지
  }
}
