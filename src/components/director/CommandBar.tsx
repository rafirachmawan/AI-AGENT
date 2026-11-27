import { useState, type FormEvent } from 'react';
import { Send, Sparkles } from 'lucide-react';
import type { MissionPhase } from '@shared/types';

interface CommandBarProps {
  missionText: string | null;
  missionPhase: MissionPhase;
  disabled: boolean;
  onSubmitMission: (text: string) => void;
}

const SAMPLE_MISSION =
  'Bangun halaman landing page waitlist produk SaaS beserta endpoint pendaftaran emailnya.';

const PHASE_LABELS: Record<MissionPhase, string> = {
  idle: 'Siap menerima misi',
  planning: 'Fase 1: Perencanaan (Rafi ke Nadya)',
  executing: 'Fase 2: Eksekusi & Sinkronisasi (Arga & Dimas)',
  review: 'Fase 3: Review di Meeting Zone',
  completed: 'Proyek Selesai & Disetujui',
};

export function CommandBar({
  missionText,
  missionPhase,
  disabled,
  onSubmitMission,
}: CommandBarProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || disabled) return;
    onSubmitMission(trimmed);
    setInput('');
  };

  return (
    <section
      aria-label="Command Bar Director"
      className="border-t px-4 py-3 shrink-0"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Active Mission Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="px-2 py-0.5 rounded font-medium shrink-0"
            style={{
              backgroundColor:
                missionPhase === 'completed'
                  ? 'var(--success-soft)'
                  : missionPhase === 'idle'
                  ? 'var(--bg-surface)'
                  : 'var(--accent-primary-soft)',
              color:
                missionPhase === 'completed'
                  ? 'var(--status-working)'
                  : missionPhase === 'idle'
                  ? 'var(--text-secondary)'
                  : 'var(--accent-focus)',
            }}
          >
            {PHASE_LABELS[missionPhase]}
          </span>
          {missionText && (
            <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
              Misi aktif: {missionText}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSubmitMission(SAMPLE_MISSION)}
          disabled={disabled}
          className="ui-interactive flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs whitespace-nowrap shrink-0 disabled:opacity-50"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-secondary)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--agent-rafi)' }} />
          <span>Coba Demo PRD</span>
        </button>
      </div>

      {/* Prompt Input Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor="director-command-input" className="sr-only">
          Instruksi proyek untuk Rafi Rachmawan
        </label>
        <input
          id="director-command-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={disabled}
          placeholder="Beri instruksi proyek ke Rafi Rachmawan (mis. Buatkan MVP aplikasi pencatat keuangan pribadi)..."
          className="flex-1 min-w-0 h-10 px-3.5 rounded-lg border text-sm placeholder:opacity-60"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        />
        <button
          type="submit"
          disabled={disabled || !input.trim()}
          className="ui-interactive h-10 px-4 rounded-lg text-sm font-medium flex items-center gap-2 shrink-0 disabled:opacity-45"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-primary)',
          }}
        >
          <Send className="w-4 h-4" />
          <span>Kirim Misi</span>
        </button>
      </form>
    </section>
  );
}
