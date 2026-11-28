import { ArrowRight } from 'lucide-react';
import ichibanLogo from '../assets/ichiban-logo.png';
import { TEAR_CLIP_POLYGON, TEAR_SVG_POINTS } from '../constants/ticketShape';
import type { Ticket } from '../types/kuji';

interface TicketCardProps {
  ticket: Ticket;
  isHidden?: boolean;
  onOpen: (ticket: Ticket, originRect: DOMRect) => void;
}

const MINI_BARCODE_WIDTHS = [2, 1, 2, 1, 2, 1, 1, 2, 1, 2, 1, 2];

export function TicketCard({ ticket, isHidden = false, onOpen }: TicketCardProps) {
  if (ticket.status === 'opened') {
    return (
      <div
        aria-label={`${ticket.id}번 티켓 - ${ticket.grade}상 당첨`}
        className="kuji-ticket-opened-frame relative flex aspect-[1.62/1] items-center justify-center overflow-hidden rounded-ticket border border-ticket-opened-shadow p-1.5 shadow-ticket-card select-none"
      >
        {/* 뜯겨 나간 안쪽 창 (미개봉 카드와 동일한 절취 모양) */}
        <div
          style={{ clipPath: TEAR_CLIP_POLYGON }}
          className="relative flex h-full w-full items-center justify-center overflow-hidden bg-ticket-opened-inner"
        >
          {/* 상단 뜯긴 종이 자국 (네이비 + 화이트 라인) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[10%] bg-[#2d3250]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[10%] h-[9%] bg-ticket-unopened-accent/90"
          />

          {/* 하단 내부 그림자 라인 */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[12%] bg-white/10"
          />

          {/* 중앙 등급 표시 */}
          <span className="relative z-10 flex items-baseline pl-1 pt-0.5 leading-none">
            <span className="text-lg font-black tracking-tight text-text-secondary sm:text-xl">
              {ticket.grade}
            </span>
            <span className="ml-0.5 text-[11px] font-bold text-text-muted sm:text-xs">
              상
            </span>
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
        'kuji-ticket-surface group relative flex aspect-[1.62/1] w-full cursor-pointer items-center justify-center overflow-hidden rounded-ticket border border-ticket-unopened-border p-1.5 shadow-ticket-card transition-all duration-150 ease-snappy hover:z-10 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-ticket-hover focus-visible:z-10 focus-visible:shadow-ticket-hover focus-visible:outline-none active:scale-95',
        isHidden ? 'opacity-0' : 'opacity-100',
      ].join(' ')}
    >
      <div className="relative flex h-full w-full items-center justify-center">
        {/* 좌측 반원 절취 탭 */}
        <span
          aria-hidden="true"
          className="absolute left-0 top-[28%] bottom-[28%] flex w-[14%] items-center justify-center rounded-r-full bg-ticket-unopened-accent shadow-xs"
        >
          <ArrowRight className="h-2.5 w-2.5 stroke-[3] text-ticket-arrow" />
        </span>

        {/* 중앙 미니 로고 & 바코드 */}
        <div className="pointer-events-none flex flex-col items-center pl-2.5 leading-none">
          <img
            src={ichibanLogo}
            alt="一番くじ"
            draggable={false}
            className="h-6 w-auto object-contain sm:h-7"
          />
          <div className="mt-1 flex h-2.5 items-stretch gap-[1px] rounded-[2px] bg-ticket-unopened-accent px-1 py-0.5 sm:h-3">
            {MINI_BARCODE_WIDTHS.map((barWidth, index) => (
              <span
                key={index}
                style={{ width: `${barWidth}px` }}
                className="block h-full bg-text-inverse"
              />
            ))}
          </div>
        </div>

        {/* 모달과 동일한 커스텀 점선 SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <polygon
            points={TEAR_SVG_POINTS}
            fill="none"
            stroke="var(--color-ticket-unopened-accent)"
            strokeOpacity="0.82"
            strokeWidth="1.2"
            strokeDasharray="3 2.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </button>
  );
}
