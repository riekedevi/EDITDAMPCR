import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Canvas,
  Circle,
  FabricImage,
  FabricObject,
  Gradient,
  Line,
  Rect,
  Shadow,
  Textbox,
  Triangle,
  filters,
} from 'fabric';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  BookmarkPlus,
  Copy,
  Download,
  Eye,
  FlipHorizontal,
  FlipVertical,
  Grid,
  Italic,
  Layers,
  Lock,
  Pipette,
  Plus,
  Redo2,
  RotateCw,
  Ruler,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Type as TypeIcon,
  Underline,
  Undo2,
  Unlock,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BrandKit, CanvasSlideData, PhotoAsset, StudioProject } from '../types/studio';
import { STUDIO_FONT_LIBRARY, recommendFontPairing } from '../systems/typographySystem';
import { ColorPalettePreset, DEFAULT_COLOR_PALETTES, hexToRgb, rgbToHex } from '../systems/colorSystem';
import { DesignStyleName, STARTER_STUDIO_PHOTOS, StudioTemplate } from '../systems/templatePresets';

interface DesignEditorProps {
  project: StudioProject;
  photos: PhotoAsset[];
  brandKit: BrandKit;
  onSaveProject: (updated: StudioProject) => Promise<void>;
  onSaveAsTemplate: (tpl: StudioTemplate) => Promise<void>;
  onGoToExport: (project: StudioProject) => void;
}

const CANVAS_PRESETS = [
  { label: 'IG Feed 4:5 (1080×1350)', width: 1080, height: 1350 },
  { label: 'Square 1:1 (1080×1080)', width: 1080, height: 1080 },
  { label: 'Story / TikTok / WA 9:16 (1080×1920)', width: 1080, height: 1920 },
  { label: 'Landscape 16:9 (1920×1080)', width: 1920, height: 1080 },
];

export const DesignEditor: React.FC<DesignEditorProps> = ({
  project,
  photos,
  brandKit,
  onSaveProject,
  onSaveAsTemplate,
  onGoToExport,
}) => {
  const [localProject, setLocalProject] = useState<StudioProject>(project);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [zoom, setZoom] = useState(0.4);
  const [showGrid, setShowGrid] = useState(false);
  const [showRuler, setShowRuler] = useState(false);
  const [showSafeArea, setShowSafeArea] = useState(false);
  const [showAllSlidesModal, setShowAllSlidesModal] = useState(false);
  const [leftTab, setLeftTab] = useState<'text' | 'elements' | 'photos' | 'layers'>('text');
  const [saving, setSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Advanced color states
  const [recentColors, setRecentColors] = useState<string[]>([
    '#F8BBD0',
    '#B3E5FC',
    '#0F172A',
    '#FFFFFF',
    '#DDD6FE',
  ]);
  const [customPalettes, setCustomPalettes] = useState<ColorPalettePreset[]>(DEFAULT_COLOR_PALETTES);
  const [newPaletteColor, setNewPaletteColor] = useState('#F8BBD0');
  const [gradColor1, setGradColor1] = useState('#FCE4EC');
  const [gradColor2, setGradColor2] = useState('#E1F5FE');
  const [gradAngle, setGradAngle] = useState(135);
  const [gradType, setGradType] = useState<'linear' | 'radial'>('linear');
  const [globalReplaceFrom, setGlobalReplaceFrom] = useState('#F8BBD0');
  const [globalReplaceTo, setGlobalReplaceTo] = useState('#B3E5FC');

  const [selectedProps, setSelectedProps] = useState<{
    type: string;
    fill: string;
    stroke: string;
    strokeWidth: number;
    opacity: number;
    angle: number;
    locked: boolean;
    fontFamily?: string;
    fontSize?: number;
    fontWeight?: string;
    fontStyle?: string;
    underline?: boolean;
    textAlign?: string;
    charSpacing?: number;
    lineHeight?: number;
    textBg?: string;
    hasShadow?: boolean;
  } | null>(null);

  const [layersList, setLayersList] = useState<{ index: number; label: string; locked: boolean }[]>([]);

  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const undoStack = useRef<string[]>([]);
  const redoStack = useRef<string[]>([]);
  const isRestoring = useRef(false);

  const activeSlide = localProject.slides[activeSlideIdx] || localProject.slides[0];
  const fontRecommendation = useMemo(
    () => recommendFontPairing(localProject.category),
    [localProject.category]
  );

  useEffect(() => {
    setLocalProject(project);
    setActiveSlideIdx(0);
  }, [project.id]);

  const notify = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2600);
  };

  const trackRecentColor = (hex: string) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    setRecentColors((prev) => [hex.toUpperCase(), ...prev.filter((c) => c !== hex.toUpperCase())].slice(0, 10));
  };

  const snapshotSlideToState = () => {
    const c = fabricRef.current;
    if (!c) return;
    const json = c.toJSON() as Record<string, unknown>;
    setLocalProject((prev) => {
      const nextSlides = [...prev.slides];
      if (!nextSlides[activeSlideIdx]) return prev;
      nextSlides[activeSlideIdx] = {
        ...nextSlides[activeSlideIdx],
        backgroundColor: typeof c.backgroundColor === 'string' ? c.backgroundColor : '#FFFFFF',
        fabricJson: json,
      };
      return { ...prev, slides: nextSlides, updatedAt: new Date().toISOString() };
    });
  };

  const refreshLayers = () => {
    const c = fabricRef.current;
    if (!c) return;
    const objs = c.getObjects();
    setLayersList(
      objs.map((obj, idx) => ({
        index: idx,
        label:
          obj instanceof Textbox
            ? `Teks: "${(obj.text || '').slice(0, 18)}"`
            : `${obj.type} #${idx + 1}`,
        locked: Boolean(obj.lockMovementX),
      }))
    );
  };

  const pushHistory = () => {
    const c = fabricRef.current;
    if (!c || isRestoring.current) return;
    undoStack.current.push(JSON.stringify(c.toJSON()));
    if (undoStack.current.length > 40) undoStack.current.shift();
    redoStack.current = [];
  };

  const readActiveObjectProps = () => {
    const c = fabricRef.current;
    const obj = c?.getActiveObject();
    if (!obj) {
      setSelectedProps(null);
      return;
    }
    const base = {
      type: obj.type,
      fill: typeof obj.fill === 'string' ? obj.fill : '#0F172A',
      stroke: typeof obj.stroke === 'string' ? obj.stroke : '#000000',
      strokeWidth: obj.strokeWidth || 0,
      opacity: obj.opacity ?? 1,
      angle: Math.round(obj.angle || 0),
      locked: Boolean(obj.lockMovementX),
      hasShadow: Boolean(obj.shadow),
    };

    if (obj instanceof Textbox) {
      setSelectedProps({
        ...base,
        fontFamily: obj.fontFamily,
        fontSize: obj.fontSize,
        fontWeight: String(obj.fontWeight || 'normal'),
        fontStyle: obj.fontStyle || 'normal',
        underline: Boolean(obj.underline),
        textAlign: obj.textAlign || 'left',
        charSpacing: obj.charSpacing || 0,
        lineHeight: obj.lineHeight || 1.2,
        textBg: typeof obj.textBackgroundColor === 'string' ? obj.textBackgroundColor : '',
      });
    } else {
      setSelectedProps(base);
    }
  };

  useEffect(() => {
    if (!canvasElRef.current || !activeSlide) return;

    const canvas = new Canvas(canvasElRef.current, {
      width: activeSlide.width,
      height: activeSlide.height,
      backgroundColor: activeSlide.backgroundColor || '#FFFFFF',
      preserveObjectStacking: true,
    });
    fabricRef.current = canvas;

    isRestoring.current = true;
    canvas
      .loadFromJSON(activeSlide.fabricJson || { version: '7.4.0', objects: [] })
      .then(() => {
        canvas.renderAll();
        undoStack.current = [JSON.stringify(canvas.toJSON())];
        redoStack.current = [];
        refreshLayers();
      })
      .finally(() => {
        isRestoring.current = false;
      });

    const onModified = () => {
      pushHistory();
      refreshLayers();
      readActiveObjectProps();
      snapshotSlideToState();
    };

    canvas.on('selection:created', readActiveObjectProps);
    canvas.on('selection:updated', readActiveObjectProps);
    canvas.on('selection:cleared', () => setSelectedProps(null));
    canvas.on('object:modified', onModified);
    canvas.on('object:added', onModified);
    canvas.on('object:removed', onModified);

    return () => {
      canvas.dispose();
      fabricRef.current = null;
    };
  }, [activeSlideIdx, localProject.id]);

  const handleUndo = async () => {
    const c = fabricRef.current;
    if (!c || undoStack.current.length <= 1) return;
    const current = undoStack.current.pop()!;
    redoStack.current.push(current);
    const prev = undoStack.current[undoStack.current.length - 1];
    isRestoring.current = true;
    await c.loadFromJSON(JSON.parse(prev));
    c.renderAll();
    isRestoring.current = false;
    refreshLayers();
    readActiveObjectProps();
    snapshotSlideToState();
  };

  const handleRedo = async () => {
    const c = fabricRef.current;
    if (!c || !redoStack.current.length) return;
    const next = redoStack.current.pop()!;
    undoStack.current.push(next);
    isRestoring.current = true;
    await c.loadFromJSON(JSON.parse(next));
    c.renderAll();
    isRestoring.current = false;
    refreshLayers();
    readActiveObjectProps();
    snapshotSlideToState();
  };

  const addText = (preset: 'heading' | 'subheading' | 'body' | 'highlight') => {
    const c = fabricRef.current;
    if (!c) return;
    const cfg =
      preset === 'heading'
        ? { text: 'Headline Konten', size: 64, weight: '700', font: fontRecommendation.heading.cssFamily }
        : preset === 'subheading'
        ? { text: 'Subjudul Informatif', size: 40, weight: '600', font: fontRecommendation.subheading.cssFamily }
        : preset === 'highlight'
        ? { text: 'POIN PENTING', size: 54, weight: '700', font: fontRecommendation.highlight.cssFamily }
        : { text: 'Tulis isi pesan edukasi atau informasi layanan di sini.', size: 30, weight: '400', font: fontRecommendation.body.cssFamily };

    const tb = new Textbox(cfg.text, {
      left: 100,
      top: 160,
      width: Math.max(300, activeSlide.width - 200),
      fontSize: cfg.size,
      fontWeight: cfg.weight,
      fontFamily: cfg.font,
      fill: '#0F172A',
    });
    c.add(tb);
    c.setActiveObject(tb);
    c.renderAll();
  };

  const addShape = (kind: 'rect' | 'circle' | 'triangle' | 'line' | 'frame') => {
    const c = fabricRef.current;
    if (!c) return;
    let obj: FabricObject;
    if (kind === 'rect') {
      obj = new Rect({ left: 180, top: 240, width: 340, height: 220, rx: 24, ry: 24, fill: '#F8BBD0' });
    } else if (kind === 'frame') {
      obj = new Rect({
        left: 140,
        top: 200,
        width: 480,
        height: 480,
        rx: 28,
        ry: 28,
        fill: 'transparent',
        stroke: '#0F172A',
        strokeWidth: 6,
      });
    } else if (kind === 'circle') {
      obj = new Circle({ left: 220, top: 240, radius: 130, fill: '#B3E5FC' });
    } else if (kind === 'triangle') {
      obj = new Triangle({ left: 220, top: 240, width: 240, height: 220, fill: '#DDD6FE' });
    } else {
      obj = new Line([100, 300, 740, 300], { stroke: '#0F172A', strokeWidth: 6 });
    }
    c.add(obj);
    c.setActiveObject(obj);
    c.renderAll();
  };

  const addImageFromUrl = async (url: string) => {
    const c = fabricRef.current;
    if (!c) return;
    const img = await FabricImage.fromURL(url, { crossOrigin: 'anonymous' });
    const maxW = activeSlide.width * 0.65;
    if ((img.width || 1) > maxW) {
      img.scaleToWidth(maxW);
    }
    img.set({ left: 120, top: 180 });
    c.add(img);
    c.setActiveObject(img);
    c.renderAll();
  };

  const handleDirectImageUpload = (files: FileList | null) => {
    if (!files?.[0]) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void addImageFromUrl(reader.result);
      }
    };
    reader.readAsDataURL(files[0]);
  };

  const updateActiveObj = (patch: Record<string, unknown>) => {
    const c = fabricRef.current;
    const obj = c?.getActiveObject();
    if (!c || !obj) return;
    if (typeof patch.fill === 'string') trackRecentColor(patch.fill);
    obj.set(patch);
    c.renderAll();
    readActiveObjectProps();
    snapshotSlideToState();
  };

  const duplicateActiveObj = async () => {
    const c = fabricRef.current;
    const obj = c?.getActiveObject();
    if (!c || !obj) return;
    const cloned = await obj.clone();
    cloned.set({ left: (obj.left || 0) + 32, top: (obj.top || 0) + 32 });
    c.add(cloned);
    c.setActiveObject(cloned);
    c.renderAll();
  };

  const alignActiveObj = (mode: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    const c = fabricRef.current;
    const obj = c?.getActiveObject();
    if (!c || !obj) return;
    const w = obj.getScaledWidth();
    const h = obj.getScaledHeight();
    if (mode === 'left') obj.set({ left: 48 });
    if (mode === 'center') obj.set({ left: (activeSlide.width - w) / 2 });
    if (mode === 'right') obj.set({ left: activeSlide.width - w - 48 });
    if (mode === 'top') obj.set({ top: 48 });
    if (mode === 'middle') obj.set({ top: (activeSlide.height - h) / 2 });
    if (mode === 'bottom') obj.set({ top: activeSlide.height - h - 48 });
    obj.setCoords();
    c.renderAll();
    snapshotSlideToState();
  };

  const applyGradientBackground = (c1 = gradColor1, c2 = gradColor2, angle = gradAngle, type = gradType) => {
    const c = fabricRef.current;
    if (!c) return;
    const rad = (angle * Math.PI) / 180;
    const grad =
      type === 'linear'
        ? new Gradient({
            type: 'linear',
            coords: {
              x1: 0,
              y1: 0,
              x2: Math.cos(rad) * activeSlide.width,
              y2: Math.sin(rad) * activeSlide.height,
            },
            colorStops: [
              { offset: 0, color: c1 },
              { offset: 1, color: c2 },
            ],
          })
        : new Gradient({
            type: 'radial',
            coords: {
              x1: activeSlide.width / 2,
              y1: activeSlide.height / 2,
              r1: 20,
              x2: activeSlide.width / 2,
              y2: activeSlide.height / 2,
              r2: Math.max(activeSlide.width, activeSlide.height) * 0.65,
            },
            colorStops: [
              { offset: 0, color: c1 },
              { offset: 1, color: c2 },
            ],
          });
    c.backgroundColor = grad;
    c.renderAll();
    snapshotSlideToState();
  };

  const handleEyedropper = async () => {
    const win = window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };
    if (!win.EyeDropper) {
      notify('Browser tidak mendukung Eyedropper API. Gunakan input HEX atau Color Wheel.');
      return;
    }
    try {
      const picker = new win.EyeDropper();
      const { sRGBHex } = await picker.open();
      updateActiveObj({ fill: sRGBHex });
    } catch {
      // User cancelled
    }
  };

  const handleGlobalColorReplace = () => {
    const c = fabricRef.current;
    if (!c) return;
    const fromNorm = globalReplaceFrom.toLowerCase();
    const ok = window.confirm(
      `Ganti seluruh elemen berwarna ${globalReplaceFrom} menjadi ${globalReplaceTo} pada slide ini?`
    );
    if (!ok) return;

    let changed = 0;
    if (typeof c.backgroundColor === 'string' && c.backgroundColor.toLowerCase() === fromNorm) {
      c.backgroundColor = globalReplaceTo;
      changed++;
    }
    c.getObjects().forEach((o) => {
      if (typeof o.fill === 'string' && o.fill.toLowerCase() === fromNorm) {
        o.set('fill', globalReplaceTo);
        changed++;
      }
      if (typeof o.stroke === 'string' && o.stroke.toLowerCase() === fromNorm) {
        o.set('stroke', globalReplaceTo);
        changed++;
      }
    });
    if (changed > 0) {
      pushHistory();
      c.renderAll();
      readActiveObjectProps();
      snapshotSlideToState();
      notify(`${changed} elemen diperbarui ke ${globalReplaceTo}.`);
    } else {
      notify(`Tidak ditemukan objek dengan warna ${globalReplaceFrom}.`);
    }
  };

  const applyImageFilter = (brightness: number, contrast: number, saturation: number) => {
    const c = fabricRef.current;
    const obj = c?.getActiveObject();
    if (!c || !(obj instanceof FabricImage)) return;
    obj.filters = [
      new filters.Brightness({ brightness }),
      new filters.Contrast({ contrast }),
      new filters.Saturation({ saturation }),
    ];
    obj.applyFilters();
    c.renderAll();
    snapshotSlideToState();
  };

  const addNewSlide = () => {
    snapshotSlideToState();
    const blank: CanvasSlideData = {
      id: `slide_${Date.now()}`,
      name: `Slide ${localProject.slides.length + 1}`,
      width: activeSlide.width,
      height: activeSlide.height,
      backgroundColor: '#FFFFFF',
      fabricJson: { version: '7.4.0', objects: [] },
    };
    setLocalProject((p) => ({ ...p, slides: [...p.slides, blank] }));
    setActiveSlideIdx(localProject.slides.length);
  };

  const duplicateCurrentSlide = () => {
    snapshotSlideToState();
    const copy: CanvasSlideData = {
      ...JSON.parse(JSON.stringify(activeSlide)),
      id: `slide_${Date.now()}`,
      name: `${activeSlide.name} (Copy)`,
    };
    const next = [...localProject.slides];
    next.splice(activeSlideIdx + 1, 0, copy);
    setLocalProject((p) => ({ ...p, slides: next }));
    setActiveSlideIdx(activeSlideIdx + 1);
  };

  const moveSlide = (dir: -1 | 1) => {
    const target = activeSlideIdx + dir;
    if (target < 0 || target >= localProject.slides.length) return;
    snapshotSlideToState();
    const next = [...localProject.slides];
    const [moved] = next.splice(activeSlideIdx, 1);
    next.splice(target, 0, moved);
    setLocalProject((p) => ({ ...p, slides: next }));
    setActiveSlideIdx(target);
  };

  const deleteCurrentSlide = () => {
    if (localProject.slides.length <= 1) return;
    if (!window.confirm('Hapus slide ini?')) return;
    const next = localProject.slides.filter((_, idx) => idx !== activeSlideIdx);
    setLocalProject((p) => ({ ...p, slides: next }));
    setActiveSlideIdx(Math.max(0, activeSlideIdx - 1));
  };

  const applyConsistentBranding = () => {
    const c = fabricRef.current;
    if (!c) return;
    const brandBar = new Rect({
      left: 60,
      top: activeSlide.height - 110,
      width: activeSlide.width - 120,
      height: 64,
      rx: 32,
      ry: 32,
      fill: brandKit.primaryColors[0] || '#F8BBD0',
    });
    const brandText = new Textbox(
      `${brandKit.brandName} · ${brandKit.website.replace('https://', '')}`,
      {
        left: 90,
        top: activeSlide.height - 94,
        width: activeSlide.width - 180,
        textAlign: 'center',
        fontSize: 24,
        fontWeight: '700',
        fontFamily: brandKit.bodyFont || "'DM Sans', sans-serif",
        fill: '#0F172A',
      }
    );
    c.add(brandBar, brandText);
    c.renderAll();
    snapshotSlideToState();
    notify('Branding footer ditambahkan (tetap dapat diedit bebas).');
  };

  const handleSave = async () => {
    snapshotSlideToState();
    setSaving(true);
    try {
      await onSaveProject(localProject);
      notify('Proyek tersimpan ke Firestore.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTemplate = async () => {
    const c = fabricRef.current;
    if (!c) return;
    const json = c.toJSON() as { objects?: Record<string, unknown>[] };
    await onSaveAsTemplate({
      id: `tpl_custom_${Date.now()}`,
      name: `${localProject.title} Template`,
      category: localProject.category,
      platform: localProject.platform,
      style: 'Modern Minimalist' as DesignStyleName,
      width: activeSlide.width,
      height: activeSlide.height,
      backgroundColor: typeof c.backgroundColor === 'string' ? c.backgroundColor : '#FFFFFF',
      previewAccent: brandKit.primaryColors[0] || '#F8BBD0',
      objects: json.objects || [],
    });
    notify('Disimpan ke My Templates.');
  };

  const currentRgb = selectedProps ? hexToRgb(selectedProps.fill) : null;
  const activeFontMeta = STUDIO_FONT_LIBRARY.find((f) => f.cssFamily === selectedProps?.fontFamily);

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col bg-slate-100">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <input
            value={localProject.title}
            onChange={(e) => setLocalProject((p) => ({ ...p, title: e.target.value }))}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <select
            value={`${activeSlide.width}x${activeSlide.height}`}
            onChange={(e) => {
              const [w, h] = e.target.value.split('x').map(Number);
              setLocalProject((p) => ({
                ...p,
                slides: p.slides.map((s, idx) =>
                  idx === activeSlideIdx ? { ...s, width: w, height: h } : s
                ),
              }));
              fabricRef.current?.setDimensions({ width: w, height: h });
            }}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700"
          >
            {CANVAS_PRESETS.map((cp) => (
              <option key={cp.label} value={`${cp.width}x${cp.height}`}>
                {cp.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button onClick={handleUndo} title="Undo" className="rounded-lg p-2 hover:bg-slate-100">
            <Undo2 className="h-4 w-4" />
          </button>
          <button onClick={handleRedo} title="Redo" className="rounded-lg p-2 hover:bg-slate-100">
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setShowGrid((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              showGrid ? 'bg-[#E1F5FE] text-slate-900' : 'hover:bg-slate-100'
            }`}
          >
            <Grid className="mr-1 inline h-3.5 w-3.5" /> Grid
          </button>
          <button
            onClick={() => setShowRuler((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              showRuler ? 'bg-[#E1F5FE] text-slate-900' : 'hover:bg-slate-100'
            }`}
          >
            <Ruler className="mr-1 inline h-3.5 w-3.5" /> Ruler
          </button>
          <button
            onClick={() => setShowSafeArea((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              showSafeArea ? 'bg-[#FCE4EC] text-slate-900' : 'hover:bg-slate-100'
            }`}
          >
            <Shield className="mr-1 inline h-3.5 w-3.5" /> Safe Area
          </button>
          <button onClick={() => setZoom((z) => Math.max(0.2, +(z - 0.08).toFixed(2)))} className="rounded-lg p-2 hover:bg-slate-100">
            <ZoomOut className="h-4 w-4" />
          </button>
          <button onClick={() => setZoom(0.4)} className="min-w-[48px] text-center font-mono text-xs font-medium tabular-nums" title="Fit to Screen">
            {Math.round(zoom * 100)}%
          </button>
          <button onClick={() => setZoom((z) => Math.min(1.2, +(z + 0.08).toFixed(2)))} className="rounded-lg p-2 hover:bg-slate-100">
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSaveTemplate}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <BookmarkPlus className="h-3.5 w-3.5" /> Save Template
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" /> {saving ? 'Menyimpan...' : 'Save Project'}
          </button>
          <button
            onClick={() => {
              snapshotSlideToState();
              onGoToExport(localProject);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F8BBD0] to-[#B3E5FC] px-3.5 py-2 text-xs font-semibold text-slate-900 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" /> Export 4K
          </button>
        </div>
      </div>

      {statusNotice && (
        <div className="border-b border-sky-200 bg-sky-50 px-4 py-1.5 text-center text-xs font-medium text-slate-800">
          {statusNotice}
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Left Sidebar */}
        <div className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white lg:w-72 lg:border-b-0 lg:border-r">
          <div className="grid grid-cols-4 border-b border-slate-200 text-xs font-medium">
            {(
              [
                ['text', 'Teks'],
                ['elements', 'Elemen'],
                ['photos', 'Foto'],
                ['layers', 'Layer'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setLeftTab(id)}
                className={`py-2.5 ${
                  leftTab === id ? 'border-b-2 border-slate-900 font-semibold text-slate-900' : 'text-slate-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {leftTab === 'text' && (
              <>
                <div className="space-y-2">
                  <button onClick={() => addText('heading')} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-sm font-bold hover:bg-pink-50">
                    + Tambah Headline
                  </button>
                  <button onClick={() => addText('subheading')} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold hover:bg-sky-50">
                    + Tambah Subheadline
                  </button>
                  <button onClick={() => addText('body')} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100">
                    + Tambah Body Text
                  </button>
                  <button onClick={() => addText('highlight')} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-bold uppercase tracking-wide hover:bg-slate-100">
                    + Highlight Words
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <p className="mb-1 flex items-center gap-1 font-semibold text-slate-900">
                    <Sparkles className="h-3.5 w-3.5 text-slate-700" /> Pairing Font ({fontRecommendation.mood})
                  </p>
                  <p className="text-slate-600">Heading: {fontRecommendation.heading.label}</p>
                  <p className="text-slate-600">Subheading: {fontRecommendation.subheading.label}</p>
                  <p className="text-slate-600">Body: {fontRecommendation.body.label}</p>
                </div>
              </>
            )}

            {leftTab === 'elements' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => addShape('rect')} className="rounded-xl border border-slate-200 p-2.5 text-xs font-medium hover:bg-slate-50">Kotak / Card</button>
                  <button onClick={() => addShape('circle')} className="rounded-xl border border-slate-200 p-2.5 text-xs font-medium hover:bg-slate-50">Lingkaran</button>
                  <button onClick={() => addShape('triangle')} className="rounded-xl border border-slate-200 p-2.5 text-xs font-medium hover:bg-slate-50">Segitiga</button>
                  <button onClick={() => addShape('line')} className="rounded-xl border border-slate-200 p-2.5 text-xs font-medium hover:bg-slate-50">Garis</button>
                  <button onClick={() => addShape('frame')} className="col-span-2 rounded-xl border border-slate-200 p-2.5 text-xs font-medium hover:bg-slate-50">Bingkai / Frame</button>
                </div>

                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <p className="text-xs font-semibold text-slate-800">Gradient Background Editor</p>
                  <div className="flex items-center gap-2 text-xs">
                    <input type="color" value={gradColor1} onChange={(e) => setGradColor1(e.target.value)} className="h-7 w-10 rounded border" />
                    <input type="color" value={gradColor2} onChange={(e) => setGradColor2(e.target.value)} className="h-7 w-10 rounded border" />
                    <select value={gradType} onChange={(e) => setGradType(e.target.value as 'linear' | 'radial')} className="flex-1 rounded border p-1 text-xs">
                      <option value="linear">Linear</option>
                      <option value="radial">Radial</option>
                    </select>
                  </div>
                  <label className="block text-[11px] text-slate-600">
                    Sudut: {gradAngle}°
                    <input type="range" min={0} max={360} value={gradAngle} onChange={(e) => setGradAngle(Number(e.target.value))} className="w-full" />
                  </label>
                  <button onClick={() => applyGradientBackground()} className="w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white">
                    Terapkan Gradien
                  </button>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <button onClick={applyConsistentBranding} className="w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold hover:bg-pink-50">
                    + Sisipkan Brand Footer
                  </button>
                </div>
              </div>
            )}

            {leftTab === 'photos' && (
              <div className="space-y-3">
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleDirectImageUpload(e.target.files)}
                />
                <button
                  onClick={() => uploadInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
                >
                  <Upload className="h-3.5 w-3.5" /> Upload Langsung ke Kanvas
                </button>

                <p className="text-[11px] font-semibold text-slate-500">Galeri Saya</p>
                <div className="grid grid-cols-2 gap-2">
                  {photos.map((ph) => (
                    <button
                      key={ph.id}
                      onClick={() => void addImageFromUrl(ph.url)}
                      className="overflow-hidden rounded-lg border border-slate-200 hover:ring-2 hover:ring-slate-900"
                    >
                      <img src={ph.url} alt={ph.name} referrerPolicy="no-referrer" className="h-20 w-full object-cover" />
                    </button>
                  ))}
                  {STARTER_STUDIO_PHOTOS.map((sp) => (
                    <button
                      key={sp.id}
                      onClick={() => void addImageFromUrl(sp.url)}
                      className="overflow-hidden rounded-lg border border-slate-200 hover:ring-2 hover:ring-slate-900"
                      title={sp.name}
                    >
                      <img src={sp.url} alt={sp.name} referrerPolicy="no-referrer" className="h-20 w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTab === 'layers' && (
              <div className="space-y-1.5">
                {layersList.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada objek di slide ini.</p>
                ) : (
                  layersList.map((layer) => (
                    <button
                      key={layer.index}
                      onClick={() => {
                        const obj = fabricRef.current?.item(layer.index);
                        if (obj) {
                          fabricRef.current?.setActiveObject(obj);
                          fabricRef.current?.renderAll();
                          readActiveObjectProps();
                        }
                      }}
                      className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2 text-left text-xs hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <Layers className="h-3.5 w-3.5 text-slate-400" /> {layer.label}
                      </span>
                      {layer.locked && <Lock className="h-3 w-3 text-amber-600" />}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center Canvas Area */}
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-auto p-6">
          <div
            className="relative bg-white shadow-xl"
            style={{
              width: activeSlide.width * zoom,
              height: activeSlide.height * zoom,
            }}
          >
            {showRuler && (
              <>
                <div className="pointer-events-none absolute -top-5 left-0 right-0 flex justify-between font-mono text-[9px] text-slate-500">
                  <span>0</span>
                  <span>{Math.round(activeSlide.width / 2)}</span>
                  <span>{activeSlide.width}px</span>
                </div>
                <div className="pointer-events-none absolute -left-8 bottom-0 top-0 flex flex-col justify-between font-mono text-[9px] text-slate-500">
                  <span>0</span>
                  <span>{activeSlide.height}</span>
                </div>
              </>
            )}

            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                width: activeSlide.width,
                height: activeSlide.height,
              }}
            >
              <canvas ref={canvasElRef} />
            </div>

            {showGrid && (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(15,23,42,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.08) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />
            )}

            {showSafeArea && (
              <div className="pointer-events-none absolute inset-[8%] border-2 border-dashed border-pink-400/80" />
            )}
          </div>

          {/* Carousel Strip */}
          <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2">
            {localProject.slides.map((sl, idx) => (
              <button
                key={sl.id}
                onClick={() => {
                  snapshotSlideToState();
                  setActiveSlideIdx(idx);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  idx === activeSlideIdx
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Slide {idx + 1}
              </button>
            ))}
            <button onClick={addNewSlide} className="rounded-xl border border-dashed border-slate-300 px-2.5 py-1.5 text-xs hover:bg-slate-50">
              <Plus className="inline h-3.5 w-3.5" /> Slide
            </button>
            <button onClick={() => moveSlide(-1)} title="Geser Kiri" className="rounded-lg p-1.5 hover:bg-slate-100">
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => moveSlide(1)} title="Geser Kanan" className="rounded-lg p-1.5 hover:bg-slate-100">
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button onClick={duplicateCurrentSlide} title="Duplikat Slide" className="rounded-lg p-1.5 hover:bg-slate-100">
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => setShowAllSlidesModal(true)} title="Preview Semua Slide" className="rounded-lg p-1.5 hover:bg-slate-100">
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button onClick={deleteCurrentSlide} title="Hapus Slide" className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right Properties Panel */}
        <div className="w-full shrink-0 overflow-y-auto border-t border-slate-200 bg-white p-4 lg:w-80 lg:border-l lg:border-t-0">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Properties & Color Studio
          </h3>

          {/* Background & Palettes */}
          <div className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Background Kanvas</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    if (!fabricRef.current) return;
                    fabricRef.current.backgroundColor = 'transparent';
                    fabricRef.current.renderAll();
                    snapshotSlideToState();
                  }}
                  className="rounded border bg-white px-2 py-1 text-[10px] font-medium"
                >
                  Transparan
                </button>
                <input
                  type="color"
                  value={
                    typeof fabricRef.current?.backgroundColor === 'string' &&
                    fabricRef.current.backgroundColor !== 'transparent'
                      ? fabricRef.current.backgroundColor
                      : '#FFFFFF'
                  }
                  onChange={(e) => {
                    if (!fabricRef.current) return;
                    fabricRef.current.backgroundColor = e.target.value;
                    fabricRef.current.renderAll();
                    trackRecentColor(e.target.value);
                    snapshotSlideToState();
                  }}
                  className="h-7 w-9 cursor-pointer rounded border"
                />
              </div>
            </div>

            <div>
              <p className="mb-1 text-[11px] font-medium text-slate-600">Warna Baru Dipakai</p>
              <div className="flex flex-wrap gap-1.5">
                {recentColors.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => updateActiveObj({ fill: hex })}
                    title={hex}
                    className="h-5 w-5 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-600">Palet Preset & Custom</span>
                <div className="flex items-center gap-1">
                  <input type="color" value={newPaletteColor} onChange={(e) => setNewPaletteColor(e.target.value)} className="h-4 w-5 border" />
                  <button
                    onClick={() =>
                      setCustomPalettes((prev) =>
                        prev.map((p, i) =>
                          i === 0 ? { ...p, colors: [...p.colors.slice(0, 7), newPaletteColor] } : p
                        )
                      )
                    }
                    className="text-[10px] font-semibold text-slate-700 underline"
                  >
                    + Simpan
                  </button>
                </div>
              </div>
              {customPalettes.slice(0, 3).map((pal) => (
                <div key={pal.id} className="mb-1.5">
                  <span className="text-[10px] text-slate-500">{pal.name}</span>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {pal.colors.map((hex, i) => (
                      <button
                        key={`${pal.id}_${i}`}
                        onClick={() => updateActiveObj({ fill: hex })}
                        title={hex}
                        className="h-5 w-5 rounded-full border border-slate-300"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-2.5">
              <p className="mb-1.5 text-[11px] font-semibold text-slate-700">Global Color Replace</p>
              <div className="flex items-center gap-1.5">
                <input type="color" value={globalReplaceFrom} onChange={(e) => setGlobalReplaceFrom(e.target.value)} className="h-7 w-9 rounded border" />
                <span className="text-xs">→</span>
                <input type="color" value={globalReplaceTo} onChange={(e) => setGlobalReplaceTo(e.target.value)} className="h-7 w-9 rounded border" />
                <button
                  onClick={handleGlobalColorReplace}
                  className="flex-1 rounded-lg bg-slate-900 px-2 py-1.5 text-[11px] font-medium text-white"
                >
                  Ganti Semua
                </button>
              </div>
            </div>
          </div>

          {!selectedProps ? (
            <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Pilih teks, shape, atau foto di kanvas untuk mengedit warna, font, posisi, dan efek secara individual.
            </p>
          ) : (
            <div className="space-y-4">
              {/* Individual Color + HEX + RGB + Eyedropper + Opacity */}
              <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Warna Objek</span>
                  <div className="flex items-center gap-1.5">
                    <button onClick={handleEyedropper} title="Eyedropper" className="rounded border p-1.5 hover:bg-slate-50">
                      <Pipette className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="color"
                      value={selectedProps.fill}
                      onChange={(e) => updateActiveObj({ fill: e.target.value })}
                      className="h-7 w-10 cursor-pointer rounded border"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    value={selectedProps.fill}
                    onChange={(e) => updateActiveObj({ fill: e.target.value })}
                    className="w-24 rounded border px-2 py-1 font-mono text-xs"
                  />
                  {currentRgb && (
                    <input
                      value={`${currentRgb.r},${currentRgb.g},${currentRgb.b}`}
                      onChange={(e) => {
                        const parts = e.target.value.split(',').map(Number);
                        if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
                          updateActiveObj({ fill: rgbToHex(parts[0], parts[1], parts[2]) });
                        }
                      }}
                      className="flex-1 rounded border px-2 py-1 font-mono text-[11px]"
                      title="RGB (R,G,B)"
                    />
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>Outline / Stroke</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={selectedProps.stroke}
                      onChange={(e) => updateActiveObj({ stroke: e.target.value, strokeWidth: Math.max(1, selectedProps.strokeWidth || 2) })}
                      className="h-5 w-7 rounded border"
                    />
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={selectedProps.strokeWidth}
                      onChange={(e) => updateActiveObj({ strokeWidth: Number(e.target.value) })}
                      className="w-14 rounded border px-1.5 py-0.5 font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] text-slate-600 tabular-nums">
                    Opacity: {Math.round(selectedProps.opacity * 100)}%
                  </label>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={selectedProps.opacity}
                    onChange={(e) => updateActiveObj({ opacity: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Typography Controls */}
              {selectedProps.type === 'textbox' && (
                <div className="space-y-2.5 rounded-xl border border-slate-200 p-3">
                  <p className="flex items-center gap-1 text-xs font-semibold">
                    <TypeIcon className="h-3.5 w-3.5" /> Tipografi
                  </p>
                  <select
                    value={selectedProps.fontFamily}
                    onChange={(e) => updateActiveObj({ fontFamily: e.target.value })}
                    className="w-full rounded-lg border px-2 py-1.5 text-xs"
                  >
                    {STUDIO_FONT_LIBRARY.map((f) => (
                      <option key={f.label} value={f.cssFamily}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  {activeFontMeta?.fallbackNotice && (
                    <p className="text-[10px] text-slate-500">{activeFontMeta.fallbackNotice}</p>
                  )}

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={10}
                      max={240}
                      value={selectedProps.fontSize || 36}
                      onChange={(e) => updateActiveObj({ fontSize: Number(e.target.value) })}
                      className="w-16 rounded border px-2 py-1 font-mono text-xs"
                    />
                    <button
                      onClick={() => updateActiveObj({ fontWeight: selectedProps.fontWeight === '700' ? '400' : '700' })}
                      className={`rounded border p-1.5 ${selectedProps.fontWeight === '700' ? 'bg-slate-900 text-white' : ''}`}
                    >
                      <Bold className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => updateActiveObj({ fontStyle: selectedProps.fontStyle === 'italic' ? 'normal' : 'italic' })}
                      className={`rounded border p-1.5 ${selectedProps.fontStyle === 'italic' ? 'bg-slate-900 text-white' : ''}`}
                    >
                      <Italic className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => updateActiveObj({ underline: !selectedProps.underline })}
                      className={`rounded border p-1.5 ${selectedProps.underline ? 'bg-slate-900 text-white' : ''}`}
                    >
                      <Underline className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-1">
                    {(
                      [
                        ['left', AlignLeft],
                        ['center', AlignCenter],
                        ['right', AlignRight],
                      ] as const
                    ).map(([align, Icon]) => (
                      <button
                        key={align}
                        onClick={() => updateActiveObj({ textAlign: align })}
                        className={`flex-1 rounded border py-1.5 ${selectedProps.textAlign === align ? 'bg-slate-900 text-white' : ''}`}
                      >
                        <Icon className="mx-auto h-3.5 w-3.5" />
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <label>
                      Letter Spacing
                      <input
                        type="number"
                        value={selectedProps.charSpacing || 0}
                        onChange={(e) => updateActiveObj({ charSpacing: Number(e.target.value) })}
                        className="mt-0.5 w-full rounded border px-2 py-1 font-mono"
                      />
                    </label>
                    <label>
                      Line Height
                      <input
                        type="number"
                        step={0.1}
                        min={0.8}
                        max={2.5}
                        value={selectedProps.lineHeight || 1.2}
                        onChange={(e) => updateActiveObj({ lineHeight: Number(e.target.value) })}
                        className="mt-0.5 w-full rounded border px-2 py-1 font-mono"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 text-xs">
                    <button
                      onClick={() =>
                        updateActiveObj({
                          shadow: selectedProps.hasShadow
                            ? null
                            : new Shadow({ color: 'rgba(15,23,42,0.28)', blur: 14, offsetX: 0, offsetY: 6 }),
                        })
                      }
                      className="rounded-lg border px-2.5 py-1 hover:bg-slate-50"
                    >
                      {selectedProps.hasShadow ? 'Hapus Shadow' : '+ Shadow'}
                    </button>
                    <button
                      onClick={() => {
                        const obj = fabricRef.current?.getActiveObject();
                        if (obj instanceof Textbox) {
                          const txt = obj.text || '';
                          updateActiveObj({
                            text: txt === txt.toUpperCase() ? txt.toLowerCase() : txt.toUpperCase(),
                          });
                        }
                      }}
                      className="rounded-lg border px-2.5 py-1 hover:bg-slate-50"
                    >
                      AA / aa
                    </button>
                    <label className="flex items-center gap-1 text-[11px]">
                      Highlight
                      <input
                        type="color"
                        value={selectedProps.textBg || '#FFFFFF'}
                        onChange={(e) => updateActiveObj({ textBackgroundColor: e.target.value })}
                        className="h-5 w-6 rounded border"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Image Adjustments */}
              {selectedProps.type === 'image' && (
                <div className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs">
                  <p className="font-semibold">Edit Foto</p>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => updateActiveObj({ flipX: !fabricRef.current?.getActiveObject()?.flipX })}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5"
                    >
                      <FlipHorizontal className="h-3.5 w-3.5" /> Flip X
                    </button>
                    <button
                      onClick={() => updateActiveObj({ flipY: !fabricRef.current?.getActiveObject()?.flipY })}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5"
                    >
                      <FlipVertical className="h-3.5 w-3.5" /> Flip Y
                    </button>
                    <button
                      onClick={() => updateActiveObj({ angle: (selectedProps.angle + 90) % 360 })}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-1.5"
                    >
                      <RotateCw className="h-3.5 w-3.5" /> 90°
                    </button>
                  </div>
                  <label className="block text-[11px]">
                    Brightness
                    <input type="range" min={-0.4} max={0.4} step={0.05} defaultValue={0} onChange={(e) => applyImageFilter(Number(e.target.value), 0, 0)} className="w-full" />
                  </label>
                  <label className="block text-[11px]">
                    Contrast
                    <input type="range" min={-0.4} max={0.4} step={0.05} defaultValue={0} onChange={(e) => applyImageFilter(0, Number(e.target.value), 0)} className="w-full" />
                  </label>
                  <label className="block text-[11px]">
                    Saturation
                    <input type="range" min={-0.6} max={0.6} step={0.05} defaultValue={0} onChange={(e) => applyImageFilter(0, 0, Number(e.target.value))} className="w-full" />
                  </label>
                </div>
              )}

              {/* Alignment & Object Controls */}
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1 text-[11px]">
                  <button onClick={() => alignActiveObj('left')} className="rounded border py-1 hover:bg-slate-50">Align Left</button>
                  <button onClick={() => alignActiveObj('center')} className="rounded border py-1 hover:bg-slate-50">Center H</button>
                  <button onClick={() => alignActiveObj('right')} className="rounded border py-1 hover:bg-slate-50">Align Right</button>
                </div>

                <div className="grid grid-cols-5 gap-1">
                  <button
                    onClick={() => void duplicateActiveObj()}
                    title="Duplicate"
                    className="rounded-lg border p-2 hover:bg-slate-50"
                  >
                    <Copy className="mx-auto h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      const obj = fabricRef.current?.getActiveObject();
                      if (obj) {
                        fabricRef.current?.bringObjectForward(obj);
                        refreshLayers();
                      }
                    }}
                    title="Bring Forward"
                    className="rounded-lg border p-2 hover:bg-slate-50"
                  >
                    <ArrowUp className="mx-auto h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      const obj = fabricRef.current?.getActiveObject();
                      if (obj) {
                        fabricRef.current?.sendObjectBackwards(obj);
                        refreshLayers();
                      }
                    }}
                    title="Send Backward"
                    className="rounded-lg border p-2 hover:bg-slate-50"
                  >
                    <ArrowDown className="mx-auto h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      const nextLock = !selectedProps.locked;
                      updateActiveObj({
                        lockMovementX: nextLock,
                        lockMovementY: nextLock,
                        lockScalingX: nextLock,
                        lockScalingY: nextLock,
                        lockRotation: nextLock,
                      });
                      refreshLayers();
                    }}
                    title="Lock / Unlock"
                    className="rounded-lg border p-2 hover:bg-slate-50"
                  >
                    {selectedProps.locked ? <Lock className="mx-auto h-4 w-4 text-amber-600" /> : <Unlock className="mx-auto h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => {
                      const c = fabricRef.current;
                      const obj = c?.getActiveObject();
                      if (c && obj) {
                        c.remove(obj);
                        c.discardActiveObject();
                        c.renderAll();
                      }
                    }}
                    title="Delete Object"
                    className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="mx-auto h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Preview All Slides Modal */}
      {showAllSlidesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-6">
          <div className="max-h-[85vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900">Semua Slide ({localProject.slides.length})</h3>
              <button onClick={() => setShowAllSlidesModal(false)} className="rounded-lg p-1.5 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {localProject.slides.map((sl, idx) => (
                <button
                  key={sl.id}
                  onClick={() => {
                    setActiveSlideIdx(idx);
                    setShowAllSlidesModal(false);
                  }}
                  className="rounded-2xl border p-4 text-left hover:border-slate-900"
                >
                  <p className="text-xs font-bold text-slate-900">Slide {idx + 1}</p>
                  <p className="text-[11px] text-slate-500">{sl.width} × {sl.height} px</p>
                  <p className="mt-2 text-[11px] text-slate-400">
                    {Array.isArray((sl.fabricJson as { objects?: unknown[] }).objects)
                      ? `${((sl.fabricJson as { objects: unknown[] }).objects).length} objek editable`
                      : 'Kanvas kosong'}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
