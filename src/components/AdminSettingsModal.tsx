import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  ImagePlus,
  Lock,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_ADMIN_CONFIG,
  PRIZE_GRADES,
  getTotalCount,
} from '../data/adminConfig';
import type { AdminConfig, PrizeGrade } from '../types/kuji';

interface AdminSettingsModalProps {
  config: AdminConfig;
  onSave: (nextConfig: AdminConfig, shouldResetBoard: boolean) => void;
  onResetBoard: (counts: Record<PrizeGrade, number>, totalTickets: number) => void;
  onClose: () => void;
}

type AdminTab = 'board' | 'prizes' | 'effects';

const GRADE_BADGE_STYLES: Record<PrizeGrade, string> = {
  A: 'bg-prize-a/20 text-prize-a-light border-prize-a/50',
  B: 'bg-prize-b/20 text-prize-b-accent border-prize-b/50',
  C: 'bg-prize-c/20 text-prize-c-light border-prize-c/50',
  D: 'bg-ticket-opened text-prize-d border-white/15',
};

export function AdminSettingsModal({
  config,
  onSave,
  onResetBoard,
  onClose,
}: AdminSettingsModalProps) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('board');
  const [draft, setDraft] = useState<AdminConfig>(() => ({
    password: config.password,
    totalTickets: config.totalTickets,
    counts: { ...config.counts },
    prizes: {
      A: { ...config.prizes.A },
      B: { ...config.prizes.B },
      C: { ...config.prizes.C },
      D: { ...config.prizes.D },
    },
    confettiCounts: { ...config.confettiCounts },
  }));
  const [newPassword, setNewPassword] = useState('');
  const [resetFeedback, setResetFeedback] = useState(false);

  const unopenedTotal = getTotalCount(draft.counts);
  const preOpenedCount = Math.max(0, draft.totalTickets - unopenedTotal);
  const boardLayoutChanged =
    draft.totalTickets !== config.totalTickets ||
    PRIZE_GRADES.some((grade) => draft.counts[grade] !== config.counts[grade]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handlePasswordSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (passwordInput === config.password) {
      setIsUnlocked(true);
      setPasswordError('');
    } else {
      setPasswordError('비밀번호가 일치하지 않습니다.');
      setPasswordInput('');
    }
  };

  const handleTotalChange = (nextTotal: number) => {
    if (!Number.isFinite(nextTotal)) return;
    const safeTotal = Math.max(1, Math.min(300, Math.floor(nextTotal)));
    setDraft((prev) => ({
      ...prev,
      totalTickets: safeTotal,
    }));
  };

  const handleGradeCountChange = (grade: PrizeGrade, value: number) => {
    const safeValue = Math.max(0, Math.min(300, Math.floor(value || 0)));
    setDraft((prev) => {
      const nextCounts = {
        ...prev.counts,
        [grade]: safeValue,
      };
      const nextSum = getTotalCount(nextCounts);
      return {
        ...prev,
        counts: nextCounts,
        totalTickets: Math.max(prev.totalTickets, nextSum),
      };
    });
  };

  const handlePrizeFieldChange = (
    grade: PrizeGrade,
    field: 'name' | 'subtitle' | 'imageUrl',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      prizes: {
        ...prev.prizes,
        [grade]: {
          ...prev.prizes[grade],
          [field]: value || (field === 'imageUrl' ? undefined : ''),
        },
      },
    }));
  };

  const handleImageUpload = (
    grade: PrizeGrade,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handlePrizeFieldChange(grade, 'imageUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleConfettiChange = (grade: PrizeGrade, value: number) => {
    const safeValue = Math.max(0, Math.min(1200, Math.floor(value || 0)));
    setDraft((prev) => ({
      ...prev,
      confettiCounts: {
        ...prev.confettiCounts,
        [grade]: safeValue,
      },
    }));
  };

  const handleBoardResetClick = () => {
    if (draft.totalTickets < 1) return;
    const effectiveTotal = Math.max(draft.totalTickets, unopenedTotal);
    onResetBoard(draft.counts, effectiveTotal);
    setResetFeedback(true);
    window.setTimeout(() => setResetFeedback(false), 1800);
  };

  const handleRestoreDefaults = () => {
    setDraft({
      password: DEFAULT_ADMIN_CONFIG.password,
      totalTickets: DEFAULT_ADMIN_CONFIG.totalTickets,
      counts: { ...DEFAULT_ADMIN_CONFIG.counts },
      prizes: {
        A: { ...DEFAULT_ADMIN_CONFIG.prizes.A },
        B: { ...DEFAULT_ADMIN_CONFIG.prizes.B },
        C: { ...DEFAULT_ADMIN_CONFIG.prizes.C },
        D: { ...DEFAULT_ADMIN_CONFIG.prizes.D },
      },
      confettiCounts: { ...DEFAULT_ADMIN_CONFIG.confettiCounts },
    });
    setNewPassword('');
  };

  const handleSave = () => {
    if (draft.totalTickets < 1) return;
    const trimmedPassword = newPassword.trim();
    const effectiveTotal = Math.max(draft.totalTickets, unopenedTotal);
    const nextConfig: AdminConfig = {
      ...draft,
      totalTickets: effectiveTotal,
      password: trimmedPassword.length > 0 ? trimmedPassword : draft.password,
    };
    onSave(nextConfig, boardLayoutChanged);
    onClose();
  };

  // 1단계: 비밀번호 입력 창
  if (!isUnlocked) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="관리자 비밀번호 확인"
        onClick={onClose}
        className="animate-kuji-backdrop fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop p-4 backdrop-blur-md"
      >
        <form
          onSubmit={handlePasswordSubmit}
          onClick={(event) => event.stopPropagation()}
          className="animate-kuji-result-modal relative w-full max-w-[360px] rounded-board border-2 border-board-frame/70 bg-board-surface p-6 shadow-board-glow"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-board-surface-elevated text-text-secondary transition-colors hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-board-surface-elevated text-board-frame-highlight">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-extrabold text-text-primary">관리자 설정</h2>
            <p className="mt-1 text-xs text-text-muted">
              설정 변경을 위해 비밀번호를 입력해주세요.
            </p>
          </div>

          <div className="mt-5">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={passwordInput}
              onChange={(event) => {
                setPasswordInput(event.target.value);
                if (passwordError) setPasswordError('');
              }}
              placeholder="비밀번호 입력"
              className="w-full rounded-xl border border-white/15 bg-board-backdrop px-4 py-3 text-center text-lg font-bold tracking-[0.35em] text-text-primary placeholder:tracking-normal placeholder:font-normal placeholder:text-text-muted/60 focus:border-board-frame focus:outline-none"
            />
            {passwordError && (
              <p className="mt-2 text-center text-xs font-medium text-rose-400">
                {passwordError}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="mt-4 w-full cursor-pointer rounded-xl bg-board-frame py-2.5 text-sm font-bold text-text-primary transition-opacity hover:opacity-90 active:scale-[0.98]"
          >
            확인
          </button>
        </form>
      </div>
    );
  }

  // 2단계: 관리자 설정 모달
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="관리자 설정"
      onClick={onClose}
      className="animate-kuji-backdrop fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop p-3 backdrop-blur-md sm:p-5"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="animate-kuji-result-modal flex max-h-[88dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-board border-2 border-board-frame/70 bg-board-surface shadow-board-glow"
      >
        {/* 헤더 */}
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-lg font-extrabold text-text-primary">관리자 설정</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-board-surface-elevated text-text-secondary transition-colors hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* 탭 */}
        <nav className="grid grid-cols-3 gap-1 border-b border-white/10 bg-board-backdrop/40 p-2 text-xs font-bold sm:text-sm">
          {[
            { id: 'board' as const, label: '쿠지 구성 · 리셋' },
            { id: 'prizes' as const, label: '상품명 · 이미지' },
            { id: 'effects' as const, label: '폭죽 · 비밀번호' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={[
                'cursor-pointer rounded-lg py-2 transition-colors',
                activeTab === tab.id
                  ? 'bg-board-frame text-text-primary'
                  : 'text-text-muted hover:text-text-primary',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'board' && (
            <div className="space-y-5">
              {/* 전체 쿠지 갯수 조절 */}
              <div className="rounded-2xl border border-white/10 bg-board-backdrop/50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-text-primary">
                      전체 쿠지 갯수
                    </h3>
                    <p className="mt-0.5 text-xs text-text-muted">
                      세부 수량 합계보다 크면 나머지 카드가 무작위로 오픈된 상태로 배치됩니다.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={draft.totalTickets}
                      onChange={(event) =>
                        handleTotalChange(Number(event.target.value))
                      }
                      className="w-20 rounded-lg border border-white/15 bg-board-surface px-2.5 py-1.5 text-right text-sm font-bold text-text-primary focus:border-board-frame"
                    />
                    <span className="text-xs font-semibold text-text-muted">장</span>
                  </div>
                </div>
              </div>

              {/* 등급별 세부 수량 */}
              <div className="rounded-2xl border border-white/10 bg-board-backdrop/50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-text-primary">
                    등급별 세부 수량 (미개봉)
                  </h3>
                  <span className="text-xs font-semibold text-text-muted">
                    합계 {unopenedTotal} / {draft.totalTickets}장
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {PRIZE_GRADES.map((grade) => (
                    <div
                      key={grade}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-board-surface px-3 py-2.5"
                    >
                      <span
                        className={`rounded-md border px-2 py-0.5 text-xs font-black ${GRADE_BADGE_STYLES[grade]}`}
                      >
                        {grade}상
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleGradeCountChange(grade, draft.counts[grade] - 1)
                          }
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-board-surface-elevated text-sm font-bold text-text-primary hover:bg-board-frame/50"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          value={draft.counts[grade]}
                          onChange={(event) =>
                            handleGradeCountChange(grade, Number(event.target.value))
                          }
                          className="w-12 rounded-md border border-white/10 bg-board-backdrop py-1 text-center text-sm font-bold text-text-primary focus:border-board-frame"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleGradeCountChange(grade, draft.counts[grade] + 1)
                          }
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-board-surface-elevated text-sm font-bold text-text-primary hover:bg-board-frame/50"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {preOpenedCount > 0 && (
                  <p className="mt-3 text-xs text-board-frame-highlight">
                    * 나머지 {preOpenedCount}장은 무작위 위치에 오픈된 상태(C 10% · D 20% · F 30% · E 40%)로 배치됩니다.
                  </p>
                )}
                {boardLayoutChanged && (
                  <p className="mt-2 text-xs text-highlight-yellow">
                    * 수량이 변경되어 저장 시 쿠지판이 새 구성으로 다시 생성됩니다.
                  </p>
                )}
              </div>

              {/* 전체 쿠지 리셋 */}
              <div className="flex items-center justify-between rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
                <div>
                  <h3 className="text-sm font-bold text-text-primary">
                    전체 쿠지 리셋
                  </h3>
                  <p className="mt-0.5 text-xs text-text-muted">
                    열린 카드를 모두 초기화하고 새로 셔플합니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleBoardResetClick}
                  disabled={draft.totalTickets < 1}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 active:scale-95 disabled:opacity-40"
                >
                  {resetFeedback ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      리셋 완료
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      전체 리셋
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'prizes' && (
            <div className="space-y-4">
              {PRIZE_GRADES.map((grade) => {
                const prize = draft.prizes[grade];
                return (
                  <div
                    key={grade}
                    className="rounded-2xl border border-white/10 bg-board-backdrop/50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span
                        className={`rounded-md border px-2.5 py-0.5 text-xs font-black ${GRADE_BADGE_STYLES[grade]}`}
                      >
                        {grade}상 상품
                      </span>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-board-surface-elevated px-2.5 py-1 text-xs font-semibold text-text-secondary transition-colors hover:text-text-primary">
                          <ImagePlus className="h-3.5 w-3.5" />
                          이미지 업로드
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(event) => handleImageUpload(grade, event)}
                            className="hidden"
                          />
                        </label>
                        {prize.imageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              handlePrizeFieldChange(grade, 'imageUrl', '')
                            }
                            aria-label={`${grade}상 이미지 삭제`}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-board-surface-elevated text-text-muted hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-3">
                      {/* 썸네일 미리보기 */}
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-board-surface text-[11px] text-text-muted">
                        {prize.imageUrl ? (
                          <img
                            src={prize.imageUrl}
                            alt={prize.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          '이미지 없음'
                        )}
                      </div>

                      <div className="flex flex-1 flex-col gap-2">
                        <input
                          type="text"
                          value={prize.name}
                          onChange={(event) =>
                            handlePrizeFieldChange(grade, 'name', event.target.value)
                          }
                          placeholder="상품명"
                          className="w-full rounded-lg border border-white/10 bg-board-surface px-3 py-1.5 text-sm font-semibold text-text-primary focus:border-board-frame focus:outline-none"
                        />
                        <input
                          type="text"
                          value={prize.subtitle}
                          onChange={(event) =>
                            handlePrizeFieldChange(
                              grade,
                              'subtitle',
                              event.target.value
                            )
                          }
                          placeholder="상품 설명 (부제)"
                          className="w-full rounded-lg border border-white/10 bg-board-surface px-3 py-1.5 text-xs text-text-secondary focus:border-board-frame focus:outline-none"
                        />
                        <input
                          type="url"
                          value={
                            prize.imageUrl?.startsWith('data:')
                              ? ''
                              : (prize.imageUrl ?? '')
                          }
                          onChange={(event) =>
                            handlePrizeFieldChange(
                              grade,
                              'imageUrl',
                              event.target.value
                            )
                          }
                          placeholder={
                            prize.imageUrl?.startsWith('data:')
                              ? '로컬 이미지 적용됨 (URL 입력 시 교체)'
                              : '이미지 URL 입력 (https://...)'
                          }
                          className="w-full rounded-lg border border-white/10 bg-board-surface px-3 py-1.5 text-xs text-text-muted focus:border-board-frame focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'effects' && (
            <div className="space-y-5">
              {/* Confetti 갯수 설정 */}
              <div className="rounded-2xl border border-white/10 bg-board-backdrop/50 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-prize-a" />
                  <div>
                    <h3 className="text-sm font-bold text-text-primary">
                      등급별 폭죽(Confetti) 갯수
                    </h3>
                    <p className="text-xs text-text-muted">
                      좌·우 2중 폭죽 총합 개수입니다. 0으로 설정하면 폭죽이 나오지 않습니다.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {PRIZE_GRADES.map((grade) => (
                    <div
                      key={grade}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-board-surface px-3 py-2.5"
                    >
                      <span
                        className={`w-11 shrink-0 rounded-md border py-0.5 text-center text-xs font-black ${GRADE_BADGE_STYLES[grade]}`}
                      >
                        {grade}상
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1200}
                        step={20}
                        value={draft.confettiCounts[grade]}
                        onChange={(event) =>
                          handleConfettiChange(grade, Number(event.target.value))
                        }
                        className="flex-1 accent-board-frame"
                      />
                      <input
                        type="number"
                        min={0}
                        max={1200}
                        step={20}
                        value={draft.confettiCounts[grade]}
                        onChange={(event) =>
                          handleConfettiChange(grade, Number(event.target.value))
                        }
                        className="w-16 rounded-md border border-white/10 bg-board-backdrop py-1 text-center text-xs font-bold text-text-primary focus:border-board-frame focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* 관리자 비밀번호 변경 */}
              <div className="rounded-2xl border border-white/10 bg-board-backdrop/50 p-4">
                <h3 className="text-sm font-bold text-text-primary">
                  관리자 비밀번호 변경
                </h3>
                <p className="mt-0.5 text-xs text-text-muted">
                  비워두면 기존 비밀번호가 유지됩니다.
                </p>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="새 비밀번호 입력 (선택)"
                  className="mt-3 w-full rounded-xl border border-white/10 bg-board-surface px-3.5 py-2 text-sm text-text-primary focus:border-board-frame focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* 푸터 */}
        <footer className="flex items-center justify-between border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="cursor-pointer text-xs font-semibold text-text-muted transition-colors hover:text-text-primary"
          >
            기본값 복원
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl bg-board-surface-elevated px-4 py-2 text-xs font-bold text-text-secondary transition-colors hover:text-text-primary"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={draft.totalTickets < 1}
              className="cursor-pointer rounded-xl bg-board-frame px-5 py-2 text-xs font-bold text-text-primary transition-opacity hover:opacity-90 active:scale-95 disabled:opacity-40"
            >
              저장
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
