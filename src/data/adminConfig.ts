import { PRIZE_CATALOG } from './prizes';
import type {
  AdminConfig,
  PrizeDistribution,
  PrizeGrade,
  PrizeInfo,
} from '../types/kuji';

export const PRIZE_GRADES: PrizeGrade[] = ['A', 'B', 'C', 'D'];

const STORAGE_KEY = 'ichiban-admin-config-v1';

function clonePrizeLists(
  source: Record<PrizeGrade, PrizeInfo[]>
): Record<PrizeGrade, PrizeInfo[]> {
  return {
    A: source.A.map((item) => ({ ...item })),
    B: source.B.map((item) => ({ ...item })),
    C: source.C.map((item) => ({ ...item })),
    D: source.D.map((item) => ({ ...item })),
  };
}

export const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  password: '0723',
  totalTickets: 80,
  counts: {
    A: 4,
    B: 10,
    C: 22,
    D: 44,
  },
  prizes: clonePrizeLists(PRIZE_CATALOG),
  confettiCounts: {
    A: 800,
    B: 440,
    C: 200,
    D: 80,
  },
  confettiLayers: {
    A: 2,
    B: 2,
    C: 2,
    D: 1,
  },
};

export function countsToDistribution(
  counts: Record<PrizeGrade, number>
): PrizeDistribution[] {
  return PRIZE_GRADES.map((grade) => ({
    grade,
    count: Math.max(0, Math.floor(counts[grade] || 0)),
  }));
}

export function getTotalCount(counts: Record<PrizeGrade, number>): number {
  return PRIZE_GRADES.reduce(
    (sum, grade) => sum + Math.max(0, Math.floor(counts[grade] || 0)),
    0
  );
}

/** 기존 단일 PrizeInfo 저장 형식과 신규 PrizeInfo[] 형식 모두 안전하게 정규화 */
function normalizeGradePrizes(grade: PrizeGrade, raw: unknown): PrizeInfo[] {
  const fallback = PRIZE_CATALOG[grade].map((item) => ({ ...item }));
  if (!raw) return fallback;

  const list = Array.isArray(raw) ? raw : [raw];
  const valid: PrizeInfo[] = list
    .filter(
      (item): item is Partial<PrizeInfo> =>
        typeof item === 'object' && item !== null
    )
    .map((item, index) => ({
      id:
        typeof item.id === 'string' && item.id.length > 0
          ? item.id
          : `${grade.toLowerCase()}-${index + 1}`,
      grade,
      name:
        typeof item.name === 'string' && item.name.length > 0
          ? item.name
          : fallback[0].name,
      subtitle: typeof item.subtitle === 'string' ? item.subtitle : '',
      imageUrl:
        typeof item.imageUrl === 'string' && item.imageUrl.length > 0
          ? item.imageUrl
          : undefined,
    }));

  return valid.length > 0 ? valid : fallback;
}

export function loadAdminConfig(): AdminConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_CONFIG;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawCounts = (parsed.counts ?? {}) as Partial<Record<PrizeGrade, number>>;
    const rawPrizes = (parsed.prizes ?? {}) as Partial<Record<PrizeGrade, unknown>>;
    const rawConfetti = (parsed.confettiCounts ?? {}) as Partial<
      Record<PrizeGrade, number>
    >;
    const rawLayers = (parsed.confettiLayers ?? {}) as Partial<
      Record<PrizeGrade, number>
    >;

    const counts: Record<PrizeGrade, number> = {
      ...DEFAULT_ADMIN_CONFIG.counts,
      ...rawCounts,
    };
    const sumCounts = getTotalCount(counts);
    const totalTickets =
      typeof parsed.totalTickets === 'number' && parsed.totalTickets >= sumCounts
        ? Math.floor(parsed.totalTickets)
        : Math.max(DEFAULT_ADMIN_CONFIG.totalTickets, sumCounts);

    return {
      password:
        typeof parsed.password === 'string' && parsed.password.length > 0
          ? parsed.password
          : DEFAULT_ADMIN_CONFIG.password,
      totalTickets,
      counts,
      prizes: {
        A: normalizeGradePrizes('A', rawPrizes.A),
        B: normalizeGradePrizes('B', rawPrizes.B),
        C: normalizeGradePrizes('C', rawPrizes.C),
        D: normalizeGradePrizes('D', rawPrizes.D),
      },
      confettiCounts: {
        ...DEFAULT_ADMIN_CONFIG.confettiCounts,
        ...rawConfetti,
      },
      confettiLayers: {
        ...DEFAULT_ADMIN_CONFIG.confettiLayers,
        ...rawLayers,
      },
    };
  } catch {
    return DEFAULT_ADMIN_CONFIG;
  }
}

export function saveAdminConfig(config: AdminConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // localStorage 용량 초과 등 예외 시 메모리 상태만 유지
  }
}
