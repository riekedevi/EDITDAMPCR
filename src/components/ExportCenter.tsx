import React, { useEffect, useState } from 'react';
import { Download, FileCheck2, Loader2, RefreshCw } from 'lucide-react';
import { StudioProject } from '../types/studio';
import {
  ExportFormat,
  ResolutionPreset,
  computeTargetDimensions,
  exportSlidesPackage,
  renderSlideToDataUrl,
} from '../services/exportEngine';

interface Props {
  project: StudioProject;
}

const SOCIAL_PRESETS = [
  { label: 'Instagram Portrait (1080×1350)', w: 1080, h: 1350 },
  { label: 'Instagram / FB / WA Square (1080×1080)', w: 1080, h: 1080 },
  { label: 'IG Story / TikTok / WA Status (1080×1920)', w: 1080, h: 1920 },
  { label: 'Threads Portrait (1080×1350)', w: 1080, h: 1350 },
];

export const ExportCenter: React.FC<Props> = ({ project }) => {
  const firstSlide = project.slides[0];
  const [format, setFormat] = useState<ExportFormat>('png');
  const [preset, setPreset] = useState<ResolutionPreset>('4k');
  const [jpgQuality, setJpgQuality] = useState<0.7 | 0.8 | 0.9 | 1.0>(0.9);
  const [transparentBg, setTransparentBg] = useState(false);
  const [exportScope, setExportScope] = useState<'all' | 'current'>('all');
  const [lockRatio, setLockRatio] = useState(true);
  const [customW, setCustomW] = useState(firstSlide?.width || 1080);
  const [customH, setCustomH] = useState(firstSlide?.height || 1350);
  const [filename, setFilename] = useState(
    project.title.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'dampingcare_design'
  );

  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [estimatedKb, setEstimatedKb] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dims = computeTargetDimensions(
    firstSlide.width,
    firstSlide.height,
    preset,
    customW,
    customH
  );

  const loadPreview = () => {
    renderSlideToDataUrl(firstSlide, {
      format: format === 'pdf' ? 'png' : format,
      preset: '720p',
      jpgQuality,
      transparentBg,
      filename,
    })
      .then((res) => {
        setPreviewDataUrl(res.dataUrl);
        const approxBytes = Math.round((res.dataUrl.length * 3) / 4);
        setEstimatedKb(Math.round((approxBytes * Math.pow(dims.multiplier, 1.35)) / 1024));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat preview'));
  };

  useEffect(() => {
    loadPreview();
  }, [project.id, format, transparentBg, jpgQuality, preset, customW, customH]);

  const handleCustomW = (val: number) => {
    setCustomW(val);
    if (lockRatio && firstSlide.width > 0) {
      setCustomH(Math.round((val * firstSlide.height) / firstSlide.width));
    }
  };

  const handleCustomH = (val: number) => {
    setCustomH(val);
    if (lockRatio && firstSlide.height > 0) {
      setCustomW(Math.round((val * firstSlide.width) / firstSlide.height));
    }
  };

  const handleDownload = async () => {
    setExporting(true);
    setError(null);
    try {
      const targetSlides = exportScope === 'all' ? project.slides : [firstSlide];
      await exportSlidesPackage(targetSlides, {
        format,
        preset,
        customWidth: customW,
        customHeight: customH,
        jpgQuality,
        transparentBg,
        filename,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ekspor gagal');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="grid gap-6 p-6 lg:grid-cols-12">
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Export Center (Hingga 4K)</h1>
          <p className="mt-1 text-xs text-slate-500">
            Merender ulang seluruh objek desain asli dengan ketajaman teks terjaga dan rasio aspek proporsional.
          </p>
        </div>

        <label className="block text-xs font-medium text-slate-700">
          Nama File
          <input
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="font-medium text-slate-700">
            Format
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as ExportFormat)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5"
            >
              <option value="png">PNG (Lossless / Tajam)</option>
              <option value="jpg">JPG / JPEG</option>
              <option value="pdf">PDF (Multi-slide)</option>
            </select>
          </label>

          <label className="font-medium text-slate-700">
            Resolusi
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as ResolutionPreset)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5"
            >
              <option value="720p">720p HD</option>
              <option value="1080p">Full HD 1080p</option>
              <option value="2k">2K / 1440p</option>
              <option value="4k">4K UHD / 2160p (Proporsional)</option>
              <option value="original">Original Canvas Size</option>
              <option value="custom">Custom Resolution</option>
            </select>
          </label>
        </div>

        <div>
          <span className="text-xs font-medium text-slate-700">Social Media Presets</span>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {SOCIAL_PRESETS.map((sp) => (
              <button
                key={sp.label}
                onClick={() => {
                  setPreset('custom');
                  setCustomW(sp.w);
                  setCustomH(sp.h);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-left text-[11px] text-slate-700 hover:bg-slate-50"
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>

        {preset === 'custom' && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <label>
                Width (px)
                <input
                  type="number"
                  min={100}
                  max={6000}
                  value={customW}
                  onChange={(e) => handleCustomW(Number(e.target.value))}
                  className="mt-1 w-full rounded border bg-white p-1.5 font-mono tabular-nums"
                />
              </label>
              <label>
                Height (px)
                <input
                  type="number"
                  min={100}
                  max={6000}
                  value={customH}
                  onChange={(e) => handleCustomH(Number(e.target.value))}
                  className="mt-1 w-full rounded border bg-white p-1.5 font-mono tabular-nums"
                />
              </label>
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} />
              Maintain Aspect Ratio
            </label>
          </div>
        )}

        {format === 'jpg' && (
          <label className="block text-xs font-medium text-slate-700">
            Kualitas JPG
            <select
              value={jpgQuality}
              onChange={(e) => setJpgQuality(Number(e.target.value) as 0.7 | 0.8 | 0.9 | 1.0)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5"
            >
              <option value={0.7}>70%</option>
              <option value={0.8}>80%</option>
              <option value={0.9}>90%</option>
              <option value={1}>100% (Maximum Quality)</option>
            </select>
          </label>
        )}

        {format === 'png' && (
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={transparentBg} onChange={(e) => setTransparentBg(e.target.checked)} />
            Transparent PNG Background
          </label>
        )}

        <div className="flex gap-2 text-xs">
          <button
            onClick={() => setExportScope('all')}
            className={`flex-1 rounded-xl border py-2 font-semibold ${
              exportScope === 'all' ? 'bg-slate-900 text-white' : 'border-slate-200'
            }`}
          >
            All Slides ({project.slides.length}) {project.slides.length > 1 && format !== 'pdf' ? '· ZIP' : ''}
          </button>
          <button
            onClick={() => setExportScope('current')}
            className={`flex-1 rounded-xl border py-2 font-semibold ${
              exportScope === 'current' ? 'bg-slate-900 text-white' : 'border-slate-200'
            }`}
          >
            Current Slide
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <p className="flex items-center gap-1.5 font-semibold text-slate-900">
            <FileCheck2 className="h-4 w-4 text-sky-600" /> Ringkasan Export
          </p>
          <p className="mt-1 tabular-nums">
            Dimensi Output: <strong>{dims.width} × {dims.height} px</strong> ({dims.multiplier.toFixed(2)}×)
          </p>
          <p className="tabular-nums">
            Format: <strong>{format.toUpperCase()}</strong>
            {estimatedKb ? ` · Perkiraan ukuran: ~${estimatedKb} KB` : ''}
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={loadPreview}
            className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-3 text-xs font-medium hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button
            onClick={() => void handleDownload()}
            disabled={exporting}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exporting ? 'Merender Resolusi Tinggi...' : 'Download File'}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
        {previewDataUrl ? (
          <img
            src={previewDataUrl}
            alt="Export Preview"
            className="max-h-[560px] rounded-xl border border-slate-200 object-contain shadow-sm"
          />
        ) : (
          <p className="text-sm text-slate-400">Menyiapkan preview ekspor...</p>
        )}
      </div>
    </div>
  );
};
