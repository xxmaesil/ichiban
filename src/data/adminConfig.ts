import { PRIZE_CATALOG } from './prizes';
import type { AdminConfig, PrizeDistribution, PrizeGrade } from '../types/kuji';

export const PRIZE_GRADES: PrizeGrade[] = ['A', 'B', 'C', 'D'];

const STORAGE_KEY = 'ichiban-admin-config-v1';

export const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  password: '0723',
  totalTickets: 80,
  counts: {
    A: 4,
    B: 10,
    C: 22,
    D: 44,
  },
  prizes: {
    A: { ...PRIZE_CATALOG.A },
    B: { ...PRIZE_CATALOG.B },
    C: { ...PRIZE_CATALOG.C },
    D: { ...PRIZE_CATALOG.D },
  },
  confettiCounts: {
    A: 800,
    B: 440,
    C: 200,
    D: 0,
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

export function loadAdminConfig(): AdminConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AdminConfig>;

    const counts = {
      ...DEFAULT_ADMIN_CONFIG.counts,
      ...(parsed.counts ?? {}),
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
        A: { ...DEFAULT_ADMIN_CONFIG.prizes.A, ...(parsed.prizes?.A ?? {}) },
        B: { ...DEFAULT_ADMIN_CONFIG.prizes.B, ...(parsed.prizes?.B ?? {}) },
        C: { ...DEFAULT_ADMIN_CONFIG.prizes.C, ...(parsed.prizes?.C ?? {}) },
        D: { ...DEFAULT_ADMIN_CONFIG.prizes.D, ...(parsed.prizes?.D ?? {}) },
      },
      confettiCounts: {
        ...DEFAULT_ADMIN_CONFIG.confettiCounts,
        ...(parsed.confettiCounts ?? {}),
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
