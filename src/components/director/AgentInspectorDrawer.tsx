import { useEffect, useState, type FormEvent } from 'react';
import {
  Coffee,
  Code2,
  FileCode2,
  MapPin,
  MessageSquare,
  Save,
  Users,
  X,
} from 'lucide-react';
import type { AgentId, AgentState, ArtifactFile } from '@shared/types';

interface AgentInspectorDrawerProps {
  agent: AgentState;
  artifacts: ArtifactFile[];
  onClose: () => void;
  onSavePrompt: (agentId: AgentId, prompt: string) => void;
  onManualAction: (
    agentId: AgentId,
    action: 'walk_to_anchor' | 'code_at_desk' | 'grab_coffee' | 'join_meeting' | 'say',
    payload?: { anchorId?: string; message?: string }
  ) => void;
  onSelectArtifact: (artifactId: string) => void;
}

const ZONE_LABELS: Record<AgentState['zone'], string> = {
  manager_office: 'Manager Office',
  meeting_zone: 'Meeting Zone',
  dev_bullpen: 'Dev Bullpen',
  kanban_wall: 'Papan Kanban',
  lounge: 'Lounge / Pantry',
};

const STATUS_LABELS: Record<AgentState['status'], { label: string; color: string }> = {
  idle: { label: 'Idle', color: 'var(--status-idle)' },
  walking: { label: 'Walking', color: 'var(--status-walking)' },
  thinking: { label: 'Thinking', color: 'var(--status-thinking)' },
  coding: { label: 'Coding', color: 'var(--status-working)' },
  discussing: { label: 'Discussing', color: 'var(--status-discussing)' },
  coffee: { label: 'Minum Kopi', color: 'var(--status-coffee)' },
};

export function AgentInspectorDrawer({
  agent,
  artifacts,
  onClose,
  onSavePrompt,
  onManualAction,
  onSelectArtifact,
}: AgentInspectorDrawerProps) {
  const [draftPrompt, setDraftPrompt] = useState(agent.systemPrompt);
  const [savedNotice, setSavedNotice] = useState(false);
  const [speechText, setSpeechText] = useState('');

  useEffect(() => {
    setDraftPrompt(agent.systemPrompt);
    setSavedNotice(false);
  }, [agent.id, agent.systemPrompt]);

  const agentArtifacts = artifacts.filter((a) => a.authorId === agent.id);
  const statusMeta = STATUS_LABELS[agent.status];

  const handleSavePrompt = () => {
    if (!draftPrompt.trim()) return;
    onSavePrompt(agent.id, draftPrompt);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleSpeakSubmit = (e: FormEvent) => {
    e.preventDefault();
    const msg = speechText.trim();
    if (!msg) return;
    onManualAction(agent.id, 'say', { message: msg });
    setSpeechText('');
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div
        className="flex items-start justify-between gap-3 px-4 py-3 border-b shrink-0"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-sm shrink-0"
              style={{ backgroundColor: agent.accentColor }}
            />
            <h2 className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
              {agent.name}
            </h2>
          </div>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {agent.roleTitle}
          </p>
          <div className="flex items-center gap-2 mt-2 text-xs">
            <span
              className="px-2 py-0.5 rounded font-medium"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: statusMeta.color,
                border: '1px solid var(--border-subtle)',
              }}
            >
              {statusMeta.label}
            </span>
            <span className="flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <MapPin className="w-3.5 h-3.5" />
              {ZONE_LABELS[agent.zone]}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="ui-interactive p-1.5 rounded-lg border shrink-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          aria-label="Tutup inspector agen"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
        {/* Goal & Active Ticket */}
        <div className="p-4 space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Target & Tiket Aktif
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {agent.currentGoal}
          </p>
          <div className="text-xs font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
            Tiket aktif: {agent.activeTicketId ?? 'Belum ada tiket'}
          </div>
        </div>

        {/* Manual Test Controls (while LLM brain is deferred) */}
        <div className="p-4 space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h3 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Kontrol Uji Fisik 3D
            </h3>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Uji pathfinding & animasi agen secara manual sebelum otak LLM dipasang.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onManualAction(agent.id, 'code_at_desk')}
              className="ui-interactive flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Code2 className="w-3.5 h-3.5" style={{ color: 'var(--status-working)' }} />
              <span>Coding di Meja</span>
            </button>
            <button
              type="button"
              onClick={() => onManualAction(agent.id, 'grab_coffee')}
              className="ui-interactive flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Coffee className="w-3.5 h-3.5" style={{ color: 'var(--status-coffee)' }} />
              <span>Ambil Kopi</span>
            </button>
            <button
              type="button"
              onClick={() => onManualAction(agent.id, 'join_meeting')}
              className="ui-interactive flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Users className="w-3.5 h-3.5" style={{ color: 'var(--status-discussing)' }} />
              <span>Ruang Rapat</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onManualAction(agent.id, 'walk_to_anchor', { anchorId: 'kanban_front' })
              }
              className="ui-interactive flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--status-walking)' }} />
              <span>Cek Kanban</span>
            </button>
          </div>

          <form onSubmit={handleSpeakSubmit} className="flex gap-1.5 pt-1">
            <input
              type="text"
              value={speechText}
              onChange={(e) => setSpeechText(e.target.value)}
              placeholder="Tampilkan speech bubble..."
              className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              type="submit"
              disabled={!speechText.trim()}
              className="ui-interactive h-8 px-2.5 rounded-lg border text-xs flex items-center gap-1 disabled:opacity-45"
              style={{
                backgroundColor: 'var(--bg-surface-hover)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Ucapkan</span>
            </button>
          </form>
        </div>

        {/* Tools */}
        <div className="p-4 space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Tools Khusus (Siap untuk Otak LLM)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {agent.tools.map((tool) => (
              <code
                key={tool}
                className="px-2 py-0.5 rounded text-[11px] border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {tool}
              </code>
            ))}
          </div>
        </div>

        {/* Editable System Prompt */}
        <div className="p-4 space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              System Prompt (SQLite)
            </h3>
            {savedNotice && (
              <span className="text-[11px]" style={{ color: 'var(--status-working)' }}>
                Tersimpan
              </span>
            )}
          </div>
          <textarea
            value={draftPrompt}
            onChange={(e) => setDraftPrompt(e.target.value)}
            rows={4}
            className="w-full p-2.5 rounded-lg border text-xs leading-relaxed resize-y"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          />
          <button
            type="button"
            onClick={handleSavePrompt}
            className="ui-interactive flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-primary)',
            }}
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan Prompt</span>
          </button>
        </div>

        {/* Memory */}
        <div className="p-4 space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Memori Agen (Short & Long Term)
          </h3>
          {agent.shortTermMemory.length === 0 && agent.longTermMemory.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Belum ada catatan memori untuk {agent.name.split(' ')[0]}.
            </p>
          ) : (
            <div className="space-y-1.5">
              {[...agent.shortTermMemory, ...agent.longTermMemory].slice(0, 8).map((mem) => (
                <div
                  key={mem.id}
                  className="p-2 rounded-lg border text-xs"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="text-[11px] font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>
                    {mem.kind === 'long_term' ? 'Long-Term (SQLite)' : 'Short-Term'}
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }}>{mem.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Agent Artifacts */}
        <div className="p-4 space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
            Artefak Dihasilkan
          </h3>
          {agentArtifacts.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Belum ada file kode yang dihasilkan agen ini.
            </p>
          ) : (
            <div className="space-y-1.5">
              {agentArtifacts.map((file) => (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => onSelectArtifact(file.id)}
                  className="ui-interactive w-full flex items-center justify-between p-2 rounded-lg border text-xs"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="flex items-center gap-1.5 font-mono-tabular">
                    <FileCode2 className="w-3.5 h-3.5" style={{ color: 'var(--status-working)' }} />
                    {file.name}
                  </span>
                  <span style={{ color: 'var(--accent-focus)' }}>Buka</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
