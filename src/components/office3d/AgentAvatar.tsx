import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type * as THREE from 'three';
import type { AgentState } from '@shared/types';

interface AgentAvatarProps {
  agent: AgentState;
  isSelected: boolean;
  onSelect: (agentId: AgentState['id']) => void;
  htmlPortal: RefObject<HTMLElement | null>;
}

const STATUS_BADGE_COLORS: Record<AgentState['status'], string> = {
  idle: '#64748b',
  walking: '#38bdf8',
  thinking: '#f59e0b',
  coding: '#10b981',
  discussing: '#fb7185',
  coffee: '#a87b51',
};

const STATUS_LABELS: Record<AgentState['status'], string> = {
  idle: 'Idle',
  walking: 'Walking',
  thinking: 'Thinking',
  coding: 'Coding',
  discussing: 'Discussing',
  coffee: 'Coffee',
};

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function AgentAvatar({ agent, isSelected, onSelect, htmlPortal }: AgentAvatarProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const alpha = Math.min(1, delta * 14);
    root.position.x += (agent.position.x - root.position.x) * alpha;
    root.position.z += (agent.position.z - root.position.z) * alpha;
    root.rotation.y = lerpAngle(root.rotation.y, agent.facingAngle, alpha);

    const t = clock.elapsedTime;
    const isWalking = agent.status === 'walking';
    const isCoding = agent.status === 'coding';
    const isDiscussing = agent.status === 'discussing';
    const isThinking = agent.status === 'thinking';

    if (bodyRef.current) {
      if (isWalking) {
        bodyRef.current.position.y = Math.abs(Math.sin(t * 9)) * 0.05;
      } else if (isCoding) {
        bodyRef.current.position.y = -0.14;
      } else if (isThinking) {
        bodyRef.current.position.y = Math.sin(t * 2.5) * 0.025;
      } else {
        bodyRef.current.position.y = 0;
      }
    }

    if (leftLegRef.current && rightLegRef.current) {
      if (isWalking) {
        const swing = Math.sin(t * 9) * 0.55;
        leftLegRef.current.rotation.x = swing;
        rightLegRef.current.rotation.x = -swing;
      } else if (isCoding) {
        leftLegRef.current.rotation.x = -0.7;
        rightLegRef.current.rotation.x = -0.7;
      } else {
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
      }
    }

    if (leftArmRef.current && rightArmRef.current) {
      if (isWalking) {
        const swing = Math.sin(t * 9) * 0.45;
        leftArmRef.current.rotation.x = -swing;
        rightArmRef.current.rotation.x = swing;
      } else if (isCoding) {
        leftArmRef.current.rotation.x = -0.95 + Math.sin(t * 18) * 0.16;
        rightArmRef.current.rotation.x = -0.95 + Math.cos(t * 18) * 0.16;
      } else if (isDiscussing) {
        leftArmRef.current.rotation.x = -0.45 + Math.sin(t * 5) * 0.22;
        rightArmRef.current.rotation.x = -0.25 + Math.cos(t * 4) * 0.18;
      } else if (agent.status === 'coffee') {
        leftArmRef.current.rotation.x = 0;
        rightArmRef.current.rotation.x = -0.8;
      } else {
        leftArmRef.current.rotation.x = 0;
        rightArmRef.current.rotation.x = 0;
      }
    }

    if (headRef.current) {
      if (isDiscussing) {
        headRef.current.rotation.x = Math.sin(t * 4) * 0.08;
        headRef.current.rotation.y = Math.sin(t * 2.2) * 0.12;
      } else if (isThinking) {
        headRef.current.rotation.z = 0.08;
        headRef.current.rotation.x = -0.06;
      } else {
        headRef.current.rotation.set(0, 0, 0);
      }
    }
  });

  const statusColor = STATUS_BADGE_COLORS[agent.status];

  return (
    <group
      ref={rootRef}
      position={[agent.position.x, 0, agent.position.z]}
      rotation={[0, agent.facingAngle, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(agent.id);
      }}
    >
      {/* Selection / Status Floor Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[isSelected ? 0.38 : 0.3, isSelected ? 0.48 : 0.36, 28]} />
        <meshBasicMaterial
          color={isSelected ? agent.accentColor : statusColor}
          transparent
          opacity={isSelected ? 0.95 : 0.45}
        />
      </mesh>

      <group ref={bodyRef}>
        {/* Legs */}
        <mesh ref={leftLegRef} position={[-0.1, 0.26, 0]} castShadow>
          <boxGeometry args={[0.14, 0.48, 0.16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.75} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.1, 0.26, 0]} castShadow>
          <boxGeometry args={[0.14, 0.48, 0.16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.75} />
        </mesh>

        {/* Torso in Role Accent Color */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[0.4, 0.48, 0.24]} />
          <meshStandardMaterial color={agent.accentColor} roughness={0.55} />
        </mesh>

        {/* Left Arm */}
        <mesh ref={leftArmRef} position={[-0.27, 0.72, 0]} castShadow>
          <boxGeometry args={[0.12, 0.44, 0.14]} />
          <meshStandardMaterial color={agent.accentColor} roughness={0.55} />
        </mesh>

        {/* Right Arm + Coffee Mug when drinking coffee */}
        <group position={[0.27, 0.72, 0]}>
          <mesh ref={rightArmRef} castShadow>
            <boxGeometry args={[0.12, 0.44, 0.14]} />
            <meshStandardMaterial color={agent.accentColor} roughness={0.55} />
          </mesh>
          {agent.status === 'coffee' && (
            <mesh position={[0, -0.14, 0.22]} castShadow>
              <cylinderGeometry args={[0.055, 0.05, 0.11, 10]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
          )}
        </group>

        {/* Head & Role Accessories */}
        <group ref={headRef} position={[0, 1.16, 0]}>
          {/* Face / Head */}
          <mesh castShadow>
            <boxGeometry args={[0.34, 0.34, 0.32]} />
            <meshStandardMaterial color="#f3c6a5" roughness={0.65} />
          </mesh>
          {/* Eyes */}
          <mesh position={[-0.07, 0.02, 0.165]}>
            <boxGeometry args={[0.045, 0.045, 0.02]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0.07, 0.02, 0.165]}>
            <boxGeometry args={[0.045, 0.045, 0.02]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          {/* Hair Cap */}
          <mesh position={[0, 0.14, -0.02]} castShadow>
            <boxGeometry args={[0.37, 0.12, 0.35]} />
            <meshStandardMaterial
              color={agent.id === 'nadya' ? '#27272a' : agent.id === 'rafi' ? '#1e293b' : '#334155'}
              roughness={0.7}
            />
          </mesh>
          {/* Role-specific signature accessory */}
          {agent.id === 'dimas' && (
            /* Headphones for Frontend */
            <group>
              <mesh position={[-0.19, 0.02, 0]}>
                <boxGeometry args={[0.05, 0.14, 0.12]} />
                <meshStandardMaterial color="#3b82f6" />
              </mesh>
              <mesh position={[0.19, 0.02, 0]}>
                <boxGeometry args={[0.05, 0.14, 0.12]} />
                <meshStandardMaterial color="#3b82f6" />
              </mesh>
            </group>
          )}
          {(agent.id === 'nadya' || agent.id === 'arga') && (
            /* Glasses for PM / Backend */
            <mesh position={[0, 0.02, 0.172]}>
              <boxGeometry args={[0.25, 0.06, 0.015]} />
              <meshStandardMaterial color="#0f172a" metalness={0.5} />
            </mesh>
          )}
        </group>
      </group>

      {/* Floating 3D Speech Bubble + Name/Status Tag */}
      <Html
        position={[0, 1.78, 0]}
        center
        distanceFactor={14}
        zIndexRange={[40, 26]}
        portal={htmlPortal as RefObject<HTMLElement>}
      >
        <div className="flex flex-col items-center gap-1 pointer-events-none select-none">
          {agent.speechBubble && (
            <div
              className={`speech-bubble-3d px-2.5 py-1.5 text-[11px] leading-snug max-w-[210px] text-center ${
                agent.speechBubble.kind === 'thought' ? 'speech-bubble-3d-thought' : ''
              }`}
            >
              {agent.speechBubble.text}
            </div>
          )}
          <div
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-panel)',
              color: 'var(--text-primary)',
              border: `1px solid ${isSelected ? agent.accentColor : 'var(--border-strong)'}`,
            }}
          >
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: statusColor }}
            />
            <span>{agent.name.split(' ')[0]}</span>
            <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              {STATUS_LABELS[agent.status]}
            </span>
          </div>
        </div>
      </Html>
    </group>
  );
}
