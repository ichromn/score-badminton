export type TeamId = 'A' | 'B';
export type RulePreset = 'game_30_cap' | 'game_30_deuce' | 'game_21_bwf';
export type MatchMode = 'doubles' | 'singles';
export type MatchStatus = 'waiting' | 'live' | 'interval' | 'set_finished' | 'finished';
export type OverlayLayout = 'scorebug' | 'lower_third' | 'compact';
export type OverlayPosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export interface TeamState {
  name: string;
  player1: string;
  player2: string;
  code: string;
  color: string;
  score: number;
  setsWon: number;
}

export interface SetResult {
  setNumber: number;
  scoreA: number;
  scoreB: number;
  winner: TeamId;
}

export interface RallyEntry {
  id: string;
  setNumber: number;
  scorer: TeamId;
  scoreA: number;
  scoreB: number;
  timestamp: number;
}

export interface OverlayConfig {
  visible: boolean;
  layout: OverlayLayout;
  position: OverlayPosition;
  scale: number;
  showTimer: boolean;
  showSetHistory: boolean;
  showTournamentBanner: boolean;
  showMatchStatus: boolean;
}

export interface MatchTimer {
  running: boolean;
  elapsedSeconds: number;
  startedAt: number | null;
}

export interface MatchState {
  courtId: string;
  tournamentTitle: string;
  courtLabel: string;
  matchCategory: string;
  mode: MatchMode;
  rulePreset: RulePreset;
  bestOf: 1 | 3;
  teamA: TeamState;
  teamB: TeamState;
  currentSet: number;
  setHistory: SetResult[];
  serving: TeamId;
  swappedSides: boolean;
  intervalDismissedInSet: number | null;
  matchWinner: TeamId | null;
  status: MatchStatus;
  timer: MatchTimer;
  overlay: OverlayConfig;
  rallyLog: RallyEntry[];
  updatedAt: number;
  version: number;
}

export interface MatchResponse {
  state: MatchState;
  canUndo: boolean;
}

export type MatchAction =
  | { type: 'ADD_POINT'; team: TeamId }
  | { type: 'SUBTRACT_POINT'; team: TeamId }
  | { type: 'UNDO' }
  | { type: 'SET_SERVE'; team: TeamId }
  | { type: 'SWAP_SIDES' }
  | { type: 'START_NEXT_SET'; swapSides?: boolean }
  | { type: 'RESUME_FROM_INTERVAL'; swapSides?: boolean }
  | { type: 'RESET_SET' }
  | { type: 'RESET_MATCH' }
  | {
      type: 'UPDATE_INFO';
      payload: Partial<
        Pick<
          MatchState,
          'tournamentTitle' | 'courtLabel' | 'matchCategory' | 'mode' | 'rulePreset' | 'bestOf'
        >
      > & {
        teamA?: Partial<Pick<TeamState, 'name' | 'player1' | 'player2' | 'code' | 'color'>>;
        teamB?: Partial<Pick<TeamState, 'name' | 'player1' | 'player2' | 'code' | 'color'>>;
      };
    }
  | { type: 'UPDATE_OVERLAY'; payload: Partial<OverlayConfig> }
  | { type: 'TIMER_TOGGLE' }
  | { type: 'TIMER_RESET' };

export interface RuleDefinition {
  id: RulePreset;
  label: string;
  shortLabel: string;
  target: number;
  interval: number;
  deuce: boolean;
  cap: number;
  description: string;
}

export const RULE_PRESETS: Record<RulePreset, RuleDefinition> = {
  game_30_cap: {
    id: 'game_30_cap',
    label: 'Game 30 · Mati 30 (Tanpa Deuce)',
    shortLabel: 'Game 30 · Mati 30',
    target: 30,
    interval: 15,
    deuce: false,
    cap: 30,
    description: 'Target 30 poin langsung menang (poin 29-29 langsung penentuan di 30). Interval di poin 15.',
  },
  game_30_deuce: {
    id: 'game_30_deuce',
    label: 'Game 30 · Deuce 29-29 (Max 35)',
    shortLabel: 'Game 30 · Deuce 35',
    target: 30,
    interval: 15,
    deuce: true,
    cap: 35,
    description: 'Target 30 poin. Jika skor 29-29 berlaku deuce selisih 2 poin, batas maksimal 35.',
  },
  game_21_bwf: {
    id: 'game_21_bwf',
    label: 'Standar BWF · 21 Poin (Cap 30)',
    shortLabel: 'BWF 21 Poin',
    target: 21,
    interval: 11,
    deuce: true,
    cap: 30,
    description: 'Aturan resmi BWF 21 poin, interval 11, deuce di 20-20 dengan batas maksimal 30.',
  },
};

export function createDefaultMatchState(courtId = 'court-1'): MatchState {
  const courtNum = courtId.replace(/[^0-9]/g, '') || '1';
  const now = Date.now();
  return {
    courtId,
    tournamentTitle: 'KEJUARAAN BULUTANGKIS · GAME 30',
    courtLabel: `LAPANGAN ${courtNum}`,
    matchCategory: 'GANDA PUTRA',
    mode: 'doubles',
    rulePreset: 'game_30_cap',
    bestOf: 1,
    teamA: {
      name: 'Fajar / Rian',
      player1: 'Fajar',
      player2: 'Rian',
      code: 'PB A',
      color: '#2563EB',
      score: 0,
      setsWon: 0,
    },
    teamB: {
      name: 'Bagas / Fikri',
      player1: 'Bagas',
      player2: 'Fikri',
      code: 'PB B',
      color: '#DC2626',
      score: 0,
      setsWon: 0,
    },
    currentSet: 1,
    setHistory: [],
    serving: 'A',
    swappedSides: false,
    intervalDismissedInSet: null,
    matchWinner: null,
    status: 'waiting',
    timer: {
      running: false,
      elapsedSeconds: 0,
      startedAt: null,
    },
    overlay: {
      visible: true,
      layout: 'scorebug',
      position: 'top-left',
      scale: 1,
      showTimer: true,
      showSetHistory: true,
      showTournamentBanner: true,
      showMatchStatus: true,
    },
    rallyLog: [],
    updatedAt: now,
    version: 1,
  };
}

export function formatTeamDisplayName(team: TeamState, mode: MatchMode): string {
  if (mode === 'singles') {
    return team.player1.trim() || team.name.trim() || 'Pemain';
  }
  const p1 = team.player1.trim();
  const p2 = team.player2.trim();
  if (p1 && p2) return `${p1} / ${p2}`;
  if (p1) return p1;
  return team.name.trim() || 'Tim';
}

export function getSetWinner(scoreA: number, scoreB: number, preset: RulePreset): TeamId | null {
  const rule = RULE_PRESETS[preset];
  if (!rule.deuce) {
    if (scoreA >= rule.target && scoreA > scoreB) return 'A';
    if (scoreB >= rule.target && scoreB > scoreA) return 'B';
    return null;
  }

  if (scoreA >= rule.cap && scoreA > scoreB) return 'A';
  if (scoreB >= rule.cap && scoreB > scoreA) return 'B';
  if (scoreA >= rule.target && scoreA - scoreB >= 2) return 'A';
  if (scoreB >= rule.target && scoreB - scoreA >= 2) return 'B';
  return null;
}

export interface MatchMetrics {
  rule: RuleDefinition;
  isDeuce: boolean;
  isGamePointA: boolean;
  isGamePointB: boolean;
  isMatchPointA: boolean;
  isMatchPointB: boolean;
  serviceCourt: string;
  setsNeeded: number;
  activeStatusBadge: { label: string; tone: 'amber' | 'crimson' | 'emerald' } | null;
}

export function getMatchMetrics(state: MatchState): MatchMetrics {
  const rule = RULE_PRESETS[state.rulePreset];
  const setsNeeded = Math.ceil(state.bestOf / 2);
  const { score: scoreA, setsWon: setsWonA } = state.teamA;
  const { score: scoreB, setsWon: setsWonB } = state.teamB;

  const currentWinner = getSetWinner(scoreA, scoreB, state.rulePreset);
  const setActive = state.status !== 'finished' && state.status !== 'set_finished' && !currentWinner;

  const isDeuce =
    setActive &&
    rule.deuce &&
    scoreA >= rule.target - 1 &&
    scoreB >= rule.target - 1 &&
    scoreA === scoreB &&
    scoreA < rule.cap;

  const isGamePointA = setActive && getSetWinner(scoreA + 1, scoreB, state.rulePreset) === 'A';
  const isGamePointB = setActive && getSetWinner(scoreA, scoreB + 1, state.rulePreset) === 'B';

  const isMatchPointA = isGamePointA && setsWonA + 1 >= setsNeeded;
  const isMatchPointB = isGamePointB && setsWonB + 1 >= setsNeeded;

  const servingScore = state.serving === 'A' ? scoreA : scoreB;
  const serviceCourt = servingScore % 2 === 0 ? 'Kanan (Genap)' : 'Kiri (Ganjil)';

  let activeStatusBadge: MatchMetrics['activeStatusBadge'] = null;
  if (state.status === 'finished' && state.matchWinner) {
    const winnerTeam = state.matchWinner === 'A' ? state.teamA : state.teamB;
    activeStatusBadge = {
      label: `PEMENANG · ${formatTeamDisplayName(winnerTeam, state.mode).toUpperCase()}`,
      tone: 'emerald',
    };
  } else if (state.status === 'set_finished' && currentWinner) {
    const winnerTeam = currentWinner === 'A' ? state.teamA : state.teamB;
    activeStatusBadge = {
      label: `SET ${state.currentSet} SELESAI · ${winnerTeam.code}`,
      tone: 'emerald',
    };
  } else if (state.status === 'interval') {
    activeStatusBadge = {
      label: `INTERVAL · POIN ${rule.interval}`,
      tone: 'amber',
    };
  } else if (isMatchPointA || isMatchPointB) {
    activeStatusBadge = {
      label: 'MATCH POINT',
      tone: 'crimson',
    };
  } else if (isGamePointA || isGamePointB) {
    activeStatusBadge = {
      label: 'GAME POINT',
      tone: 'crimson',
    };
  } else if (isDeuce) {
    activeStatusBadge = {
      label: 'DEUCE',
      tone: 'amber',
    };
  }

  return {
    rule,
    isDeuce,
    isGamePointA,
    isGamePointB,
    isMatchPointA,
    isMatchPointB,
    serviceCourt,
    setsNeeded,
    activeStatusBadge,
  };
}

export function getLiveElapsedSeconds(timer: MatchTimer, now = Date.now()): number {
  if (!timer.running || !timer.startedAt) {
    return timer.elapsedSeconds;
  }
  const delta = Math.max(0, Math.floor((now - timer.startedAt) / 1000));
  return timer.elapsedSeconds + delta;
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function applyMatchAction(
  currentState: MatchState,
  action: MatchAction,
  now = Date.now()
): { nextState: MatchState; pushUndo: boolean } {
  const rule = RULE_PRESETS[currentState.rulePreset];
  const setsNeeded = Math.ceil(currentState.bestOf / 2);

  switch (action.type) {
    case 'ADD_POINT': {
      if (currentState.status === 'finished' || currentState.status === 'set_finished') {
        return { nextState: currentState, pushUndo: false };
      }

      const nextScoreA =
        action.team === 'A' ? currentState.teamA.score + 1 : currentState.teamA.score;
      const nextScoreB =
        action.team === 'B' ? currentState.teamB.score + 1 : currentState.teamB.score;

      const winner = getSetWinner(nextScoreA, nextScoreB, currentState.rulePreset);
      const maxScore = Math.max(nextScoreA, nextScoreB);
      const minScore = Math.min(nextScoreA, nextScoreB);

      let nextStatus: MatchStatus = 'live';
      let nextIntervalDismissed = currentState.intervalDismissedInSet;
      let nextSetsWonA = currentState.teamA.setsWon;
      let nextSetsWonB = currentState.teamB.setsWon;
      let nextSetHistory = currentState.setHistory;
      let nextMatchWinner = currentState.matchWinner;
      let nextTimer = currentState.timer;

      if (winner) {
        if (winner === 'A') nextSetsWonA += 1;
        else nextSetsWonB += 1;

        nextSetHistory = [
          ...currentState.setHistory,
          {
            setNumber: currentState.currentSet,
            scoreA: nextScoreA,
            scoreB: nextScoreB,
            winner,
          },
        ];

        const winnerSets = winner === 'A' ? nextSetsWonA : nextSetsWonB;
        if (winnerSets >= setsNeeded) {
          nextStatus = 'finished';
          nextMatchWinner = winner;
          if (currentState.timer.running) {
            nextTimer = {
              running: false,
              elapsedSeconds: getLiveElapsedSeconds(currentState.timer, now),
              startedAt: null,
            };
          }
        } else {
          nextStatus = 'set_finished';
        }
      } else if (
        maxScore === rule.interval &&
        minScore < rule.interval &&
        currentState.intervalDismissedInSet !== currentState.currentSet
      ) {
        nextStatus = 'interval';
        nextIntervalDismissed = currentState.currentSet;
      }

      const rallyEntry: RallyEntry = {
        id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
        setNumber: currentState.currentSet,
        scorer: action.team,
        scoreA: nextScoreA,
        scoreB: nextScoreB,
        timestamp: now,
      };

      return {
        pushUndo: true,
        nextState: {
          ...currentState,
          teamA: {
            ...currentState.teamA,
            score: nextScoreA,
            setsWon: nextSetsWonA,
          },
          teamB: {
            ...currentState.teamB,
            score: nextScoreB,
            setsWon: nextSetsWonB,
          },
          serving: action.team,
          intervalDismissedInSet: nextIntervalDismissed,
          setHistory: nextSetHistory,
          matchWinner: nextMatchWinner,
          status: nextStatus,
          timer: nextTimer,
          rallyLog: [rallyEntry, ...currentState.rallyLog].slice(0, 80),
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'SUBTRACT_POINT': {
      const targetTeam = action.team === 'A' ? currentState.teamA : currentState.teamB;
      if (targetTeam.score <= 0) {
        return { nextState: currentState, pushUndo: false };
      }

      // If set/match had just ended, revert the last set result cleanly
      let nextSetHistory = currentState.setHistory;
      let nextSetsWonA = currentState.teamA.setsWon;
      let nextSetsWonB = currentState.teamB.setsWon;
      let nextMatchWinner = currentState.matchWinner;

      if (currentState.status === 'finished' || currentState.status === 'set_finished') {
        const lastSet = currentState.setHistory[currentState.setHistory.length - 1];
        if (lastSet && lastSet.setNumber === currentState.currentSet) {
          nextSetHistory = currentState.setHistory.slice(0, -1);
          if (lastSet.winner === 'A') nextSetsWonA = Math.max(0, nextSetsWonA - 1);
          else nextSetsWonB = Math.max(0, nextSetsWonB - 1);
          nextMatchWinner = null;
        }
      }

      const nextScoreA =
        action.team === 'A' ? currentState.teamA.score - 1 : currentState.teamA.score;
      const nextScoreB =
        action.team === 'B' ? currentState.teamB.score - 1 : currentState.teamB.score;

      return {
        pushUndo: true,
        nextState: {
          ...currentState,
          teamA: { ...currentState.teamA, score: nextScoreA, setsWon: nextSetsWonA },
          teamB: { ...currentState.teamB, score: nextScoreB, setsWon: nextSetsWonB },
          setHistory: nextSetHistory,
          matchWinner: nextMatchWinner,
          status: nextScoreA === 0 && nextScoreB === 0 && currentState.currentSet === 1 ? 'waiting' : 'live',
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'SET_SERVE': {
      if (currentState.serving === action.team) {
        return { nextState: currentState, pushUndo: false };
      }
      return {
        pushUndo: true,
        nextState: {
          ...currentState,
          serving: action.team,
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'SWAP_SIDES': {
      return {
        pushUndo: true,
        nextState: {
          ...currentState,
          swappedSides: !currentState.swappedSides,
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'RESUME_FROM_INTERVAL': {
      return {
        pushUndo: true,
        nextState: {
          ...currentState,
          status: 'live',
          swappedSides: action.swapSides ? !currentState.swappedSides : currentState.swappedSides,
          intervalDismissedInSet: currentState.currentSet,
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'START_NEXT_SET': {
      if (currentState.status !== 'set_finished') {
        return { nextState: currentState, pushUndo: false };
      }
      const lastSet = currentState.setHistory[currentState.setHistory.length - 1];
      return {
        pushUndo: true,
        nextState: {
          ...currentState,
          currentSet: currentState.currentSet + 1,
          teamA: { ...currentState.teamA, score: 0 },
          teamB: { ...currentState.teamB, score: 0 },
          serving: lastSet ? lastSet.winner : currentState.serving,
          swappedSides: action.swapSides ? !currentState.swappedSides : currentState.swappedSides,
          intervalDismissedInSet: null,
          status: 'live',
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'RESET_SET': {
      return {
        pushUndo: true,
        nextState: {
          ...currentState,
          teamA: { ...currentState.teamA, score: 0 },
          teamB: { ...currentState.teamB, score: 0 },
          intervalDismissedInSet: null,
          status: currentState.currentSet === 1 ? 'waiting' : 'live',
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'RESET_MATCH': {
      return {
        pushUndo: true,
        nextState: {
          ...currentState,
          teamA: { ...currentState.teamA, score: 0, setsWon: 0 },
          teamB: { ...currentState.teamB, score: 0, setsWon: 0 },
          currentSet: 1,
          setHistory: [],
          serving: 'A',
          intervalDismissedInSet: null,
          matchWinner: null,
          status: 'waiting',
          timer: {
            running: false,
            elapsedSeconds: 0,
            startedAt: null,
          },
          rallyLog: [],
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'UPDATE_INFO': {
      const nextTeamA = action.payload.teamA
        ? { ...currentState.teamA, ...action.payload.teamA }
        : currentState.teamA;
      const nextTeamB = action.payload.teamB
        ? { ...currentState.teamB, ...action.payload.teamB }
        : currentState.teamB;
      const nextMode = action.payload.mode ?? currentState.mode;
      nextTeamA.name = formatTeamDisplayName(nextTeamA, nextMode);
      nextTeamB.name = formatTeamDisplayName(nextTeamB, nextMode);

      return {
        pushUndo: false,
        nextState: {
          ...currentState,
          tournamentTitle: action.payload.tournamentTitle ?? currentState.tournamentTitle,
          courtLabel: action.payload.courtLabel ?? currentState.courtLabel,
          matchCategory: action.payload.matchCategory ?? currentState.matchCategory,
          mode: nextMode,
          rulePreset: action.payload.rulePreset ?? currentState.rulePreset,
          bestOf: action.payload.bestOf ?? currentState.bestOf,
          teamA: nextTeamA,
          teamB: nextTeamB,
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'UPDATE_OVERLAY': {
      return {
        pushUndo: false,
        nextState: {
          ...currentState,
          overlay: {
            ...currentState.overlay,
            ...action.payload,
          },
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'TIMER_TOGGLE': {
      if (currentState.timer.running) {
        return {
          pushUndo: false,
          nextState: {
            ...currentState,
            timer: {
              running: false,
              elapsedSeconds: getLiveElapsedSeconds(currentState.timer, now),
              startedAt: null,
            },
            updatedAt: now,
            version: currentState.version + 1,
          },
        };
      }
      return {
        pushUndo: false,
        nextState: {
          ...currentState,
          status: currentState.status === 'waiting' ? 'live' : currentState.status,
          timer: {
            running: true,
            elapsedSeconds: currentState.timer.elapsedSeconds,
            startedAt: now,
          },
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    case 'TIMER_RESET': {
      return {
        pushUndo: false,
        nextState: {
          ...currentState,
          timer: {
            running: false,
            elapsedSeconds: 0,
            startedAt: null,
          },
          updatedAt: now,
          version: currentState.version + 1,
        },
      };
    }

    default:
      return { nextState: currentState, pushUndo: false };
  }
}
