import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { PrizeResultModal } from './components/PrizeResultModal';
import { TicketCard } from './components/TicketCard';
import { TicketRevealModal } from './components/TicketRevealModal';
import { createInitialTickets } from './data/initialBoard';
import type { Ticket } from './types/kuji';

interface ActiveTicketState {
  ticket: Ticket;
  originRect: DOMRect;
}

const RESULT_MODAL_DELAY_MS = 400;

export function App() {
  const [tickets, setTickets] = useState<Ticket[]>(() => createInitialTickets());
  const [active, setActive] = useState<ActiveTicketState | null>(null);
  const [resultTicket, setResultTicket] = useState<Ticket | null>(null);
  const transitionTimerRef = useRef<number | null>(null);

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
    if (ticket.status === 'opened') return;
    clearTransitionTimer();
    setResultTicket(null);
    setActive({ ticket, originRect });
  };

  const handleTicketRevealed = (id: number) => {
    const revealed = tickets.find((ticket) => ticket.id === id);

    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.id === id ? { ...ticket, status: 'opened' } : ticket
      )
    );

    if (!revealed) return;

    clearTransitionTimer();
    transitionTimerRef.current = window.setTimeout(() => {
      setActive(null);
      setResultTicket({ ...revealed, status: 'opened' });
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
  };

  const handleReset = () => {
    clearTransitionTimer();
    setActive(null);
    setResultTicket(null);
    setTickets(createInitialTickets());
  };

  return (
    <main className="flex min-h-dvh w-full items-center justify-center p-3 sm:p-6">
      <section
        aria-label="제일복권 추첨 보드"
        className="kuji-board-bg relative flex w-full max-w-[680px] flex-col rounded-board border-4 border-board-frame p-board-padding shadow-board-glow"
      >
        {/* 상단 상태 바 */}
        <header className="mb-4 flex items-center justify-between gap-2 text-xs font-medium text-text-secondary sm:text-sm">
          <span className="rounded-full bg-board-surface-elevated px-3 py-1 font-semibold text-text-primary">
            남은 티켓 {remainingCount} / {tickets.length}
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-board-surface-elevated px-3 py-1 text-text-secondary transition-colors hover:text-text-primary"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            초기화
          </button>
        </header>

        {/* 6열 복권 그리드 */}
        <div className="grid grid-cols-6 gap-ticket-gap">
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

      {/* 2단계: 당첨 상품 상세 안내 모달 (3초 자동 닫힘 + 수동 닫기) */}
      {resultTicket && (
        <PrizeResultModal
          ticket={resultTicket}
          onClose={handleCloseResultModal}
        />
      )}
    </main>
  );
}

export default App;
