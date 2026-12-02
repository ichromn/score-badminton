import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  applyMatchAction,
  createDefaultMatchState,
  type MatchAction,
  type MatchResponse,
  type MatchState,
} from './src/shared/badminton.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(__dirname, '.data');
const DATA_FILE = path.join(DATA_DIR, 'courts.json');

interface CourtRecord {
  state: MatchState;
  undoStack: MatchState[];
}

const courts = new Map<string, CourtRecord>();
const sseClients = new Map<string, Set<express.Response>>();

function sanitizeCourtId(raw: string | undefined): string {
  const trimmed = (raw ?? 'court-1').trim();
  if (/^[a-zA-Z0-9_-]{1,32}$/.test(trimmed)) {
    return trimmed;
  }
  return 'court-1';
}

function loadPersistedCourts(): void {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, MatchState>;
    for (const [courtId, state] of Object.entries(parsed)) {
      if (state && typeof state === 'object' && state.courtId) {
        courts.set(sanitizeCourtId(courtId), { state, undoStack: [] });
      }
    }
  } catch (err) {
    console.error('Failed to load persisted courts:', err);
  }
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;
function schedulePersist(): void {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const snapshot: Record<string, MatchState> = {};
      for (const [id, record] of courts.entries()) {
        snapshot[id] = record.state;
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(snapshot, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist courts:', err);
    }
  }, 250);
}

function getOrCreateCourt(courtId: string): CourtRecord {
  const id = sanitizeCourtId(courtId);
  let record = courts.get(id);
  if (!record) {
    record = {
      state: createDefaultMatchState(id),
      undoStack: [],
    };
    courts.set(id, record);
    schedulePersist();
  }
  return record;
}

function toResponse(record: CourtRecord): MatchResponse {
  return {
    state: record.state,
    canUndo: record.undoStack.length > 0,
  };
}

function broadcastCourt(courtId: string, payload: MatchResponse): void {
  const clients = sseClients.get(courtId);
  if (!clients || clients.size === 0) return;
  const serialized = `event: state\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(serialized);
    } catch {
      clients.delete(res);
    }
  }
}

async function startServer(): Promise<void> {
  loadPersistedCourts();
  // Ensure default courts exist on startup
  getOrCreateCourt('court-1');
  getOrCreateCourt('court-2');
  getOrCreateCourt('court-3');

  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.use((_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, courts: courts.size });
  });

  app.get('/api/courts', (_req, res) => {
    const list = Array.from(courts.values()).map((r) => ({
      courtId: r.state.courtId,
      courtLabel: r.state.courtLabel,
      teamAName: r.state.teamA.name,
      teamBName: r.state.teamB.name,
      scoreA: r.state.teamA.score,
      scoreB: r.state.teamB.score,
      status: r.state.status,
      viewers: sseClients.get(r.state.courtId)?.size ?? 0,
    }));
    res.json({ courts: list });
  });

  app.get('/api/match/:courtId', (req, res) => {
    const id = sanitizeCourtId(req.params.courtId);
    const record = getOrCreateCourt(id);
    res.json(toResponse(record));
  });

  app.get('/api/match/:courtId/stream', (req, res) => {
    const id = sanitizeCourtId(req.params.courtId);
    const record = getOrCreateCourt(id);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let clients = sseClients.get(id);
    if (!clients) {
      clients = new Set();
      sseClients.set(id, clients);
    }
    clients.add(res);

    const initialPayload = toResponse(record);
    res.write(`event: state\ndata: ${JSON.stringify(initialPayload)}\n\n`);

    const keepalive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepalive);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepalive);
      clients?.delete(res);
    });
  });

  app.post('/api/match/:courtId/action', (req, res) => {
    const id = sanitizeCourtId(req.params.courtId);
    const record = getOrCreateCourt(id);
    const action = req.body as MatchAction | undefined;

    if (!action || typeof action !== 'object' || typeof action.type !== 'string') {
      res.status(400).json({ error: 'Invalid match action payload' });
      return;
    }

    if (action.type === 'UNDO') {
      const previous = record.undoStack.pop();
      if (previous) {
        record.state = {
          ...previous,
          updatedAt: Date.now(),
          version: record.state.version + 1,
        };
        schedulePersist();
        const payload = toResponse(record);
        broadcastCourt(id, payload);
        res.json(payload);
        return;
      }
      res.json(toResponse(record));
      return;
    }

    const { nextState, pushUndo } = applyMatchAction(record.state, action);
    if (nextState !== record.state) {
      if (pushUndo) {
        record.undoStack.push(record.state);
        if (record.undoStack.length > 40) {
          record.undoStack.shift();
        }
      }
      record.state = nextState;
      schedulePersist();
      const payload = toResponse(record);
      broadcastCourt(id, payload);
      res.json(payload);
      return;
    }

    res.json(toResponse(record));
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmashCast server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
