import { Cpu, Pause, Play, RotateCcw, Wifi, WifiOff } from 'lucide-react';
import type { AgentId, AgentState, BrainMode } from '@shared/types';
import type { ConnectionState } from '../../hooks/useSimuOfficeSocket';

interface TopBarProps {
  agents: Record<AgentId, AgentState>;
  selectedAgentId: AgentId | null;
  onSelectAgent: (id: AgentId) => void;
  paused: boolean;
  speed: 1 | 2;
  brainMode: BrainMode;
  connectionState: ConnectionState;
  onTogglePause: () => void;
  onSetSpeed: (speed: 1 | 2) => void;
  onReset: () => void;
}

const AGENT_ORDER: AgentId[] = ['rafi', 'nadya', 'dimas', 'arga'];

const STATUS_SHORT: Record<AgentState['status'], string> = {
  idle: 'Idle',
  walking: 'Jalan',
  thinking: 'Berpikir',
  coding: 'Coding',
  discussing: 'Diskusi',
  coffee: 'Kopi',
};

export function TopBar({
  agents,
  selectedAgentId,
  onSelectAgent,
  paused,
  speed,
  brainMode,
  connectionState,
  onTogglePause,
  onSetSpeed,
  onReset,
}: TopBarProps) {
  const isConnected = connectionState === 'connected';

  return (
    <header
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b shrink-0"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Brand + Brain Status */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm"
            style={{
              backgroundColor: 'var(--accent-primary-soft)',
              color: 'var(--accent-focus)',
              border: '1px solid var(--border-strong)',
            }}
          >
            S3D
          </div>
          <div>
            <h1 className="text-sm font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>
              SimuOffice 3D
            </h1>
            <p className="text-xs leading-tight" style={{ color: 'var(--text-muted)' }}>
              Local Autonomous AI Office
            </p>
          </div>
        </div>

        <div
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          title="Otak LLM per peran ditunda; saat ini berjalan dengan Placeholder Scripted Brain dan kontrol manual."
        >
          <Cpu className="w-3.5 h-3.5" style={{ color: 'var(--status-thinking)' }} />
          <span>
            {brainMode === 'placeholder_scripted'
              ? 'Placeholder Brain (LLM per peran nanti)'
              : 'Manual Mode'}
          </span>
        </div>

        <div
          className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs"
          style={{
            backgroundColor: isConnected ? 'var(--success-soft)' : 'var(--danger-soft)',
            color: isConnected ? 'var(--status-working)' : 'var(--danger)',
          }}
        >
          {isConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          <span>{isConnected ? 'Sinkron' : 'Offline'}</span>
        </div>
      </div>

      {/* Agent Roster Switcher */}
      <nav aria-label="Daftar Agen" className="flex items-center gap-1.5 overflow-x-auto">
        {AGENT_ORDER.map((id) => {
          const agent = agents[id];
          const isSelected = selectedAgentId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectAgent(id)}
              className="ui-interactive flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left shrink-0"
              style={{
                backgroundColor: isSelected ? 'var(--bg-surface-hover)' : 'var(--bg-surface)',
                borderColor: isSelected ? agent.accentColor : 'var(--border-subtle)',
              }}
            >
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: agent.accentColor }}
              />
              <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                {agent.name.split(' ')[0]}
              </span>
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {STATUS_SHORT[agent.status]}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Simulation Controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onTogglePause}
          className="ui-interactive flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium"
          style={{
            backgroundColor: paused ? 'var(--warning-soft)' : 'var(--bg-surface)',
            borderColor: paused ? 'var(--status-thinking)' : 'var(--border-strong)',
            color: paused ? 'var(--status-thinking)' : 'var(--text-primary)',
          }}
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span>{paused ? 'Lanjutkan' : 'Jeda'}</span>
        </button>

        <div
          className="flex items-center rounded-lg border overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {([1, 2] as const).map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => onSetSpeed(val)}
              className="ui-interactive px-2.5 py-1.5 text-xs font-mono-tabular font-medium"
              style={{
                backgroundColor: speed === val ? 'var(--accent-primary)' : 'transparent',
                color: speed === val ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              {val}x
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onReset}
          className="ui-interactive flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          title="Reset simulasi ke kondisi awal"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Reset</span>
        </button>
      </div>
    </header>
  );
}
