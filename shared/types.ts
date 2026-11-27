export type AgentId = 'rafi' | 'nadya' | 'dimas' | 'arga';

export type AgentRole = 'manager' | 'pm' | 'frontend' | 'backend';

export type AgentStatus =
  | 'idle'
  | 'walking'
  | 'thinking'
  | 'coding'
  | 'discussing'
  | 'coffee';

export type ZoneId =
  | 'manager_office'
  | 'meeting_zone'
  | 'dev_bullpen'
  | 'kanban_wall'
  | 'lounge';

export type BrainMode = 'placeholder_scripted' | 'manual_only';

export type MissionPhase =
  | 'idle'
  | 'planning'
  | 'executing'
  | 'review'
  | 'completed';

export type TicketStatus = 'todo' | 'in_progress' | 'done';

export interface GridCoord {
  col: number;
  row: number;
}

export interface WorldCoord {
  x: number;
  z: number;
}

export interface MemoryEntry {
  id: string;
  agentId: AgentId;
  kind: 'short_term' | 'long_term';
  content: string;
  createdAt: string;
}

export interface SpeechBubbleState {
  text: string;
  kind: 'speech' | 'thought';
  expiresAt: number;
}

export type AmbientStatus = 'working' | 'walking' | 'coffee' | 'chatting' | 'idle';

export interface AmbientEmployee {
  id: string;
  name: string;
  departmentLabel: string;
  shirtColor: string;
  hairColor: string;
  skinTone: string;
  accessory: 'none' | 'glasses' | 'headphones' | 'cap';
  homeAnchorId: string;
  currentAnchorId: string;
  position: WorldCoord;
  path: WorldCoord[];
  facingAngle: number;
  status: AmbientStatus;
}

export interface AgentState {
  id: AgentId;
  name: string;
  role: AgentRole;
  roleTitle: string;
  accentColor: string;
  zone: ZoneId;
  homeAnchor: string;
  position: WorldCoord;
  path: WorldCoord[];
  facingAngle: number;
  status: AgentStatus;
  currentGoal: string;
  activeTicketId: string | null;
  speechBubble: SpeechBubbleState | null;
  systemPrompt: string;
  shortTermMemory: MemoryEntry[];
  longTermMemory: MemoryEntry[];
  tools: string[];
}

export interface KanbanTicket {
  id: string;
  title: string;
  description: string;
  assigneeId: AgentId;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
}

export type ActivityType = 'chat' | 'move' | 'task' | 'file' | 'system' | 'action';

export interface ActivityEvent {
  id: string;
  timestamp: string;
  type: ActivityType;
  actorId: AgentId | 'director' | 'system';
  targetId?: AgentId | 'all';
  zone?: ZoneId;
  message: string;
}

export interface ArtifactFile {
  id: string;
  name: string;
  relativePath: string;
  authorId: AgentId;
  language: string;
  sizeBytes: number;
  createdAt: string;
  preview: string;
}

export interface SimulationSnapshot {
  agents: Record<AgentId, AgentState>;
  ambientEmployees: AmbientEmployee[];
  tickets: KanbanTicket[];
  activities: ActivityEvent[];
  artifacts: ArtifactFile[];
  missionText: string | null;
  missionPhase: MissionPhase;
  paused: boolean;
  speed: 1 | 2;
  brainMode: BrainMode;
  tickCount: number;
}

export type ClientCommand =
  | { type: 'submit_mission'; missionText: string }
  | { type: 'set_paused'; paused: boolean }
  | { type: 'set_speed'; speed: 1 | 2 }
  | { type: 'reset_simulation' }
  | {
      type: 'manual_agent_action';
      agentId: AgentId;
      action: 'walk_to_anchor' | 'code_at_desk' | 'grab_coffee' | 'join_meeting' | 'say';
      anchorId?: string;
      message?: string;
    }
  | {
      type: 'update_agent_prompt';
      agentId: AgentId;
      systemPrompt: string;
    }
  | {
      type: 'add_agent_memory';
      agentId: AgentId;
      content: string;
      kind: 'short_term' | 'long_term';
    };

export type ServerEvent =
  | { type: 'snapshot'; payload: SimulationSnapshot }
  | {
      type: 'tick_positions';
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
      };
    }
  | { type: 'error'; message: string };
