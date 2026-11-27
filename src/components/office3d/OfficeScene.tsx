import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Crosshair, RotateCcw, Tag, Users } from 'lucide-react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { AgentId, AgentState, AmbientEmployee, KanbanTicket } from '@shared/types';
import { AgentAvatar } from './AgentAvatar';
import { AmbientAvatar } from './AmbientAvatar';
import { KanbanWall3D } from './KanbanWall3D';
import { OfficeArchitecture } from './OfficeArchitecture';
import { OfficeFurniture } from './OfficeFurniture';

interface OfficeSceneProps {
  agents: Record<AgentId, AgentState>;
  ambientEmployees: AmbientEmployee[];
  tickets: KanbanTicket[];
  selectedAgentId: AgentId | null;
  followAgent: boolean;
  onSelectAgent: (id: AgentId | null) => void;
  onToggleFollow: () => void;
  resetSignal: number;
  onResetCamera: () => void;
}

const DEFAULT_CAMERA_POS: [number, number, number] = [22, 20.5, 22.5];
const DEFAULT_TARGET: [number, number, number] = [0.4, 0.3, 0.2];

function CameraRig({
  agents,
  selectedAgentId,
  followAgent,
  resetSignal,
}: {
  agents: Record<AgentId, AgentState>;
  selectedAgentId: AgentId | null;
  followAgent: boolean;
  resetSignal: number;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const prevResetRef = useRef(resetSignal);

  useEffect(() => {
    if (resetSignal !== prevResetRef.current) {
      prevResetRef.current = resetSignal;
      camera.position.set(...DEFAULT_CAMERA_POS);
      if (controlsRef.current) {
        controlsRef.current.target.set(...DEFAULT_TARGET);
        controlsRef.current.update();
      }
    }
  }, [resetSignal, camera]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (followAgent && selectedAgentId) {
      const targetAgent = agents[selectedAgentId];
      if (targetAgent) {
        const alpha = Math.min(1, delta * 5);
        controls.target.x += (targetAgent.position.x - controls.target.x) * alpha;
        controls.target.y += (0.9 - controls.target.y) * alpha;
        controls.target.z += (targetAgent.position.z - controls.target.z) * alpha;
      }
    }
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={DEFAULT_TARGET}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={0.32}
      maxPolarAngle={Math.PI / 2.3}
      minDistance={8}
      maxDistance={38}
    />
  );
}

function PathTrail({ agent }: { agent: AgentState }) {
  if (agent.path.length === 0) return null;
  return (
    <group>
      {agent.path.map((pt, idx) => (
        <mesh key={idx} position={[pt.x, 0.04, pt.z]}>
          <sphereGeometry args={[idx === agent.path.length - 1 ? 0.12 : 0.06, 10, 10]} />
          <meshBasicMaterial
            color={agent.accentColor}
            transparent
            opacity={idx === agent.path.length - 1 ? 0.85 : 0.45}
          />
        </mesh>
      ))}
    </group>
  );
}

export function OfficeScene({
  agents,
  ambientEmployees,
  tickets,
  selectedAgentId,
  followAgent,
  onSelectAgent,
  onToggleFollow,
  resetSignal,
  onResetCamera,
}: OfficeSceneProps) {
  const htmlPortalRef = useRef<HTMLDivElement>(null);
  const [showAmbient, setShowAmbient] = useState(true);
  const [showZoneLabels, setShowZoneLabels] = useState(true);

  const agentList = Object.values(agents);
  const selectedAgent = selectedAgentId ? agents[selectedAgentId] : null;

  return (
    <div
      ref={htmlPortalRef}
      className="absolute inset-0 w-full h-full select-none overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: DEFAULT_CAMERA_POS, fov: 34, near: 0.5, far: 120 }}
        onPointerMissed={() => onSelectAgent(null)}
      >
        <color attach="background" args={['#0f141c']} />
        <fog attach="fog" args={['#0f141c', 36, 75]} />

        {/* Architectural Studio Lighting */}
        <ambientLight intensity={0.55} />
        <hemisphereLight args={['#f8fafc', '#334155', 0.45]} />
        <directionalLight
          position={[14, 22, 12]}
          intensity={1.35}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={18}
          shadow-camera-bottom={-18}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-12, 10, -10]} intensity={0.35} color="#bae6fd" />

        <OfficeArchitecture htmlPortal={htmlPortalRef} showZoneLabels={showZoneLabels} />
        <OfficeFurniture agents={agents} ambientEmployees={ambientEmployees} />
        <KanbanWall3D tickets={tickets} htmlPortal={htmlPortalRef} />

        {agentList.map((agent) => (
          <group key={agent.id}>
            <AgentAvatar
              agent={agent}
              isSelected={agent.id === selectedAgentId}
              onSelect={(id) => onSelectAgent(id)}
              htmlPortal={htmlPortalRef}
            />
            {agent.id === selectedAgentId && <PathTrail agent={agent} />}
          </group>
        ))}

        {showAmbient &&
          ambientEmployees.map((emp) => (
            <AmbientAvatar key={emp.id} employee={emp} htmlPortal={htmlPortalRef} />
          ))}

        <CameraRig
          agents={agents}
          selectedAgentId={selectedAgentId}
          followAgent={followAgent}
          resetSignal={resetSignal}
        />
      </Canvas>

      {/* Top-right 3D Camera & Ambient Controls */}
      <div className="absolute top-3 right-3 flex flex-wrap items-center justify-end gap-2 z-10">
        <button
          type="button"
          onClick={() => setShowAmbient((v) => !v)}
          className="ui-interactive flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border"
          style={{
            backgroundColor: showAmbient ? 'var(--bg-surface-hover)' : 'var(--bg-panel)',
            borderColor: showAmbient ? 'var(--border-strong)' : 'var(--border-subtle)',
            color: showAmbient ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
          title="Tampilkan atau sembunyikan karyawan ambient (non-task)"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Staf Kantor ({ambientEmployees.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setShowZoneLabels((v) => !v)}
          className="ui-interactive flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border"
          style={{
            backgroundColor: showZoneLabels ? 'var(--bg-surface-hover)' : 'var(--bg-panel)',
            borderColor: showZoneLabels ? 'var(--border-strong)' : 'var(--border-subtle)',
            color: showZoneLabels ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
          title="Tampilkan atau sembunyikan label zona ruangan"
        >
          <Tag className="w-3.5 h-3.5" />
          <span>Label Zona</span>
        </button>

        {selectedAgent && (
          <button
            type="button"
            onClick={onToggleFollow}
            className="ui-interactive flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border"
            style={{
              backgroundColor: followAgent ? 'var(--accent-primary)' : 'var(--bg-panel)',
              borderColor: followAgent ? 'var(--accent-primary)' : 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{followAgent ? `Mengikuti ${selectedAgent.name.split(' ')[0]}` : `Follow ${selectedAgent.name.split(' ')[0]}`}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onResetCamera}
          className="ui-interactive flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-secondary)',
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Kamera</span>
        </button>
      </div>

      {/* Bottom-left Quick Hint */}
      <div
        className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1.5 rounded-lg border text-xs"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
          opacity: 0.92,
        }}
      >
        Drag: Putar, Scroll: Zoom, Klik kanan: Geser, Klik karakter: Inspeksi
      </div>
    </div>
  );
}
