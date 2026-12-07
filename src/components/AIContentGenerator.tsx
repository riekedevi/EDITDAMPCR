import React, { useState } from 'react';
import { Check, Copy, Layers, Loader2, RefreshCw, Save, Sparkles } from 'lucide-react';
import {
  AIGeneratedPackage,
  AudienceType,
  CommunicationStyle,
  ContentCategory,
  RegionName,
  SocialPlatform,
} from '../types/studio';
import { callGenerateSingleContent } from '../services/aiService';

const PLATFORMS: SocialPlatform[] = ['Instagram', 'TikTok', 'Threads', 'Facebook', 'WhatsApp'];
const REGIONS: RegionName[] = ['Solo', 'Sragen', 'Sukoharjo', 'Karanganyar', 'Boyolali', 'Klaten', 'Jogja'];
const CATEGORIES: ContentCategory[] = [
  'Edukasi / Cara Sehat',
  'Testimoni Klien',
  'Promosi Layanan',
  'Informasi Layanan',
  'Storytelling',
  'Mitos vs Fakta',
  'Team Introduction',
  'Daily Activity',
  'FAQ',
  'Announcement',
  'Engagement',
  'Quiz / Polling',
  'Campaign / Hari Nasional',
  'Recruitment',
  'Appreciation',
  'Special Promotion',
  'WhatsApp Status',
];
const AUDIENCES: AudienceType[] = [
  'Keluarga pasien',
  'Pasien / klien',
  'Lansia dan keluarga',
  'Orang tua',
  'Calon klien',
  'Calon anggota tim',
];
const TONES: CommunicationStyle[] = [
  'Professional',
  'Friendly',
  'Educational',
  'Informative',
  'Persuasive',
  'Storytelling',
  'Casual',
  'Trendy',
  'Soft Selling',
  'Formal',
];

interface Props {
  onSendToEditor: (
    pkg: AIGeneratedPackage,
    meta: { platform: SocialPlatform; category: ContentCategory; region: RegionName; topic: string }
  ) => void;
  onSaveToHistoryAndProject: (
    pkg: AIGeneratedPackage,
    meta: { platform: SocialPlatform; category: ContentCategory; region: RegionName; topic: string }
  ) => Promise<void>;
}

export const AIContentGenerator: React.FC<Props> = ({
  onSendToEditor,
  onSaveToHistoryAndProject,
}) => {
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram');
  const [category, setCategory] = useState<ContentCategory>('Edukasi / Cara Sehat');
  const [region, setRegion] = useState<RegionName>('Solo');
  const [audience, setAudience] = useState<AudienceType>('Keluarga pasien');
  const [tone, setTone] = useState<CommunicationStyle>('Educational');
  const [topic, setTopic] = useState('');
  const [goal, setGoal] = useState('');
  const [keyMessage, setKeyMessage] = useState('');
  const [serviceInfo, setServiceInfo] = useState('');
  const [cta, setCta] = useState('Konsultasi hangat bersama tim Dampingcare di dampingcare.web.id');
  const [slideCount, setSlideCount] = useState(5);
  const [keywords, setKeywords] = useState('');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AIGeneratedPackage | null>(null);

  const generate = async () => {
    if (!topic.trim()) {
      setError('Topik konten wajib diisi terlebih dahulu.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await callGenerateSingleContent({
        platform,
        category,
        region,
        audience,
        tone,
        topic,
        goal,
        keyMessage,
        serviceInfo,
        cta,
        slideCount,
        keywords,
        notes,
      });
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghasilkan konten');
    } finally {
      setLoading(false);
    }
  };

  const copyText = (key: string, value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="grid gap-6 p-6 lg:grid-cols-12">
      {/* Input Form */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">AI Content Generator</h1>
          <p className="mt-1 text-xs text-slate-500">
            Menyusun ide, copywriting, slide carousel, caption, dan arahan visual tanpa mengarang tarif atau klaim medis.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="block font-medium text-slate-700">
            Platform
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-slate-900"
            >
              {PLATFORMS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="block font-medium text-slate-700">
            Wilayah
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value as RegionName)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-slate-900"
            >
              {REGIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="block font-medium text-slate-700">
            Kategori Konten
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ContentCategory)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-slate-900"
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block font-medium text-slate-700">
            Target Audiens
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as AudienceType)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-slate-900"
            >
              {AUDIENCES.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="block font-medium text-slate-700">
            Gaya Bahasa
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as CommunicationStyle)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-slate-900"
            >
              {TONES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="block font-medium text-slate-700">
            Jumlah Slide
            <input
              type="number"
              min={1}
              max={10}
              value={slideCount}
              onChange={(e) => setSlideCount(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 tabular-nums"
            />
          </label>
        </div>

        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topik konten (wajib), misal: Persiapan mendampingi lansia kontrol poli..."
          className="w-full rounded-xl border border-slate-200 p-3 text-sm"
        />
        <input
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Tujuan konten (edukasi, kesadaran layanan, ajakan konsultasi)..."
          className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
        />
        <input
          value={keyMessage}
          onChange={(e) => setKeyMessage(e.target.value)}
          placeholder="Pesan utama yang ingin disampaikan..."
          className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
        />
        <textarea
          value={serviceInfo}
          onChange={(e) => setServiceInfo(e.target.value)}
          rows={2}
          placeholder="Informasi layanan resmi (opsional — tarif/jam/cakupan jika ingin dicantumkan)..."
          className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
        />
        <input
          value={cta}
          onChange={(e) => setCta(e.target.value)}
          placeholder="Call to Action (CTA)..."
          className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="Keyword utama..."
            className="rounded-xl border border-slate-200 p-2.5 text-xs"
          />
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan tambahan..."
            className="rounded-xl border border-slate-200 p-2.5 text-xs"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <button
          onClick={generate}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? 'Menyusun Konten...' : 'Generate Content'}
        </button>
      </div>

      {/* Editable AI Output */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
        {!result ? (
          <div className="flex min-h-[460px] flex-col items-center justify-center text-center text-slate-400">
            <Sparkles className="mb-3 h-7 w-7 text-[#F8BBD0]" />
            <p className="text-sm font-semibold text-slate-700">Belum ada konten yang dihasilkan</p>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Isi topik di panel kiri lalu klik Generate Content untuk membuat naskah lengkap yang siap diedit atau dikirim ke Design Editor.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-bold text-slate-900">Hasil Konten Siap Edit</h2>
                <p className="text-xs text-slate-500">
                  {platform} · {category} · {region}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={generate}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Regenerate
                </button>
                <button
                  onClick={() => copyText('caption', result.caption)}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                >
                  {copiedKey === 'caption' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy Caption
                </button>
                <button
                  onClick={() => copyText('tags', result.hashtags.join(' '))}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                >
                  {copiedKey === 'tags' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy Hashtags
                </button>
                <button
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await onSaveToHistoryAndProject(result, { platform, category, region, topic });
                    } finally {
                      setSaving(false);
                    }
                  }}
                  disabled={saving}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                >
                  <Save className="h-3.5 w-3.5" /> {saving ? 'Menyimpan...' : 'Save Project'}
                </button>
                <button
                  onClick={() => onSendToEditor(result, { platform, category, region, topic })}
                  className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#F8BBD0] to-[#B3E5FC] px-3.5 py-1.5 text-xs font-semibold text-slate-900"
                >
                  <Layers className="h-3.5 w-3.5" /> Send to Design Editor
                </button>
              </div>
            </div>

            {result.contentIdeas?.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-600">Ide Sudut Pandang</span>
                <ul className="list-disc pl-5 text-xs text-slate-700">
                  {result.contentIdeas.map((idea, i) => (
                    <li key={i}>{idea}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-600">
                Headline
                <input
                  value={result.headline}
                  onChange={(e) => setResult({ ...result, headline: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm font-bold text-slate-900"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Subheadline
                <input
                  value={result.subheadline}
                  onChange={(e) => setResult({ ...result, subheadline: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-900"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold text-slate-600">
              Main Copywriting
              <textarea
                value={result.mainCopywriting}
                onChange={(e) => setResult({ ...result, mainCopywriting: e.target.value })}
                rows={3}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs font-normal text-slate-800"
              />
            </label>

            <div>
              <span className="text-xs font-semibold text-slate-600">Slide-by-Slide Content</span>
              <div className="mt-1.5 space-y-2">
                {result.slides.map((sl, i) => (
                  <div key={sl.slideNumber} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="font-bold text-slate-800 tabular-nums">Slide {sl.slideNumber}</span>
                      <span className="text-[11px] text-slate-500">Visual: {sl.visualNote}</span>
                    </div>
                    <input
                      value={sl.title}
                      onChange={(e) => {
                        const next = [...result.slides];
                        next[i] = { ...sl, title: e.target.value };
                        setResult({ ...result, slides: next });
                      }}
                      className="mb-1.5 w-full rounded-lg border border-slate-200 bg-white p-2 font-semibold"
                    />
                    <textarea
                      value={sl.body}
                      onChange={(e) => {
                        const next = [...result.slides];
                        next[i] = { ...sl, body: e.target.value };
                        setResult({ ...result, slides: next });
                      }}
                      rows={2}
                      className="w-full rounded-lg border border-slate-200 bg-white p-2"
                    />
                  </div>
                ))}
              </div>
            </div>

            <label className="block text-xs font-semibold text-slate-600">
              Caption & CTA
              <textarea
                value={result.caption}
                onChange={(e) => setResult({ ...result, caption: e.target.value })}
                rows={4}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs font-normal text-slate-800"
              />
            </label>

            <div className="space-y-1 border-t border-slate-200 pt-3 text-xs text-slate-600">
              <p>
                <strong className="text-slate-900">Visual Concept:</strong> {result.visualConcept}
              </p>
              <p>
                <strong className="text-slate-900">Layout & Template:</strong> {result.layoutRecommendation} · {result.templateRecommendation}
              </p>
              <p className="pt-1 font-medium text-slate-800">{result.hashtags.join(' ')}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
