import type { AgentId, AgentState, KanbanTicket, MemoryEntry, MissionPhase } from '../../../shared/types.js';

export interface AgentPerception {
  missionText: string | null;
  missionPhase: MissionPhase;
  tickets: KanbanTicket[];
  nearbyAgents: AgentId[];
}

export type BrainPrimitiveAction =
  | { type: 'walk_to'; anchorId: string }
  | { type: 'set_status'; status: AgentState['status']; goal?: string }
  | { type: 'speak'; text: string; kind?: 'speech' | 'thought'; durationMs?: number }
  | { type: 'idle' };

export interface AgentActionPlan {
  thought: string;
  actions: BrainPrimitiveAction[];
}

/**
 * Modular brain contract per PRD Section 4.2 (Perceive -> Remember -> Plan -> Act).
 * Later, role-specific LLM adapters (Ollama / OpenAI / Gemini) will implement this interface
 * for Rafi, Nadya, Dimas, and Arga without changing the 3D scene or simulation engine.
 */
export interface IAgentBrain {
  readonly modeLabel: string;
  readonly isPlaceholder: boolean;
  decideIdleBehavior(
    agent: AgentState,
    perception: AgentPerception,
    memories: MemoryEntry[]
  ): Promise<AgentActionPlan>;
}

/**
 * Placeholder brain used while per-role LLM reasoning is deferred.
 * Keeps agents lightweight and predictable until real role LLM adapters are plugged in.
 */
export class PlaceholderBrain implements IAgentBrain {
  readonly modeLabel = 'placeholder_scripted';
  readonly isPlaceholder = true;

  async decideIdleBehavior(
    agent: AgentState,
    _perception: AgentPerception,
    _memories: MemoryEntry[]
  ): Promise<AgentActionPlan> {
    return {
      thought: `[Placeholder Brain] ${agent.name} tetap siaga di ${agent.zone}.`,
      actions: [{ type: 'idle' }],
    };
  }
}
