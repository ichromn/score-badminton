import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Minus,
  Pause,
  Play,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { BroadcastOverlay } from './components/BroadcastOverlay.tsx';
import { MatchSetupPanel } from './components/MatchSetupPanel.tsx';
import { ObsIntegrationPanel } from './components/ObsIntegrationPanel.tsx';
import { ShuttlecockIcon } from './components/ShuttlecockIcon.tsx';
import { useMatchSync } from './hooks/useMatchSync.ts';
import {
  formatDuration,
  formatTeamDisplayName,
  getMatchMetrics,
  type OverlayLayout,
  type OverlayPosition,
  type TeamId,
} from './shared/badminton.ts';

type ActiveTab = 'console' | 'setup' | 'obs';
type PreviewBackdrop = 'court' | 'transparent' | 'chroma';

const COURTS = [
  { id: 'court-1', label: 'Lapangan 1' },
  { id: 'court-2', label: 'Lapangan 2' },
  { id: 'court-3', label: 'Lapangan 3' },
];

const OVERLAY_POSITIONS: Array<{ id: OverlayPosition; label: string }> = [
  { id: 'top-left', label: 'Kiri Atas' },
  { id: 'top-right', label: 'Kanan Atas' },
  { id: 'bottom-left', label: 'Kiri Bawah' },
  { id: 'bottom-center', label: 'Tengah Bawah' },
  { id: 'bottom-right', label: 'Kanan Bawah' },
];

function getInitialRouteParams() {
  if (typeof window === 'undefined') {
    return { isOverlay: false, courtId: 'court-1', bg: 'transparent', layoutOverride: undefined };
  }
  const url = new URL(window.location.href);
  const isOverlay =
    url.pathname === '/overlay' || url.searchParams.get('mode') === 'overlay';
  const courtId = url.searchParams.get('court') || 'court-1';
  const bg = url.searchParams.get('bg') || 'transparent';
  const rawLayout = url.searchParams.get('layout') as OverlayLayout | null;
  const layoutOverride =
    rawLayout === 'scorebug' || rawLayout === 'lower_third' || rawLayout === 'compact'
      ? rawLayout
      : undefined;
  return { isOverlay, courtId, bg, layoutOverride };
}

function ObsOverlayPage({
  courtId,
  bg,
  layoutOverride,
}: {
  courtId: string;
  bg: string;
  layoutOverride?: OverlayLayout;
}) {
  const { state, liveSeconds } = useMatchSync(courtId);
  const isChroma = bg === 'chroma';

  useEffect(() => {
    const html = document.documentElement;
    if (!isChroma) {
      html.classList.add('obs-transparent');
    } else {
      html.classList.remove('obs-transparent');
    }
    return () => {
      html.classList.remove('obs-transparent');
    };
  }, [isChroma]);

  return (
    <main
      className="min-h-screen w-screen overflow-hidden"
      style={{ backgroundColor: isChroma ? '#00FF00' : 'transparent' }}
    >
      <BroadcastOverlay
        state={state}
        liveSeconds={liveSeconds}
        layoutOverride={layoutOverride}
      />
    </main>
  );
}

export default function App() {
  const route = useMemo(() => getInitialRouteParams(), []);

  if (route.isOverlay) {
    return (
      <ObsOverlayPage
        courtId={route.courtId}
        bg={route.bg}
        layoutOverride={route.layoutOverride}
      />
    );
  }

  return <OperatorConsole initialCourtId={route.courtId} />;
}

function OperatorConsole({ initialCourtId }: { initialCourtId: string }) {
  const [courtId, setCourtId] = useState(initialCourtId);
  const [activeTab, setActiveTab] = useState<ActiveTab>('console');
  const [previewBackdrop, setPreviewBackdrop] = useState<PreviewBackdrop>('court');
  const [copiedHeader, setCopiedHeader] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const { state, canUndo, syncStatus, liveSeconds, dispatchAction } = useMatchSync(courtId);
  const metrics = getMatchMetrics(state);

  const leftTeamId: TeamId = state.swappedSides ? 'B' : 'A';
  const rightTeamId: TeamId = state.swappedSides ? 'A' : 'B';

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const obsUrl = `${origin}/overlay?court=${encodeURIComponent(courtId)}`;

  const handleCopyObsUrl = async () => {
    try {
      await navigator.clipboard.writeText(obsUrl);
      setCopiedHeader(true);
      setTimeout(() => setCopiedHeader(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  useEffect(() => {
    if (!confirmReset) return;
    const t = setTimeout(() => setConfirmReset(false), 3500);
    return () => clearTimeout(t);
  }, [confirmReset]);

  // Global keyboard shortcuts for fast courtside scoring
  useEffect(() => {
    if (activeTab !== 'console') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'q' || e.key === 'ArrowLeft') {
        e.preventDefault();
        void dispatchAction({ type: 'ADD_POINT', team: leftTeamId });
      } else if (key === 'p' || e.key === 'ArrowRight') {
        e.preventDefault();
        void dispatchAction({ type: 'ADD_POINT', team: rightTeamId });
      } else if (key === 'z' || e.key === 'Backspace') {
        e.preventDefault();
        if (canUndo) void dispatchAction({ type: 'UNDO' });
      } else if (key === 's') {
        e.preventDefault();
        void dispatchAction({
          type: 'SET_SERVE',
          team: state.serving === 'A' ? 'B' : 'A',
        });
      } else if (key === 'x') {
        e.preventDefault();
        void dispatchAction({ type: 'SWAP_SIDES' });
      } else if (key === 'h') {
        e.preventDefault();
        void dispatchAction({
          type: 'UPDATE_OVERLAY',
          payload: { visible: !state.overlay.visible },
        });
      } else if (e.code === 'Space' && tag !== 'button') {
        e.preventDefault();
        void dispatchAction({ type: 'TIMER_TOGGLE' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, leftTeamId, rightTeamId, canUndo, state.serving, state.overlay.visible, dispatchAction]);

  const syncLabel =
    syncStatus === 'connected'
      ? 'Sinkronisasi OBS Aktif'
      : syncStatus === 'connecting'
        ? 'Menghubungkan Server...'
        : 'Menghubungkan Ulang...';

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-white/10 bg-[#0e131e]">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('console');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            SmashCast
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('console')}
              className={`border-b-2 py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'console'
                  ? 'border-emerald-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Konsol Skor
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('setup')}
              className={`border-b-2 py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'setup'
                  ? 'border-emerald-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Tim &amp; Aturan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('obs')}
              className={`border-b-2 py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'obs'
                  ? 'border-emerald-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Integrasi OBS
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleCopyObsUrl}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0"
            >
              {copiedHeader ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  URL OBS Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin URL OBS
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        {/* Unboxed Context Strip */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
            <span className="font-semibold text-slate-200">{state.courtLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{state.matchCategory}</span>
            <span aria-hidden="true">·</span>
            <span>{metrics.rule.shortLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{state.bestOf === 1 ? '1 Set Langsung' : 'Best of 3 Set'}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                syncStatus === 'connected' ? 'text-emerald-400' : 'text-amber-400'
              }
            >
              {syncLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="court-select" className="sr-only">
              Pilih Lapangan
            </label>
            <select
              id="court-select"
              value={courtId}
              onChange={(e) => setCourtId(e.target.value)}
              className="h-9 rounded-lg border border-white/10 bg-[#131924] px-3 text-xs font-medium text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              {COURTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            {activeTab === 'console' && (
              <button
                type="button"
                onClick={() => {
                  if (!confirmReset) {
                    setConfirmReset(true);
                  } else {
                    setConfirmReset(false);
                    void dispatchAction({ type: 'RESET_MATCH' });
                  }
                }}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  confirmReset
                    ? 'border-red-500/60 bg-red-600 text-white hover:bg-red-500'
                    : 'border-white/10 bg-[#131924] text-slate-300 hover:bg-[#1a2232]'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {confirmReset ? 'Klik Lagi untuk Reset' : 'Reset Pertandingan'}
              </button>
            )}
          </div>
        </div>

        {activeTab === 'console' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* LEFT COLUMN: Live Umpire Scoring Deck */}
            <div className="space-y-6 lg:col-span-7">
              {/* Contextual Status Banner (Interval 15, Set Finished, Match Winner) */}
              {state.status === 'interval' && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/30 bg-amber-950/30 p-4">
                  <div>
                    <p className="font-display text-sm font-bold text-amber-300">
                      Interval Poin {metrics.rule.interval} Tercapai
                    </p>
                    <p className="mt-0.5 text-xs text-amber-200/80">
                      Pada sistem {metrics.rule.shortLabel}, pemain beristirahat sejenak dan bertukar sisi lapangan di poin {metrics.rule.interval}.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void dispatchAction({ type: 'RESUME_FROM_INTERVAL', swapSides: true })
                      }
                      className="h-9 rounded-lg bg-amber-500 px-3.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
                    >
                      Lanjut &amp; Tukar Sisi
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void dispatchAction({ type: 'RESUME_FROM_INTERVAL', swapSides: false })
                      }
                      className="h-9 rounded-lg border border-amber-400/30 bg-transparent px-3 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-900/40 whitespace-nowrap"
                    >
                      Lanjut Tanpa Tukar
                    </button>
                  </div>
                </div>
              )}

              {state.status === 'set_finished' && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4">
                  <div>
                    <p className="font-display text-sm font-bold text-emerald-300">
                      Set {state.currentSet} Selesai ({state.teamA.score} - {state.teamB.score})
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-200/80">
                      Skor akhir set sedang tampil di OBS. Klik mulai set berikutnya saat pemain siap.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void dispatchAction({ type: 'START_NEXT_SET', swapSides: true })
                      }
                      className="h-9 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap"
                    >
                      Mulai Set {state.currentSet + 1} (+ Tukar Sisi)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void dispatchAction({ type: 'START_NEXT_SET', swapSides: false })
                      }
                      className="h-9 rounded-lg border border-emerald-400/30 px-3 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-900/40 whitespace-nowrap"
                    >
                      Tanpa Tukar
                    </button>
                  </div>
                </div>
              )}

              {state.status === 'finished' && state.matchWinner && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-4">
                  <div>
                    <p className="font-display text-base font-bold text-emerald-300">
                      Pertandingan Selesai · Pemenang:{' '}
                      {formatTeamDisplayName(
                        state.matchWinner === 'A' ? state.teamA : state.teamB,
                        state.mode
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-200/80">
                      Skor akhir {state.teamA.score} - {state.teamB.score}. Anda dapat menekan Undo jika ada kesalahan poin terakhir, atau mulai pertandingan baru.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void dispatchAction({ type: 'RESET_MATCH' })}
                    className="h-9 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap"
                  >
                    Pertandingan Baru
                  </button>
                </div>
              )}

              {/* Left & Right Team Score Panels */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {([
                  { teamId: leftTeamId, sideLabel: 'Sisi Kiri', shortcut: 'Q' },
                  { teamId: rightTeamId, sideLabel: 'Sisi Kanan', shortcut: 'P' },
                ] as const).map(({ teamId, sideLabel, shortcut }) => {
                  const team = teamId === 'A' ? state.teamA : state.teamB;
                  const displayName = formatTeamDisplayName(team, state.mode);
                  const isServing = state.serving === teamId && state.status !== 'finished';
                  const isMatchPt =
                    teamId === 'A' ? metrics.isMatchPointA : metrics.isMatchPointB;
                  const isGamePt =
                    teamId === 'A' ? metrics.isGamePointA : metrics.isGamePointB;
                  const disabledScore =
                    state.status === 'finished' || state.status === 'set_finished';

                  return (
                    <div
                      key={teamId}
                      className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#131924]"
                    >
                      {/* Team Header */}
                      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-sm"
                            style={{ backgroundColor: team.color }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                              <span className="font-mono font-bold text-slate-300">
                                {team.code}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{sideLabel}</span>
                              {state.bestOf > 1 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono font-semibold text-amber-300">
                                    Set {team.setsWon}
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="truncate font-display text-base font-bold text-white">
                              {displayName}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => void dispatchAction({ type: 'SET_SERVE', team: teamId })}
                          className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            isServing
                              ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                              : 'border-white/10 bg-[#0b0f17] text-slate-400 hover:text-white'
                          }`}
                          title="Tetapkan sebagai tim yang melakukan servis"
                        >
                          <ShuttlecockIcon className="h-3.5 w-3.5" />
                          {isServing ? 'Servis' : 'Set Servis'}
                        </button>
                      </div>

                      {/* Massive Primary +1 Score Button */}
                      <div className="p-4">
                        <button
                          type="button"
                          disabled={disabledScore}
                          onClick={() => void dispatchAction({ type: 'ADD_POINT', team: teamId })}
                          className={`group relative flex h-44 w-full flex-col items-center justify-center rounded-xl border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                            disabledScore
                              ? 'cursor-not-allowed border-white/5 bg-[#0e131e] opacity-60'
                              : 'cursor-pointer border-white/10 bg-[#0b0f17] hover:border-emerald-500/50 hover:bg-[#101827] active:scale-[0.985]'
                          }`}
                        >
                          <span className="font-mono text-7xl font-bold tracking-tight text-white tabular-nums sm:text-8xl">
                            {team.score}
                          </span>
                          <span className="mt-2 text-xs font-semibold text-emerald-400 group-hover:text-emerald-300">
                            +1 Poin ({shortcut})
                          </span>
                        </button>
                      </div>

                      {/* Footer Row: Minus correction + status text */}
                      <div className="flex items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5">
                        <button
                          type="button"
                          disabled={team.score <= 0}
                          onClick={() =>
                            void dispatchAction({ type: 'SUBTRACT_POINT', team: teamId })
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-white/10 bg-[#0b0f17] px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-[#1a2232] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                        >
                          <Minus className="h-3.5 w-3.5" />1 Koreksi
                        </button>

                        <div className="text-right text-xs font-medium">
                          {isMatchPt ? (
                            <span className="font-bold text-red-400">MATCH POINT</span>
                          ) : isGamePt ? (
                            <span className="font-bold text-red-400">GAME POINT</span>
                          ) : metrics.isDeuce ? (
                            <span className="font-bold text-amber-400">DEUCE</span>
                          ) : isServing ? (
                            <span className="text-slate-400">
                              Servis · <span className="text-slate-200">{metrics.serviceCourt}</span>
                            </span>
                          ) : (
                            <span className="text-slate-500">Target {metrics.rule.target}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action Toolbar: Undo, Swap, Serve, Timer */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#131924] p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!canUndo}
                    onClick={() => void dispatchAction({ type: 'UNDO' })}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1a2232] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                  >
                    <Undo2 className="h-4 w-4" />
                    Undo (Z)
                  </button>

                  <button
                    type="button"
                    onClick={() => void dispatchAction({ type: 'SWAP_SIDES' })}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1a2232] whitespace-nowrap"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    Tukar Sisi (X)
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void dispatchAction({
                        type: 'SET_SERVE',
                        team: state.serving === 'A' ? 'B' : 'A',
                      })
                    }
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1a2232] whitespace-nowrap"
                  >
                    <ShuttlecockIcon className="h-4 w-4 text-amber-400" />
                    Ganti Servis (S)
                  </button>
                </div>

                <div className="flex items-center gap-2 border-l border-white/10 pl-3">
                  <span className="font-mono text-base font-bold tabular-nums text-white">
                    {formatDuration(liveSeconds)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void dispatchAction({ type: 'TIMER_TOGGLE' })}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                      state.timer.running
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : 'bg-emerald-600 text-white hover:bg-emerald-500'
                    }`}
                  >
                    {state.timer.running ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        Jeda
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        Mulai
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void dispatchAction({ type: 'TIMER_RESET' })}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-white/10 bg-[#0b0f17] px-2.5 text-xs font-medium text-slate-400 transition-colors hover:text-white whitespace-nowrap"
                    title="Reset Timer"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Set History & Recent Rally Log */}
              <div className="rounded-xl border border-white/10 bg-[#131924]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <h3 className="font-display text-sm font-semibold text-white">
                    Riwayat Set &amp; Poin Terakhir
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    Set {state.currentSet} dari {state.bestOf}
                  </span>
                </div>

                {state.setHistory.length > 0 && (
                  <div className="flex flex-wrap gap-4 border-b border-white/10 bg-[#0e131e] px-4 py-2.5 text-xs">
                    {state.setHistory.map((s) => (
                      <div key={s.setNumber} className="flex items-center gap-2 font-mono tabular-nums">
                        <span className="text-slate-400">Set {s.setNumber}:</span>
                        <span className="font-bold text-white">
                          {s.scoreA} - {s.scoreB}
                        </span>
                        <span className="text-emerald-400">
                          ({s.winner === 'A' ? state.teamA.code : state.teamB.code})
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {state.rallyLog.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-slate-500">
                    Belum ada poin tercatat. Tekan kotak skor tim atau tombol Q / P untuk mulai mencatat reli.
                  </div>
                ) : (
                  <div className="max-h-52 divide-y divide-white/5 overflow-y-auto">
                    {state.rallyLog.slice(0, 12).map((entry, idx) => {
                      const scorerTeam = entry.scorer === 'A' ? state.teamA : state.teamB;
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between px-4 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-slate-500 tabular-nums w-6">
                              #{state.rallyLog.length - idx}
                            </span>
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-sm"
                              style={{ backgroundColor: scorerTeam.color }}
                            />
                            <span className="font-semibold text-slate-200 truncate">
                              {scorerTeam.code} · {formatTeamDisplayName(scorerTeam, state.mode)}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                            <span className="text-slate-500">Set {entry.setNumber}</span>
                            <span className="font-bold text-white">
                              {entry.scoreA} - {entry.scoreB}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Live OBS Monitor & Quick Overlay Controls */}
            <div className="space-y-5 lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#131924]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                  <h3 className="font-display text-sm font-semibold text-white">
                    Pratinjau Siaran OBS (Live)
                  </h3>
                  <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#0b0f17] p-0.5 text-[11px]">
                    {(
                      [
                        { id: 'court', label: 'Lapangan' },
                        { id: 'transparent', label: 'Transparan' },
                        { id: 'chroma', label: 'Chroma' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPreviewBackdrop(opt.id)}
                        className={`rounded px-2 py-1 font-medium transition-colors whitespace-nowrap ${
                          previewBackdrop === opt.id
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 16:9 Live Preview Canvas */}
                <div
                  className={`relative aspect-video w-full overflow-hidden border-b border-white/10 ${
                    previewBackdrop === 'transparent'
                      ? 'obs-checkerboard'
                      : previewBackdrop === 'chroma'
                        ? 'bg-[#00FF00]'
                        : 'bg-gradient-to-br from-[#0b1726] via-[#0e221d] to-[#0b0f17]'
                  }`}
                >
                  {previewBackdrop === 'court' && (
                    <svg
                      viewBox="0 0 640 360"
                      className="absolute inset-0 h-full w-full opacity-25"
                      aria-hidden="true"
                    >
                      <rect
                        x="70"
                        y="55"
                        width="500"
                        height="250"
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="2"
                      />
                      <line x1="320" y1="55" x2="320" y2="305" stroke="#ffffff" strokeWidth="2" strokeDasharray="6 4" />
                      <line x1="70" y1="90" x2="570" y2="90" stroke="#34d399" strokeWidth="1.5" />
                      <line x1="70" y1="270" x2="570" y2="270" stroke="#34d399" strokeWidth="1.5" />
                      <line x1="230" y1="55" x2="230" y2="305" stroke="#34d399" strokeWidth="1.5" />
                      <line x1="410" y1="55" x2="410" y2="305" stroke="#34d399" strokeWidth="1.5" />
                    </svg>
                  )}

                  <BroadcastOverlay
                    state={state}
                    liveSeconds={liveSeconds}
                    isPreview={true}
                  />

                  {!state.overlay.visible && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                      <span className="rounded-md bg-black/75 px-3 py-1.5 text-xs font-medium text-slate-200">
                        Overlay OBS sedang disembunyikan
                      </span>
                    </div>
                  )}
                </div>

                {/* Quick OBS Controls */}
                <div className="space-y-4 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        void dispatchAction({
                          type: 'UPDATE_OVERLAY',
                          payload: { visible: !state.overlay.visible },
                        })
                      }
                      className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        state.overlay.visible
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                          : 'border border-white/15 bg-[#0b0f17] text-slate-300 hover:bg-[#1a2232]'
                      }`}
                    >
                      {state.overlay.visible ? (
                        <>
                          <Eye className="h-4 w-4" />
                          Tampil di OBS (H)
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-4 w-4" />
                          Tersembunyi di OBS (H)
                        </>
                      )}
                    </button>

                    <a
                      href={obsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1a2232] whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Buka Overlay
                    </a>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-slate-400">
                      Gaya Papan Skor OBS
                    </span>
                    <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-[#0b0f17] p-1">
                      {(
                        [
                          { id: 'scorebug', label: 'Scorebug TV' },
                          { id: 'lower_third', label: 'Lower Third' },
                          { id: 'compact', label: 'Ringkas' },
                        ] as const
                      ).map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() =>
                            void dispatchAction({
                              type: 'UPDATE_OVERLAY',
                              payload: { layout: l.id },
                            })
                          }
                          className={`h-8 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                            state.overlay.layout === l.id
                              ? 'bg-slate-800 text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-slate-400">
                      Posisi di Layar Siaran
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {OVERLAY_POSITIONS.map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() =>
                            void dispatchAction({
                              type: 'UPDATE_OVERLAY',
                              payload: { position: pos.id },
                            })
                          }
                          className={`h-8 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            state.overlay.position === pos.id
                              ? 'border-emerald-500/50 bg-emerald-600/20 text-emerald-300'
                              : 'border-white/10 bg-[#0b0f17] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {pos.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-400">Skala Overlay OBS</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-200">
                        {Math.round(state.overlay.scale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.35}
                      step={0.05}
                      value={state.overlay.scale}
                      onChange={(e) =>
                        void dispatchAction({
                          type: 'UPDATE_OVERLAY',
                          payload: { scale: Number(e.target.value) },
                        })
                      }
                      className="mt-2 w-full accent-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                    {(
                      [
                        { key: 'showTournamentBanner', label: 'Banner Turnamen' },
                        { key: 'showTimer', label: 'Timer Pertandingan' },
                        { key: 'showSetHistory', label: 'Skor Set Sebelumnya' },
                        { key: 'showMatchStatus', label: 'Status Interval/Point' },
                      ] as const
                    ).map((item) => {
                      const enabled = state.overlay[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() =>
                            void dispatchAction({
                              type: 'UPDATE_OVERLAY',
                              payload: { [item.key]: !enabled },
                            })
                          }
                          className={`flex h-9 items-center justify-between rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                            enabled
                              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                              : 'border-white/10 bg-[#0b0f17] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          <span className="ml-2 font-mono text-[10px]">
                            {enabled ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'setup' && (
          <MatchSetupPanel state={state} onDispatch={dispatchAction} />
        )}

        {activeTab === 'obs' && (
          <ObsIntegrationPanel courtId={courtId} onSelectCourt={setCourtId} />
        )}
      </main>
    </div>
  );
}
