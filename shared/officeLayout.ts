import type { GridCoord, WorldCoord, ZoneId } from './types.js';

export const GRID_COLS = 26;
export const GRID_ROWS = 20;
export const TILE_SIZE = 1;

export interface AnchorPoint {
  id: string;
  label: string;
  zone: ZoneId;
  grid: GridCoord;
  facingAngle: number;
}

export interface RectBlock {
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
  kind:
    | 'wall'
    | 'glass_wall'
    | 'desk'
    | 'table'
    | 'sofa'
    | 'rack'
    | 'counter'
    | 'printer'
    | 'booth'
    | 'plant';
  label?: string;
}

export function gridToWorld(grid: GridCoord): WorldCoord {
  return {
    x: (grid.col - (GRID_COLS - 1) / 2) * TILE_SIZE,
    z: (grid.row - (GRID_ROWS - 1) / 2) * TILE_SIZE,
  };
}

export function worldToGrid(world: WorldCoord): GridCoord {
  const col = Math.round(world.x / TILE_SIZE + (GRID_COLS - 1) / 2);
  const row = Math.round(world.z / TILE_SIZE + (GRID_ROWS - 1) / 2);
  return {
    col: Math.max(0, Math.min(GRID_COLS - 1, col)),
    row: Math.max(0, Math.min(GRID_ROWS - 1, row)),
  };
}

/**
 * Single source of truth for office walls and furniture footprints (26 x 20).
 * Both 3D scene geometry and A* pathfinding read these exact bounds.
 */
export const OFFICE_BLOCKS: RectBlock[] = [
  // Outer architectural perimeter
  { minCol: 0, maxCol: 25, minRow: 0, maxRow: 0, kind: 'wall', label: 'North Wall' },
  { minCol: 0, maxCol: 0, minRow: 0, maxRow: 19, kind: 'wall', label: 'West Wall' },
  { minCol: 25, maxCol: 25, minRow: 0, maxRow: 19, kind: 'wall', label: 'East Curb' },
  { minCol: 0, maxCol: 25, minRow: 19, maxRow: 19, kind: 'wall', label: 'South Curb' },

  // Manager Office partition (col 9, doorway row 4..5; row 8, doorway col 4..5)
  { minCol: 9, maxCol: 9, minRow: 1, maxRow: 3, kind: 'glass_wall' },
  { minCol: 9, maxCol: 9, minRow: 6, maxRow: 8, kind: 'glass_wall' },
  { minCol: 1, maxCol: 3, minRow: 8, maxRow: 8, kind: 'wall' },
  { minCol: 6, maxCol: 8, minRow: 8, maxRow: 8, kind: 'wall' },

  // Meeting Zone glass partitions (col 18 doorway row 4..5; row 8 doorway col 13..14)
  { minCol: 18, maxCol: 18, minRow: 1, maxRow: 3, kind: 'glass_wall' },
  { minCol: 18, maxCol: 18, minRow: 6, maxRow: 8, kind: 'glass_wall' },
  { minCol: 10, maxCol: 12, minRow: 8, maxRow: 8, kind: 'glass_wall' },
  { minCol: 15, maxCol: 17, minRow: 8, maxRow: 8, kind: 'glass_wall' },

  // Manager Office furniture (Rafi)
  { minCol: 1, maxCol: 2, minRow: 1, maxRow: 1, kind: 'rack', label: 'Bookshelf' },
  { minCol: 2, maxCol: 4, minRow: 3, maxRow: 3, kind: 'desk', label: 'Manager Desk' },
  { minCol: 6, maxCol: 7, minRow: 5, maxRow: 6, kind: 'sofa', label: 'Guest Sofa' },

  // Meeting Zone round table
  { minCol: 13, maxCol: 14, minRow: 3, maxRow: 4, kind: 'table', label: 'Conference Table' },

  // Lounge / Pantry furniture
  { minCol: 20, maxCol: 23, minRow: 1, maxRow: 1, kind: 'counter', label: 'Coffee Bar' },
  { minCol: 24, maxCol: 24, minRow: 2, maxRow: 2, kind: 'counter', label: 'Water Cooler' },
  { minCol: 20, maxCol: 20, minRow: 5, maxRow: 5, kind: 'table', label: 'Bistro Table' },
  { minCol: 23, maxCol: 24, minRow: 5, maxRow: 6, kind: 'sofa', label: 'Lounge Sofa' },

  // Core AI Agent Workstations (Dev Bullpen)
  { minCol: 3, maxCol: 4, minRow: 11, maxRow: 11, kind: 'desk', label: 'Nadya PM Desk' },
  { minCol: 9, maxCol: 11, minRow: 11, maxRow: 11, kind: 'desk', label: 'Dimas Frontend Desk' },
  { minCol: 17, maxCol: 19, minRow: 11, maxRow: 11, kind: 'desk', label: 'Arga Backend Desk' },
  { minCol: 21, maxCol: 23, minRow: 10, maxRow: 10, kind: 'rack', label: 'Server Rack Corner' },

  // Additional Modern Office Zones (for Ambient Staff & Richer Studio Layout)
  { minCol: 1, maxCol: 2, minRow: 15, maxRow: 15, kind: 'printer', label: 'Print & Supply Station' },
  { minCol: 4, maxCol: 6, minRow: 16, maxRow: 16, kind: 'counter', label: 'Reception Desk' },
  { minCol: 1, maxCol: 2, minRow: 17, maxRow: 17, kind: 'sofa', label: 'Lobby Visitor Bench' },
  { minCol: 11, maxCol: 15, minRow: 15, maxRow: 15, kind: 'desk', label: 'Coworking Pod Island' },

  // Acoustic Phone / Focus Booth in bottom-right corner (entrance at col 22, row 16)
  { minCol: 22, maxCol: 24, minRow: 15, maxRow: 15, kind: 'booth', label: 'Focus Booth North' },
  { minCol: 24, maxCol: 24, minRow: 16, maxRow: 16, kind: 'booth', label: 'Focus Booth Back' },
  { minCol: 22, maxCol: 24, minRow: 17, maxRow: 17, kind: 'booth', label: 'Focus Booth South' },

  // Accent potted plants
  { minCol: 1, maxCol: 1, minRow: 7, maxRow: 7, kind: 'plant' },
  { minCol: 19, maxCol: 19, minRow: 1, maxRow: 1, kind: 'plant' },
  { minCol: 1, maxCol: 1, minRow: 18, maxRow: 18, kind: 'plant' },
  { minCol: 24, maxCol: 24, minRow: 13, maxRow: 13, kind: 'plant' },
  { minCol: 9, maxCol: 9, minRow: 17, maxRow: 17, kind: 'plant' },
];

export const ANCHORS: Record<string, AnchorPoint> = {
  rafi_desk: {
    id: 'rafi_desk',
    label: 'Meja Manager (Rafi)',
    zone: 'manager_office',
    grid: { col: 3, row: 2 },
    facingAngle: 0,
  },
  manager_guest: {
    id: 'manager_guest',
    label: 'Area Tamu Manager',
    zone: 'manager_office',
    grid: { col: 3, row: 4 },
    facingAngle: Math.PI,
  },
  nadya_desk: {
    id: 'nadya_desk',
    label: 'Meja Koordinasi (Nadya)',
    zone: 'dev_bullpen',
    grid: { col: 3, row: 12 },
    facingAngle: Math.PI,
  },
  kanban_front: {
    id: 'kanban_front',
    label: 'Papan Kanban 3D',
    zone: 'kanban_wall',
    grid: { col: 2, row: 12 },
    facingAngle: -Math.PI / 2,
  },
  dimas_desk: {
    id: 'dimas_desk',
    label: 'Workstation Frontend (Dimas)',
    zone: 'dev_bullpen',
    grid: { col: 10, row: 12 },
    facingAngle: Math.PI,
  },
  arga_desk: {
    id: 'arga_desk',
    label: 'Workstation Backend (Arga)',
    zone: 'dev_bullpen',
    grid: { col: 18, row: 12 },
    facingAngle: Math.PI,
  },
  arga_collab: {
    id: 'arga_collab',
    label: 'Sisi Meja Arga (Diskusi API)',
    zone: 'dev_bullpen',
    grid: { col: 16, row: 12 },
    facingAngle: Math.PI / 2,
  },
  nadya_collab: {
    id: 'nadya_collab',
    label: 'Sisi Meja Nadya',
    zone: 'dev_bullpen',
    grid: { col: 5, row: 12 },
    facingAngle: -Math.PI / 2,
  },
  meeting_rafi: {
    id: 'meeting_rafi',
    label: 'Ruang Rapat - Kursi Rafi',
    zone: 'meeting_zone',
    grid: { col: 12, row: 3 },
    facingAngle: Math.PI / 2,
  },
  meeting_nadya: {
    id: 'meeting_nadya',
    label: 'Ruang Rapat - Kursi Nadya',
    zone: 'meeting_zone',
    grid: { col: 15, row: 3 },
    facingAngle: -Math.PI / 2,
  },
  meeting_dimas: {
    id: 'meeting_dimas',
    label: 'Ruang Rapat - Kursi Dimas',
    zone: 'meeting_zone',
    grid: { col: 13, row: 5 },
    facingAngle: Math.PI,
  },
  meeting_arga: {
    id: 'meeting_arga',
    label: 'Ruang Rapat - Kursi Arga',
    zone: 'meeting_zone',
    grid: { col: 14, row: 5 },
    facingAngle: Math.PI,
  },
  coffee_machine: {
    id: 'coffee_machine',
    label: 'Mesin Kopi Pantry',
    zone: 'lounge',
    grid: { col: 21, row: 2 },
    facingAngle: Math.PI,
  },
  lounge_sofa: {
    id: 'lounge_sofa',
    label: 'Sofa Lounge',
    zone: 'lounge',
    grid: { col: 22, row: 5 },
    facingAngle: Math.PI / 2,
  },
};

export const AMBIENT_ANCHORS: Record<string, AnchorPoint> = {
  ambient_reception: {
    id: 'ambient_reception',
    label: 'Meja Resepsionis',
    zone: 'dev_bullpen',
    grid: { col: 5, row: 15 },
    facingAngle: 0,
  },
  ambient_lobby_front: {
    id: 'ambient_lobby_front',
    label: 'Lobby Depan',
    zone: 'dev_bullpen',
    grid: { col: 5, row: 17 },
    facingAngle: Math.PI,
  },
  ambient_printer: {
    id: 'ambient_printer',
    label: 'Stasiun Printer',
    zone: 'dev_bullpen',
    grid: { col: 2, row: 14 },
    facingAngle: 0,
  },
  ambient_pod_nw: {
    id: 'ambient_pod_nw',
    label: 'Coworking Pod Barat Laut',
    zone: 'dev_bullpen',
    grid: { col: 12, row: 14 },
    facingAngle: 0,
  },
  ambient_pod_ne: {
    id: 'ambient_pod_ne',
    label: 'Coworking Pod Timur Laut',
    zone: 'dev_bullpen',
    grid: { col: 14, row: 14 },
    facingAngle: 0,
  },
  ambient_pod_sw: {
    id: 'ambient_pod_sw',
    label: 'Coworking Pod Barat Daya',
    zone: 'dev_bullpen',
    grid: { col: 12, row: 16 },
    facingAngle: Math.PI,
  },
  ambient_pod_se: {
    id: 'ambient_pod_se',
    label: 'Coworking Pod Timur Daya',
    zone: 'dev_bullpen',
    grid: { col: 14, row: 16 },
    facingAngle: Math.PI,
  },
  ambient_coffee: {
    id: 'ambient_coffee',
    label: 'Counter Kopi',
    zone: 'lounge',
    grid: { col: 22, row: 2 },
    facingAngle: Math.PI,
  },
  ambient_water: {
    id: 'ambient_water',
    label: 'Water Cooler',
    zone: 'lounge',
    grid: { col: 23, row: 2 },
    facingAngle: Math.PI / 2,
  },
  ambient_bistro: {
    id: 'ambient_bistro',
    label: 'Meja Bistro Pantry',
    zone: 'lounge',
    grid: { col: 20, row: 4 },
    facingAngle: 0,
  },
  ambient_lounge: {
    id: 'ambient_lounge',
    label: 'Area Sofa Lounge',
    zone: 'lounge',
    grid: { col: 22, row: 6 },
    facingAngle: Math.PI / 2,
  },
  ambient_focus_pod: {
    id: 'ambient_focus_pod',
    label: 'Focus Booth',
    zone: 'dev_bullpen',
    grid: { col: 23, row: 16 },
    facingAngle: Math.PI / 2,
  },
  ambient_aisle_west: {
    id: 'ambient_aisle_west',
    label: 'Lorong Barat',
    zone: 'dev_bullpen',
    grid: { col: 7, row: 13 },
    facingAngle: Math.PI / 2,
  },
  ambient_aisle_east: {
    id: 'ambient_aisle_east',
    label: 'Lorong Timur',
    zone: 'dev_bullpen',
    grid: { col: 20, row: 13 },
    facingAngle: -Math.PI / 2,
  },
  ambient_hallway_center: {
    id: 'ambient_hallway_center',
    label: 'Koridor Utama',
    zone: 'dev_bullpen',
    grid: { col: 14, row: 9 },
    facingAngle: 0,
  },
};

export function createBlockedGrid(): boolean[][] {
  const blocked: boolean[][] = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => false)
  );
  for (const b of OFFICE_BLOCKS) {
    for (let r = b.minRow; r <= b.maxRow; r++) {
      for (let c = b.minCol; c <= b.maxCol; c++) {
        if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) {
          blocked[r][c] = true;
        }
      }
    }
  }
  return blocked;
}

const BLOCKED_GRID = createBlockedGrid();

export function isCellWalkable(col: number, row: number): boolean {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return false;
  return !BLOCKED_GRID[row][col];
}

export function inferZoneFromWorld(pos: WorldCoord): ZoneId {
  const { col, row } = worldToGrid(pos);
  if (col <= 8 && row <= 7) return 'manager_office';
  if (col >= 10 && col <= 17 && row <= 7) return 'meeting_zone';
  if (col >= 19 && row <= 7) return 'lounge';
  if (col <= 2 && row >= 10 && row <= 13) return 'kanban_wall';
  return 'dev_bullpen';
}

interface AStarNode {
  col: number;
  row: number;
  g: number;
  f: number;
  parentKey: string | null;
}

function keyOf(col: number, row: number): string {
  return `${col},${row}`;
}

function findNearestWalkable(target: GridCoord): GridCoord {
  if (isCellWalkable(target.col, target.row)) return target;
  for (let radius = 1; radius <= 5; radius++) {
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const c = target.col + dc;
        const r = target.row + dr;
        if (isCellWalkable(c, r)) return { col: c, row: r };
      }
    }
  }
  return { col: 14, row: 9 };
}

/**
 * Deterministic corner-safe 8-way A* pathfinding over the office grid.
 */
export function findGridPath(startInput: GridCoord, goalInput: GridCoord): WorldCoord[] {
  const start = findNearestWalkable(startInput);
  const goal = findNearestWalkable(goalInput);
  if (start.col === goal.col && start.row === goal.row) {
    return [gridToWorld(goal)];
  }

  const open = new Map<string, AStarNode>();
  const closed = new Set<string>();
  const allNodes = new Map<string, AStarNode>();

  const h = (c: number, r: number) => Math.hypot(goal.col - c, goal.row - r);
  const startKey = keyOf(start.col, start.row);
  const startNode: AStarNode = {
    col: start.col,
    row: start.row,
    g: 0,
    f: h(start.col, start.row),
    parentKey: null,
  };
  open.set(startKey, startNode);
  allNodes.set(startKey, startNode);

  const dirs = [
    { dc: 1, dr: 0, cost: 1 },
    { dc: -1, dr: 0, cost: 1 },
    { dc: 0, dr: 1, cost: 1 },
    { dc: 0, dr: -1, cost: 1 },
    { dc: 1, dr: 1, cost: Math.SQRT2 },
    { dc: 1, dr: -1, cost: Math.SQRT2 },
    { dc: -1, dr: 1, cost: Math.SQRT2 },
    { dc: -1, dr: -1, cost: Math.SQRT2 },
  ];

  while (open.size > 0) {
    let bestKey = '';
    let bestNode: AStarNode | null = null;
    for (const [k, n] of open) {
      if (!bestNode || n.f < bestNode.f) {
        bestNode = n;
        bestKey = k;
      }
    }
    if (!bestNode) break;

    if (bestNode.col === goal.col && bestNode.row === goal.row) {
      const gridPath: GridCoord[] = [];
      let curr: AStarNode | undefined = bestNode;
      while (curr) {
        gridPath.push({ col: curr.col, row: curr.row });
        curr = curr.parentKey ? allNodes.get(curr.parentKey) : undefined;
      }
      gridPath.reverse();
      return gridPath.slice(1).map(gridToWorld);
    }

    open.delete(bestKey);
    closed.add(bestKey);

    for (const d of dirs) {
      const nc = bestNode.col + d.dc;
      const nr = bestNode.row + d.dr;
      if (!isCellWalkable(nc, nr)) continue;

      // Prevent diagonal corner cutting through furniture/walls
      if (d.dc !== 0 && d.dr !== 0) {
        if (!isCellWalkable(bestNode.col + d.dc, bestNode.row)) continue;
        if (!isCellWalkable(bestNode.col, bestNode.row + d.dr)) continue;
      }

      const nKey = keyOf(nc, nr);
      if (closed.has(nKey)) continue;

      const tentativeG = bestNode.g + d.cost;
      const existing = open.get(nKey);
      if (!existing || tentativeG < existing.g) {
        const node: AStarNode = {
          col: nc,
          row: nr,
          g: tentativeG,
          f: tentativeG + h(nc, nr),
          parentKey: bestKey,
        };
        open.set(nKey, node);
        allNodes.set(nKey, node);
      }
    }
  }

  return [gridToWorld(goal)];
}
