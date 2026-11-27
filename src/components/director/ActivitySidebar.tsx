import { useState } from 'react';
import {
  CheckSquare,
  FileCode2,
  Footprints,
  MessageSquare,
  Terminal,
  X,
} from 'lucide-react';
import type {
  ActivityEvent,
  AgentId,
  AgentState,
  ArtifactFile,
  KanbanTicket,
} from '@shared/types';

interface ActivitySidebarProps {
  activities: ActivityEvent[];
  tickets: KanbanTicket[];
  artifacts: ArtifactFile[];
  agents: Record<AgentId, AgentState>;
  onSelectArtifact: (artifactId: string) => void;
}

type SidebarTab = 'feed' | 'kanban' | 'files';

function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getActorDisplay(
  actorId: ActivityEvent['actorId'],
  agents: Record<AgentId, AgentState>
): { label: string; color: string } {
  if (actorId === 'director') return { label: 'Director', color: 'var(--accent-focus)' };
  if (actorId === 'system') return { label: 'Sistem', color: 'var(--text-muted)' };
  const agent = agents[actorId];
  return {
    label: agent ? agent.name.split(' ')[0] : actorId,
    color: agent ? agent.accentColor : 'var(--text-primary)',
  };
}

function ActivityIcon({ type }: { type: ActivityEvent['type'] }) {
  switch (type) {
    case 'chat':
      return <MessageSquare className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--status-discussing)' }} />;
    case 'move':
      return <Footprints className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--status-walking)' }} />;
    case 'task':
      return <CheckSquare className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--status-thinking)' }} />;
    case 'file':
      return <FileCode2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--status-working)' }} />;
    default:
      return <Terminal className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />;
  }
}

export function ActivitySidebar({
  activities,
  tickets,
  artifacts,
  agents,
  onSelectArtifact,
}: ActivitySidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('feed');

  const reversedActivities = [...activities].reverse();

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Tab Strip */}
      <div
        className="flex border-b px-2 pt-2 gap-1 shrink-0"
        style={{ borderColor: 'var(--border-subtle)' }}
        role="tablist"
      >
        {(
          [
            { id: 'feed', label: 'Aktivitas', count: activities.length },
            { id: 'kanban', label: 'Kanban', count: tickets.length },
            { id: 'files', label: 'Output File', count: artifacts.length },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className="ui-interactive flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2"
              style={{
                borderBottomColor: isActive ? 'var(--accent-primary)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
              }}
            >
              <span>{tab.label}</span>
              <span
                className="font-mono-tabular px-1.5 py-0.5 rounded text-[11px]"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  color: 'var(--text-secondary)',
                }}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-3">
        {activeTab === 'feed' && (
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {reversedActivities.length === 0 ? (
              <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
                Belum ada aktivitas tercatat. Kirim misi dari Command Bar untuk memulai.
              </p>
            ) : (
              reversedActivities.map((item) => {
                const actor = getActorDisplay(item.actorId, agents);
                return (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-start gap-2.5 text-xs"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="mt-0.5">
                      <ActivityIcon type={item.type} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-semibold" style={{ color: actor.color }}>
                          {actor.label}
                        </span>
                        <span
                          className="font-mono-tabular text-[11px] shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {formatTime(item.timestamp)}
                        </span>
                      </div>
                      <p className="leading-relaxed break-words" style={{ color: 'var(--text-secondary)' }}>
                        {item.message}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'kanban' && (
          <div className="space-y-4">
            {tickets.length === 0 ? (
              <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
                Belum ada tiket Kanban. Nadya akan membuat tiket saat misi berjalan.
              </p>
            ) : (
              (['todo', 'in_progress', 'done'] as const).map((status) => {
                const list = tickets.filter((t) => t.status === status);
                const statusTitle =
                  status === 'todo'
                    ? 'To Do'
                    : status === 'in_progress'
                    ? 'In Progress'
                    : 'Done';
                return (
                  <div key={status}>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {statusTitle}
                      </h3>
                      <span
                        className="font-mono-tabular text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {list.length}
                      </span>
                    </div>
                    {list.length === 0 ? (
                      <div
                        className="px-3 py-2 rounded-lg border text-xs"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        Kosong
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {list.map((ticket) => {
                          const assignee = agents[ticket.assigneeId];
                          return (
                            <div
                              key={ticket.id}
                              className="p-2.5 rounded-lg border"
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                              }}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span
                                  className="font-mono-tabular text-[11px] font-semibold"
                                  style={{ color: 'var(--accent-focus)' }}
                                >
                                  {ticket.id}
                                </span>
                                <span
                                  className="text-[11px] font-medium"
                                  style={{ color: assignee.accentColor }}
                                >
                                  {assignee.name.split(' ')[0]}
                                </span>
                              </div>
                              <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                                {ticket.title}
                              </p>
                              <p className="text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                                {ticket.description}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'files' && (
          <div className="space-y-2">
            {artifacts.length === 0 ? (
              <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
                Belum ada file output di ./workspace/project_output/.
              </p>
            ) : (
              artifacts.map((file) => {
                const author = agents[file.authorId];
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => onSelectArtifact(file.id)}
                    className="ui-interactive w-full text-left p-2.5 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono-tabular text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                        {file.name}
                      </span>
                      <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                        {file.sizeBytes} B
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span style={{ color: author.accentColor }}>{author.name.split(' ')[0]}</span>
                      <span style={{ color: 'var(--accent-focus)' }}>Lihat kode</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ArtifactModal({
  artifact,
  content,
  onClose,
}: {
  artifact: ArtifactFile;
  content: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 11, 16, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label={`Preview file ${artifact.name}`}
    >
      <div
        className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <div
          className="flex items-center justify-between px-4 py-3 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="font-mono-tabular text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {artifact.name}
            </h2>
            <p className="font-mono-tabular text-xs" style={{ color: 'var(--text-muted)' }}>
              {artifact.relativePath}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ui-interactive p-1.5 rounded-lg border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Tutup pratinjau file"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <pre
          className="flex-1 overflow-auto studio-scroll p-4 text-xs leading-relaxed font-mono-tabular m-0"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
          }}
        >
          <code>{content}</code>
        </pre>
      </div>
    </div>
  );
}
