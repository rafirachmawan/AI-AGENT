import type { AgentId } from '../../../shared/types.js';

export interface ScriptedStepContext {
  missionText: string;
}

export interface SimulationStepAction {
  id: string;
  waitForAgents?: AgentId[];
  delayAfterPrevMs: number;
  execute: (api: StepExecutorApi, ctx: ScriptedStepContext) => void;
}

export interface StepExecutorApi {
  moveAgent: (
    agentId: AgentId,
    anchorId: string,
    opts?: { goal?: string; arrivalStatus?: 'idle' | 'coding' | 'discussing' | 'coffee' }
  ) => void;
  setAgentState: (
    agentId: AgentId,
    status: 'idle' | 'thinking' | 'coding' | 'discussing' | 'coffee',
    goal?: string
  ) => void;
  speak: (
    agentId: AgentId,
    text: string,
    opts?: { kind?: 'speech' | 'thought'; durationMs?: number; targetId?: AgentId | 'all' }
  ) => void;
  createTicket: (id: string, title: string, description: string, assigneeId: AgentId) => void;
  updateTicketStatus: (id: string, status: 'todo' | 'in_progress' | 'done') => void;
  writeArtifact: (
    name: string,
    authorId: AgentId,
    language: string,
    content: string
  ) => void;
  addMemory: (agentId: AgentId, kind: 'short_term' | 'long_term', content: string) => void;
  setMissionPhase: (phase: 'planning' | 'executing' | 'review' | 'completed') => void;
  logSystem: (message: string) => void;
}

function slugifyMission(mission: string): string {
  return mission
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'simuoffice-project';
}

/**
 * Deterministic placeholder choreography representing the PRD end-to-end flow
 * while per-role LLM reasoning modules are deferred.
 */
export function buildScriptedMissionSteps(missionText: string): SimulationStepAction[] {
  const shortBrief =
    missionText.length > 72 ? `${missionText.slice(0, 69)}...` : missionText;
  const projectSlug = slugifyMission(missionText);

  return [
    {
      id: 'rafi_think',
      delayAfterPrevMs: 400,
      execute: (api) => {
        api.setMissionPhase('planning');
        api.setAgentState('rafi', 'thinking', `Mengevaluasi brief: ${shortBrief}`);
        api.speak('rafi', `Hmm, brief baru masuk: "${shortBrief}". Perlu breakdown teknis via Nadya.`, {
          kind: 'thought',
          durationMs: 3200,
        });
        api.addMemory('rafi', 'short_term', `Menerima misi Director: ${missionText}`);
      },
    },
    {
      id: 'rafi_calls_nadya',
      delayAfterPrevMs: 2400,
      execute: (api) => {
        api.setAgentState('rafi', 'discussing', 'Memanggil PM untuk menyusun backlog');
        api.speak('rafi', 'Nadya, tolong ke ruangan saya sebentar. Kita bahas proyek baru.', {
          targetId: 'nadya',
          durationMs: 3400,
        });
        api.moveAgent('nadya', 'manager_guest', {
          goal: 'Menuju ruang Rafi untuk menerima arahan proyek',
          arrivalStatus: 'discussing',
        });
      },
    },
    {
      id: 'manager_pm_briefing',
      waitForAgents: ['nadya'],
      delayAfterPrevMs: 600,
      execute: (api) => {
        api.speak(
          'rafi',
          `Prioritaskan arsitektur API yang rapi dan UI yang langsung bisa diuji untuk "${shortBrief}".`,
          { targetId: 'nadya', durationMs: 3800 }
        );
        api.addMemory('nadya', 'short_term', `Arahan Rafi: utamakan kontrak API & UI responsif untuk "${shortBrief}".`);
      },
    },
    {
      id: 'nadya_accepts_brief',
      delayAfterPrevMs: 2600,
      execute: (api) => {
        api.speak('nadya', 'Siap Pak Rafi. Saya pecah ke tiket Kanban untuk Arga dan Dimas sekarang.', {
          targetId: 'rafi',
          durationMs: 3200,
        });
        api.setAgentState('rafi', 'idle', 'Memantau progres perencanaan tim');
        api.moveAgent('nadya', 'kanban_front', {
          goal: 'Menuju papan Kanban untuk menyusun tiket sprint',
          arrivalStatus: 'idle',
        });
      },
    },
    {
      id: 'nadya_creates_kanban',
      waitForAgents: ['nadya'],
      delayAfterPrevMs: 700,
      execute: (api) => {
        api.createTicket(
          'TASK-01',
          'API & Data Schema',
          `Rancang kontrak API dan endpoint backend untuk: ${missionText}`,
          'arga'
        );
        api.createTicket(
          'TASK-02',
          'UI & Client Integration',
          `Bangun antarmuka pengguna dan integrasi API untuk: ${missionText}`,
          'dimas'
        );
        api.speak('nadya', 'TASK-01 (Arga) dan TASK-02 (Dimas) sudah terpasang di papan Kanban!', {
          targetId: 'all',
          durationMs: 3400,
        });
        api.addMemory('nadya', 'long_term', `Membuat TASK-01 (Backend) dan TASK-02 (Frontend) untuk proyek "${shortBrief}".`);
        api.moveAgent('nadya', 'nadya_desk', {
          goal: 'Memantau eksekusi sprint dari meja koordinasi',
          arrivalStatus: 'idle',
        });
      },
    },
    {
      id: 'arga_starts_backend',
      waitForAgents: ['nadya'],
      delayAfterPrevMs: 900,
      execute: (api) => {
        api.setMissionPhase('executing');
        api.updateTicketStatus('TASK-01', 'in_progress');
        api.setAgentState('arga', 'coding', 'Mengerjakan TASK-01: Skema & endpoint backend');
        api.speak('arga', 'Mulai kerjakan TASK-01: merancang kontrak endpoint JSON dulu.', {
          durationMs: 3200,
        });
        api.addMemory('arga', 'short_term', `Mengambil TASK-01: ${shortBrief}`);
      },
    },
    {
      id: 'arga_writes_backend_artifacts',
      delayAfterPrevMs: 2800,
      execute: (api) => {
        const contractJson = JSON.stringify(
          {
            project: projectSlug,
            brief: missionText,
            version: '1.0.0',
            generatedBy: 'Arga (Backend Placeholder Brain)',
            endpoints: [
              {
                method: 'GET',
                path: '/api/v1/items',
                description: 'Mengambil daftar data utama aplikasi',
                responseExample: { ok: true, items: [] },
              },
              {
                method: 'POST',
                path: '/api/v1/submissions',
                description: 'Menerima input atau pendaftaran baru dari pengguna',
                bodySchema: { name: 'string', email: 'string', note: 'string' },
                responseExample: { ok: true, id: 'rec_001', status: 'saved' },
              },
            ],
          },
          null,
          2
        );

        const serverCode = `// Generated artifact for: ${missionText}
// Author: Arga (Backend Developer - Placeholder Scripted Output)
import http from 'node:http';

const records = [];

export function handleRequest(req, res) {
  if (req.url === '/api/v1/items' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, items: records }));
    return;
  }

  if (req.url === '/api/v1/submissions' && req.method === 'POST') {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      const payload = JSON.parse(raw || '{}');
      const entry = { id: 'rec_' + (records.length + 1), ...payload, createdAt: new Date().toISOString() };
      records.push(entry);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, entry }));
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: false, error: 'Route not found' }));
}
`;
        api.writeArtifact('api_contract.json', 'arga', 'json', contractJson);
        api.writeArtifact('server_api.js', 'arga', 'javascript', serverCode);
        api.speak('arga', 'Kontrak API & server_api.js selesai. Siap disinkronkan dengan Frontend.', {
          targetId: 'dimas',
          durationMs: 3200,
        });
        api.addMemory('arga', 'long_term', 'Mempublikasikan api_contract.json & server_api.js di workspace output.');
      },
    },
    {
      id: 'dimas_walks_to_arga',
      delayAfterPrevMs: 1800,
      execute: (api) => {
        api.updateTicketStatus('TASK-02', 'in_progress');
        api.speak('dimas', 'Oke Ga, saya jalan ke mejamu buat cek skema JSON-nya.', {
          targetId: 'arga',
          durationMs: 2800,
        });
        api.moveAgent('dimas', 'arga_collab', {
          goal: 'Sinkronisasi kontrak API langsung di meja Arga',
          arrivalStatus: 'discussing',
        });
      },
    },
    {
      id: 'dimas_arga_sync',
      waitForAgents: ['dimas'],
      delayAfterPrevMs: 600,
      execute: (api) => {
        api.setAgentState('arga', 'discussing', 'Menjelaskan format payload API ke Dimas');
        api.speak('dimas', 'Endpoint POST /api/v1/submissions pakai field name, email, note ya?', {
          targetId: 'arga',
          durationMs: 3200,
        });
        api.addMemory('dimas', 'short_term', 'Sinkronisasi endpoint /api/v1/submissions bersama Arga.');
      },
    },
    {
      id: 'arga_confirms_dimas_returns',
      delayAfterPrevMs: 2400,
      execute: (api) => {
        api.speak('arga', 'Betul, return-nya { ok: true, entry }. Kontrak ada di api_contract.json.', {
          targetId: 'dimas',
          durationMs: 3200,
        });
        api.updateTicketStatus('TASK-01', 'done');
        api.setAgentState('arga', 'idle', 'TASK-01 selesai — siap review');
        api.moveAgent('dimas', 'dimas_desk', {
          goal: 'Mengerjakan TASK-02: Implementasi UI & integrasi API',
          arrivalStatus: 'coding',
        });
      },
    },
    {
      id: 'dimas_writes_frontend_artifacts',
      waitForAgents: ['dimas'],
      delayAfterPrevMs: 2200,
      execute: (api) => {
        const htmlContent = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${projectSlug}</title>
</head>
<body>
  <main style="max-width: 640px; margin: 48px auto; font-family: system-ui, sans-serif;">
    <h1>${missionText}</h1>
    <p>Prototipe antarmuka hasil kolaborasi SimuOffice 3D (Dimas &amp; Arga).</p>
    <form id="submission-form" style="display: grid; gap: 12px;">
      <input name="name" placeholder="Nama lengkap" required />
      <input name="email" type="email" placeholder="Email aktif" required />
      <textarea name="note" placeholder="Catatan singkat"></textarea>
      <button type="submit">Kirim Data</button>
    </form>
    <pre id="status-output"></pre>
  </main>
  <script src="./app.js"></script>
</body>
</html>
`;
        const appJsContent = `// Frontend client for: ${missionText}
// Author: Dimas (Frontend Developer - Placeholder Scripted Output)
const form = document.getElementById('submission-form');
const output = document.getElementById('status-output');

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  output.textContent = 'Mengirim ke /api/v1/submissions...';
  try {
    const res = await fetch('/api/v1/submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    output.textContent = JSON.stringify(json, null, 2);
  } catch (err) {
    output.textContent = 'Gagal terhubung ke server: ' + err.message;
  }
});
`;
        api.writeArtifact('index.html', 'dimas', 'html', htmlContent);
        api.writeArtifact('app.js', 'dimas', 'javascript', appJsContent);
        api.updateTicketStatus('TASK-02', 'done');
        api.setAgentState('dimas', 'idle', 'TASK-02 selesai — siap standup review');
        api.speak('dimas', 'index.html dan app.js beres! Tiket TASK-02 sudah saya pindahkan ke Done.', {
          targetId: 'nadya',
          durationMs: 3400,
        });
        api.addMemory('dimas', 'long_term', 'Menyelesaikan TASK-02 (index.html & app.js) sesuai kontrak Arga.');
      },
    },
    {
      id: 'nadya_calls_standup',
      delayAfterPrevMs: 2200,
      execute: (api) => {
        api.setMissionPhase('review');
        api.speak('nadya', 'Semua tiket Done! Mari berkumpul di Meeting Zone untuk review bersama Pak Rafi.', {
          targetId: 'all',
          durationMs: 3600,
        });
        api.moveAgent('rafi', 'meeting_rafi', {
          goal: 'Menghadiri final review di Meeting Zone',
          arrivalStatus: 'discussing',
        });
        api.moveAgent('nadya', 'meeting_nadya', {
          goal: 'Memimpin final review di Meeting Zone',
          arrivalStatus: 'discussing',
        });
        api.moveAgent('dimas', 'meeting_dimas', {
          goal: 'Mempresentasikan artefak frontend di Meeting Zone',
          arrivalStatus: 'discussing',
        });
        api.moveAgent('arga', 'meeting_arga', {
          goal: 'Mempresentasikan artefak backend di Meeting Zone',
          arrivalStatus: 'discussing',
        });
      },
    },
    {
      id: 'pm_presents_review',
      waitForAgents: ['rafi', 'nadya', 'dimas', 'arga'],
      delayAfterPrevMs: 700,
      execute: (api) => {
        api.speak(
          'nadya',
          'Laporan selesai Pak Rafi: 4 file output (kontrak API, server, HTML, JS) sudah siap di workspace lokal.',
          { targetId: 'rafi', durationMs: 3800 }
        );
      },
    },
    {
      id: 'rafi_approves_project',
      delayAfterPrevMs: 2800,
      execute: (api) => {
        api.setMissionPhase('completed');
        api.speak('rafi', 'Kerja tim solid. Deliverable saya approve — proyek selesai!', {
          targetId: 'all',
          durationMs: 4000,
        });
        api.addMemory('rafi', 'long_term', `Menyetujui deliverable proyek "${shortBrief}".`);
        api.logSystem('Proyek disetujui oleh Rafi Rachmawan. File artefak tersedia di ./workspace/project_output/.');
      },
    },
    {
      id: 'team_disperses_idle',
      delayAfterPrevMs: 3200,
      execute: (api) => {
        api.moveAgent('rafi', 'rafi_desk', {
          goal: 'Menunggu instruksi proyek berikutnya',
          arrivalStatus: 'idle',
        });
        api.moveAgent('nadya', 'nadya_desk', {
          goal: 'Siap menerima backlog berikutnya',
          arrivalStatus: 'idle',
        });
        api.moveAgent('dimas', 'dimas_desk', {
          goal: 'Standby di workstation Frontend',
          arrivalStatus: 'idle',
        });
        api.moveAgent('arga', 'coffee_machine', {
          goal: 'Istirahat minum kopi setelah sprint selesai',
          arrivalStatus: 'coffee',
        });
      },
    },
  ];
}
