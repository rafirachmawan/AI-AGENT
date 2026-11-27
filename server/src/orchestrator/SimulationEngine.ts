import fs from 'node:fs';
import path from 'node:path';
import {
  AMBIENT_ANCHORS,
  ANCHORS,
  findGridPath,
  gridToWorld,
  inferZoneFromWorld,
  worldToGrid,
} from '../../../shared/officeLayout.js';
import type {
  ActivityEvent,
  AgentId,
  AgentState,
  AmbientEmployee,
  AmbientStatus,
  ArtifactFile,
  ClientCommand,
  KanbanTicket,
  MemoryEntry,
  MissionPhase,
  SimulationSnapshot,
  TicketStatus,
  WorldCoord,
} from '../../../shared/types.js';
import { PlaceholderBrain, type IAgentBrain } from '../brains/AgentBrain.js';
import {
  buildScriptedMissionSteps,
  type SimulationStepAction,
  type StepExecutorApi,
} from '../brains/scriptedMissionSteps.js';
import {
  createInitialAmbientProfiles,
  type AmbientBehaviorProfile,
} from '../data/ambientEmployees.js';
import { createInitialAgents } from '../data/defaultAgents.js';
import type { SqliteStore } from '../db/sqliteStore.js';

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export class SimulationEngine {
  private agents: Record<AgentId, AgentState>;
  private ambientProfiles: AmbientBehaviorProfile[];
  private ambientCooldownMs: Record<string, number> = {};
  private pendingAmbientArrival: Record<
    string,
    { anchorId: string; facingAngle: number; status: AmbientStatus }
  > = {};
  private tickets: KanbanTicket[];
  private activities: ActivityEvent[];
  private artifacts: ArtifactFile[];
  private missionText: string | null = null;
  private missionPhase: MissionPhase = 'idle';
  private paused = false;
  private speed: 1 | 2 = 1;
  private tickCount = 0;

  private readonly store: SqliteStore;
  private readonly outputDir: string;
  private readonly brain: IAgentBrain;

  private pendingArrivalState: Partial<
    Record<AgentId, { facingAngle: number; status: AgentState['status'] }>
  > = {};

  private stepQueue: SimulationStepAction[] = [];
  private stepWaitElapsedMs = 0;
  private loopTimer: NodeJS.Timeout | null = null;
  private lastTickTime = Date.now();
  private lastBroadcastTime = 0;

  private readonly onSnapshot: (snapshot: SimulationSnapshot) => void;
  private readonly onTickPositions: (
    payload: {
      agents: Record<
        AgentId,
        Pick<
          AgentState,
          | 'position'
          | 'facingAngle'
          | 'status'
          | 'zone'
          | 'path'
          | 'speechBubble'
          | 'currentGoal'
          | 'activeTicketId'
        >
      >;
      ambientEmployees: Array<
        Pick<
          AmbientEmployee,
          'id' | 'position' | 'facingAngle' | 'status' | 'path' | 'currentAnchorId'
        >
      >;
      tickCount: number;
    }
  ) => void;

  constructor(options: {
    store: SqliteStore;
    outputDir: string;
    onSnapshot: (snapshot: SimulationSnapshot) => void;
    onTickPositions: SimulationEngine['onTickPositions'];
  }) {
    this.store = options.store;
    this.outputDir = options.outputDir;
    this.onSnapshot = options.onSnapshot;
    this.onTickPositions = options.onTickPositions;
    this.brain = new PlaceholderBrain();

    fs.mkdirSync(this.outputDir, { recursive: true });

    const savedPrompts = this.store.getSavedPrompts();
    this.agents = createInitialAgents(savedPrompts);
    this.ambientProfiles = createInitialAmbientProfiles();
    this.ambientProfiles.forEach((profile, idx) => {
      this.ambientCooldownMs[profile.employee.id] = 1800 + idx * 1400;
    });

    for (const id of Object.keys(this.agents) as AgentId[]) {
      this.agents[id].shortTermMemory = this.store.getMemories(id, 'short_term', 12);
      this.agents[id].longTermMemory = this.store.getMemories(id, 'long_term', 12);
    }

    this.tickets = this.store.getTickets();
    this.activities = this.store.getRecentActivities(60);
    this.artifacts = this.store.getArtifacts();

    if (this.activities.length === 0) {
      this.recordActivity({
        type: 'system',
        actorId: 'system',
        message:
          'SimuOffice 3D aktif dalam mode Placeholder Brain (otak LLM per peran siap diintegrasikan nanti).',
      });
    }
  }

  start(): void {
    if (this.loopTimer) return;
    this.lastTickTime = Date.now();
    this.loopTimer = setInterval(() => this.tick(), 50);
  }

  stop(): void {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  getSnapshot(): SimulationSnapshot {
    return {
      agents: this.agents,
      ambientEmployees: this.ambientProfiles.map((p) => p.employee),
      tickets: this.tickets,
      activities: this.activities,
      artifacts: this.artifacts,
      missionText: this.missionText,
      missionPhase: this.missionPhase,
      paused: this.paused,
      speed: this.speed,
      brainMode: 'placeholder_scripted',
      tickCount: this.tickCount,
    };
  }

  getArtifactContent(artifactId: string): { artifact: ArtifactFile; content: string } | null {
    const artifact = this.artifacts.find((a) => a.id === artifactId);
    if (!artifact) return null;
    const safeName = path.basename(artifact.name);
    const fullPath = path.resolve(this.outputDir, safeName);
    if (!fullPath.startsWith(path.resolve(this.outputDir))) return null;
    if (!fs.existsSync(fullPath)) return { artifact, content: artifact.preview };
    return { artifact, content: fs.readFileSync(fullPath, 'utf-8') };
  }

  handleCommand(cmd: ClientCommand): void {
    switch (cmd.type) {
      case 'submit_mission': {
        const text = cmd.missionText.trim();
        if (!text) return;
        this.launchMission(text);
        break;
      }
      case 'set_paused': {
        this.paused = cmd.paused;
        this.recordActivity({
          type: 'system',
          actorId: 'director',
          message: cmd.paused ? 'Simulasi dijeda oleh Director.' : 'Simulasi dilanjutkan.',
        });
        this.emitSnapshot();
        break;
      }
      case 'set_speed': {
        this.speed = cmd.speed;
        this.recordActivity({
          type: 'system',
          actorId: 'director',
          message: `Kecepatan simulasi diatur ke ${cmd.speed}x.`,
        });
        this.emitSnapshot();
        break;
      }
      case 'reset_simulation': {
        this.resetSimulation();
        break;
      }
      case 'manual_agent_action': {
        this.executeManualAction(cmd);
        break;
      }
      case 'update_agent_prompt': {
        const agent = this.agents[cmd.agentId];
        if (!agent) return;
        agent.systemPrompt = cmd.systemPrompt;
        this.store.savePrompt(cmd.agentId, cmd.systemPrompt);
        this.recordActivity({
          type: 'system',
          actorId: 'director',
          targetId: cmd.agentId,
          message: `System prompt untuk ${agent.name} diperbarui dan disimpan ke SQLite.`,
        });
        this.emitSnapshot();
        break;
      }
      case 'add_agent_memory': {
        if (!this.agents[cmd.agentId] || !cmd.content.trim()) return;
        this.addMemory(cmd.agentId, cmd.kind, cmd.content.trim());
        this.emitSnapshot();
        break;
      }
    }
  }

  private launchMission(missionText: string): void {
    this.missionText = missionText;
    this.missionPhase = 'planning';
    this.paused = false;
    this.stepQueue = buildScriptedMissionSteps(missionText);
    this.stepWaitElapsedMs = 0;

    // Return agents to home stations smoothly if they were elsewhere
    for (const id of Object.keys(this.agents) as AgentId[]) {
      const a = this.agents[id];
      a.speechBubble = null;
      a.activeTicketId = null;
    }

    this.recordActivity({
      type: 'system',
      actorId: 'director',
      targetId: 'rafi',
      message: `Misi baru dikirim ke Rafi Rachmawan: "${missionText}"`,
    });
    this.emitSnapshot();
  }

  private resetSimulation(): void {
    this.stepQueue = [];
    this.stepWaitElapsedMs = 0;
    this.pendingArrivalState = {};
    this.missionText = null;
    this.missionPhase = 'idle';
    this.paused = false;

    this.store.clearWorkspaceRunData();
    const savedPrompts = this.store.getSavedPrompts();
    this.agents = createInitialAgents(savedPrompts);
    this.ambientProfiles = createInitialAmbientProfiles();
    this.pendingAmbientArrival = {};
    this.ambientProfiles.forEach((profile, idx) => {
      this.ambientCooldownMs[profile.employee.id] = 1800 + idx * 1400;
    });
    for (const id of Object.keys(this.agents) as AgentId[]) {
      this.agents[id].longTermMemory = this.store.getMemories(id, 'long_term', 12);
    }

    this.tickets = [];
    this.artifacts = [];
    this.activities = [];
    this.recordActivity({
      type: 'system',
      actorId: 'director',
      message: 'Simulasi direset ke kondisi awal kantor.',
    });
    this.emitSnapshot();
  }

  private executeManualAction(
    cmd: Extract<ClientCommand, { type: 'manual_agent_action' }>
  ): void {
    const agent = this.agents[cmd.agentId];
    if (!agent) return;

    if (cmd.action === 'walk_to_anchor' && cmd.anchorId && ANCHORS[cmd.anchorId]) {
      const anchor = ANCHORS[cmd.anchorId];
      this.moveAgentToAnchor(cmd.agentId, cmd.anchorId, {
        goal: `Menuju ${anchor.label} (instruksi manual)`,
        arrivalStatus: cmd.anchorId === 'coffee_machine' ? 'coffee' : 'idle',
      });
      this.emitSnapshot();
      return;
    }

    if (cmd.action === 'code_at_desk') {
      this.moveAgentToAnchor(cmd.agentId, agent.homeAnchor, {
        goal: 'Coding di workstation (instruksi manual)',
        arrivalStatus: 'coding',
      });
      this.emitSnapshot();
      return;
    }

    if (cmd.action === 'grab_coffee') {
      this.moveAgentToAnchor(cmd.agentId, 'coffee_machine', {
        goal: 'Mengambil kopi di Lounge / Pantry',
        arrivalStatus: 'coffee',
      });
      this.emitSnapshot();
      return;
    }

    if (cmd.action === 'join_meeting') {
      const meetingAnchorMap: Record<AgentId, string> = {
        rafi: 'meeting_rafi',
        nadya: 'meeting_nadya',
        dimas: 'meeting_dimas',
        arga: 'meeting_arga',
      };
      this.moveAgentToAnchor(cmd.agentId, meetingAnchorMap[cmd.agentId], {
        goal: 'Menuju Ruang Rapat Kaca',
        arrivalStatus: 'discussing',
      });
      this.emitSnapshot();
      return;
    }

    if (cmd.action === 'say' && cmd.message?.trim()) {
      this.setSpeech(cmd.agentId, cmd.message.trim(), { durationMs: 3600 });
      this.emitSnapshot();
    }
  }

  private tick(): void {
    const now = Date.now();
    const rawDtMs = Math.min(200, now - this.lastTickTime);
    this.lastTickTime = now;

    if (this.paused) return;

    const dtMs = rawDtMs * this.speed;
    const dtSec = dtMs / 1000;
    this.tickCount += 1;

    let anyAgentMovedOrChanged = false;

    for (const id of Object.keys(this.agents) as AgentId[]) {
      const agent = this.agents[id];

      if (agent.speechBubble && now >= agent.speechBubble.expiresAt) {
        agent.speechBubble = null;
        anyAgentMovedOrChanged = true;
      }

      if (agent.path.length > 0) {
        this.advanceAgentMovement(agent, dtSec);
        anyAgentMovedOrChanged = true;
      }
    }

    if (this.advanceAmbientEmployees(dtMs, dtSec)) {
      anyAgentMovedOrChanged = true;
    }

    this.advanceScriptedQueue(dtMs);

    if (anyAgentMovedOrChanged && now - this.lastBroadcastTime >= 50) {
      this.lastBroadcastTime = now;
      this.emitTickPositions();
    }
  }

  private advanceAgentMovement(agent: AgentState, dtSec: number): void {
    const target: WorldCoord | undefined = agent.path[0];
    if (!target) return;

    const walkSpeed = 3.1; // units/sec
    const dx = target.x - agent.position.x;
    const dz = target.z - agent.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist <= 0.06) {
      agent.position = { x: target.x, z: target.z };
      agent.path.shift();
      agent.zone = inferZoneFromWorld(agent.position);

      if (agent.path.length === 0) {
        const pending = this.pendingArrivalState[agent.id];
        if (pending) {
          agent.facingAngle = pending.facingAngle;
          agent.status = pending.status;
          delete this.pendingArrivalState[agent.id];
        } else {
          agent.status = 'idle';
        }
        this.emitSnapshot();
      }
      return;
    }

    const step = Math.min(dist, walkSpeed * dtSec);
    agent.position = {
      x: agent.position.x + (dx / dist) * step,
      z: agent.position.z + (dz / dist) * step,
    };
    agent.zone = inferZoneFromWorld(agent.position);

    const desiredAngle = Math.atan2(dx, dz);
    agent.facingAngle += normalizeAngleDiff(desiredAngle, agent.facingAngle) * Math.min(1, dtSec * 12);
  }

  private advanceAmbientEmployees(dtMs: number, dtSec: number): boolean {
    let changed = false;

    for (const profile of this.ambientProfiles) {
      const emp = profile.employee;

      if (emp.path.length > 0) {
        changed = true;
        const target = emp.path[0];
        const walkSpeed = 2.45;
        const dx = target.x - emp.position.x;
        const dz = target.z - emp.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist <= 0.06) {
          emp.position = { x: target.x, z: target.z };
          emp.path.shift();
          if (emp.path.length === 0) {
            const arrival = this.pendingAmbientArrival[emp.id];
            if (arrival) {
              emp.currentAnchorId = arrival.anchorId;
              emp.facingAngle = arrival.facingAngle;
              emp.status = arrival.status;
              delete this.pendingAmbientArrival[emp.id];
            } else {
              emp.status = 'idle';
            }
            this.ambientCooldownMs[emp.id] = 4500 + Math.random() * 5500;
          }
        } else {
          const step = Math.min(dist, walkSpeed * dtSec);
          emp.position = {
            x: emp.position.x + (dx / dist) * step,
            z: emp.position.z + (dz / dist) * step,
          };
          const desiredAngle = Math.atan2(dx, dz);
          emp.facingAngle += normalizeAngleDiff(desiredAngle, emp.facingAngle) * Math.min(1, dtSec * 10);
        }
        continue;
      }

      this.ambientCooldownMs[emp.id] = (this.ambientCooldownMs[emp.id] ?? 4000) - dtMs;
      if (this.ambientCooldownMs[emp.id] <= 0) {
        const occupied = new Set(
          this.ambientProfiles
            .filter((other) => other.employee.id !== emp.id)
            .map((other) => this.pendingAmbientArrival[other.employee.id]?.anchorId ?? other.employee.currentAnchorId)
        );
        const available = profile.candidateAnchors.filter(
          (aid) => aid !== emp.currentAnchorId && !occupied.has(aid) && Boolean(AMBIENT_ANCHORS[aid])
        );

        if (available.length > 0) {
          const nextAnchorId = available[Math.floor(Math.random() * available.length)];
          const anchor = AMBIENT_ANCHORS[nextAnchorId];
          const path = findGridPath(worldToGrid(emp.position), anchor.grid);
          if (path.length > 0) {
            emp.path = path;
            emp.status = 'walking';
            this.pendingAmbientArrival[emp.id] = {
              anchorId: nextAnchorId,
              facingAngle: anchor.facingAngle,
              status: this.inferAmbientArrivalStatus(nextAnchorId, emp.homeAnchorId),
            };
            changed = true;
            continue;
          }
        }

        this.ambientCooldownMs[emp.id] = 3500 + Math.random() * 4000;
      }
    }

    return changed;
  }

  private inferAmbientArrivalStatus(anchorId: string, homeAnchorId: string): AmbientStatus {
    if (anchorId === homeAnchorId) return 'working';
    if (anchorId === 'ambient_coffee' || anchorId === 'ambient_water' || anchorId === 'ambient_bistro') {
      return 'coffee';
    }
    if (anchorId === 'ambient_lobby_front' || anchorId === 'ambient_lounge') return 'chatting';
    return 'idle';
  }

  private advanceScriptedQueue(dtMs: number): void {
    if (this.stepQueue.length === 0) return;

    const nextStep = this.stepQueue[0];
    if (nextStep.waitForAgents && nextStep.waitForAgents.length > 0) {
      const stillWalking = nextStep.waitForAgents.some(
        (id) => this.agents[id].path.length > 0
      );
      if (stillWalking) return;
    }

    this.stepWaitElapsedMs += dtMs;
    if (this.stepWaitElapsedMs < nextStep.delayAfterPrevMs) return;

    this.stepQueue.shift();
    this.stepWaitElapsedMs = 0;

    const api: StepExecutorApi = {
      moveAgent: (agentId, anchorId, opts) => this.moveAgentToAnchor(agentId, anchorId, opts),
      setAgentState: (agentId, status, goal) => {
        const a = this.agents[agentId];
        a.status = status;
        if (goal) a.currentGoal = goal;
      },
      speak: (agentId, text, opts) => this.setSpeech(agentId, text, opts),
      createTicket: (id, title, description, assigneeId) =>
        this.createTicket(id, title, description, assigneeId),
      updateTicketStatus: (id, status) => this.updateTicketStatus(id, status),
      writeArtifact: (name, authorId, language, content) =>
        this.writeArtifact(name, authorId, language, content),
      addMemory: (agentId, kind, content) => this.addMemory(agentId, kind, content),
      setMissionPhase: (phase) => {
        this.missionPhase = phase;
      },
      logSystem: (message) =>
        this.recordActivity({
          type: 'system',
          actorId: 'system',
          message,
        }),
    };

    nextStep.execute(api, { missionText: this.missionText ?? '' });
    // Keep placeholder brain interface referenced cleanly for future per-role LLM integration
    void this.brain;
    this.emitSnapshot();
  }

  private moveAgentToAnchor(
    agentId: AgentId,
    anchorId: string,
    opts?: { goal?: string; arrivalStatus?: AgentState['status'] }
  ): void {
    const agent = this.agents[agentId];
    const anchor = ANCHORS[anchorId];
    if (!agent || !anchor) return;

    const startGrid = worldToGrid(agent.position);
    const waypoints = findGridPath(startGrid, anchor.grid);

    if (opts?.goal) agent.currentGoal = opts.goal;

    if (waypoints.length === 0 || (startGrid.col === anchor.grid.col && startGrid.row === anchor.grid.row)) {
      agent.position = gridToWorld(anchor.grid);
      agent.path = [];
      agent.facingAngle = anchor.facingAngle;
      agent.zone = anchor.zone;
      agent.status = opts?.arrivalStatus ?? 'idle';
      return;
    }

    agent.path = waypoints;
    agent.status = 'walking';
    this.pendingArrivalState[agentId] = {
      facingAngle: anchor.facingAngle,
      status: opts?.arrivalStatus ?? 'idle',
    };

    this.recordActivity({
      type: 'move',
      actorId: agentId,
      zone: anchor.zone,
      message: `${agent.name} berjalan menuju ${anchor.label}.`,
    });
  }

  private setSpeech(
    agentId: AgentId,
    text: string,
    opts?: { kind?: 'speech' | 'thought'; durationMs?: number; targetId?: AgentId | 'all' }
  ): void {
    const agent = this.agents[agentId];
    if (!agent) return;
    const duration = (opts?.durationMs ?? 3500) / this.speed;
    agent.speechBubble = {
      text,
      kind: opts?.kind ?? 'speech',
      expiresAt: Date.now() + duration,
    };

    this.recordActivity({
      type: 'chat',
      actorId: agentId,
      targetId: opts?.targetId,
      zone: agent.zone,
      message: text,
    });
  }

  private createTicket(
    id: string,
    title: string,
    description: string,
    assigneeId: AgentId
  ): void {
    const now = new Date().toISOString();
    const ticket: KanbanTicket = {
      id,
      title,
      description,
      assigneeId,
      status: 'todo',
      createdAt: now,
      updatedAt: now,
    };
    const existingIdx = this.tickets.findIndex((t) => t.id === id);
    if (existingIdx >= 0) {
      this.tickets[existingIdx] = ticket;
    } else {
      this.tickets.push(ticket);
    }
    this.agents[assigneeId].activeTicketId = id;
    this.store.upsertTicket(ticket);

    this.recordActivity({
      type: 'task',
      actorId: 'nadya',
      targetId: assigneeId,
      zone: 'kanban_wall',
      message: `Tiket ${id} ("${title}") dibuat dan ditugaskan ke ${this.agents[assigneeId].name}.`,
    });
  }

  private updateTicketStatus(id: string, status: TicketStatus): void {
    const ticket = this.tickets.find((t) => t.id === id);
    if (!ticket) return;
    ticket.status = status;
    ticket.updatedAt = new Date().toISOString();
    this.store.upsertTicket(ticket);

    if (status === 'done' && this.agents[ticket.assigneeId].activeTicketId === id) {
      this.agents[ticket.assigneeId].activeTicketId = null;
    }

    this.recordActivity({
      type: 'task',
      actorId: ticket.assigneeId,
      zone: 'kanban_wall',
      message: `Status ${ticket.id} diperbarui menjadi ${status.replace('_', ' ')}.`,
    });
  }

  private writeArtifact(
    name: string,
    authorId: AgentId,
    language: string,
    content: string
  ): void {
    const safeName = path.basename(name);
    const fullPath = path.join(this.outputDir, safeName);
    fs.writeFileSync(fullPath, content, 'utf-8');

    const artifact: ArtifactFile = {
      id: `${authorId}_${safeName}`,
      name: safeName,
      relativePath: `./workspace/project_output/${safeName}`,
      authorId,
      language,
      sizeBytes: Buffer.byteLength(content, 'utf-8'),
      createdAt: new Date().toISOString(),
      preview: content.slice(0, 600),
    };

    const existingIdx = this.artifacts.findIndex((a) => a.id === artifact.id);
    if (existingIdx >= 0) {
      this.artifacts[existingIdx] = artifact;
    } else {
      this.artifacts.unshift(artifact);
    }
    this.store.addArtifact(artifact);

    this.recordActivity({
      type: 'file',
      actorId: authorId,
      zone: this.agents[authorId].zone,
      message: `${this.agents[authorId].name} menghasilkan file ${artifact.relativePath}.`,
    });
  }

  private addMemory(
    agentId: AgentId,
    kind: 'short_term' | 'long_term',
    content: string
  ): void {
    const entry: MemoryEntry = {
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      agentId,
      kind,
      content,
      createdAt: new Date().toISOString(),
    };
    this.store.addMemory(entry);
    const targetList =
      kind === 'short_term'
        ? this.agents[agentId].shortTermMemory
        : this.agents[agentId].longTermMemory;
    targetList.unshift(entry);
    if (targetList.length > 15) targetList.length = 15;
  }

  private recordActivity(
    partial: Omit<ActivityEvent, 'id' | 'timestamp'>
  ): void {
    const event: ActivityEvent = {
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...partial,
    };
    this.activities.push(event);
    if (this.activities.length > 80) {
      this.activities.shift();
    }
    this.store.addActivity(event);
  }

  private emitSnapshot(): void {
    this.onSnapshot(this.getSnapshot());
  }

  private emitTickPositions(): void {
    const compactAgents = {} as Record<
      AgentId,
      Pick<
        AgentState,
        | 'position'
        | 'facingAngle'
        | 'status'
        | 'zone'
        | 'path'
        | 'speechBubble'
        | 'currentGoal'
        | 'activeTicketId'
      >
    >;

    for (const id of Object.keys(this.agents) as AgentId[]) {
      const a = this.agents[id];
      compactAgents[id] = {
        position: a.position,
        facingAngle: a.facingAngle,
        status: a.status,
        zone: a.zone,
        path: a.path,
        speechBubble: a.speechBubble,
        currentGoal: a.currentGoal,
        activeTicketId: a.activeTicketId,
      };
    }

    this.onTickPositions({
      agents: compactAgents,
      ambientEmployees: this.ambientProfiles.map((p) => ({
        id: p.employee.id,
        position: p.employee.position,
        facingAngle: p.employee.facingAngle,
        status: p.employee.status,
        path: p.employee.path,
        currentAnchorId: p.employee.currentAnchorId,
      })),
      tickCount: this.tickCount,
    });
  }
}
