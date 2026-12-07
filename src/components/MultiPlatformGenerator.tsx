import React, { useState } from 'react';
import { Check, Copy, Loader2, Save, Sparkles } from 'lucide-react';
import { callGenerateMultiPlatform } from '../services/aiService';
import { RegionName, SocialPlatform } from '../types/studio';

const ALL_PLATFORMS: SocialPlatform[] = ['Instagram', 'TikTok', 'Threads', 'Facebook', 'WhatsApp'];
const REGIONS: RegionName[] = ['Solo', 'Sragen', 'Sukoharjo', 'Karanganyar', 'Boyolali', 'Klaten', 'Jogja'];

interface Props {
  onSaveAllProjects: (topic: string, region: RegionName, data: Record<string, unknown>) => Promise<void>;
}

export const MultiPlatformGenerator: React.FC<Props> = ({ onSaveAllProjects }) => {
  const [topic, setTopic] = useState('');
  const [region, setRegion] = useState<RegionName>('Solo');
  const [audience, setAudience] = useState('Keluarga pasien');
  const [tone, setTone] = useState('Friendly & Educational');
  const [serviceInfo, setServiceInfo] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>(ALL_PLATFORMS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [output, setOutput] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runGeneration = async (platformsToUse: SocialPlatform[]) => {
    if (!topic.trim()) {
      setError('Masukkan satu topik utama terlebih dahulu.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await callGenerateMultiPlatform({
        topic,
        region,
        audience,
        tone,
        serviceInfo,
        platforms: platformsToUse,
      });
      setOutput(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghasilkan konten multi-platform');
    } finally {
      setLoading(false);
    }
  };

  const copyPayload = (key: string, val: unknown) => {
    const str = typeof val === 'string' ? val : JSON.stringify(val, null, 2);
    void navigator.clipboard.writeText(str);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          One Topic, All Platforms
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Multi-Platform Content Generator</h1>
        <p className="mt-1 text-sm text-slate-500">
          Satu topik diadaptasi secara berbeda untuk Instagram, TikTok (Hook, Storyboard, VO Script), Threads Series, Facebook Poster, dan WhatsApp Broadcast.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Contoh: Tips nyaman mendampingi lansia kontrol rumah sakit..."
            className="rounded-xl border border-slate-200 p-3 text-sm md:col-span-2"
          />
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value as RegionName)}
            className="rounded-xl border border-slate-200 p-3 text-sm"
          >
            {REGIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <input
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            placeholder="Target audiens..."
            className="rounded-xl border border-slate-200 p-3 text-sm"
          />
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <input
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            placeholder="Gaya bahasa..."
            className="rounded-xl border border-slate-200 p-2.5 text-xs"
          />
          <input
            value={serviceInfo}
            onChange={(e) => setServiceInfo(e.target.value)}
            placeholder="Info layanan resmi (opsional)..."
            className="rounded-xl border border-slate-200 p-2.5 text-xs md:col-span-2"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {ALL_PLATFORMS.map((p) => {
            const active = selectedPlatforms.includes(p);
            return (
              <button
                key={p}
                onClick={() =>
                  setSelectedPlatforms((prev) =>
                    prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
                  )
                }
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => runGeneration(ALL_PLATFORMS)}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate All Platforms
          </button>
          <button
            onClick={() => runGeneration(selectedPlatforms)}
            disabled={loading || !selectedPlatforms.length}
            className="rounded-xl border border-slate-200 bg-[#E1F5FE] px-4 py-2.5 text-xs font-semibold text-slate-900 disabled:opacity-50"
          >
            Generate Selected Platform
          </button>
          {output && (
            <>
              <button
                onClick={() => copyPayload('all', output)}
                className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
              >
                {copiedKey === 'all' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                Copy All
              </button>
              <button
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onSaveAllProjects(topic, region, output);
                  } finally {
                    setSaving(false);
                  }
                }}
                disabled={saving}
                className="flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5" /> {saving ? 'Menyimpan...' : 'Save All Projects'}
              </button>
            </>
          )}
        </div>
      </div>

      {output && (
        <div className="grid gap-4 md:grid-cols-2">
          {Object.entries(output).map(([platformName, details]) => (
            <div key={platformName} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-base font-bold text-slate-900">{platformName}</h3>
                <button
                  onClick={() => copyPayload(platformName, details)}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium"
                >
                  {copiedKey === platformName ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  Copy
                </button>
              </div>
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-700">
                {typeof details === 'string' ? details : JSON.stringify(details, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
