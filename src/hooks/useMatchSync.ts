import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyMatchAction,
  createDefaultMatchState,
  getLiveElapsedSeconds,
  type MatchAction,
  type MatchResponse,
  type MatchState,
} from '../shared/badminton.ts';

export type SyncStatus = 'connecting' | 'connected' | 'reconnecting';

export function useMatchSync(courtId: string) {
  const [matchState, setMatchState] = useState<MatchState>(() => createDefaultMatchState(courtId));
  const [canUndo, setCanUndo] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const lastVersionRef = useRef<number>(0);

  const applyServerPayload = useCallback((payload: MatchResponse) => {
    if (!payload || !payload.state) return;
    if (payload.state.version >= lastVersionRef.current || payload.state.courtId !== courtId) {
      lastVersionRef.current = payload.state.version;
      setMatchState(payload.state);
      setCanUndo(Boolean(payload.canUndo));
      setLiveSeconds(getLiveElapsedSeconds(payload.state.timer));
    }
    setLoading(false);
  }, [courtId]);

  useEffect(() => {
    lastVersionRef.current = 0;
    setLoading(true);
    setSyncStatus('connecting');

    let isDisposed = false;
    let eventSource: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const fetchInitial = async () => {
      try {
        const res = await fetch(`/api/match/${encodeURIComponent(courtId)}`);
        if (!res.ok) return;
        const data = (await res.json()) as MatchResponse;
        if (!isDisposed) {
          applyServerPayload(data);
        }
      } catch {
        // SSE reconnect will recover
      }
    };

    const connectStream = () => {
      if (isDisposed) return;
      eventSource = new EventSource(`/api/match/${encodeURIComponent(courtId)}/stream`);

      eventSource.onopen = () => {
        if (!isDisposed) setSyncStatus('connected');
      };

      eventSource.addEventListener('state', (event) => {
        if (isDisposed) return;
        try {
          const data = JSON.parse((event as MessageEvent<string>).data) as MatchResponse;
          applyServerPayload(data);
          setSyncStatus('connected');
        } catch {
          // Ignore malformed event
        }
      });

      eventSource.onerror = () => {
        if (isDisposed) return;
        setSyncStatus('reconnecting');
        eventSource?.close();
        eventSource = null;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(connectStream, 1500);
      };
    };

    fetchInitial();
    connectStream();

    return () => {
      isDisposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      eventSource?.close();
    };
  }, [courtId, applyServerPayload]);

  // Tick timer locally every 250ms while running
  useEffect(() => {
    setLiveSeconds(getLiveElapsedSeconds(matchState.timer));
    if (!matchState.timer.running) return;

    const interval = setInterval(() => {
      setLiveSeconds(getLiveElapsedSeconds(matchState.timer));
    }, 250);

    return () => clearInterval(interval);
  }, [matchState.timer]);

  const dispatchAction = useCallback(
    async (action: MatchAction) => {
      // Optimistic local state for snappy umpire clicks (except UNDO which restores snapshot on server)
      if (action.type !== 'UNDO') {
        setMatchState((prev) => {
          const { nextState } = applyMatchAction(prev, action);
          lastVersionRef.current = nextState.version;
          return nextState;
        });
      }

      try {
        const res = await fetch(`/api/match/${encodeURIComponent(courtId)}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action),
        });
        if (res.ok) {
          const data = (await res.json()) as MatchResponse;
          lastVersionRef.current = data.state.version;
          setMatchState(data.state);
          setCanUndo(Boolean(data.canUndo));
          setLiveSeconds(getLiveElapsedSeconds(data.state.timer));
        }
      } catch {
        // Server sync will reconcile on reconnect
      }
    },
    [courtId]
  );

  return {
    state: matchState,
    canUndo,
    syncStatus,
    liveSeconds,
    loading,
    dispatchAction,
  };
}
