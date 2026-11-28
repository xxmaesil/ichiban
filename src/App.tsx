import { useEffect, useMemo, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { AdminSettingsModal } from './components/AdminSettingsModal';
import { PrizeResultModal } from './components/PrizeResultModal';
import { TicketCard } from './components/TicketCard';
import { TicketRevealModal } from './components/TicketRevealModal';
import {
  countsToDistribution,
  loadAdminConfig,
  saveAdminConfig,
} from './data/adminConfig';
import {
  createInitialTickets,
  loadSavedTickets,
  saveTickets,
} from './data/initialBoard';
import type {
  AdminConfig,
  DrawableTicket,
  PrizeGrade,
  PrizeInfo,
  Ticket,
  TicketGrade,
} from './types/kuji';

interface ActiveTicketState {
  ticket: DrawableTicket;
  originRect: DOMRect;
}

const RESULT_MODAL_DELAY_MS = 800;

function isPrizeGrade(grade: TicketGrade): grade is PrizeGrade {
  return grade === 'A' || grade === 'B' || grade === 'C' || grade === 'D';
}

function resolvePrizeForTicket(
  ticket: DrawableTicket,
  prizesByGrade: Record<PrizeGrade, PrizeInfo[]>
): PrizeInfo {
  const list = prizesByGrade[ticket.grade];
  if (ticket.prizeId) {
    const matched = list.find((item) => item.id === ticket.prizeId);
    if (matched) return matched;
  }
  return list[ticket.id % list.length] ?? list[0];
}

export function App() {
  const [adminConfig, setAdminConfig] = useState<AdminConfig>(() => loadAdminConfig());
  const [tickets, setTickets] = useState<Ticket[]>(() => {
    const saved = loadSavedTickets();
    if (saved) return saved;
    const initial = loadAdminConfig();
    return createInitialTickets(
      countsToDistribution(initial.counts),
      initial.totalTickets,
      initial.prizes
    );
  });
  const [active, setActive] = useState<ActiveTicketState | null>(null);
  const [resultTicket, setResultTicket] = useState<DrawableTicket | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const transitionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveTickets(tickets);
  }, [tickets]);

  const remainingCount = useMemo(
    () => tickets.filter((ticket) => ticket.status !== 'opened').length,
    [tickets]
  );

  const clearTransitionTimer = () => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  };

  useEffect(() => clearTransitionTimer, []);

  const handleOpenTicket = (ticket: Ticket, originRect: DOMRect) => {
    if (ticket.status === 'opened' || !isPrizeGrade(ticket.grade)) return;
    clearTransitionTimer();
    setResultTicket(null);
    setActive({ ticket: { ...ticket, grade: ticket.grade }, originRect });
  };

  const handleTicketRevealed = (id: number) => {
    const revealed = tickets.find((ticket) => ticket.id === id);

    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.id === id ? { ...ticket, status: 'opened' } : ticket
      )
    );

    if (!revealed || !isPrizeGrade(revealed.grade)) return;
    const revealedGrade = revealed.grade;

    clearTransitionTimer();
    transitionTimerRef.current = window.setTimeout(() => {
      setActive(null);
      setResultTicket({ ...revealed, grade: revealedGrade, status: 'opened' });
      transitionTimerRef.current = null;
    }, RESULT_MODAL_DELAY_MS);
  };

  const handleCloseRevealModal = () => {
    if (transitionTimerRef.current !== null && active) {
      clearTransitionTimer();
      setActive(null);
      setResultTicket({ ...active.ticket, status: 'opened' });
      return;
    }
    clearTransitionTimer();
    setActive(null);
  };

  const handleCloseResultModal = () => {
    setResultTicket(null);
    if (remainingCount === 0) {
      setTickets(
        createInitialTickets(
          countsToDistribution(adminConfig.counts),
          adminConfig.totalTickets,
          adminConfig.prizes
        )
      );
    }
  };

  // 새로고침 등으로 모든 카드가 이미 열려 있고 모달이 닫혀 있는 경우 자동 리셋
  useEffect(() => {
    if (tickets.length > 0 && remainingCount === 0 && !active && !resultTicket) {
      setTickets(
        createInitialTickets(
          countsToDistribution(adminConfig.counts),
          adminConfig.totalTickets,
          adminConfig.prizes
        )
      );
    }
  }, [tickets.length, remainingCount, active, resultTicket, adminConfig]);

  const handleResetBoard = (
    counts: Record<PrizeGrade, number>,
    totalTickets: number,
    prizes: Record<PrizeGrade, PrizeInfo[]> = adminConfig.prizes
  ) => {
    clearTransitionTimer();
    setActive(null);
    setResultTicket(null);
    setTickets(createInitialTickets(countsToDistribution(counts), totalTickets, prizes));
  };

  const handleSaveAdminConfig = (
    nextConfig: AdminConfig,
    shouldResetBoard: boolean
  ) => {
    setAdminConfig(nextConfig);
    saveAdminConfig(nextConfig);
    if (shouldResetBoard) {
      handleResetBoard(nextConfig.counts, nextConfig.totalTickets, nextConfig.prizes);
    }
  };

  return (
    <main className="flex min-h-dvh w-full items-center justify-center p-3 sm:p-5 lg:p-8">
      <section
        aria-label="제일복권 추첨 보드"
        className="kuji-board-bg relative flex w-full max-w-[1200px] flex-col rounded-board border-4 border-board-frame p-board-padding shadow-board-glow"
      >
        {/* 상단 상태 바 */}
        <header className="mb-4 flex items-center justify-between gap-2 text-xs font-medium text-text-secondary sm:text-sm">
          <span className="rounded-full bg-board-surface-elevated px-3 py-1 font-semibold text-text-primary">
            남은 티켓 {remainingCount} / {tickets.length}
          </span>
          <button
            type="button"
            onClick={() => setIsAdminOpen(true)}
            aria-label="관리자 설정"
            title="관리자 설정"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-board-surface-elevated text-text-secondary transition-colors hover:text-text-primary"
          >
            <Settings className="h-4 w-4" />
          </button>
        </header>

        {/* 반응형 복권 그리드 */}
        <div className="grid grid-cols-3 gap-ticket-gap sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10">
          {tickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              isHidden={active?.ticket.id === ticket.id}
              onOpen={handleOpenTicket}
            />
          ))}
        </div>
      </section>

      {/* 1단계: 단일 카드 드래그 오픈 오버레이 */}
      {active && (
        <TicketRevealModal
          ticket={active.ticket}
          originRect={active.originRect}
          onRevealed={handleTicketRevealed}
          onClose={handleCloseRevealModal}
        />
      )}

      {/* 2단계: 당첨 상품 상세 안내 전체화면 */}
      {resultTicket && (
        <PrizeResultModal
          ticket={resultTicket}
          prize={resolvePrizeForTicket(resultTicket, adminConfig.prizes)}
          confettiCount={adminConfig.confettiCounts[resultTicket.grade]}
          confettiLayers={adminConfig.confettiLayers[resultTicket.grade]}
          onClose={handleCloseResultModal}
        />
      )}

      {/* 관리자 설정 모달 (비밀번호 인증 후 열림) */}
      {isAdminOpen && (
        <AdminSettingsModal
          config={adminConfig}
          onSave={handleSaveAdminConfig}
          onResetBoard={handleResetBoard}
          onClose={() => setIsAdminOpen(false)}
        />
      )}
    </main>
  );
}

export default App;
