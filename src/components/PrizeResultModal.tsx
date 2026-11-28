import { useEffect, useState, type CSSProperties } from 'react';
import Confetti from 'react-confetti';
import { Award, Gift, Trophy, X } from 'lucide-react';
import type { DrawableTicket, PrizeGrade, PrizeInfo } from '../types/kuji';

interface PrizeResultModalProps {
  ticket: DrawableTicket;
  prize: PrizeInfo;
  confettiCount: number;
  confettiLayers: number;
  onClose: () => void;
}

const CONFETTI_EMIT_MS = 1200;
const CONFETTI_FADE_MS = 2300;
const CONFETTI_GRAVITY = 0.65;
const CONFETTI_VELOCITY_Y = { min: -44, max: -24 };

const CONFETTI_D_GRAVITY = 0.16;
const CONFETTI_D_VELOCITY_X = { min: -3, max: 3 };
const CONFETTI_D_VELOCITY_Y = { min: 2, max: 7 };

function buildConfettiCannons(
  layers: number,
  width: number,
  height: number
): Array<{
  source: { x: number; y: number; w: number; h: number };
  velocityX: { min: number; max: number };
}> {
  const safeLayers = Math.max(1, Math.min(5, Math.floor(layers || 1)));

  if (safeLayers === 1) {
    return [
      {
        source: { x: width * 0.25, y: height, w: width * 0.5, h: 0 },
        velocityX: { min: -16, max: 16 },
      },
    ];
  }

  const slotWidth = width * 0.22;
  return Array.from({ length: safeLayers }, (_, index) => {
    const ratio = index / (safeLayers - 1);
    const velocityX =
      ratio < 0.45
        ? { min: 4, max: 24 }
        : ratio > 0.55
          ? { min: -24, max: -4 }
          : { min: -14, max: 14 };

    return {
      source: {
        x: ratio * (width - slotWidth),
        y: height,
        w: slotWidth,
        h: 0,
      },
      velocityX,
    };
  });
}

const RESULT_SPARKS_A = [
  { top: '-14px', left: '-18px', size: 22, delay: '0ms' },
  { top: '-20px', right: '-16px', size: 26, delay: '260ms' },
  { bottom: '6px', left: '-24px', size: 18, delay: '520ms' },
  { bottom: '-8px', right: '-22px', size: 22, delay: '160ms' },
];

const RESULT_PARTICLES_A = [
  { x: '-115px', y: '-55px', size: 9, color: 'bg-prize-a' },
  { x: '120px', y: '-50px', size: 10, color: 'bg-prize-a-light' },
  { x: '-140px', y: '18px', size: 8, color: 'bg-highlight-glow' },
  { x: '140px', y: '22px', size: 8, color: 'bg-prize-a' },
  { x: '-80px', y: '62px', size: 9, color: 'bg-prize-a-light' },
  { x: '85px', y: '60px', size: 9, color: 'bg-highlight-glow' },
];

function getResultTheme(grade: PrizeGrade) {
  switch (grade) {
    case 'A':
      return {
        ribbonClass: 'medal-ribbon-a',
        ringClass: 'medal-ring-a',
        medalLetterClass:
          'bg-gradient-to-b from-prize-a-light via-prize-a to-ticket-unopened bg-clip-text text-transparent',
        bannerText: '축하합니다!',
        bannerTextClass: 'text-text-inverse',
        screenBg:
          'bg-board-backdrop bg-[radial-gradient(circle_at_50%_45%,rgba(251,191,36,0.24),transparent_65%)]',
        imageGlowClass: 'drop-shadow-[0_0_28px_rgba(251,191,36,0.45)]',
        iconColor: 'text-prize-a-light',
        animClass: 'animate-prize-a-text',
        showShine: true,
        confettiColors: ['#fff3b0', '#f6e27a', '#fbbf24', '#d4af37', '#f59e0b', '#ffffff'],
        Icon: Trophy,
      };
    case 'B':
      return {
        ribbonClass: 'medal-ribbon-b',
        ringClass: 'medal-ring-b',
        medalLetterClass:
          'bg-gradient-to-b from-prize-b-accent to-prize-b bg-clip-text text-transparent',
        bannerText: '축하합니다!',
        bannerTextClass: 'text-text-inverse',
        screenBg:
          'bg-board-backdrop bg-[radial-gradient(circle_at_50%_45%,rgba(226,232,240,0.18),transparent_65%)]',
        imageGlowClass: 'drop-shadow-[0_0_24px_rgba(226,232,240,0.32)]',
        iconColor: 'text-prize-b-accent',
        animClass: 'animate-prize-b-text',
        showShine: true,
        confettiColors: ['#ffffff', '#f1f5f9', '#e5e7eb', '#cbd5e1', '#94a3b8'],
        Icon: Award,
      };
    case 'C':
      return {
        ribbonClass: 'medal-ribbon-c',
        ringClass: 'medal-ring-c',
        medalLetterClass:
          'bg-gradient-to-b from-prize-c-light to-prize-c bg-clip-text text-transparent',
        bannerText: '축하합니다!',
        bannerTextClass: 'text-text-inverse',
        screenBg:
          'bg-board-backdrop bg-[radial-gradient(circle_at_50%_45%,rgba(214,140,89,0.18),transparent_65%)]',
        imageGlowClass: 'drop-shadow-[0_0_22px_rgba(214,140,89,0.3)]',
        iconColor: 'text-prize-c-light',
        animClass: 'animate-prize-c-text',
        showShine: false,
        confettiColors: ['#f3be96', '#d68c59', '#b86b3a', '#e8a87c', '#fffaf3'],
        Icon: Gift,
      };
    case 'D':
      return {
        ribbonClass: 'medal-ribbon-d',
        ringClass: 'medal-ring-d',
        medalLetterClass: 'text-prize-d',
        bannerText: '축하합니다!',
        bannerTextClass: 'text-text-inverse',
        screenBg: 'bg-board-backdrop',
        imageGlowClass: 'drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)]',
        iconColor: 'text-prize-d',
        animClass: 'animate-prize-d-text',
        showShine: false,
        confettiColors: ['#e2e5ee', '#9ca3af', '#6b7280', '#ffffff'],
        Icon: Gift,
      };
  }
}

export function PrizeResultModal({
  ticket,
  prize,
  confettiCount,
  confettiLayers,
  onClose,
}: PrizeResultModalProps) {
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const [isEmitting, setIsEmitting] = useState(true);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const theme = getResultTheme(ticket.grade);
  const PrizeIcon = theme.Icon;
  const cannons = buildConfettiCannons(
    confettiLayers,
    viewport.width,
    viewport.height
  );
  const perCannonPieces =
    confettiCount > 0 ? Math.max(1, Math.round(confettiCount / cannons.length)) : 0;

  useEffect(() => {
    const emitTimer = window.setTimeout(() => {
      setIsEmitting(false);
    }, CONFETTI_EMIT_MS);

    const fadeTimer = window.setTimeout(() => {
      setIsFadingOut(true);
    }, CONFETTI_FADE_MS);

    const handleResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        onClose();
      }
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(emitTimer);
      window.clearTimeout(fadeTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${ticket.grade}상 당첨 상품 안내`}
      onClick={onClose}
      className={[
        'fixed inset-0 z-50 flex h-dvh w-full cursor-pointer flex-col overflow-hidden select-none',
        theme.screenBg,
      ].join(' ')}
    >
      {/* A~C상: 아래에서 위로 N중 발사 / D상: 위에서 아래로 잔잔하게 낙하 */}
      {ticket.grade === 'D'
        ? confettiCount > 0 && (
            <Confetti
              width={viewport.width}
              height={viewport.height}
              numberOfPieces={isEmitting ? confettiCount : 0}
              colors={theme.confettiColors}
              gravity={CONFETTI_D_GRAVITY}
              initialVelocityX={CONFETTI_D_VELOCITY_X}
              initialVelocityY={CONFETTI_D_VELOCITY_Y}
              confettiSource={{
                x: 0,
                y: 0,
                w: viewport.width,
                h: 0,
              }}
              recycle={isEmitting}
              className={[
                'pointer-events-none !fixed inset-0 z-20 transition-opacity duration-500',
                isFadingOut ? 'opacity-0' : 'opacity-100',
              ].join(' ')}
            />
          )
        : perCannonPieces > 0 &&
          cannons.map((cannon, index) => (
            <Confetti
              key={index}
              width={viewport.width}
              height={viewport.height}
              numberOfPieces={isEmitting ? perCannonPieces : 0}
              colors={theme.confettiColors}
              gravity={CONFETTI_GRAVITY}
              initialVelocityX={cannon.velocityX}
              initialVelocityY={CONFETTI_VELOCITY_Y}
              confettiSource={cannon.source}
              recycle={isEmitting}
              className={[
                'pointer-events-none !fixed inset-0 z-20 transition-opacity duration-500',
                isFadingOut ? 'opacity-0' : 'opacity-100',
              ].join(' ')}
            />
          ))}

      {/* 상단 우측 수동 닫기 X 버튼 */}
      <button
        type="button"
        onClick={onClose}
        aria-label="결과 화면 닫기"
        className="fixed right-5 top-5 z-30 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/45 text-text-primary backdrop-blur-xs transition-colors hover:bg-black/70"
      >
        <X className="h-6 w-6" />
      </button>

      {/* 상단 등급 리본 배너 (A: 금색, B: 은색, C: 동색, D: 회색) */}
      <header className="relative z-20 mt-14 w-full sm:mt-16">
        <div
          className={[
            'relative flex h-24 w-full items-center justify-center overflow-hidden sm:h-28',
            theme.ribbonClass,
          ].join(' ')}
        >
          {theme.showShine && (
            <div
              aria-hidden="true"
              className="animate-prize-shine pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/55 to-transparent"
            />
          )}

          <div className="relative flex w-full max-w-[760px] items-center justify-center px-6">
            <h1
              className={[
                'pl-16 text-3xl font-black tracking-tight sm:pl-20 sm:text-5xl',
                theme.bannerTextClass,
              ].join(' ')}
            >
              {theme.bannerText}
            </h1>
          </div>
        </div>

        {/* 좌측 오버랩 원형 등급 메달 */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto flex w-full max-w-[760px] -translate-y-1/2 px-5 sm:px-8">
          <div
            className={[
              'flex h-28 w-28 items-center justify-center rounded-full p-2 sm:h-36 sm:w-36 sm:p-2.5',
              theme.ringClass,
            ].join(' ')}
          >
            <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-ticket-opened-inner leading-none">
              <span
                className={[
                  'text-5xl font-black tracking-tight sm:text-6xl',
                  theme.medalLetterClass,
                ].join(' ')}
              >
                {ticket.grade}
              </span>
              <span
                className={[
                  'mt-0.5 text-lg font-extrabold sm:text-xl',
                  theme.medalLetterClass,
                ].join(' ')}
              >
                상
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* 가운데 섹션: 상품 이미지 + 상품명 */}
      <main className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-6 py-8 text-center">
        <div
          className={[
            'flex max-h-full w-full max-w-[520px] flex-col items-center',
            theme.animClass,
          ].join(' ')}
        >
          {/* 상품 이미지 영역 (보더 없이 고정 프레임 내 비율 유지 맞춤 · 오버플로우 방지) */}
          <div className="relative flex h-60 w-60 max-h-[42dvh] max-w-[72vw] shrink-0 items-center justify-center overflow-hidden sm:h-80 sm:w-80">
            {prize.imageUrl ? (
              <img
                src={prize.imageUrl}
                alt={prize.name}
                decoding="async"
                className={`max-h-full max-w-full object-contain ${theme.imageGlowClass}`}
              />
            ) : (
              <PrizeIcon
                className={`h-24 w-24 sm:h-28 sm:w-28 ${theme.iconColor} ${theme.imageGlowClass}`}
              />
            )}
          </div>

          {/* 상품명 (A·B상 스케일 팝 + 줌인, A상 전용 글로우·파티클·스파크) */}
          <div className="relative mt-8 flex flex-col items-center">
            {ticket.grade === 'A' && (
              <>
                <div
                  aria-hidden="true"
                  className="animate-prize-a-glow pointer-events-none absolute -inset-x-12 -inset-y-6 -z-10 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.45)_0%,rgba(251,191,36,0.12)_50%,transparent_72%)] blur-xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  {RESULT_PARTICLES_A.map((particle, index) => (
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
                      className={`animate-prize-burst absolute rounded-full ${particle.color}`}
                    />
                  ))}
                </div>
                {RESULT_SPARKS_A.map((spark, index) => (
                  <svg
                    key={index}
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    style={{
                      top: spark.top,
                      bottom: spark.bottom,
                      left: spark.left,
                      right: spark.right,
                      width: `${spark.size}px`,
                      height: `${spark.size}px`,
                      animationDelay: spark.delay,
                    }}
                    className="animate-prize-a-spark pointer-events-none absolute text-prize-a-light drop-shadow-[0_0_10px_rgba(253,224,71,0.95)]"
                    fill="currentColor"
                  >
                    <path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2L12 0Z" />
                  </svg>
                ))}
              </>
            )}

            <h2
              className={[
                'text-3xl font-black tracking-tight sm:text-4xl',
                ticket.grade === 'A'
                  ? 'bg-gradient-to-b from-prize-a-light via-prize-a to-ticket-unopened bg-clip-text text-transparent'
                  : 'text-text-primary',
                theme.animClass,
              ].join(' ')}
            >
              {prize.name}
            </h2>
            <p className="mt-2.5 text-base font-medium text-text-secondary sm:text-lg">
              {prize.subtitle}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
