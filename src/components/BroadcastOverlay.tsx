import { AnimatePresence, motion } from 'motion/react';
import {
  formatDuration,
  formatTeamDisplayName,
  getMatchMetrics,
  type MatchState,
  type OverlayLayout,
  type OverlayPosition,
  type TeamId,
} from '../shared/badminton.ts';
import { ShuttlecockIcon } from './ShuttlecockIcon.tsx';

interface BroadcastOverlayProps {
  state: MatchState;
  liveSeconds: number;
  layoutOverride?: OverlayLayout;
  positionOverride?: OverlayPosition;
  forceVisible?: boolean;
  isPreview?: boolean;
}

const POSITION_CLASSES: Record<OverlayPosition, string> = {
  'top-left': 'top-6 left-6 items-start justify-start',
  'top-right': 'top-6 right-6 items-start justify-end',
  'bottom-left': 'bottom-6 left-6 items-end justify-start',
  'bottom-center': 'bottom-6 left-1/2 -translate-x-1/2 items-end justify-center',
  'bottom-right': 'bottom-6 right-6 items-end justify-end',
};

function ScoreTicker({ value, className }: { value: number; className?: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={value}
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 10, opacity: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className={`inline-block font-mono tabular-nums leading-none ${className ?? ''}`}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}

export function BroadcastOverlay({
  state,
  liveSeconds,
  layoutOverride,
  positionOverride,
  forceVisible = false,
  isPreview = false,
}: BroadcastOverlayProps) {
  const { overlay } = state;
  const visible = forceVisible || overlay.visible;
  const layout = layoutOverride ?? overlay.layout;
  const position = positionOverride ?? overlay.position;
  const metrics = getMatchMetrics(state);

  const leftTeamKey: TeamId = state.swappedSides ? 'B' : 'A';
  const rightTeamKey: TeamId = state.swappedSides ? 'A' : 'B';
  const leftTeam = leftTeamKey === 'A' ? state.teamA : state.teamB;
  const rightTeam = rightTeamKey === 'A' ? state.teamA : state.teamB;

  const teamAName = formatTeamDisplayName(state.teamA, state.mode);
  const teamBName = formatTeamDisplayName(state.teamB, state.mode);

  const scaleFactor = isPreview ? overlay.scale * 0.72 : overlay.scale;

  const transformOrigin =
    position === 'top-left'
      ? 'top left'
      : position === 'top-right'
        ? 'top right'
        : position === 'bottom-left'
          ? 'bottom left'
          : position === 'bottom-right'
            ? 'bottom right'
            : 'bottom center';

  const statusToneClasses =
    metrics.activeStatusBadge?.tone === 'crimson'
      ? 'bg-red-600 text-white'
      : metrics.activeStatusBadge?.tone === 'emerald'
        ? 'bg-emerald-600 text-white'
        : 'bg-amber-500 text-slate-950';

  return (
    <div
      className={`pointer-events-none select-none ${
        isPreview ? 'absolute inset-0' : 'fixed inset-0'
      }`}
    >
      <AnimatePresence>
        {visible && (
          <motion.div
            key="overlay-root"
            initial={{ opacity: 0, y: position.startsWith('top') ? -12 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: position.startsWith('top') ? -12 : 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={{
              transform: `scale(${scaleFactor})`,
              transformOrigin,
            }}
            className={`absolute flex flex-col ${POSITION_CLASSES[position]}`}
          >
            {layout === 'scorebug' && (
              <div className="min-w-[370px] max-w-[460px] overflow-hidden rounded-md border border-white/15 bg-[#0b101b]/94 text-white shadow-2xl">
                {overlay.showTournamentBanner && (
                  <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#121928] px-3 py-1.5 text-[11px] font-medium tracking-wide text-slate-300">
                    <span className="truncate font-semibold text-white/90">
                      {state.tournamentTitle}
                    </span>
                    <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums text-slate-300">
                      <span>{state.courtLabel}</span>
                      <span aria-hidden="true" className="text-slate-500">
                        ·
                      </span>
                      <span>SET {state.currentSet}</span>
                      {overlay.showTimer && (
                        <>
                          <span aria-hidden="true" className="text-slate-500">
                            ·
                          </span>
                          <span className="text-amber-300">{formatDuration(liveSeconds)}</span>
                        </>
                      )}
                    </div>
                  </div>
                )}

                <div className="divide-y divide-white/10">
                  {(['A', 'B'] as const).map((teamKey) => {
                    const team = teamKey === 'A' ? state.teamA : state.teamB;
                    const displayName = teamKey === 'A' ? teamAName : teamBName;
                    const isServing = state.serving === teamKey && state.status !== 'finished';
                    const isWinner = state.matchWinner === teamKey;

                    return (
                      <div
                        key={teamKey}
                        className={`flex items-stretch justify-between transition-colors ${
                          isWinner ? 'bg-emerald-950/50' : ''
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5 py-2 pr-3 pl-0">
                          <div
                            className="w-1.5 self-stretch shrink-0"
                            style={{ backgroundColor: team.color }}
                          />
                          <span className="w-11 shrink-0 font-mono text-xs font-bold tracking-wider text-slate-300">
                            {team.code || (teamKey === 'A' ? 'TIM A' : 'TIM B')}
                          </span>
                          <span className="truncate font-display text-[15px] font-bold tracking-tight text-white">
                            {displayName}
                          </span>
                          {isServing && (
                            <span
                              className="ml-auto shrink-0 text-amber-400"
                              title="Sedang Servis"
                            >
                              <ShuttlecockIcon className="h-4 w-4" />
                            </span>
                          )}
                        </div>

                        <div className="flex items-stretch">
                          {overlay.showSetHistory &&
                            state.setHistory.map((setRes) => (
                              <div
                                key={setRes.setNumber}
                                className="flex w-8 items-center justify-center border-l border-white/10 bg-white/[0.03] font-mono text-xs font-semibold tabular-nums text-slate-400"
                              >
                                {teamKey === 'A' ? setRes.scoreA : setRes.scoreB}
                              </div>
                            ))}

                          {state.bestOf > 1 && (
                            <div className="flex w-9 items-center justify-center border-l border-white/10 bg-[#141c2c] font-mono text-sm font-bold tabular-nums text-amber-300">
                              {team.setsWon}
                            </div>
                          )}

                          <div className="flex w-14 items-center justify-center border-l border-white/15 bg-white text-[#0b101b]">
                            <ScoreTicker
                              value={team.score}
                              className="text-xl font-extrabold tracking-tight"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {overlay.showMatchStatus && metrics.activeStatusBadge && (
                  <div
                    className={`flex items-center justify-between px-3 py-1 text-[11px] font-bold tracking-wider uppercase ${statusToneClasses}`}
                  >
                    <span>{metrics.activeStatusBadge.label}</span>
                    <span className="font-mono text-[10px] opacity-90">
                      {metrics.rule.shortLabel}
                    </span>
                  </div>
                )}
              </div>
            )}

            {layout === 'lower_third' && (
              <div className="flex flex-col items-center">
                {overlay.showMatchStatus && metrics.activeStatusBadge && (
                  <div
                    className={`mb-1 rounded-t px-4 py-0.5 text-[11px] font-bold tracking-wider uppercase shadow-lg ${statusToneClasses}`}
                  >
                    {metrics.activeStatusBadge.label}
                  </div>
                )}
                <div className="flex items-stretch overflow-hidden rounded-md border border-white/15 bg-[#0b101b]/95 text-white shadow-2xl">
                  {/* Left Side Team (respects swappedSides) */}
                  <div className="flex items-center gap-3 py-2.5 pr-4 pl-0">
                    <div
                      className="w-1.5 self-stretch shrink-0"
                      style={{ backgroundColor: leftTeam.color }}
                    />
                    <span className="font-mono text-xs font-bold tracking-wider text-slate-400">
                      {leftTeam.code}
                    </span>
                    <span className="max-w-[200px] truncate font-display text-base font-bold text-white">
                      {formatTeamDisplayName(leftTeam, state.mode)}
                    </span>
                    {state.serving === leftTeamKey && state.status !== 'finished' && (
                      <span className="text-amber-400">
                        <ShuttlecockIcon className="h-4 w-4" />
                      </span>
                    )}
                    {state.bestOf > 1 && (
                      <span className="ml-1 font-mono text-sm font-bold tabular-nums text-amber-300">
                        ({leftTeam.setsWon})
                      </span>
                    )}
                  </div>

                  {/* Left Score */}
                  <div className="flex w-16 items-center justify-center border-x border-white/15 bg-white text-[#0b101b]">
                    <ScoreTicker
                      value={leftTeam.score}
                      className="text-2xl font-extrabold"
                    />
                  </div>

                  {/* Center Match Meta */}
                  <div className="flex flex-col items-center justify-center bg-[#121a2a] px-4 py-1.5 text-center">
                    <span className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">
                      {state.matchCategory} · SET {state.currentSet}
                    </span>
                    <div className="flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-amber-300">
                      <span>{metrics.rule.shortLabel}</span>
                      {overlay.showTimer && (
                        <>
                          <span aria-hidden="true" className="text-slate-500">
                            ·
                          </span>
                          <span className="text-white">{formatDuration(liveSeconds)}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right Score */}
                  <div className="flex w-16 items-center justify-center border-x border-white/15 bg-white text-[#0b101b]">
                    <ScoreTicker
                      value={rightTeam.score}
                      className="text-2xl font-extrabold"
                    />
                  </div>

                  {/* Right Side Team */}
                  <div className="flex items-center gap-3 py-2.5 pr-0 pl-4">
                    {state.bestOf > 1 && (
                      <span className="mr-1 font-mono text-sm font-bold tabular-nums text-amber-300">
                        ({rightTeam.setsWon})
                      </span>
                    )}
                    {state.serving === rightTeamKey && state.status !== 'finished' && (
                      <span className="text-amber-400">
                        <ShuttlecockIcon className="h-4 w-4" />
                      </span>
                    )}
                    <span className="max-w-[200px] truncate font-display text-base font-bold text-white">
                      {formatTeamDisplayName(rightTeam, state.mode)}
                    </span>
                    <span className="font-mono text-xs font-bold tracking-wider text-slate-400">
                      {rightTeam.code}
                    </span>
                    <div
                      className="w-1.5 self-stretch shrink-0"
                      style={{ backgroundColor: rightTeam.color }}
                    />
                  </div>
                </div>
              </div>
            )}

            {layout === 'compact' && (
              <div className="w-[260px] overflow-hidden rounded-md border border-white/15 bg-[#0b101b]/95 text-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 bg-[#121928] px-2.5 py-1 font-mono text-[10px] font-semibold tabular-nums text-slate-300">
                  <span>
                    SET {state.currentSet} · {metrics.rule.shortLabel}
                  </span>
                  {overlay.showTimer && (
                    <span className="text-amber-300">{formatDuration(liveSeconds)}</span>
                  )}
                </div>
                <div className="divide-y divide-white/10">
                  {(['A', 'B'] as const).map((teamKey) => {
                    const team = teamKey === 'A' ? state.teamA : state.teamB;
                    const isServing = state.serving === teamKey && state.status !== 'finished';
                    return (
                      <div key={teamKey} className="flex items-stretch justify-between">
                        <div className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pr-2 pl-0">
                          <div
                            className="w-1.5 self-stretch shrink-0"
                            style={{ backgroundColor: team.color }}
                          />
                          <span className="truncate font-display text-sm font-bold text-white">
                            {team.code || (teamKey === 'A' ? 'TIM A' : 'TIM B')}
                          </span>
                          {isServing && (
                            <span className="ml-auto shrink-0 text-amber-400">
                              <ShuttlecockIcon className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="flex items-stretch">
                          {state.bestOf > 1 && (
                            <div className="flex w-7 items-center justify-center border-l border-white/10 bg-[#141c2c] font-mono text-xs font-bold tabular-nums text-amber-300">
                              {team.setsWon}
                            </div>
                          )}
                          <div className="flex w-12 items-center justify-center border-l border-white/15 bg-white text-[#0b101b]">
                            <ScoreTicker
                              value={team.score}
                              className="text-lg font-extrabold"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {overlay.showMatchStatus && metrics.activeStatusBadge && (
                  <div
                    className={`px-2.5 py-0.5 text-center text-[10px] font-bold tracking-wider uppercase ${statusToneClasses}`}
                  >
                    {metrics.activeStatusBadge.label}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
