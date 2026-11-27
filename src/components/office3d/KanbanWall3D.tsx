import type { RefObject } from 'react';
import { Html } from '@react-three/drei';
import { gridToWorld } from '@shared/officeLayout';
import type { KanbanTicket, TicketStatus } from '@shared/types';

interface KanbanWall3DProps {
  tickets: KanbanTicket[];
  htmlPortal: RefObject<HTMLElement | null>;
}

const COLUMNS: Array<{ status: TicketStatus; title: string; color: string; xOffset: number }> = [
  { status: 'todo', title: 'To Do', color: '#64748b', xOffset: -1.15 },
  { status: 'in_progress', title: 'In Progress', color: '#f59e0b', xOffset: 0 },
  { status: 'done', title: 'Done', color: '#10b981', xOffset: 1.15 },
];

const AGENT_COLORS: Record<string, string> = {
  rafi: '#eab308',
  nadya: '#14b8a6',
  dimas: '#2f7df6',
  arga: '#f97316',
};

export function KanbanWall3D({ tickets, htmlPortal }: KanbanWall3DProps) {
  const anchor = gridToWorld({ col: 0, row: 11.5 });

  const todoCount = tickets.filter((t) => t.status === 'todo').length;
  const progCount = tickets.filter((t) => t.status === 'in_progress').length;
  const doneCount = tickets.filter((t) => t.status === 'done').length;

  return (
    <group position={[anchor.x + 0.56, 1.5, anchor.z]} rotation={[0, Math.PI / 2, 0]}>
      {/* Board Backing */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[3.7, 1.65, 0.08]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <boxGeometry args={[3.52, 1.48, 0.02]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.65} />
      </mesh>

      {/* Column headers and ticket cards */}
      {COLUMNS.map((col) => {
        const colTickets = tickets.filter((t) => t.status === col.status);
        return (
          <group key={col.status} position={[col.xOffset, 0, 0.065]}>
            {/* Column header bar */}
            <mesh position={[0, 0.56, 0]}>
              <boxGeometry args={[0.98, 0.14, 0.02]} />
              <meshStandardMaterial color={col.color} />
            </mesh>
            {/* Ticket cards in 3D */}
            {colTickets.slice(0, 4).map((ticket, i) => (
              <group key={ticket.id} position={[0, 0.32 - i * 0.24, 0.015]}>
                <mesh>
                  <boxGeometry args={[0.9, 0.18, 0.025]} />
                  <meshStandardMaterial color="#e2e8f0" />
                </mesh>
                <mesh position={[-0.39, 0, 0.015]}>
                  <boxGeometry args={[0.08, 0.16, 0.01]} />
                  <meshStandardMaterial color={AGENT_COLORS[ticket.assigneeId] ?? '#3b82f6'} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {/* Live crisp Kanban Wall header HUD */}
      <Html
        position={[0, 1.05, 0.08]}
        center
        distanceFactor={16}
        zIndexRange={[25, 16]}
        portal={htmlPortal as RefObject<HTMLElement>}
      >
        <div
          className="pointer-events-none select-none flex items-center gap-2 px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bg-panel)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <span>Kanban Wall</span>
          <span className="font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
            To Do: {todoCount}
          </span>
          <span className="font-mono-tabular" style={{ color: 'var(--status-thinking)' }}>
            Progress: {progCount}
          </span>
          <span className="font-mono-tabular" style={{ color: 'var(--status-working)' }}>
            Done: {doneCount}
          </span>
        </div>
      </Html>
    </group>
  );
}
