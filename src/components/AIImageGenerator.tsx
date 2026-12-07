import React, { useState } from 'react';
import { ImagePlus, Info, Loader2, RefreshCw, Save, Sparkles } from 'lucide-react';
import { callGenerateStudioImage } from '../services/aiService';
import { PhotoAsset } from '../types/studio';

interface Props {
  onSaveToLibrary: (blob: Blob, name: string, source: PhotoAsset['source']) => Promise<PhotoAsset>;
  onUseInDesign: (url: string, title: string) => void;
}

export const AIImageGenerator: React.FC<Props> = ({ onSaveToLibrary, onUseInDesign }) => {
  const [prompt, setPrompt] = useState('');
  const [subject, setSubject] = useState('Caregiver mendampingi lansia');
  const [style, setStyle] = useState('Clean editorial photography');
  const [aspectRatio, setAspectRatio] = useState('4:5');
  const [quality, setQuality] = useState<'standard' | 'pro'>('standard');
  const [mood, setMood] = useState('Warm, empathetic, reassuring');
  const [background, setBackground] = useState('Minimalist bright Indonesian living room');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requiresPaidKey, setRequiresPaidKey] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [modelUsed, setModelUsed] = useState('');

  const generate = async () => {
    if (!prompt.trim() && !subject.trim()) {
      setError('Isi prompt atau pilih subjek visual terlebih dahulu.');
      return;
    }
    setLoading(true);
    setError(null);
    setRequiresPaidKey(false);
    try {
      const res = await callGenerateStudioImage({
        prompt: prompt || subject,
        subject,
        style,
        aspectRatio,
        quality,
        mood,
        background,
      });
      setPreviewUrl(`data:${res.mimeType};base64,${res.base64}`);
      setModelUsed(res.modelUsed);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Gagal menghasilkan gambar';
      setError(msg);
      if (msg.toLowerCase().includes('billing') || msg.toLowerCase().includes('berbayar')) {
        setRequiresPaidKey(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (openInEditor: boolean) => {
    if (!previewUrl) return;
    setSaving(true);
    try {
      const res = await fetch(previewUrl);
      const blob = await res.blob();
      const asset = await onSaveToLibrary(blob, `ai_${Date.now()}.png`, 'ai-generated');
      if (openInEditor) {
        onUseInDesign(asset.url, subject);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 p-6 lg:grid-cols-12">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
        <h1 className="text-xl font-bold text-slate-900">AI Image Generator</h1>
        <p className="text-xs text-slate-500">
          Menghasilkan visual pendukung konten Dampingcare melalui Gemini Image Generation API.
        </p>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <p className="flex items-center gap-1.5 font-semibold text-slate-800">
            <Info className="h-3.5 w-3.5" /> Catatan Model Gambar
          </p>
          <p className="mt-1">
            Model <code>gemini-3.1-flash-lite-image</code> dan <code>gemini-nano-banana-2.1</code> memerlukan API key Gemini dengan billing aktif pada panel Secrets AI Studio.
          </p>
        </div>

        <label className="block text-xs font-medium text-slate-700">
          Subjek Visual
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs"
          >
            <option>Caregiver mendampingi lansia</option>
            <option>Pendampingan pasien kontrol rumah sakit</option>
            <option>Personal Care & kesehatan harian</option>
            <option>Baby and Child Care yang hangat</option>
            <option>Aktivitas tim Dampingcare</option>
            <option>Ilustrasi edukasi kesehatan minimalis</option>
          </select>
        </label>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="Deskripsikan adegan visual secara spesifik..."
          className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"
        />

        <div className="grid grid-cols-2 gap-2 text-xs">
          <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="rounded-xl border border-slate-200 p-2.5">
            <option value="4:5">Portrait 4:5 (IG Feed)</option>
            <option value="1:1">Square 1:1</option>
            <option value="9:16">Vertical 9:16 (Story/TikTok/WA)</option>
            <option value="16:9">Landscape 16:9</option>
          </select>
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value as 'standard' | 'pro')}
            className="rounded-xl border border-slate-200 p-2.5"
          >
            <option value="standard">Standard (Flash Lite Image)</option>
            <option value="pro">High Detail (Nano Banana 2.1)</option>
          </select>
        </div>

        <input value={style} onChange={(e) => setStyle(e.target.value)} placeholder="Style..." className="w-full rounded-xl border border-slate-200 p-2.5 text-xs" />
        <input value={mood} onChange={(e) => setMood(e.target.value)} placeholder="Mood..." className="w-full rounded-xl border border-slate-200 p-2.5 text-xs" />
        <input value={background} onChange={(e) => setBackground(e.target.value)} placeholder="Background..." className="w-full rounded-xl border border-slate-200 p-2.5 text-xs" />

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <p>{error}</p>
            {requiresPaidKey && (
              <p className="mt-1 font-semibold">
                Langkah konfigurasi: Buka AI Studio &gt; Settings &gt; Secrets, pilih API key dengan billing aktif, lalu coba kembali.
              </p>
            )}
          </div>
        )}

        <button
          onClick={generate}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? 'Membuat Gambar...' : 'Generate Image'}
        </button>
      </div>

      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
        {!previewUrl ? (
          <div className="text-center text-slate-400">
            <Sparkles className="mx-auto mb-2 h-7 w-7 text-[#B3E5FC]" />
            <p className="text-sm font-medium text-slate-600">Preview gambar AI akan tampil di sini.</p>
          </div>
        ) : (
          <div className="w-full space-y-4 text-center">
            <img
              src={previewUrl}
              alt="AI Generated Visual"
              className="mx-auto max-h-[500px] rounded-2xl border border-slate-200 object-contain"
            />
            <p className="text-[11px] text-slate-500">Model: {modelUsed}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={generate} className="flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium">
                <RefreshCw className="h-3.5 w-3.5" /> Regenerate
              </button>
              <button
                onClick={() => void handleSave(false)}
                disabled={saving}
                className="flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
              >
                <Save className="h-3.5 w-3.5" /> Save to Photo Library
              </button>
              <button
                onClick={() => void handleSave(true)}
                disabled={saving}
                className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#F8BBD0] to-[#B3E5FC] px-4 py-2 text-xs font-semibold text-slate-900"
              >
                <ImagePlus className="h-3.5 w-3.5" /> Use in Design
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
