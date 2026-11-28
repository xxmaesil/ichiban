import { useEffect, useState } from 'react';
import Confetti from 'react-confetti';
import { Award, Gift, Trophy, X } from 'lucide-react';
import { PRIZE_CATALOG } from '../data/prizes';
import type { PrizeGrade, Ticket } from '../types/kuji';

interface PrizeResultModalProps {
  ticket: Ticket;
  onClose: () => void;
}

interface ConfettiConfig {
  numberOfPieces: number;
  colors: string[];
}

const CONFETTI_EMIT_MS = 1200;
const CONFETTI_FADE_MS = 2300;
const CONFETTI_GRAVITY = 0.65;
const CONFETTI_LEFT_VELOCITY_X = { min: 4, max: 24 };
const CONFETTI_RIGHT_VELOCITY_X = { min: -24, max: -4 };
const CONFETTI_VELOCITY_Y = { min: -44, max: -24 };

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
        imageFrameClass: 'border-prize-a/60 shadow-prize-a',
        iconColor: 'text-prize-a-light',
        animClass: 'animate-prize-a-text',
        showShine: true,
        confetti: {
          numberOfPieces: 400,
          colors: ['#fff3b0', '#f6e27a', '#fbbf24', '#d4af37', '#f59e0b', '#ffffff'],
        } satisfies ConfettiConfig,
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
        imageFrameClass: 'border-prize-b/55 shadow-[0_0_32px_rgba(226,232,240,0.3)]',
        iconColor: 'text-prize-b-accent',
        animClass: 'animate-prize-b-text',
        showShine: true,
        confetti: {
          numberOfPieces: 220,
          colors: ['#ffffff', '#f1f5f9', '#e5e7eb', '#cbd5e1', '#94a3b8'],
        } satisfies ConfettiConfig,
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
        imageFrameClass: 'border-prize-c/55 shadow-[0_0_26px_rgba(214,140,89,0.28)]',
        iconColor: 'text-prize-c-light',
        animClass: 'animate-prize-c-text',
        showShine: false,
        confetti: {
          numberOfPieces: 100,
          colors: ['#f3be96', '#d68c59', '#b86b3a', '#e8a87c', '#fffaf3'],
        } satisfies ConfettiConfig,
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
        imageFrameClass: 'border-white/15 shadow-ticket-modal',
        iconColor: 'text-prize-d',
        animClass: 'animate-prize-d-text',
        showShine: false,
        confetti: null,
        Icon: Gift,
      };
  }
}

export function PrizeResultModal({ ticket, onClose }: PrizeResultModalProps) {
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const [isEmitting, setIsEmitting] = useState(true);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const prize = PRIZE_CATALOG[ticket.grade];
  const theme = getResultTheme(ticket.grade);
  const PrizeIcon = theme.Icon;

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
      {/* A~C상 등급별 좌·우 2중 폭죽 효과 — 양쪽 하단에서 중앙 위로 교차 발사 (D상은 폭죽 없음) */}
      {theme.confetti && (
        <>
          <Confetti
            width={viewport.width}
            height={viewport.height}
            numberOfPieces={isEmitting ? theme.confetti.numberOfPieces : 0}
            colors={theme.confetti.colors}
            gravity={CONFETTI_GRAVITY}
            initialVelocityX={CONFETTI_LEFT_VELOCITY_X}
            initialVelocityY={CONFETTI_VELOCITY_Y}
            confettiSource={{
              x: 0,
              y: viewport.height,
              w: viewport.width * 0.25,
              h: 0,
            }}
            recycle={isEmitting}
            className={[
              'pointer-events-none !fixed inset-0 z-20 transition-opacity duration-500',
              isFadingOut ? 'opacity-0' : 'opacity-100',
            ].join(' ')}
          />
          <Confetti
            width={viewport.width}
            height={viewport.height}
            numberOfPieces={isEmitting ? theme.confetti.numberOfPieces : 0}
            colors={theme.confetti.colors}
            gravity={CONFETTI_GRAVITY}
            initialVelocityX={CONFETTI_RIGHT_VELOCITY_X}
            initialVelocityY={CONFETTI_VELOCITY_Y}
            confettiSource={{
              x: viewport.width * 0.75,
              y: viewport.height,
              w: viewport.width * 0.25,
              h: 0,
            }}
            recycle={isEmitting}
            className={[
              'pointer-events-none !fixed inset-0 z-20 transition-opacity duration-500',
              isFadingOut ? 'opacity-0' : 'opacity-100',
            ].join(' ')}
          />
        </>
      )}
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
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <div
          className={[
            'flex w-full max-w-[520px] flex-col items-center',
            theme.animClass,
          ].join(' ')}
        >
          {/* 상품 이미지 영역 */}
          <div
            className={[
              'relative flex aspect-square w-64 items-center justify-center overflow-hidden rounded-3xl border-2 bg-board-surface/80 sm:w-80',
              theme.imageFrameClass,
            ].join(' ')}
          >
            {prize.imageUrl ? (
              <img
                src={prize.imageUrl}
                alt={prize.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-3 px-6">
                <PrizeIcon className={`h-24 w-24 sm:h-28 sm:w-28 ${theme.iconColor}`} />
                <span className="text-xs font-medium text-text-muted">
                  {ticket.grade}상 상품 이미지
                </span>
              </div>
            )}
          </div>

          {/* 상품명 */}
          <h2 className="mt-8 text-3xl font-black tracking-tight text-text-primary sm:text-4xl">
            {prize.name}
          </h2>
          <p className="mt-2.5 text-base font-medium text-text-secondary sm:text-lg">
            {prize.subtitle}
          </p>
        </div>

        <p className="mt-10 text-sm font-medium text-text-muted/80">
          화면을 터치하면 보드로 돌아갑니다
        </p>
      </main>
    </div>
  );
}
