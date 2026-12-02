import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import {
  RULE_PRESETS,
  type MatchAction,
  type MatchMode,
  type MatchState,
  type RulePreset,
} from '../shared/badminton.ts';

interface MatchSetupPanelProps {
  state: MatchState;
  onDispatch: (action: MatchAction) => Promise<void>;
}

const JERSEY_COLORS = [
  { label: 'Biru Royal', hex: '#2563EB' },
  { label: 'Merah Crimson', hex: '#DC2626' },
  { label: 'Zamrud', hex: '#059669' },
  { label: 'Kuning Amber', hex: '#D97706' },
  { label: 'Cyan', hex: '#0891B2' },
  { label: 'Indigo', hex: '#4F46E5' },
  { label: 'Oranye', hex: '#EA580C' },
  { label: 'Abu Slate', hex: '#475569' },
];

const CATEGORIES = [
  'GANDA PUTRA',
  'GANDA PUTRI',
  'GANDA CAMPURAN',
  'TUNGGAL PUTRA',
  'TUNGGAL PUTRI',
  'VETERAN',
];

export function MatchSetupPanel({ state, onDispatch }: MatchSetupPanelProps) {
  const [tournamentTitle, setTournamentTitle] = useState(state.tournamentTitle);
  const [courtLabel, setCourtLabel] = useState(state.courtLabel);
  const [matchCategory, setMatchCategory] = useState(state.matchCategory);
  const [mode, setMode] = useState<MatchMode>(state.mode);
  const [rulePreset, setRulePreset] = useState<RulePreset>(state.rulePreset);
  const [bestOf, setBestOf] = useState<1 | 3>(state.bestOf);

  const [teamAPlayer1, setTeamAPlayer1] = useState(state.teamA.player1);
  const [teamAPlayer2, setTeamAPlayer2] = useState(state.teamA.player2);
  const [teamACode, setTeamACode] = useState(state.teamA.code);
  const [teamAColor, setTeamAColor] = useState(state.teamA.color);

  const [teamBPlayer1, setTeamBPlayer1] = useState(state.teamB.player1);
  const [teamBPlayer2, setTeamBPlayer2] = useState(state.teamB.player2);
  const [teamBCode, setTeamBCode] = useState(state.teamB.code);
  const [teamBColor, setTeamBColor] = useState(state.teamB.color);

  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setTournamentTitle(state.tournamentTitle);
    setCourtLabel(state.courtLabel);
    setMatchCategory(state.matchCategory);
    setMode(state.mode);
    setRulePreset(state.rulePreset);
    setBestOf(state.bestOf);
    setTeamAPlayer1(state.teamA.player1);
    setTeamAPlayer2(state.teamA.player2);
    setTeamACode(state.teamA.code);
    setTeamAColor(state.teamA.color);
    setTeamBPlayer1(state.teamB.player1);
    setTeamBPlayer2(state.teamB.player2);
    setTeamBCode(state.teamB.code);
    setTeamBColor(state.teamB.color);
  }, [state.courtId, state.updatedAt]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onDispatch({
      type: 'UPDATE_INFO',
      payload: {
        tournamentTitle: tournamentTitle.trim() || 'TURNAMEN BULUTANGKIS',
        courtLabel: courtLabel.trim() || 'LAPANGAN 1',
        matchCategory: matchCategory.trim() || 'PERTANDINGAN',
        mode,
        rulePreset,
        bestOf,
        teamA: {
          player1: teamAPlayer1,
          player2: teamAPlayer2,
          code: teamACode.toUpperCase().slice(0, 6) || 'TIM A',
          color: teamAColor,
        },
        teamB: {
          player1: teamBPlayer1,
          player2: teamBPlayer2,
          code: teamBCode.toUpperCase().slice(0, 6) || 'TIM B',
          color: teamBColor,
        },
      },
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white">
            Pengaturan Tim &amp; Aturan Game 30
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Perubahan nama pemain, warna jersey, dan sistem poin langsung diperbarui di OBS Overlay.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400">
              <Check className="h-4 w-4" />
              Tersimpan ke OBS
            </span>
          )}
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0"
          >
            Simpan Pengaturan
          </button>
        </div>
      </div>

      {/* Section 1: Match & Rule Configuration */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <h3 className="font-display text-sm font-semibold text-slate-200">
            Informasi Pertandingan
          </h3>

          <div className="space-y-4 rounded-xl border border-white/10 bg-[#131924] p-5">
            <div>
              <label
                htmlFor="tournamentTitle"
                className="block text-xs font-medium text-slate-400"
              >
                Judul Turnamen / Header OBS
              </label>
              <input
                id="tournamentTitle"
                type="text"
                value={tournamentTitle}
                onChange={(e) => setTournamentTitle(e.target.value)}
                placeholder="Contoh: KEJUARAAN PB SUDIRMAN CUP 2026"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="courtLabel"
                  className="block text-xs font-medium text-slate-400"
                >
                  Label Lapangan
                </label>
                <input
                  id="courtLabel"
                  type="text"
                  value={courtLabel}
                  onChange={(e) => setCourtLabel(e.target.value)}
                  placeholder="LAPANGAN 1"
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="matchCategory"
                  className="block text-xs font-medium text-slate-400"
                >
                  Kategori Pertandingan
                </label>
                <input
                  id="matchCategory"
                  type="text"
                  list="badminton-categories"
                  value={matchCategory}
                  onChange={(e) => setMatchCategory(e.target.value)}
                  placeholder="GANDA PUTRA"
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <datalist id="badminton-categories">
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-medium text-slate-400">
                  Jenis Nomor
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-[#0b0f17] p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setMode('doubles')}
                    className={`h-9 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      mode === 'doubles'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Ganda (2v2)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('singles')}
                    className={`h-9 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      mode === 'singles'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Tunggal (1v1)
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-400">
                  Format Set
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-[#0b0f17] p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setBestOf(1)}
                    className={`h-9 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      bestOf === 1
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    1 Set Langsung
                  </button>
                  <button
                    type="button"
                    onClick={() => setBestOf(3)}
                    className={`h-9 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      bestOf === 3
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Best of 3
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-6">
          <h3 className="font-display text-sm font-semibold text-slate-200">
            Sistem Skor &amp; Aturan Game
          </h3>
          <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#131924]">
            {(Object.keys(RULE_PRESETS) as RulePreset[]).map((key) => {
              const def = RULE_PRESETS[key];
              const active = rulePreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRulePreset(key)}
                  className={`flex w-full items-start gap-3.5 p-4 text-left transition-colors ${
                    active ? 'bg-emerald-950/30' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                        : 'border-slate-600 bg-transparent'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-sm font-semibold text-white">
                        {def.label}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
                        Interval {def.interval}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {def.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 2: Team A & Team B */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Team A */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#131924] p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <span
                className="h-3.5 w-3.5 rounded-sm"
                style={{ backgroundColor: teamAColor }}
              />
              <h3 className="font-display text-base font-bold text-white">Tim A</h3>
            </div>
            <span className="font-mono text-xs text-slate-400">Sisi Kiri Awal</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-400">
                {mode === 'doubles' ? 'Nama Pemain 1' : 'Nama Pemain'}
              </label>
              <input
                type="text"
                value={teamAPlayer1}
                onChange={(e) => setTeamAPlayer1(e.target.value)}
                placeholder="Nama pemain 1"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400">
                Kode Klub / Negara
              </label>
              <input
                type="text"
                maxLength={6}
                value={teamACode}
                onChange={(e) => setTeamACode(e.target.value.toUpperCase())}
                placeholder="PB A"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 py-2.5 font-mono text-sm uppercase text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {mode === 'doubles' && (
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Nama Pemain 2
              </label>
              <input
                type="text"
                value={teamAPlayer2}
                onChange={(e) => setTeamAPlayer2(e.target.value)}
                placeholder="Nama pemain 2"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <span className="block text-xs font-medium text-slate-400">
              Warna Penanda Tim di OBS
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {JERSEY_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => setTeamAColor(c.hex)}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-transform ${
                    teamAColor === c.hex
                      ? 'scale-105 border-white ring-2 ring-white/30'
                      : 'border-white/10 opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {teamAColor === c.hex && <Check className="h-4 w-4 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Team B */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#131924] p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <span
                className="h-3.5 w-3.5 rounded-sm"
                style={{ backgroundColor: teamBColor }}
              />
              <h3 className="font-display text-base font-bold text-white">Tim B</h3>
            </div>
            <span className="font-mono text-xs text-slate-400">Sisi Kanan Awal</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-400">
                {mode === 'doubles' ? 'Nama Pemain 1' : 'Nama Pemain'}
              </label>
              <input
                type="text"
                value={teamBPlayer1}
                onChange={(e) => setTeamBPlayer1(e.target.value)}
                placeholder="Nama pemain 1"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400">
                Kode Klub / Negara
              </label>
              <input
                type="text"
                maxLength={6}
                value={teamBCode}
                onChange={(e) => setTeamBCode(e.target.value.toUpperCase())}
                placeholder="PB B"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 py-2.5 font-mono text-sm uppercase text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {mode === 'doubles' && (
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Nama Pemain 2
              </label>
              <input
                type="text"
                value={teamBPlayer2}
                onChange={(e) => setTeamBPlayer2(e.target.value)}
                placeholder="Nama pemain 2"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0b0f17] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <span className="block text-xs font-medium text-slate-400">
              Warna Penanda Tim di OBS
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {JERSEY_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => setTeamBColor(c.hex)}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-transform ${
                    teamBColor === c.hex
                      ? 'scale-105 border-white ring-2 ring-white/30'
                      : 'border-white/10 opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {teamBColor === c.hex && <Check className="h-4 w-4 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
