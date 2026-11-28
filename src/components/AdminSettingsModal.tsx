import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  ImagePlus,
  Lock,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_ADMIN_CONFIG, PRIZE_GRADES } from '../data/adminConfig';
import { optimizeImageFileToWebP } from '../utils/imageOptimizer';
import type { AdminConfig, PrizeGrade, PrizeInfo } from '../types/kuji';

interface AdminSettingsModalProps {
  config: AdminConfig;
  onSave: (nextConfig: AdminConfig, shouldResetBoard: boolean) => void;
  onResetBoard: (
    counts: Record<PrizeGrade, number>,
    totalTickets: number,
    prizes: Record<PrizeGrade, PrizeInfo[]>
  ) => void;
  onClose: () => void;
}

type AdminTab = 'board' | 'prizes' | 'effects';

const GRADE_BADGE_STYLES: Record<PrizeGrade, string> = {
  A: 'bg-prize-a/20 text-prize-a-light border-prize-a/50',
  B: 'bg-prize-b/20 text-prize-b-accent border-prize-b/50',
  C: 'bg-prize-c/20 text-prize-c-light border-prize-c/50',
  D: 'bg-ticket-opened text-prize-d border-white/15',
};

function parseNonNegativeInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function sanitizeDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

function clonePrizes(
  source: Record<PrizeGrade, PrizeInfo[]>
): Record<PrizeGrade, PrizeInfo[]> {
  return {
    A: source.A.map((item) => ({ ...item })),
    B: source.B.map((item) => ({ ...item })),
    C: source.C.map((item) => ({ ...item })),
    D: source.D.map((item) => ({ ...item })),
  };
}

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
  const [totalInput, setTotalInput] = useState(() => String(config.totalTickets));
  const [countInputs, setCountInputs] = useState<Record<PrizeGrade, string>>(() => ({
    A: String(config.counts.A),
    B: String(config.counts.B),
    C: String(config.counts.C),
    D: String(config.counts.D),
  }));
  const [prizes, setPrizes] = useState<Record<PrizeGrade, PrizeInfo[]>>(() =>
    clonePrizes(config.prizes)
  );
  const [confettiInputs, setConfettiInputs] = useState<Record<PrizeGrade, string>>(
    () => ({
      A: String(config.confettiCounts.A),
      B: String(config.confettiCounts.B),
      C: String(config.confettiCounts.C),
      D: String(config.confettiCounts.D),
    })
  );
  const [confettiLayers, setConfettiLayers] = useState(() => ({
    ...config.confettiLayers,
  }));
  const [password, setPassword] = useState(config.password);
  const [newPassword, setNewPassword] = useState('');
  const [validationError, setValidationError] = useState('');
  const [resetFeedback, setResetFeedback] = useState(false);

  const previewTotal = parseNonNegativeInt(totalInput) ?? 0;
  const previewUnopenedTotal = PRIZE_GRADES.reduce(
    (sum, grade) => sum + (parseNonNegativeInt(countInputs[grade]) ?? 0),
    0
  );
  const previewPreOpenedCount = Math.max(0, previewTotal - previewUnopenedTotal);

  const boardLayoutChanged =
    previewTotal !== config.totalTickets ||
    PRIZE_GRADES.some(
      (grade) => (parseNonNegativeInt(countInputs[grade]) ?? -1) !== config.counts[grade]
    );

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

  const handleGradeStep = (grade: PrizeGrade, delta: number) => {
    setValidationError('');
    const current = parseNonNegativeInt(countInputs[grade]) ?? 0;
    const next = Math.max(0, Math.min(300, current + delta));
    setCountInputs((prev) => ({ ...prev, [grade]: String(next) }));
  };

  const handleAddPrize = (grade: PrizeGrade) => {
    setValidationError('');
    setPrizes((prev) => ({
      ...prev,
      [grade]: [
        ...prev[grade],
        {
          id: `${grade.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          grade,
          name: '',
          subtitle: '',
        },
      ],
    }));
  };

  const handleRemovePrize = (grade: PrizeGrade, prizeId: string) => {
    setValidationError('');
    setPrizes((prev) => {
      if (prev[grade].length <= 1) return prev;
      return {
        ...prev,
        [grade]: prev[grade].filter((item) => item.id !== prizeId),
      };
    });
  };

  const handlePrizeFieldChange = (
    grade: PrizeGrade,
    prizeId: string,
    field: 'name' | 'subtitle' | 'imageUrl',
    value: string
  ) => {
    setValidationError('');
    setPrizes((prev) => ({
      ...prev,
      [grade]: prev[grade].map((item) =>
        item.id === prizeId
          ? {
            ...item,
            [field]: value || (field === 'imageUrl' ? undefined : ''),
          }
          : item
      ),
    }));
  };

  const handleImageUpload = async (
    grade: PrizeGrade,
    prizeId: string,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const optimizedWebP = await optimizeImageFileToWebP(file, {
        maxDimension: 640,
        quality: 0.84,
      });
      handlePrizeFieldChange(grade, prizeId, 'imageUrl', optimizedWebP);
    } catch {
      setValidationError('이미지를 변환할 수 없습니다. 다른 이미지 파일을 선택해주세요.');
    }
  };

  const handleConfettiLayersChange = (grade: PrizeGrade, value: number) => {
    setValidationError('');
    const safeValue = Math.max(1, Math.min(5, Math.floor(value || 1)));
    setConfettiLayers((prev) => ({ ...prev, [grade]: safeValue }));
  };

  const validateBoardCounts = (): {
    totalTickets: number;
    counts: Record<PrizeGrade, number>;
  } | null => {
    const parsedTotal = parseNonNegativeInt(totalInput);
    if (parsedTotal === null || parsedTotal < 1 || parsedTotal > 300) {
      setActiveTab('board');
      setValidationError('전체 쿠지 갯수는 1 ~ 300 사이의 숫자로 입력해주세요.');
      return null;
    }

    const parsedCounts: Record<PrizeGrade, number> = { A: 0, B: 0, C: 0, D: 0 };
    for (const grade of PRIZE_GRADES) {
      const parsed = parseNonNegativeInt(countInputs[grade]);
      if (parsed === null || parsed < 0 || parsed > 300) {
        setActiveTab('board');
        setValidationError(`${grade}상 세부 수량은 0 ~ 300 사이의 숫자로 입력해주세요.`);
        return null;
      }
      parsedCounts[grade] = parsed;
    }

    const sum = PRIZE_GRADES.reduce((acc, grade) => acc + parsedCounts[grade], 0);
    if (sum > parsedTotal) {
      setActiveTab('board');
      setValidationError(
        `등급별 세부 수량 합계(${sum}장)가 전체 쿠지 갯수(${parsedTotal}장)보다 클 수 없습니다.`
      );
      return null;
    }

    return { totalTickets: parsedTotal, counts: parsedCounts };
  };

  const handleBoardResetClick = () => {
    setValidationError('');
    const validated = validateBoardCounts();
    if (!validated) return;

    onResetBoard(validated.counts, validated.totalTickets, prizes);
    setResetFeedback(true);
    window.setTimeout(() => setResetFeedback(false), 1800);
  };

  const handleRestoreDefaults = () => {
    setValidationError('');
    setTotalInput(String(DEFAULT_ADMIN_CONFIG.totalTickets));
    setCountInputs({
      A: String(DEFAULT_ADMIN_CONFIG.counts.A),
      B: String(DEFAULT_ADMIN_CONFIG.counts.B),
      C: String(DEFAULT_ADMIN_CONFIG.counts.C),
      D: String(DEFAULT_ADMIN_CONFIG.counts.D),
    });
    setPrizes(clonePrizes(DEFAULT_ADMIN_CONFIG.prizes));
    setConfettiInputs({
      A: String(DEFAULT_ADMIN_CONFIG.confettiCounts.A),
      B: String(DEFAULT_ADMIN_CONFIG.confettiCounts.B),
      C: String(DEFAULT_ADMIN_CONFIG.confettiCounts.C),
      D: String(DEFAULT_ADMIN_CONFIG.confettiCounts.D),
    });
    setConfettiLayers({ ...DEFAULT_ADMIN_CONFIG.confettiLayers });
    setPassword(DEFAULT_ADMIN_CONFIG.password);
    setNewPassword('');
  };

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    setValidationError('');

    const boardResult = validateBoardCounts();
    if (!boardResult) return;

    const sanitizedPrizes: Record<PrizeGrade, PrizeInfo[]> = {
      A: [],
      B: [],
      C: [],
      D: [],
    };
    for (const grade of PRIZE_GRADES) {
      const list = prizes[grade];
      if (list.length === 0) {
        setActiveTab('prizes');
        setValidationError(`${grade}상 상품은 최소 1개 이상 필요합니다.`);
        return;
      }
      for (let i = 0; i < list.length; i += 1) {
        const item = list[i];
        if (item.name.trim().length === 0) {
          setActiveTab('prizes');
          setValidationError(`${grade}상 ${i + 1}번 상품명을 입력해주세요.`);
          return;
        }
        sanitizedPrizes[grade].push({
          ...item,
          name: item.name.trim(),
          subtitle: item.subtitle.trim(),
        });
      }
    }

    const parsedConfetti: Record<PrizeGrade, number> = { A: 0, B: 0, C: 0, D: 0 };
    for (const grade of PRIZE_GRADES) {
      const parsed = parseNonNegativeInt(confettiInputs[grade]);
      if (parsed === null || parsed < 0 || parsed > 2000) {
        setActiveTab('effects');
        setValidationError(
          `${grade}상 폭죽 갯수는 0 ~ 2000 사이의 숫자로 입력해주세요.`
        );
        return;
      }
      parsedConfetti[grade] = parsed;
    }

    const trimmedPassword = newPassword.trim();
    const nextConfig: AdminConfig = {
      password: trimmedPassword.length > 0 ? trimmedPassword : password,
      totalTickets: boardResult.totalTickets,
      counts: boardResult.counts,
      prizes: sanitizedPrizes,
      confettiCounts: parsedConfetti,
      confettiLayers: { ...confettiLayers },
    };

    const prizeIdsChanged = PRIZE_GRADES.some((grade) => {
      const prevIds = config.prizes[grade].map((p) => p.id).join(',');
      const nextIds = sanitizedPrizes[grade].map((p) => p.id).join(',');
      return prevIds !== nextIds;
    });

    const shouldResetBoard =
      nextConfig.totalTickets !== config.totalTickets ||
      PRIZE_GRADES.some((grade) => nextConfig.counts[grade] !== config.counts[grade]) ||
      prizeIdsChanged;

    onSave(nextConfig, shouldResetBoard);
    onClose();
  };

  // 1단계: 비밀번호 입력 창
  if (!isUnlocked) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="관리자 비밀번호 확인"
        className="animate-kuji-backdrop fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop p-4 backdrop-blur-md"
      >
        <form
          onSubmit={handlePasswordSubmit}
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
      className="animate-kuji-backdrop fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop p-3 backdrop-blur-md sm:p-5"
    >
      <form
        noValidate
        onSubmit={handleSave}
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
                      type="text"
                      inputMode="numeric"
                      value={totalInput}
                      onChange={(event) => {
                        setValidationError('');
                        setTotalInput(sanitizeDigits(event.target.value));
                      }}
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
                    합계 {previewUnopenedTotal} / {previewTotal}장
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
                          onClick={() => handleGradeStep(grade, -1)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-board-surface-elevated text-sm font-bold text-text-primary hover:bg-board-frame/50"
                        >
                          -
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={countInputs[grade]}
                          onChange={(event) => {
                            setValidationError('');
                            setCountInputs((prev) => ({
                              ...prev,
                              [grade]: sanitizeDigits(event.target.value),
                            }));
                          }}
                          className="w-12 rounded-md border border-white/10 bg-board-backdrop py-1 text-center text-sm font-bold text-text-primary focus:border-board-frame"
                        />
                        <button
                          type="button"
                          onClick={() => handleGradeStep(grade, 1)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-board-surface-elevated text-sm font-bold text-text-primary hover:bg-board-frame/50"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {previewPreOpenedCount > 0 && (
                  <p className="mt-3 text-xs text-board-frame-highlight">
                    * 나머지 {previewPreOpenedCount}장은 무작위 위치에 오픈된 상태(C 10% · D 20% · F 30% · E 40%)로 배치됩니다.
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
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 active:scale-95"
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
                const gradeList = prizes[grade];
                return (
                  <div
                    key={grade}
                    className="rounded-2xl border border-white/10 bg-board-backdrop/50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md border px-2.5 py-0.5 text-xs font-black ${GRADE_BADGE_STYLES[grade]}`}
                        >
                          {grade}상 상품
                        </span>
                        <span className="text-xs font-medium text-text-muted">
                          {gradeList.length}종
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddPrize(grade)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-board-frame/30 px-2.5 py-1 text-xs font-bold text-board-frame-highlight transition-colors hover:bg-board-frame/50 hover:text-text-primary"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        상품 추가
                      </button>
                    </div>

                    <div className="space-y-3">
                      {gradeList.map((prize, index) => (
                        <div
                          key={prize.id}
                          className="rounded-xl border border-white/10 bg-board-surface/70 p-3"
                        >
                          <div className="mb-2.5 flex items-center justify-between">
                            <span className="text-xs font-bold text-text-secondary">
                              {grade}상 #{index + 1}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-board-surface-elevated px-2.5 py-1 text-xs font-semibold text-text-secondary transition-colors hover:text-text-primary">
                                <ImagePlus className="h-3.5 w-3.5" />
                                이미지 업로드
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(event) =>
                                    handleImageUpload(grade, prize.id, event)
                                  }
                                  className="hidden"
                                />
                              </label>
                              {prize.imageUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePrizeFieldChange(
                                      grade,
                                      prize.id,
                                      'imageUrl',
                                      ''
                                    )
                                  }
                                  title="이미지 제거"
                                  aria-label={`${grade}상 ${index + 1}번 이미지 제거`}
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-board-surface-elevated text-text-muted hover:text-highlight-yellow"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {gradeList.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemovePrize(grade, prize.id)}
                                  title="상품 삭제"
                                  aria-label={`${grade}상 ${index + 1}번 상품 삭제`}
                                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-board-surface-elevated text-text-muted hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-3">
                            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-board-backdrop/70 p-1 text-[11px] text-text-muted">
                              {prize.imageUrl ? (
                                <img
                                  src={prize.imageUrl}
                                  alt={prize.name}
                                  className="h-full w-full object-contain"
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
                                  handlePrizeFieldChange(
                                    grade,
                                    prize.id,
                                    'name',
                                    event.target.value
                                  )
                                }
                                placeholder="상품명"
                                className="w-full rounded-lg border border-white/10 bg-board-backdrop px-3 py-1.5 text-sm font-semibold text-text-primary focus:border-board-frame"
                              />
                              <input
                                type="text"
                                value={prize.subtitle}
                                onChange={(event) =>
                                  handlePrizeFieldChange(
                                    grade,
                                    prize.id,
                                    'subtitle',
                                    event.target.value
                                  )
                                }
                                placeholder="상품 설명 (부제)"
                                className="w-full rounded-lg border border-white/10 bg-board-backdrop px-3 py-1.5 text-xs text-text-secondary focus:border-board-frame"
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
                                    prize.id,
                                    'imageUrl',
                                    event.target.value
                                  )
                                }
                                placeholder={
                                  prize.imageUrl?.startsWith('data:')
                                    ? '로컬 이미지 적용됨 (URL 입력 시 교체)'
                                    : '이미지 URL 입력 (https://...)'
                                }
                                className="w-full rounded-lg border border-white/10 bg-board-backdrop px-3 py-1.5 text-xs text-text-muted focus:border-board-frame"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'effects' && (
            <div className="space-y-5">
              {/* Confetti 갯수 및 몇중 설정 */}
              <div className="rounded-2xl border border-white/10 bg-board-backdrop/50 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-prize-a" />
                  <div>
                    <h3 className="text-sm font-bold text-text-primary">
                      등급별 폭죽(Confetti) 갯수 · 몇중 설정
                    </h3>
                    <p className="text-xs text-text-muted">
                      갯수를 0으로 설정하면 폭죽이 나오지 않으며, 1중~5중까지 동시 발사 수를 정할 수 있습니다.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {PRIZE_GRADES.map((grade) => {
                    const sliderVal = Math.min(
                      2000,
                      parseNonNegativeInt(confettiInputs[grade]) ?? 0
                    );
                    return (
                      <div
                        key={grade}
                        className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/10 bg-board-surface px-3 py-2.5"
                      >
                        <span
                          className={`w-11 shrink-0 rounded-md border py-0.5 text-center text-xs font-black ${GRADE_BADGE_STYLES[grade]}`}
                        >
                          {grade}상
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={2000}
                          step={20}
                          value={sliderVal}
                          onChange={(event) => {
                            setValidationError('');
                            setConfettiInputs((prev) => ({
                              ...prev,
                              [grade]: event.target.value,
                            }));
                          }}
                          className="min-w-[100px] flex-1 accent-board-frame"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={confettiInputs[grade]}
                          onChange={(event) => {
                            setValidationError('');
                            setConfettiInputs((prev) => ({
                              ...prev,
                              [grade]: sanitizeDigits(event.target.value),
                            }));
                          }}
                          className="w-16 rounded-md border border-white/10 bg-board-backdrop py-1 text-center text-xs font-bold text-text-primary focus:border-board-frame"
                        />
                        {/* 몇중 조절 (1중 ~ 5중) */}
                        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-board-backdrop px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleConfettiLayersChange(
                                grade,
                                confettiLayers[grade] - 1
                              )
                            }
                            disabled={confettiLayers[grade] <= 1}
                            className="flex h-6 w-5 cursor-pointer items-center justify-center rounded text-xs font-bold text-text-secondary hover:text-text-primary disabled:opacity-35"
                          >
                            -
                          </button>
                          <span className="min-w-8 text-center text-xs font-bold text-text-primary">
                            {confettiLayers[grade]}중
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleConfettiLayersChange(
                                grade,
                                confettiLayers[grade] + 1
                              )
                            }
                            disabled={confettiLayers[grade] >= 5}
                            className="flex h-6 w-5 cursor-pointer items-center justify-center rounded text-xs font-bold text-text-secondary hover:text-text-primary disabled:opacity-35"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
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
                  onChange={(event) => {
                    setValidationError('');
                    setNewPassword(event.target.value);
                  }}
                  placeholder="새 비밀번호 입력 (선택)"
                  className="mt-3 w-full rounded-xl border border-white/10 bg-board-surface px-3.5 py-2 text-sm text-text-primary focus:border-board-frame"
                />
              </div>
            </div>
          )}
        </div>

        {/* 유효성 검증 오류 메시지 */}
        {validationError && (
          <div className="border-t border-rose-500/30 bg-rose-500/15 px-5 py-2.5 text-xs font-semibold text-rose-300">
            {validationError}
          </div>
        )}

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
              type="submit"
              className="cursor-pointer rounded-xl bg-board-frame px-5 py-2 text-xs font-bold text-text-primary transition-opacity hover:opacity-90 active:scale-95"
            >
              저장
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
