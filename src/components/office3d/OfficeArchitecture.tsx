import { useMemo, type RefObject } from 'react';
import { Html } from '@react-three/drei';
import { GRID_COLS, GRID_ROWS, OFFICE_BLOCKS, TILE_SIZE, gridToWorld } from '@shared/officeLayout';
import type { ZoneId } from '@shared/types';
import {
  getCarpetTexture,
  getTerrazzoTexture,
  getWoodPlankTexture,
} from './officeTextures';

interface ZoneFloorDef {
  id: ZoneId;
  label: string;
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
  labelPos: [number, number, number];
}

const ZONE_FLOORS: ZoneFloorDef[] = [
  {
    id: 'manager_office',
    label: 'Manager Office (Rafi)',
    minCol: 0.5,
    maxCol: 8.5,
    minRow: 0.5,
    maxRow: 7.5,
    labelPos: [-6.4, 0.08, -5.0],
  },
  {
    id: 'meeting_zone',
    label: 'Meeting Zone',
    minCol: 9.5,
    maxCol: 17.5,
    minRow: 0.5,
    maxRow: 7.5,
    labelPos: [1.0, 0.08, -2.2],
  },
  {
    id: 'lounge',
    label: 'Lounge & Pantry',
    minCol: 18.5,
    maxCol: 24.5,
    minRow: 0.5,
    maxRow: 7.5,
    labelPos: [9.6, 0.08, -4.8],
  },
  {
    id: 'dev_bullpen',
    label: 'Studio Floor & Dev Bullpen',
    minCol: 0.5,
    maxCol: 24.5,
    minRow: 8.5,
    maxRow: 18.5,
    labelPos: [-0.5, 0.08, 8.1],
  },
];

function blockDimensions(minCol: number, maxCol: number, minRow: number, maxRow: number) {
  const width = (maxCol - minCol + 1) * TILE_SIZE;
  const depth = (maxRow - minRow + 1) * TILE_SIZE;
  const topLeft = gridToWorld({ col: minCol, row: minRow });
  const centerX = topLeft.x + (width - TILE_SIZE) / 2;
  const centerZ = topLeft.z + (depth - TILE_SIZE) / 2;
  return { width, depth, centerX, centerZ };
}

function DaylightWindow({
  position,
  rotationY = 0,
  width = 3.2,
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Outer dark aluminum frame */}
      <mesh>
        <boxGeometry args={[width, 1.38, 0.14]} />
        <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.4} />
      </mesh>
      {/* Daylight sky glass sitting cleanly on front face of frame */}
      <mesh position={[0, 0, 0.08]}>
        <planeGeometry args={[width - 0.18, 1.2]} />
        <meshStandardMaterial
          color="#bae6fd"
          emissive="#7dd3fc"
          emissiveIntensity={0.65}
          roughness={0.15}
        />
      </mesh>
      {/* Center vertical mullion */}
      <mesh position={[0, 0, 0.1]}>
        <boxGeometry args={[0.07, 1.24, 0.06]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Warm oak windowsill */}
      <mesh position={[0, -0.71, 0.12]}>
        <boxGeometry args={[width + 0.12, 0.07, 0.24]} />
        <meshStandardMaterial color="#8b6643" roughness={0.55} />
      </mesh>
    </group>
  );
}

function WoodSlatPanel({
  position,
  rotationY = 0,
  count = 8,
}: {
  position: [number, number, number];
  rotationY?: number;
  count?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[count * 0.18 + 0.1, 2.0, 0.04]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      {Array.from({ length: count }).map((_, idx) => (
        <mesh
          key={idx}
          position={[(idx - (count - 1) / 2) * 0.18, 0, 0.02]}
          castShadow
        >
          <boxGeometry args={[0.09, 1.95, 0.05]} />
          <meshStandardMaterial color="#9c734b" roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

export function OfficeArchitecture({
  htmlPortal,
  showZoneLabels,
}: {
  htmlPortal: RefObject<HTMLElement | null>;
  showZoneLabels: boolean;
}) {
  const wallBlocks = OFFICE_BLOCKS.filter((b) => b.kind === 'wall' || b.kind === 'glass_wall');

  const woodTex = useMemo(() => getWoodPlankTexture(), []);
  const terrazzoTex = useMemo(() => getTerrazzoTexture(), []);
  const carpetTex = useMemo(() => getCarpetTexture(), []);

  return (
    <group>
      {/* Architectural Foundation Slab */}
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <boxGeometry args={[GRID_COLS * TILE_SIZE + 0.9, 0.4, GRID_ROWS * TILE_SIZE + 0.9]} />
        <meshStandardMaterial color="#2a3648" roughness={0.85} />
      </mesh>

      {/* Zone Floors with Distinct Architectural Materials */}
      {ZONE_FLOORS.map((zone) => {
        const w = (zone.maxCol - zone.minCol) * TILE_SIZE;
        const d = (zone.maxRow - zone.minRow) * TILE_SIZE;
        const cx = ((zone.minCol + zone.maxCol) / 2 - (GRID_COLS - 1) / 2) * TILE_SIZE;
        const cz = ((zone.minRow + zone.maxRow) / 2 - (GRID_ROWS - 1) / 2) * TILE_SIZE;

        const floorMaterial =
          zone.id === 'manager_office' ? (
            <meshStandardMaterial map={woodTex} roughness={0.62} />
          ) : zone.id === 'meeting_zone' ? (
            <meshStandardMaterial map={carpetTex} roughness={0.9} />
          ) : zone.id === 'lounge' ? (
            <meshStandardMaterial color="#dfd4c6" roughness={0.78} />
          ) : (
            <meshStandardMaterial map={terrazzoTex} roughness={0.75} />
          );

        return (
          <group key={zone.id}>
            <mesh position={[cx, 0.01, cz]} receiveShadow>
              <boxGeometry args={[w, 0.02, d]} />
              {floorMaterial}
            </mesh>
            {showZoneLabels && (
              <Html
                position={zone.labelPos}
                center
                distanceFactor={24}
                zIndexRange={[15, 5]}
                portal={htmlPortal as RefObject<HTMLElement>}
              >
                <div
                  className="pointer-events-none select-none px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-strong)',
                    opacity: 0.88,
                  }}
                >
                  {zone.label}
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {/* Main Wood Corridor Strip connecting Bullpen, Meeting Zone & Lounge */}
      <mesh position={[2.0, 0.024, -0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18.5, 1.4]} />
        <meshStandardMaterial map={woodTex} roughness={0.65} />
      </mesh>

      {/* Cozy Woven Rugs in Key Social Zones */}
      {/* Manager Guest Area Rug */}
      <mesh position={[-6.2, 0.025, -4.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.4, 2.8]} />
        <meshStandardMaterial color="#dcd5c9" roughness={0.95} />
      </mesh>
      {/* Meeting Zone Circular Carpet Accent */}
      <mesh position={[1.0, 0.026, -6.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.5, 36]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.92} />
      </mesh>
      {/* Lounge Cozy Rug */}
      <mesh position={[9.2, 0.025, -4.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.8, 3.4]} />
        <meshStandardMaterial color="#c8d0c7" roughness={0.95} />
      </mesh>
      {/* Lobby Welcome Rug */}
      <mesh position={[-8.8, 0.025, 6.9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.8, 2.6]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.95} />
      </mesh>

      {/* Walls & Glass Partitions */}
      {wallBlocks.map((block, idx) => {
        const { width, depth, centerX, centerZ } = blockDimensions(
          block.minCol,
          block.maxCol,
          block.minRow,
          block.maxRow
        );

        const isCurb = block.label === 'East Curb' || block.label === 'South Curb';
        if (isCurb) {
          return (
            <mesh key={`wall-${idx}`} position={[centerX, 0.12, centerZ]} receiveShadow castShadow>
              <boxGeometry args={[width, 0.24, depth]} />
              <meshStandardMaterial color="#3b495e" roughness={0.7} />
            </mesh>
          );
        }

        if (block.kind === 'glass_wall') {
          const isVertical = width <= 1.1;
          const paneW = isVertical ? 0.09 : width;
          const paneD = isVertical ? depth : 0.09;
          return (
            <group key={`glass-${idx}`} position={[centerX, 0, centerZ]}>
              <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
                <boxGeometry args={[paneW * 1.45, 0.12, paneD * 1.45]} />
                <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
              </mesh>
              <mesh position={[0, 1.18, 0]}>
                <boxGeometry args={[paneW, 2.1, paneD]} />
                <meshPhysicalMaterial
                  color="#bae6fd"
                  transparent
                  opacity={0.26}
                  roughness={0.1}
                  metalness={0.1}
                />
              </mesh>
              <mesh position={[0, 2.26, 0]} castShadow>
                <boxGeometry args={[paneW * 1.45, 0.08, paneD * 1.45]} />
                <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
              </mesh>
            </group>
          );
        }

        return (
          <group key={`solid-wall-${idx}`} position={[centerX, 0, centerZ]}>
            <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[width, 2.5, depth]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.09, 0]}>
              <boxGeometry args={[width + 0.02, 0.18, depth + 0.02]} />
              <meshStandardMaterial color="#334155" roughness={0.6} />
            </mesh>
          </group>
        );
      })}

      {/* Daylight Architectural Windows on North & West Walls */}
      <DaylightWindow position={[-9.5, 1.42, -9.0]} width={2.4} />
      <DaylightWindow position={[1.0, 1.42, -9.0]} width={3.6} />
      <DaylightWindow position={[9.0, 1.42, -9.0]} width={2.8} />
      <DaylightWindow position={[-12.0, 1.42, -5.5]} rotationY={Math.PI / 2} width={3.0} />
      <DaylightWindow position={[-12.0, 1.42, 6.2]} rotationY={Math.PI / 2} width={3.4} />

      {/* Warm Architectural Wood Slat Accents */}
      <WoodSlatPanel position={[-4.5, 1.15, -8.92]} count={6} />
      <WoodSlatPanel position={[-11.92, 1.15, -2.4]} rotationY={Math.PI / 2} count={5} />
    </group>
  );
}
