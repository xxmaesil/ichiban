import type { Ticket } from '../types/kuji';

interface TicketCardProps {
  ticket: Ticket;
  isHidden?: boolean;
  onOpen: (ticket: Ticket, originRect: DOMRect) => void;
}

export function TicketCard({ ticket, isHidden = false, onOpen }: TicketCardProps) {
  if (ticket.status === 'opened') {
    return (
      <div
        aria-label={`${ticket.id}번 티켓 - ${ticket.grade}상 당첨`}
        className="relative flex aspect-[1.65/1] items-center justify-center rounded-ticket border-2 border-ticket-opened-border bg-ticket-opened shadow-ticket-card select-none"
      >
        <div className="flex h-[82%] w-[88%] items-center justify-center rounded-sm bg-ticket-opened-inner">
          <span className="text-lg font-extrabold tracking-tight text-text-secondary sm:text-xl">
            {ticket.grade}
            <span className="ml-0.5 text-xs font-semibold text-text-muted">상</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(event) => onOpen(ticket, event.currentTarget.getBoundingClientRect())}
      aria-label={`${ticket.id}번 티켓 열기`}
      className={[
        'group relative flex aspect-[1.65/1] w-full cursor-pointer items-center justify-center overflow-hidden rounded-ticket border border-ticket-unopened-border bg-ticket-unopened shadow-ticket-card transition-all duration-150 ease-snappy hover:z-10 hover:-translate-y-0.5 hover:scale-[1.03] hover:bg-ticket-unopened-hover hover:shadow-ticket-hover focus-visible:z-10 focus-visible:shadow-ticket-hover focus-visible:outline-none active:scale-95',
        isHidden ? 'opacity-0' : 'opacity-100',
      ].join(' ')}
    >
      {/* 좌측 절취선 탭 장식 */}
      <span
        aria-hidden="true"
        className="absolute left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-ticket-unopened-accent text-[9px] font-bold text-ticket-arrow"
      >
        ▶
      </span>

      {/* 중앙 티켓 라벨 */}
      <div className="flex flex-col items-center pl-3 leading-none">
        <span className="text-[10px] font-black tracking-tight text-ticket-unopened-accent sm:text-xs">
          一番くじ
        </span>
        <span className="mt-1 rounded-xs bg-ticket-unopened-accent px-1.5 py-0.5 text-[8px] font-bold tracking-wider text-ticket-unopened-border">
          ICHIBAN
        </span>
      </div>
    </button>
  );
}
