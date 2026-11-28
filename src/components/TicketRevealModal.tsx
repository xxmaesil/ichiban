import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import type { DrawableTicket, PrizeGrade } from '../types/kuji';

interface TicketRevealModalProps {
  ticket: DrawableTicket;
  originRect: DOMRect;
  onRevealed: (id: number) => void;
  onClose: () => void;
}

const REVEAL_THRESHOLD = 0.62;

/** 실제 제일복권 절취 모양 (좌측 좁은 손잡이 → 사선 확장 → 중앙 사각 창) */
const TEAR_CLIP_POLYGON =
  'polygon(0% 28%, 13% 28%, 24% 0%, 100% 0%, 100% 100%, 24% 100%, 13% 72%, 0% 72%)';
const TEAR_SVG_POINTS = '0,28 13,28 24,0 100,0 100,100 24,100 13,72 0,72';

const BURST_PARTICLES_A = [
  { x: '-140px', y: '-95px', size: 10, color: 'bg-prize-a' },
  { x: '145px', y: '-90px', size: 11, color: 'bg-prize-a-light' },
  { x: '-165px', y: '10px', size: 8, color: 'bg-highlight-glow' },
  { x: '165px', y: '15px', size: 9, color: 'bg-prize-a' },
  { x: '-120px', y: '105px', size: 10, color: 'bg-prize-a-light' },
  { x: '125px', y: '100px', size: 10, color: 'bg-prize-a' },
  { x: '0px', y: '-125px', size: 12, color: 'bg-highlight-glow' },
  { x: '-65px', y: '-115px', size: 7, color: 'bg-prize-a' },
  { x: '70px', y: '-110px', size: 8, color: 'bg-prize-a-light' },
  { x: '-45px', y: '115px', size: 8, color: 'bg-highlight-glow' },
  { x: '55px', y: '115px', size: 7, color: 'bg-prize-a' },
];

const BURST_PARTICLES_B = [
  { x: '-120px', y: '-75px', size: 8, color: 'bg-prize-b' },
  { x: '125px', y: '-70px', size: 9, color: 'bg-prize-b-accent' },
  { x: '-130px', y: '55px', size: 7, color: 'bg-prize-b-accent' },
  { x: '130px', y: '60px', size: 8, color: 'bg-prize-b' },
  { x: '0px', y: '-100px', size: 9, color: 'bg-prize-b-accent' },
];

function getPrizePresentation(grade: PrizeGrade) {
  switch (grade) {
    case 'A':
      return {
        grade,
        label: '최고 당첨 · JACKPOT!',
        headline: '대박! 최고 등급에 당첨되었습니다!',
        textClass:
          'text-text-inverse drop-shadow-[0_2px_10px_rgba(255,255,255,0.65)]',
        unitClass: 'text-text-inverse/80',
        numberClass: 'text-text-inverse/70',
        badgeClass: 'border-text-inverse/25 bg-text-inverse/15 text-text-inverse',
        cardShadowClass: 'shadow-prize-a animate-prize-a-card',
        innerBgClass:
          'bg-[radial-gradient(circle_at_50%_45%,#fff8c4_0%,#fde047_45%,#f59e0b_100%)]',
        textAnimClass: 'animate-prize-a-text',
        showFlash: true,
        showShine: true,
        burstParticles: BURST_PARTICLES_A,
      };
    case 'B':
      return {
        grade,
        label: '상위 당첨!',
        headline: '축하합니다! 상위 등급 당첨!',
        textClass:
          'bg-gradient-to-b from-prize-b-accent to-prize-b bg-clip-text text-transparent drop-shadow-[0_0_16px_rgba(244,114,182,0.55)]',
        unitClass: 'text-text-secondary',
        numberClass: 'text-text-muted',
        badgeClass: 'border-prize-b/60 bg-prize-b/20 text-prize-b-accent',
        cardShadowClass: 'shadow-prize-b',
        innerBgClass:
          'bg-[radial-gradient(circle_at_50%_45%,rgba(244,114,182,0.28),rgba(30,32,40,0.98)_72%)]',
        textAnimClass: 'animate-prize-b-text',
        showFlash: false,
        showShine: true,
        burstParticles: BURST_PARTICLES_B,
      };
    case 'C':
      return {
        grade,
        label: '당첨 축하!',
        headline: '좋은 결과네요! 당첨을 축하합니다.',
        textClass: 'text-prize-c drop-shadow-[0_0_12px_rgba(125,211,252,0.45)]',
        unitClass: 'text-text-secondary',
        numberClass: 'text-text-muted',
        badgeClass: 'border-prize-c/50 bg-prize-c/15 text-prize-c',
        cardShadowClass: 'shadow-prize-c',
        innerBgClass:
          'bg-[radial-gradient(circle_at_50%_45%,rgba(125,211,252,0.18),rgba(30,32,40,0.98)_72%)]',
        textAnimClass: 'animate-prize-c-text',
        showFlash: false,
        showShine: false,
        burstParticles: [],
      };
    case 'D':
      return {
        grade,
        label: '당첨 결과',
        headline: '다음 기회엔 더 높은 상을 노려보세요!',
        textClass: 'text-prize-d',
        unitClass: 'text-text-muted',
        numberClass: 'text-text-muted/80',
        badgeClass: 'border-ticket-opened-border/70 bg-ticket-opened text-text-muted',
        cardShadowClass: 'shadow-ticket-modal',
        innerBgClass: 'bg-ticket-opened-inner',
        textAnimClass: 'animate-prize-d-text',
        showFlash: false,
        showShine: false,
        burstParticles: [],
      };
  }
}

export function TicketRevealModal({
  ticket,
  originRect,
  onRevealed,
  onClose,
}: TicketRevealModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const innerWindowRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef<number | null>(null);
  const startProgressRef = useRef(0);

  const [flyVars, setFlyVars] = useState<CSSProperties | null>(null);
  const [isEntering, setIsEntering] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  const prize = getPrizePresentation(ticket.grade);

  // 클릭한 카드의 화면 좌표 -> 중앙 카드 좌표로 부드러운 FLIP 변수 계산
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const targetRect = el.getBoundingClientRect();
    const originCenterX = originRect.left + originRect.width / 2;
    const originCenterY = originRect.top + originRect.height / 2;
    const targetCenterX = targetRect.left + targetRect.width / 2;
    const targetCenterY = targetRect.top + targetRect.height / 2;

    setFlyVars({
      '--from-x': `${originCenterX - targetCenterX}px`,
      '--from-y': `${originCenterY - targetCenterY}px`,
      '--from-scale-x': `${Math.max(0.15, originRect.width / targetRect.width)}`,
      '--from-scale-y': `${Math.max(0.15, originRect.height / targetRect.height)}`,
    } as CSSProperties);

    const timer = window.setTimeout(() => {
      setIsEntering(false);
    }, 900);

    return () => window.clearTimeout(timer);
  }, [originRect]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const completeReveal = () => {
    setProgress(1);
    setIsDragging(false);
    if (!isRevealed) {
      setIsRevealed(true);
      onRevealed(ticket.id);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isRevealed || isEntering) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    startXRef.current = event.clientX;
    startProgressRef.current = progress;
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || startXRef.current === null || isRevealed) return;
    const width = innerWindowRef.current?.clientWidth ?? 340;
    const deltaX = event.clientX - startXRef.current;
    const nextProgress = Math.max(
      0,
      Math.min(1, startProgressRef.current + deltaX / (width * 0.88))
    );
    setProgress(nextProgress);

    if (nextProgress >= 0.96) {
      completeReveal();
    }
  };

  const handlePointerUp = () => {
    if (!isDragging || isRevealed) return;
    startXRef.current = null;
    setIsDragging(false);

    if (progress >= REVEAL_THRESHOLD) {
      completeReveal();
    } else {
      setProgress(0);
    }
  };

  const peelPercent = progress * 100;
  const foldWidthPx =
    progress > 0.01 && progress < 0.99 ? Math.min(30, 12 + progress * 22) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${ticket.id}번 쿠폰 오픈`}
      onClick={onClose}
      className="animate-kuji-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center bg-overlay-backdrop p-4 backdrop-blur-md"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="relative flex w-full max-w-[460px] flex-col items-center"
      >
        {/* 상단 헤더 */}
        <div className="animate-kuji-fade-up mb-5 flex w-full items-center justify-between border-b border-board-frame/50 pb-3">
          <span className="text-base font-bold tracking-tight text-board-frame-highlight sm:text-lg">
            {isRevealed ? '쿠폰이 오픈되었습니다' : '쿠폰을 오픈합니다'}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-board-surface-elevated text-text-secondary transition-colors hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 안내 문구 */}
        <p className="animate-kuji-fade-up mb-7 min-h-[3.25rem] text-center text-base font-semibold leading-snug text-text-primary sm:text-lg">
          {isRevealed ? (
            prize.headline
          ) : (
            <>
              화살표 부분을 <span className="text-highlight-yellow">오른쪽으로 밀어</span>
              <br />
              결과를 확인해주세요.
            </>
          )}
        </p>

        {/* 인터랙티브 쿠지 카드 영역 */}
        <div className="relative flex w-full max-w-[400px] items-center justify-center">
          {/* 등장 시 카드와 함께 오른쪽으로 감기며 퍼지는 회오리 이펙트 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-24 z-10 flex items-center justify-center"
          >
            <svg
              viewBox="0 0 320 320"
              className="animate-kuji-vortex h-full w-full overflow-visible"
              fill="none"
            >
              <defs>
                <linearGradient id="kuji-vortex-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fffaf3" stopOpacity="0.95" />
                  <stop offset="55%" stopColor="#d59bff" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#9b51e0" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="kuji-vortex-grad-2" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fff469" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#f26c24" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#9b51e0" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M160 22 A138 138 0 0 1 294 190"
                stroke="url(#kuji-vortex-grad-1)"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M160 298 A138 138 0 0 1 26 130"
                stroke="url(#kuji-vortex-grad-1)"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M52 72 A122 122 0 0 1 258 92"
                stroke="url(#kuji-vortex-grad-2)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M268 248 A122 122 0 0 1 62 228"
                stroke="url(#kuji-vortex-grad-2)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </svg>

            <svg
              viewBox="0 0 260 260"
              className="animate-kuji-vortex-inner absolute h-[78%] w-[78%] overflow-visible"
              fill="none"
            >
              <path
                d="M130 24 A106 106 0 0 1 232 156"
                stroke="rgba(255,250,243,0.8)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M130 236 A106 106 0 0 1 28 104"
                stroke="rgba(213,155,255,0.75)"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* 카드 확대 안착 시 중앙에서 부드럽게 번졌다 사라지는 1회성 화이트 라이트 */}
          <div
            aria-hidden="true"
            className="animate-kuji-radial-flash pointer-events-none absolute -inset-12 z-20 rounded-full bg-[radial-gradient(circle,rgba(255,253,245,0.92)_0%,rgba(255,244,210,0.45)_38%,transparent_70%)] blur-md"
          />

          {/* A상 당첨 시 1회성 화이트 라디얼 플래시 */}
          {isRevealed && prize.showFlash && (
            <div
              aria-hidden="true"
              className="animate-prize-a-flash pointer-events-none absolute -inset-16 z-30 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.95)_0%,rgba(253,224,71,0.5)_42%,transparent_72%)] blur-md"
            />
          )}

          {/* A상/B상 결과 공개 시에만 터지는 버스트 파티클 */}
          {isRevealed && prize.burstParticles.length > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
            >
              {prize.burstParticles.map((particle, index) => (
                <span
                  key={index}
                  style={
                    {
                      width: `${particle.size}px`,
                      height: `${particle.size}px`,
                      '--burst-x': particle.x,
                      '--burst-y': particle.y,
                    } as CSSProperties
                  }
                  className={[
                    'animate-prize-burst absolute rounded-full',
                    particle.color,
                  ].join(' ')}
                />
              ))}
            </div>
          )}

          {/* 외곽 오렌지 쿠지 프레임 (뜯겨도 좌측 상·하단 모서리와 외곽 보더가 그대로 남음) */}
          <div
            ref={cardRef}
            style={flyVars ?? undefined}
            className={[
              'kuji-ticket-surface relative aspect-[1.62/1] w-full select-none rounded-ticket-lg border-2 border-ticket-unopened-border p-3.5 transition-shadow duration-300 sm:p-4',
              flyVars ? 'animate-kuji-card-glide' : 'opacity-0',
              isRevealed ? prize.cardShadowClass : 'shadow-ticket-modal',
            ].join(' ')}
          >
            {/* 절취 영역 래퍼 */}
            <div className="relative h-full w-full">
              {/* 가운데 절취 창 (손잡이 → 사선 → 사각 형태로만 뜯겨 나감) */}
              <div
                ref={innerWindowRef}
                style={{ clipPath: TEAR_CLIP_POLYGON }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={[
                  'relative h-full w-full touch-none overflow-hidden',
                  isRevealed
                    ? 'cursor-pointer'
                    : isDragging
                      ? 'cursor-grabbing'
                      : 'cursor-grab',
                ].join(' ')}
              >
                {/* 하단 레이어: 가운데 뜯긴 안쪽 당첨 결과 */}
                <div
                  className={[
                    'relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-4 pl-10 transition-colors duration-300',
                    isRevealed ? prize.innerBgClass : 'bg-ticket-opened-inner',
                  ].join(' ')}
                >
                  {/* A상/B상 광택 스윕 */}
                  {isRevealed && prize.showShine && (
                    <div
                      aria-hidden="true"
                      className="animate-prize-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                    />
                  )}

                  {isRevealed && (
                    <div
                      className={[
                        'relative z-10 flex flex-col items-center',
                        prize.textAnimClass,
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'mb-1.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide',
                          prize.badgeClass,
                        ].join(' ')}
                      >
                        {prize.grade === 'A' && <Sparkles className="h-3 w-3" />}
                        {prize.label}
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span
                          className={[
                            'text-5xl font-black tracking-tight sm:text-6xl',
                            prize.textClass,
                          ].join(' ')}
                        >
                          {ticket.grade}
                        </span>
                        <span
                          className={[
                            'text-xl font-bold sm:text-2xl',
                            prize.unitClass,
                          ].join(' ')}
                        >
                          상
                        </span>
                      </div>
                      <span
                        className={[
                          'mt-2 text-[11px] font-medium',
                          prize.numberClass,
                        ].join(' ')}
                      >
                        No. {String(ticket.id).padStart(2, '0')}
                      </span>
                    </div>
                  )}
                </div>

                {/* 상단 레이어: 실제로 뜯어지는 가운데 오렌지 종이 커버 */}
                <div
                  style={{
                    clipPath: `inset(0 0 0 ${peelPercent}%)`,
                    transition: isDragging
                      ? 'none'
                      : 'clip-path 260ms var(--ease-snappy)',
                  }}
                  className="kuji-ticket-surface absolute inset-0 flex items-center justify-center p-3"
                >
                  {/* 좌측 절취 화살표 손잡이 (점선 목 부분에 밀착) */}
                  <div className="absolute left-0 top-[28%] bottom-[28%] flex w-[13.5%] items-center justify-center rounded-r-full bg-ticket-unopened-accent shadow-md">
                    <ArrowRight className="animate-arrow-nudge h-5 w-5 stroke-[2.75] text-ticket-arrow sm:h-6 sm:w-6" />
                  </div>

                  {/* 중앙 타이틀 & 바코드 장식 */}
                  <div className="pointer-events-none flex flex-col items-center pl-10 text-center">
                    <span className="rounded-sm bg-text-inverse px-2 py-0.5 text-[11px] font-black tracking-tight text-ticket-unopened-accent">
                      一番くじ
                    </span>
                    <p className="mt-2 text-xs font-bold text-ticket-unopened-accent sm:text-sm">
                      제일복권 추첨 쿠폰
                    </p>
                    {/* 바코드 그래픽 */}
                    <div className="mt-2.5 flex h-8 items-stretch gap-[2px] rounded-xs bg-ticket-unopened-accent px-2.5 py-1.5">
                      {[3, 1, 2, 1, 3, 2, 1, 1, 3, 2, 1, 3, 1, 2, 2, 1, 3].map(
                        (barWidth, index) => (
                          <span
                            key={index}
                            style={{ width: `${barWidth * 2}px` }}
                            className="block h-full bg-text-inverse"
                          />
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* 뜯어지는 경계면(종이 뒷면 접힘 효과 — 손잡이→사선→사각 형태에 맞춰 자동 클리핑) */}
                {foldWidthPx > 0 && (
                  <div
                    aria-hidden="true"
                    style={{
                      left: `calc(${peelPercent}% - ${foldWidthPx}px)`,
                      width: `${foldWidthPx}px`,
                      transition: isDragging
                        ? 'none'
                        : 'left 260ms var(--ease-snappy), width 260ms var(--ease-snappy)',
                    }}
                    className="pointer-events-none absolute inset-y-0 bg-gradient-to-r from-ticket-peel-back/40 via-ticket-peel-back to-ticket-unopened-accent shadow-[-8px_0_16px_rgba(0,0,0,0.45)]"
                  />
                )}
              </div>

              {/* 커스텀 형태 점선 절취선 SVG 오버레이 */}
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
                  strokeOpacity={isRevealed ? 0.95 : 0.85}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* 하단 상태 힌트 (버튼 없음) */}
        <p className="animate-kuji-fade-up mt-6 text-xs font-medium text-text-muted">
          {isRevealed
            ? '잠시 후 당첨 상품 화면으로 이동합니다...'
            : `티켓 #${String(ticket.id).padStart(2, '0')} · 가운데 부분을 오른쪽으로 끝까지 뜯어주세요`}
        </p>
      </div>
    </div>
  );
}
