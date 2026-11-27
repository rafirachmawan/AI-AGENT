import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { gridToWorld } from '@shared/officeLayout';
import type { AgentId, AgentState, AmbientEmployee } from '@shared/types';
import {
  getCodeScreenTexture,
  getReceptionSignTexture,
  getWhiteboardTexture,
} from './officeTextures';

interface OfficeFurnitureProps {
  agents: Record<AgentId, AgentState>;
  ambientEmployees: AmbientEmployee[];
}

function SwivelChair({
  position,
  rotationY = 0,
  seatColor = '#334155',
}: {
  position: [number, number, number];
  rotationY?: number;
  seatColor?: string;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group position={[0, 0, -0.12]}>
        {/* Base star & stem */}
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.04, 5]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.34, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.6} />
        </mesh>
        {/* Seat cushion */}
        <mesh position={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[0.44, 0.07, 0.42]} />
          <meshStandardMaterial color={seatColor} roughness={0.75} />
        </mesh>
        {/* Backrest */}
        <mesh position={[0, 0.68, -0.19]} castShadow>
          <boxGeometry args={[0.4, 0.48, 0.07]} />
          <meshStandardMaterial color={seatColor} roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

function DualMonitorStation({
  position,
  accentColor,
  isCoding,
  label,
}: {
  position: [number, number, number];
  accentColor: string;
  isCoding: boolean;
  label: string;
}) {
  const screenLeftRef = useRef<THREE.MeshStandardMaterial>(null);
  const screenRightRef = useRef<THREE.MeshStandardMaterial>(null);
  const codeTex = useMemo(() => getCodeScreenTexture(accentColor), [accentColor]);

  useFrame(({ clock }) => {
    const pulse = isCoding ? 0.9 + Math.sin(clock.elapsedTime * 5) * 0.2 : 0.18;
    if (screenLeftRef.current) screenLeftRef.current.emissiveIntensity = pulse;
    if (screenRightRef.current) screenRightRef.current.emissiveIntensity = pulse * 0.85;
  });

  return (
    <group position={position}>
      {/* Desk Top */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.08, 0.94]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
      </mesh>
      {/* Desk Legs */}
      {[-1.25, 1.25].map((lx) => (
        <mesh key={lx} position={[lx, 0.35, 0]} castShadow>
          <boxGeometry args={[0.08, 0.7, 0.8]} />
          <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      {/* Left Monitor */}
      <group position={[-0.48, 1.04, -0.18]} rotation={[0, 0.16, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.78, 0.46, 0.05]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.7, 0.38]} />
          <meshStandardMaterial
            ref={screenLeftRef}
            map={codeTex}
            emissive="#ffffff"
            emissiveMap={codeTex}
            emissiveIntensity={isCoding ? 0.9 : 0.18}
          />
        </mesh>
      </group>
      {/* Right Monitor */}
      <group position={[0.48, 1.04, -0.18]} rotation={[0, -0.16, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.78, 0.46, 0.05]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.7, 0.38]} />
          <meshStandardMaterial
            ref={screenRightRef}
            map={codeTex}
            emissive="#ffffff"
            emissiveMap={codeTex}
            emissiveIntensity={isCoding ? 0.85 : 0.18}
          />
        </mesh>
      </group>
      {/* Stand & Keyboard & Mug */}
      <mesh position={[0, 0.84, -0.24]} castShadow>
        <boxGeometry args={[0.24, 0.18, 0.12]} />
        <meshStandardMaterial color="#475569" metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.78, 0.14]}>
        <boxGeometry args={[0.62, 0.025, 0.2]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[1.05, 0.82, 0.18]} castShadow>
        <cylinderGeometry args={[0.05, 0.045, 0.11, 10]} />
        <meshStandardMaterial color={accentColor} />
      </mesh>
      {/* Subtle desk accent trim */}
      <mesh position={[0, 0.67, 0.45]} name={label}>
        <boxGeometry args={[2.6, 0.03, 0.03]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={isCoding ? 0.7 : 0.15}
        />
      </mesh>
    </group>
  );
}

function ServerRack({ position }: { position: [number, number, number] }) {
  const ledRef = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (ledRef.current) {
      ledRef.current.emissiveIntensity = 0.6 + Math.abs(Math.sin(clock.elapsedTime * 3.5)) * 1.4;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.85, 2.1, 0.75]} />
        <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.5} />
      </mesh>
      {[0.4, 0.75, 1.1, 1.45, 1.8].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0.38]}>
          <boxGeometry args={[0.72, 0.2, 0.02]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0.26, 1.15, 0.4]}>
        <boxGeometry args={[0.06, 1.4, 0.02]} />
        <meshStandardMaterial
          ref={ledRef}
          color="#10b981"
          emissive="#10b981"
          emissiveIntensity={1}
        />
      </mesh>
    </group>
  );
}

function PottedPlant({
  position,
  tall = false,
}: {
  position: [number, number, number];
  tall?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.48, 12]} />
        <meshStandardMaterial color="#d6cfc7" roughness={0.75} />
      </mesh>
      <mesh position={[0, tall ? 0.85 : 0.65, 0]} castShadow>
        <dodecahedronGeometry args={[tall ? 0.38 : 0.32, 0]} />
        <meshStandardMaterial color="#15803d" roughness={0.82} />
      </mesh>
      <mesh position={[0.14, tall ? 1.15 : 0.88, -0.06]} castShadow>
        <dodecahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial color="#22c55e" roughness={0.8} />
      </mesh>
    </group>
  );
}

export function OfficeFurniture({ agents, ambientEmployees }: OfficeFurnitureProps) {
  const whiteboardTex = useMemo(() => getWhiteboardTexture(), []);
  const receptionSignTex = useMemo(() => getReceptionSignTexture(), []);
  const podCodeTex = useMemo(() => getCodeScreenTexture('#60a5fa'), []);

  // World coordinates anchored to the 26 x 20 grid
  const managerDeskCenter = gridToWorld({ col: 3, row: 3 });
  const rafiChairPos = gridToWorld({ col: 3, row: 2 });
  const bookshelfCenter = gridToWorld({ col: 1.5, row: 1 });
  const managerSofaCenter = gridToWorld({ col: 6.5, row: 5.5 });

  const meetingTableCenter = gridToWorld({ col: 13.5, row: 3.5 });
  const meetingChairPositions = [
    { pos: gridToWorld({ col: 12, row: 3 }), rot: Math.PI / 2 },
    { pos: gridToWorld({ col: 15, row: 3 }), rot: -Math.PI / 2 },
    { pos: gridToWorld({ col: 13, row: 5 }), rot: Math.PI },
    { pos: gridToWorld({ col: 14, row: 5 }), rot: Math.PI },
  ];

  const coffeeCounterCenter = gridToWorld({ col: 21.5, row: 1 });
  const waterCoolerPos = gridToWorld({ col: 24, row: 2 });
  const bistroTablePos = gridToWorld({ col: 20, row: 5 });
  const loungeSofaCenter = gridToWorld({ col: 23.5, row: 5.5 });

  const nadyaDeskCenter = gridToWorld({ col: 3.5, row: 11 });
  const nadyaChairPos = gridToWorld({ col: 3, row: 12 });
  const dimasDeskCenter = gridToWorld({ col: 10, row: 11 });
  const dimasChairPos = gridToWorld({ col: 10, row: 12 });
  const argaDeskCenter = gridToWorld({ col: 18, row: 11 });
  const argaChairPos = gridToWorld({ col: 18, row: 12 });
  const rackBase = gridToWorld({ col: 22, row: 10 });

  const printStationPos = gridToWorld({ col: 1.5, row: 15 });
  const receptionDeskPos = gridToWorld({ col: 5, row: 16 });
  const receptionChairPos = gridToWorld({ col: 5, row: 15 });
  const lobbyBenchPos = gridToWorld({ col: 1.5, row: 17 });
  const podIslandPos = gridToWorld({ col: 13, row: 15 });
  const focusBoothPos = gridToWorld({ col: 23, row: 16 });

  const rafiWorking = agents.rafi.status === 'thinking' || agents.rafi.status === 'coding';
  const nadyaWorking = agents.nadya.status === 'coding' || agents.nadya.status === 'thinking';
  const dimasCoding = agents.dimas.status === 'coding';
  const argaCoding = agents.arga.status === 'coding';
  const anyAmbientAtPod = ambientEmployees.some(
    (e) => e.status === 'working' && e.currentAnchorId.startsWith('ambient_pod')
  );

  return (
    <group>
      {/* 1. Manager Office (Rafi) */}
      <group position={[managerDeskCenter.x, 0, managerDeskCenter.z]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.75, 0.1, 0.94]} />
          <meshStandardMaterial color="#5c3d28" roughness={0.45} />
        </mesh>
        <mesh position={[-1.12, 0.35, 0]} castShadow>
          <boxGeometry args={[0.42, 0.7, 0.8]} />
          <meshStandardMaterial color="#432c1d" roughness={0.6} />
        </mesh>
        <mesh position={[1.12, 0.35, 0]} castShadow>
          <boxGeometry args={[0.42, 0.7, 0.8]} />
          <meshStandardMaterial color="#432c1d" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.04, 0.15]} castShadow>
          <boxGeometry args={[0.94, 0.48, 0.06]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.04, 0.11]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.84, 0.4]} />
          <meshStandardMaterial
            color={rafiWorking ? '#eab308' : '#1e293b'}
            emissive="#eab308"
            emissiveIntensity={rafiWorking ? 0.9 : 0.16}
          />
        </mesh>
        {/* Warm Brass Desk Lamp */}
        <mesh position={[1.05, 0.86, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.1, 0.18, 12]} />
          <meshStandardMaterial color="#d97706" metalness={0.5} />
        </mesh>
        <mesh position={[1.05, 1.08, 0]}>
          <coneGeometry args={[0.16, 0.14, 14]} />
          <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.45} />
        </mesh>
      </group>
      <SwivelChair position={[rafiChairPos.x, 0, rafiChairPos.z]} rotationY={0} seatColor="#292524" />

      {/* Bookshelf */}
      <group position={[bookshelfCenter.x, 0, bookshelfCenter.z]}>
        <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.75, 1.96, 0.56]} />
          <meshStandardMaterial color="#4b3423" roughness={0.65} />
        </mesh>
        {[-0.45, 0, 0.45].map((xOff, i) => (
          <mesh key={i} position={[xOff, 1.32, 0.29]}>
            <boxGeometry args={[0.24, 0.34, 0.06]} />
            <meshStandardMaterial color={['#eab308', '#14b8a6', '#2f7df6'][i]} />
          </mesh>
        ))}
      </group>

      {/* Strategy Whiteboard */}
      <group position={[-6.4, 1.48, -8.88]}>
        <mesh castShadow>
          <boxGeometry args={[2.3, 1.15, 0.08]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.046]}>
          <planeGeometry args={[2.16, 1.02]} />
          <meshStandardMaterial map={whiteboardTex} roughness={0.35} />
        </mesh>
      </group>

      {/* Manager Guest Sofa & Side Coffee Table */}
      <group position={[managerSofaCenter.x, 0, managerSofaCenter.z]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.42, 1.6]} />
          <meshStandardMaterial color="#334155" roughness={0.75} />
        </mesh>
        <mesh position={[0.62, 0.64, 0]} castShadow>
          <boxGeometry args={[0.35, 0.48, 1.6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
      </group>

      {/* 2. Meeting Zone Round Table + 4 Swivel Chairs + Suspended Chandelier */}
      <group position={[meetingTableCenter.x, 0, meetingTableCenter.z]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.25, 1.25, 0.08, 32]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.38, 0.72, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 0.05, 16]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Suspended Halo Ring Lamp */}
        <mesh position={[0, 2.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.92, 0.045, 12, 36]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={0.65} />
        </mesh>
      </group>
      {meetingChairPositions.map((c, idx) => (
        <SwivelChair
          key={`meet-chair-${idx}`}
          position={[c.pos.x, 0, c.pos.z]}
          rotationY={c.rot}
          seatColor="#475569"
        />
      ))}

      {/* 3. Lounge / Pantry: Kitchenette Counter, Cabinets, Pendant Lights, Water Cooler, Bistro, Sofa */}
      <group position={[coffeeCounterCenter.x, 0, coffeeCounterCenter.z]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.75, 0.9, 0.82]} />
          <meshStandardMaterial color="#3f3f46" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[3.82, 0.06, 0.86]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
        </mesh>
        {/* Espresso Machine */}
        <mesh position={[-0.5, 1.22, -0.06]} castShadow>
          <boxGeometry args={[0.58, 0.54, 0.44]} />
          <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[-0.5, 1.32, 0.18]}>
          <boxGeometry args={[0.16, 0.08, 0.04]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.85} />
        </mesh>
        {/* Upper Wood Pantry Cabinets */}
        <mesh position={[0.85, 2.05, -0.15]} castShadow>
          <boxGeometry args={[1.8, 0.65, 0.44]} />
          <meshStandardMaterial color="#8b6643" roughness={0.55} />
        </mesh>
        {/* 2 Warm Hanging Pendant Lamps */}
        {[-0.8, 0.1].map((px, i) => (
          <mesh key={i} position={[px, 2.05, 0.2]}>
            <coneGeometry args={[0.16, 0.18, 16]} />
            <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={0.55} />
          </mesh>
        ))}
      </group>

      {/* Water Cooler Dispenser */}
      <group position={[waterCoolerPos.x, 0, waterCoolerPos.z]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[0.48, 1.1, 0.48]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.32, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.42, 16]} />
          <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.65} roughness={0.15} />
        </mesh>
      </group>

      {/* Bistro Table + 2 Stools */}
      <group position={[bistroTablePos.x, 0, bistroTablePos.z]}>
        <mesh position={[0, 0.74, 0]} castShadow>
          <cylinderGeometry args={[0.48, 0.48, 0.06, 20]} />
          <meshStandardMaterial color="#8b6643" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.37, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.24, 0.74, 12]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} />
        </mesh>
      </group>

      {/* Lounge Sofa */}
      <group position={[loungeSofaCenter.x, 0, loungeSofaCenter.z]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.42, 1.78]} />
          <meshStandardMaterial color="#0f766e" roughness={0.75} />
        </mesh>
        <mesh position={[0.52, 0.62, 0]} castShadow>
          <boxGeometry args={[0.3, 0.45, 1.78]} />
          <meshStandardMaterial color="#115e59" roughness={0.75} />
        </mesh>
      </group>

      {/* 4. Core AI Agent Desks + Chairs */}
      <group position={[nadyaDeskCenter.x, 0, nadyaDeskCenter.z]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.08, 0.88]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
        </mesh>
        <mesh position={[-0.78, 0.35, 0]} castShadow>
          <boxGeometry args={[0.08, 0.7, 0.74]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0.78, 0.35, 0]} castShadow>
          <boxGeometry args={[0.08, 0.7, 0.74]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0, 1.0, -0.15]} castShadow>
          <boxGeometry args={[0.84, 0.44, 0.05]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 1.0, -0.12]}>
          <planeGeometry args={[0.76, 0.36]} />
          <meshStandardMaterial
            color={nadyaWorking ? '#14b8a6' : '#1e293b'}
            emissive="#14b8a6"
            emissiveIntensity={nadyaWorking ? 0.9 : 0.18}
          />
        </mesh>
      </group>
      <SwivelChair position={[nadyaChairPos.x, 0, nadyaChairPos.z]} rotationY={Math.PI} seatColor="#115e59" />

      <DualMonitorStation
        position={[dimasDeskCenter.x, 0, dimasDeskCenter.z]}
        accentColor="#2f7df6"
        isCoding={dimasCoding}
        label="dimas-desk"
      />
      <SwivelChair position={[dimasChairPos.x, 0, dimasChairPos.z]} rotationY={Math.PI} seatColor="#1e3a8a" />

      <DualMonitorStation
        position={[argaDeskCenter.x, 0, argaDeskCenter.z]}
        accentColor="#f97316"
        isCoding={argaCoding}
        label="arga-desk"
      />
      <SwivelChair position={[argaChairPos.x, 0, argaChairPos.z]} rotationY={Math.PI} seatColor="#7c2d12" />

      {/* Server Rack Corner */}
      <ServerRack position={[rackBase.x - 0.9, 0, rackBase.z]} />
      <ServerRack position={[rackBase.x, 0, rackBase.z]} />
      <ServerRack position={[rackBase.x + 0.9, 0, rackBase.z]} />

      {/* 5. New Modern Office Zones for Ambient Staff & Richer Layout */}
      {/* Print & Supply Station */}
      <group position={[printStationPos.x, 0, printStationPos.z]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.84, 0.72]} />
          <meshStandardMaterial color="#475569" roughness={0.6} />
        </mesh>
        <mesh position={[-0.25, 1.04, 0]} castShadow>
          <boxGeometry args={[0.75, 0.42, 0.56]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
        </mesh>
        <mesh position={[0.48, 0.92, 0]} castShadow>
          <boxGeometry args={[0.38, 0.16, 0.34]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      </group>

      {/* Reception / Welcome Desk + Wall Logo Sign */}
      <group position={[receptionDeskPos.x, 0, receptionDeskPos.z]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.75, 1.04, 0.76]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.06, 0.12]}>
          <boxGeometry args={[2.82, 0.08, 0.62]} />
          <meshStandardMaterial color="#9c734b" roughness={0.5} />
        </mesh>
        {/* Front reception badge */}
        <mesh position={[0, 0.56, 0.39]}>
          <planeGeometry args={[1.65, 0.58]} />
          <meshStandardMaterial map={receptionSignTex} />
        </mesh>
        {/* Reception Monitor */}
        <mesh position={[-0.4, 1.28, -0.05]} castShadow>
          <boxGeometry args={[0.65, 0.38, 0.05]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </group>
      <SwivelChair position={[receptionChairPos.x, 0, receptionChairPos.z]} rotationY={0} seatColor="#334155" />

      {/* Lobby Visitor Bench */}
      <group position={[lobbyBenchPos.x, 0, lobbyBenchPos.z]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.75, 0.42, 0.78]} />
          <meshStandardMaterial color="#475569" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.6, 0.28]} castShadow>
          <boxGeometry args={[1.75, 0.4, 0.2]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      </group>

      {/* 4-Seat Ambient Coworking Pod Island */}
      <group position={[podIslandPos.x, 0, podIslandPos.z]}>
        {/* Double-sided bench desk */}
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.75, 0.08, 1.1]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
        </mesh>
        {/* Desk Legs */}
        {[-2.2, 0, 2.2].map((lx) => (
          <mesh key={lx} position={[lx, 0.35, 0]} castShadow>
            <boxGeometry args={[0.08, 0.7, 0.92]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        ))}
        {/* Felt Acoustic Center Privacy Divider */}
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[4.6, 0.48, 0.06]} />
          <meshStandardMaterial color="#64748b" roughness={0.9} />
        </mesh>
        {/* 4 Monitors (2 North side, 2 South side) */}
        {[-1.0, 1.0].map((mx, idx) => (
          <group key={`pod-mon-${idx}`}>
            {/* Facing North (-Z) */}
            <mesh position={[mx, 0.98, -0.16]} castShadow>
              <boxGeometry args={[0.72, 0.4, 0.04]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[mx, 0.98, -0.19]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.64, 0.34]} />
              <meshStandardMaterial
                map={podCodeTex}
                emissive="#ffffff"
                emissiveMap={podCodeTex}
                emissiveIntensity={anyAmbientAtPod ? 0.5 : 0.16}
              />
            </mesh>
            {/* Facing South (+Z) */}
            <mesh position={[mx, 0.98, 0.16]} castShadow>
              <boxGeometry args={[0.72, 0.4, 0.04]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[mx, 0.98, 0.19]}>
              <planeGeometry args={[0.64, 0.34]} />
              <meshStandardMaterial
                map={podCodeTex}
                emissive="#ffffff"
                emissiveMap={podCodeTex}
                emissiveIntensity={anyAmbientAtPod ? 0.5 : 0.16}
              />
            </mesh>
          </group>
        ))}
      </group>
      {/* 4 Chairs around Pod Island */}
      {[
        { g: gridToWorld({ col: 12, row: 14 }), rot: 0 },
        { g: gridToWorld({ col: 14, row: 14 }), rot: 0 },
        { g: gridToWorld({ col: 12, row: 16 }), rot: Math.PI },
        { g: gridToWorld({ col: 14, row: 16 }), rot: Math.PI },
      ].map((chair, idx) => (
        <SwivelChair
          key={`pod-chair-${idx}`}
          position={[chair.g.x, 0, chair.g.z]}
          rotationY={chair.rot}
          seatColor="#475569"
        />
      ))}

      {/* Acoustic Focus / Call Pod (Bottom-Right Corner) */}
      <group position={[focusBoothPos.x, 0, focusBoothPos.z]}>
        {/* North wall */}
        <mesh position={[-0.35, 1.1, -0.95]} castShadow>
          <boxGeometry args={[2.1, 2.2, 0.1]} />
          <meshStandardMaterial color="#334155" roughness={0.65} />
        </mesh>
        {/* South glass panel with bottom frame so interior is visible */}
        <mesh position={[-0.35, 0.25, 0.95]} castShadow>
          <boxGeometry args={[2.1, 0.5, 0.1]} />
          <meshStandardMaterial color="#334155" roughness={0.65} />
        </mesh>
        <mesh position={[-0.35, 1.32, 0.95]}>
          <boxGeometry args={[2.0, 1.65, 0.06]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.28} roughness={0.1} />
        </mesh>
        {/* East oak acoustic panel (partial window frame) */}
        <mesh position={[0.72, 0.45, 0]} castShadow>
          <boxGeometry args={[0.1, 0.9, 2.0]} />
          <meshStandardMaterial color="#8b6643" roughness={0.6} />
        </mesh>
        <mesh position={[0.72, 1.52, 0]}>
          <boxGeometry args={[0.06, 1.25, 1.85]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.26} roughness={0.1} />
        </mesh>
        {/* Roof frame with warm interior skylight */}
        <mesh position={[-0.35, 2.2, 0]} castShadow>
          <boxGeometry args={[2.12, 0.09, 2.02]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 2.13, 0]}>
          <boxGeometry args={[0.6, 0.04, 0.6]} />
          <meshStandardMaterial color="#fef08a" emissive="#fde68a" emissiveIntensity={0.8} />
        </mesh>
        {/* Standing mini desk + laptop inside booth */}
        <mesh position={[0.35, 0.96, 0]} castShadow>
          <boxGeometry args={[0.52, 0.06, 1.15]} />
          <meshStandardMaterial color="#f1f5f9" />
        </mesh>
        <mesh position={[0.35, 1.03, 0]}>
          <boxGeometry args={[0.28, 0.03, 0.4]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>

      {/* Indoor Potted Plants */}
      {[
        { pos: gridToWorld({ col: 1, row: 7 }), tall: true },
        { pos: gridToWorld({ col: 19, row: 1 }), tall: false },
        { pos: gridToWorld({ col: 1, row: 18 }), tall: true },
        { pos: gridToWorld({ col: 24, row: 13 }), tall: true },
        { pos: gridToWorld({ col: 9, row: 17 }), tall: false },
      ].map((p, idx) => (
        <PottedPlant key={idx} position={[p.pos.x, 0, p.pos.z]} tall={p.tall} />
      ))}
    </group>
  );
}
