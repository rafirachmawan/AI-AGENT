import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  ActivityEvent,
  AgentId,
  ArtifactFile,
  KanbanTicket,
  MemoryEntry,
} from '../../../shared/types.js';

export class SqliteStore {
  private db: DatabaseSync;

  constructor(dbFilePath: string) {
    fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
    this.db = new DatabaseSync(dbFilePath);
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agent_prompts (
        agent_id TEXT PRIMARY KEY,
        system_prompt TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        agent_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tickets (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        assignee_id TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        timestamp TEXT NOT NULL,
        type TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        target_id TEXT,
        zone TEXT,
        message TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS artifacts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        relative_path TEXT NOT NULL,
        author_id TEXT NOT NULL,
        language TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        preview TEXT NOT NULL
      );
    `);
  }

  getSavedPrompts(): Partial<Record<AgentId, string>> {
    const rows = this.db
      .prepare('SELECT agent_id, system_prompt FROM agent_prompts')
      .all() as Array<{ agent_id: AgentId; system_prompt: string }>;
    const result: Partial<Record<AgentId, string>> = {};
    for (const row of rows) {
      result[row.agent_id] = row.system_prompt;
    }
    return result;
  }

  savePrompt(agentId: AgentId, systemPrompt: string): void {
    this.db
      .prepare(
        `INSERT INTO agent_prompts (agent_id, system_prompt, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(agent_id) DO UPDATE SET
           system_prompt = excluded.system_prompt,
           updated_at = excluded.updated_at`
      )
      .run(agentId, systemPrompt, new Date().toISOString());
  }

  addMemory(entry: MemoryEntry): void {
    this.db
      .prepare(
        `INSERT INTO memories (id, agent_id, kind, content, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(entry.id, entry.agentId, entry.kind, entry.content, entry.createdAt);
  }

  getMemories(agentId: AgentId, kind: 'short_term' | 'long_term', limit = 15): MemoryEntry[] {
    const rows = this.db
      .prepare(
        `SELECT id, agent_id, kind, content, created_at
         FROM memories
         WHERE agent_id = ? AND kind = ?
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .all(agentId, kind, limit) as Array<{
      id: string;
      agent_id: AgentId;
      kind: 'short_term' | 'long_term';
      content: string;
      created_at: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      agentId: r.agent_id,
      kind: r.kind,
      content: r.content,
      createdAt: r.created_at,
    }));
  }

  upsertTicket(ticket: KanbanTicket): void {
    this.db
      .prepare(
        `INSERT INTO tickets (id, title, description, assignee_id, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           description = excluded.description,
           assignee_id = excluded.assignee_id,
           status = excluded.status,
           updated_at = excluded.updated_at`
      )
      .run(
        ticket.id,
        ticket.title,
        ticket.description,
        ticket.assigneeId,
        ticket.status,
        ticket.createdAt,
        ticket.updatedAt
      );
  }

  getTickets(): KanbanTicket[] {
    const rows = this.db
      .prepare(
        `SELECT id, title, description, assignee_id, status, created_at, updated_at
         FROM tickets
         ORDER BY created_at ASC`
      )
      .all() as Array<{
      id: string;
      title: string;
      description: string;
      assignee_id: AgentId;
      status: KanbanTicket['status'];
      created_at: string;
      updated_at: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      assigneeId: r.assignee_id,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  addActivity(event: ActivityEvent): void {
    this.db
      .prepare(
        `INSERT INTO activities (id, timestamp, type, actor_id, target_id, zone, message)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        event.id,
        event.timestamp,
        event.type,
        event.actorId,
        event.targetId ?? null,
        event.zone ?? null,
        event.message
      );
  }

  getRecentActivities(limit = 60): ActivityEvent[] {
    const rows = this.db
      .prepare(
        `SELECT id, timestamp, type, actor_id, target_id, zone, message
         FROM activities
         ORDER BY timestamp DESC
         LIMIT ?`
      )
      .all(limit) as Array<{
      id: string;
      timestamp: string;
      type: ActivityEvent['type'];
      actor_id: ActivityEvent['actorId'];
      target_id: ActivityEvent['targetId'] | null;
      zone: ActivityEvent['zone'] | null;
      message: string;
    }>;

    return rows
      .reverse()
      .map((r) => ({
        id: r.id,
        timestamp: r.timestamp,
        type: r.type,
        actorId: r.actor_id,
        targetId: r.target_id ?? undefined,
        zone: r.zone ?? undefined,
        message: r.message,
      }));
  }

  addArtifact(artifact: ArtifactFile): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO artifacts (id, name, relative_path, author_id, language, size_bytes, created_at, preview)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        artifact.id,
        artifact.name,
        artifact.relativePath,
        artifact.authorId,
        artifact.language,
        artifact.sizeBytes,
        artifact.createdAt,
        artifact.preview
      );
  }

  getArtifacts(): ArtifactFile[] {
    const rows = this.db
      .prepare(
        `SELECT id, name, relative_path, author_id, language, size_bytes, created_at, preview
         FROM artifacts
         ORDER BY created_at DESC`
      )
      .all() as Array<{
      id: string;
      name: string;
      relative_path: string;
      author_id: AgentId;
      language: string;
      size_bytes: number;
      created_at: string;
      preview: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      relativePath: r.relative_path,
      authorId: r.author_id,
      language: r.language,
      sizeBytes: r.size_bytes,
      createdAt: r.created_at,
      preview: r.preview,
    }));
  }

  clearWorkspaceRunData(): void {
    this.db.exec(`
      DELETE FROM memories WHERE kind = 'short_term';
      DELETE FROM tickets;
      DELETE FROM activities;
      DELETE FROM artifacts;
    `);
  }

  close(): void {
    this.db.close();
  }
}
