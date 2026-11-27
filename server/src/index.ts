import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import type { AgentId, ClientCommand, ServerEvent } from '../../shared/types.js';
import { SqliteStore } from './db/sqliteStore.js';
import { SimulationEngine } from './orchestrator/SimulationEngine.js';

const PORT = Number(process.env.PORT ?? 3001);
const ROOT_DIR = process.cwd();
const DB_PATH = path.join(ROOT_DIR, 'data', 'simuoffice.db');
const WORKSPACE_OUTPUT_DIR = path.join(ROOT_DIR, 'workspace', 'project_output');

const app = express();
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('error', (err) => {
  console.error('[SimuOffice WS] WebSocketServer error:', err.message);
});

function broadcast(event: ServerEvent): void {
  const raw = JSON.stringify(event);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(raw);
    }
  }
}

const store = new SqliteStore(DB_PATH);
const engine = new SimulationEngine({
  store,
  outputDir: WORKSPACE_OUTPUT_DIR,
  onSnapshot: (snapshot) => broadcast({ type: 'snapshot', payload: snapshot }),
  onTickPositions: (payload) => broadcast({ type: 'tick_positions', payload }),
});

engine.start();

wss.on('connection', (socket) => {
  const initial: ServerEvent = { type: 'snapshot', payload: engine.getSnapshot() };
  socket.send(JSON.stringify(initial));

  socket.on('message', (data) => {
    try {
      const parsed = JSON.parse(String(data)) as ClientCommand;
      engine.handleCommand(parsed);
    } catch {
      const err: ServerEvent = { type: 'error', message: 'Perintah WebSocket tidak valid.' };
      socket.send(JSON.stringify(err));
    }
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    brainMode: 'placeholder_scripted',
    note: 'Otak LLM per peran (Rafi, Nadya, Dimas, Arga) belum diaktifkan.',
  });
});

app.get('/api/state', (_req, res) => {
  res.json(engine.getSnapshot());
});

app.get('/api/artifacts/:id', (req, res) => {
  const found = engine.getArtifactContent(req.params.id);
  if (!found) {
    res.status(404).json({ error: 'Artefak tidak ditemukan.' });
    return;
  }
  res.json(found);
});

app.post('/api/agents/:id/prompt', (req, res) => {
  const agentId = req.params.id as AgentId;
  const prompt = typeof req.body?.systemPrompt === 'string' ? req.body.systemPrompt : '';
  if (!prompt.trim()) {
    res.status(400).json({ error: 'System prompt tidak boleh kosong.' });
    return;
  }
  engine.handleCommand({
    type: 'update_agent_prompt',
    agentId,
    systemPrompt: prompt,
  });
  res.json({ ok: true });
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[SimuOffice Brain Server] Port ${PORT} sudah dipakai oleh proses lain. Tutup proses tersebut lalu jalankan ulang npm run dev.`
    );
    process.exit(1);
  }
  console.error('[SimuOffice Brain Server] Server error:', err.message);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[SimuOffice Brain Server] Listening on http://127.0.0.1:${PORT} (Placeholder Brain Mode)`);
});

process.on('SIGINT', () => {
  engine.stop();
  store.close();
  server.close(() => process.exit(0));
});
