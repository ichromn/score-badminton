import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

interface ObsIntegrationPanelProps {
  courtId: string;
  onSelectCourt: (courtId: string) => void;
}

const COURTS = [
  { id: 'court-1', label: 'Lapangan 1' },
  { id: 'court-2', label: 'Lapangan 2' },
  { id: 'court-3', label: 'Lapangan 3' },
];

const SHORTCUTS = [
  { key: 'Q / Panah Kiri', action: 'Tambah +1 poin untuk tim di sisi kiri' },
  { key: 'P / Panah Kanan', action: 'Tambah +1 poin untuk tim di sisi kanan' },
  { key: 'Z / Backspace', action: 'Undo poin terakhir' },
  { key: 'S', action: 'Pindahkan posisi servis (Tim A ↔ Tim B)' },
  { key: 'X', action: 'Tukar sisi kiri/kanan lapangan' },
  { key: 'Spasi', action: 'Mulai / jeda timer pertandingan' },
  { key: 'H', action: 'Tampilkan / sembunyikan papan skor di OBS' },
];

export function ObsIntegrationPanel({ courtId, onSelectCourt }: ObsIntegrationPanelProps) {
  const [copiedType, setCopiedType] = useState<'transparent' | 'chroma' | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const transparentUrl = `${origin}/overlay?court=${encodeURIComponent(courtId)}`;
  const chromaUrl = `${origin}/overlay?court=${encodeURIComponent(courtId)}&bg=chroma`;

  const copyUrl = async (url: string, type: 'transparent' | 'chroma') => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white">
            Integrasi OBS Studio (Browser Source)
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Hubungkan papan skor ke OBS Studio agar skor pertandingan Game 30 tampil langsung di atas video siaran.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#131924] p-1">
          {COURTS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCourt(c.id)}
              className={`h-8 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                courtId === c.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* URL Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#131924] p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-base font-bold text-white">
              URL Browser Source (Latar Transparan)
            </h3>
            <span className="text-xs font-medium text-emerald-400">Direkomendasikan</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Latar belakang otomatis transparan di OBS Studio tanpa perlu filter Color Key / Chroma Key.
          </p>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0b0f17] p-2.5">
            <code className="min-w-0 flex-1 truncate font-mono text-xs text-slate-200">
              {transparentUrl}
            </code>
            <button
              type="button"
              onClick={() => copyUrl(transparentUrl, 'transparent')}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap"
            >
              {copiedType === 'transparent' ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin URL
                </>
              )}
            </button>
            <a
              href={transparentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-white/10 bg-[#182030] px-3 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Buka
            </a>
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-white/10 bg-[#131924] p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-base font-bold text-white">
              URL Alternatif (Chroma Key Hijau)
            </h3>
            <span className="text-xs font-medium text-slate-400">Opsional</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Gunakan tautan ini jika Anda melakukan capture jendela browser atau memakai filter Chroma Key (#00FF00).
          </p>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0b0f17] p-2.5">
            <code className="min-w-0 flex-1 truncate font-mono text-xs text-slate-200">
              {chromaUrl}
            </code>
            <button
              type="button"
              onClick={() => copyUrl(chromaUrl, 'chroma')}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-white/15 bg-slate-800 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-700 whitespace-nowrap"
            >
              {copiedType === 'chroma' ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin URL
                </>
              )}
            </button>
            <a
              href={chromaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-white/10 bg-[#182030] px-3 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Buka
            </a>
          </div>
        </div>
      </div>

      {/* Step-by-Step Guide & Keyboard Shortcuts */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#131924] p-6 lg:col-span-7">
          <h3 className="font-display text-base font-bold text-white">
            Langkah Pemasangan di OBS Studio
          </h3>
          <ol className="space-y-3.5 text-sm text-slate-300">
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-emerald-400">01.</span>
              <span>
                Buka OBS Studio, pilih Scene siaran pertandingan Anda, lalu klik ikon{' '}
                <strong className="text-white">+</strong> pada panel <strong className="text-white">Sources</strong> dan pilih{' '}
                <strong className="text-white">Browser</strong>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-emerald-400">02.</span>
              <span>
                Tempel <strong className="text-white">URL Browser Source (Latar Transparan)</strong> di atas ke kolom{' '}
                <strong className="text-white">URL</strong>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-emerald-400">03.</span>
              <span>
                Atur ukuran kanvas ke <strong className="font-mono text-white">Width: 1920</strong> dan{' '}
                <strong className="font-mono text-white">Height: 1080</strong> (atau sesuai resolusi kanvas OBS Anda, misalnya 1280 × 720). Centang{' '}
                <strong className="text-white">Use custom frame rate</strong> dan isi <strong className="font-mono text-white">60 FPS</strong> agar animasi skor mulus.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-emerald-400">04.</span>
              <span>
                Pastikan posisi source Browser berada di urutan paling atas di daftar Sources agar papan skor tidak tertutup kamera lapangan.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-bold text-emerald-400">05.</span>
              <span>
                Kendalikan skor dari tab <strong className="text-white">Konsol Skor</strong> (bisa dari laptop operator maupun HP wasit di pinggir lapangan). Setiap perubahan langsung tersinkron ke OBS secara real-time.
              </span>
            </li>
          </ol>
        </div>

        <div className="space-y-4 rounded-xl border border-white/10 bg-[#131924] p-6 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-white">
            Pintasan Keyboard Operator
          </h3>
          <div className="divide-y divide-white/10">
            {SHORTCUTS.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 py-2.5 text-sm"
              >
                <span className="text-slate-300">{item.action}</span>
                <kbd className="shrink-0 rounded border border-white/15 bg-[#0b0f17] px-2 py-1 font-mono text-xs font-semibold text-slate-200">
                  {item.key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
