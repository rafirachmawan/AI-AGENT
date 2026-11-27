import { useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { AgentId, ArtifactFile } from '@shared/types';
import { ActivitySidebar, ArtifactModal } from './components/director/ActivitySidebar';
import { AgentInspectorDrawer } from './components/director/AgentInspectorDrawer';
import { CommandBar } from './components/director/CommandBar';
import { TopBar } from './components/director/TopBar';
import { OfficeScene } from './components/office3d/OfficeScene';
import { useSimuOfficeSocket } from './hooks/useSimuOfficeSocket';

export function App() {
  const {
    snapshot,
    connectionState,
    lastError,
    sendCommand,
    fetchArtifactContent,
    retryConnect,
  } = useSimuOfficeSocket();

  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(null);
  const [followAgent, setFollowAgent] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [previewArtifact, setPreviewArtifact] = useState<{
    artifact: ArtifactFile;
    content: string;
  } | null>(null);

  const handleSelectArtifact = async (artifactId: string) => {
    const loaded = await fetchArtifactContent(artifactId);
    if (loaded) {
      setPreviewArtifact(loaded);
    }
  };

  // Loading & Offline fallback state before initial snapshot arrives
  if (!snapshot) {
    return (
      <div
        className="min-h-dvh flex flex-col items-center justify-center p-6 text-center"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
      >
        <div
          className="max-w-md w-full p-6 rounded-xl border space-y-4"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <h1 className="text-base font-semibold">SimuOffice 3D: Menghubungkan Server</h1>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {connectionState === 'error' || connectionState === 'disconnected'
              ? 'Belum dapat terhubung ke Brain Server lokal (port 3001). Pastikan menjalankan npm run dev.'
              : 'Memuat state kantor 3D, papan Kanban, dan profil 4 agen dari SQLite...'}
          </p>
          {lastError && (
            <div
              className="flex items-center gap-2 p-2.5 rounded-lg text-xs text-left"
              style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)' }}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{lastError}</span>
            </div>
          )}
          <button
            type="button"
            onClick={retryConnect}
            className="ui-interactive inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-primary)',
            }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Coba Hubungkan Ulang</span>
          </button>
        </div>
      </div>
    );
  }

  const selectedAgent = selectedAgentId ? snapshot.agents[selectedAgentId] : null;

  return (
    <div
      className="min-h-dvh lg:h-dvh flex flex-col lg:overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <TopBar
        agents={snapshot.agents}
        selectedAgentId={selectedAgentId}
        onSelectAgent={(id) => {
          setSelectedAgentId(id);
        }}
        paused={snapshot.paused}
        speed={snapshot.speed}
        brainMode={snapshot.brainMode}
        connectionState={connectionState}
        onTogglePause={() => sendCommand({ type: 'set_paused', paused: !snapshot.paused })}
        onSetSpeed={(speed) => sendCommand({ type: 'set_speed', speed })}
        onReset={() => {
          setSelectedAgentId(null);
          setFollowAgent(false);
          sendCommand({ type: 'reset_simulation' });
        }}
      />

      {lastError && (
        <div
          className="px-4 py-1.5 text-xs flex items-center gap-2 border-b shrink-0"
          style={{
            backgroundColor: 'var(--danger-soft)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--danger)',
          }}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{lastError}</span>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Left/Center: 3D Office Canvas + Command Bar */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          <div className="h-[52dvh] min-h-[360px] lg:h-auto lg:flex-1 lg:min-h-0 relative">
            <OfficeScene
              agents={snapshot.agents}
              ambientEmployees={snapshot.ambientEmployees ?? []}
              tickets={snapshot.tickets}
              selectedAgentId={selectedAgentId}
              followAgent={followAgent}
              onSelectAgent={(id) => {
                setSelectedAgentId(id);
                if (!id) setFollowAgent(false);
              }}
              onToggleFollow={() => setFollowAgent((f) => !f)}
              resetSignal={resetSignal}
              onResetCamera={() => {
                setFollowAgent(false);
                setResetSignal((n) => n + 1);
              }}
            />
          </div>

          <CommandBar
            missionText={snapshot.missionText}
            missionPhase={snapshot.missionPhase}
            disabled={connectionState !== 'connected'}
            onSubmitMission={(missionText) =>
              sendCommand({ type: 'submit_mission', missionText })
            }
          />
        </div>

        {/* Right Panel: Agent Inspector when selected, else Activity/Kanban/Output Feed */}
        <aside
          aria-label={selectedAgent ? 'Inspector Agen' : 'Log Aktivitas & Kanban'}
          className="w-full lg:w-[370px] h-[340px] lg:h-auto shrink-0 border-t lg:border-t-0 lg:border-l min-h-0 flex flex-col"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {selectedAgent ? (
            <AgentInspectorDrawer
              agent={selectedAgent}
              artifacts={snapshot.artifacts}
              onClose={() => {
                setSelectedAgentId(null);
                setFollowAgent(false);
              }}
              onSavePrompt={(agentId, systemPrompt) =>
                sendCommand({ type: 'update_agent_prompt', agentId, systemPrompt })
              }
              onManualAction={(agentId, action, payload) =>
                sendCommand({
                  type: 'manual_agent_action',
                  agentId,
                  action,
                  anchorId: payload?.anchorId,
                  message: payload?.message,
                })
              }
              onSelectArtifact={handleSelectArtifact}
            />
          ) : (
            <ActivitySidebar
              activities={snapshot.activities}
              tickets={snapshot.tickets}
              artifacts={snapshot.artifacts}
              agents={snapshot.agents}
              onSelectArtifact={handleSelectArtifact}
            />
          )}
        </aside>
      </div>

      {previewArtifact && (
        <ArtifactModal
          artifact={previewArtifact.artifact}
          content={previewArtifact.content}
          onClose={() => setPreviewArtifact(null)}
        />
      )}
    </div>
  );
}

export default App;
