import { StaticCanvas } from 'fabric';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { CanvasSlideData } from '../types/studio';

export type ExportFormat = 'png' | 'jpg' | 'pdf';
export type ResolutionPreset = '720p' | '1080p' | '2k' | '4k' | 'original' | 'custom';

export interface ExportOptions {
  format: ExportFormat;
  preset: ResolutionPreset;
  customWidth?: number;
  customHeight?: number;
  jpgQuality: 0.7 | 0.8 | 0.9 | 1.0;
  transparentBg: boolean;
  filename: string;
}

export function computeTargetDimensions(
  origWidth: number,
  origHeight: number,
  preset: ResolutionPreset,
  customW?: number,
  customH?: number
): { width: number; height: number; multiplier: number } {
  const safeW = Math.max(100, origWidth || 1080);
  const safeH = Math.max(100, origHeight || 1350);

  if (preset === 'original') {
    return { width: safeW, height: safeH, multiplier: 1 };
  }
  if (preset === 'custom') {
    const targetW = Math.max(100, Math.round(customW || safeW));
    const targetH = Math.max(100, Math.round(customH || safeH));
    return {
      width: targetW,
      height: targetH,
      multiplier: Math.max(0.1, targetW / safeW),
    };
  }

  const targetShortEdgeMap: Record<Exclude<ResolutionPreset, 'original' | 'custom'>, number> = {
    '720p': 720,
    '1080p': 1080,
    '2k': 1440,
    '4k': 2160,
  };

  const targetShort = targetShortEdgeMap[preset];
  const currentShort = Math.min(safeW, safeH);
  const multiplier = targetShort / currentShort;

  return {
    width: Math.round(safeW * multiplier),
    height: Math.round(safeH * multiplier),
    multiplier,
  };
}

export async function renderSlideToDataUrl(
  slide: CanvasSlideData,
  options: ExportOptions
): Promise<{ dataUrl: string; width: number; height: number }> {
  const staticCanvas = new StaticCanvas(undefined, {
    width: slide.width,
    height: slide.height,
    backgroundColor:
      options.format === 'png' && options.transparentBg
        ? 'transparent'
        : slide.backgroundColor || '#FFFFFF',
  });

  await staticCanvas.loadFromJSON(slide.fabricJson);

  if (options.format === 'png' && options.transparentBg) {
    staticCanvas.backgroundColor = 'transparent';
  }
  staticCanvas.renderAll();

  const dims = computeTargetDimensions(
    slide.width,
    slide.height,
    options.preset,
    options.customWidth,
    options.customHeight
  );

  const dataUrl = staticCanvas.toDataURL({
    format: options.format === 'jpg' ? 'jpeg' : 'png',
    quality: options.format === 'jpg' ? options.jpgQuality : 1,
    multiplier: dims.multiplier,
  });

  staticCanvas.dispose();
  return { dataUrl, width: dims.width, height: dims.height };
}

export function triggerDownloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function exportSlidesPackage(
  slides: CanvasSlideData[],
  options: ExportOptions
): Promise<void> {
  if (!slides.length) throw new Error('Tidak ada slide untuk diekspor.');

  if (options.format === 'pdf') {
    const first = await renderSlideToDataUrl(slides[0], { ...options, format: 'png' });
    const orientation = first.width > first.height ? 'l' : 'p';
    const pdf = new jsPDF({
      orientation,
      unit: 'px',
      format: [first.width, first.height],
      compress: true,
    });
    pdf.addImage(first.dataUrl, 'PNG', 0, 0, first.width, first.height);

    for (let i = 1; i < slides.length; i++) {
      const rendered = await renderSlideToDataUrl(slides[i], { ...options, format: 'png' });
      pdf.addPage([rendered.width, rendered.height], rendered.width > rendered.height ? 'l' : 'p');
      pdf.addImage(rendered.dataUrl, 'PNG', 0, 0, rendered.width, rendered.height);
    }
    pdf.save(`${options.filename}.pdf`);
    return;
  }

  if (slides.length === 1) {
    const rendered = await renderSlideToDataUrl(slides[0], options);
    const blob = await dataUrlToBlob(rendered.dataUrl);
    triggerDownloadBlob(blob, `${options.filename}.${options.format}`);
    return;
  }

  const zip = new JSZip();
  for (let i = 0; i < slides.length; i++) {
    const rendered = await renderSlideToDataUrl(slides[i], options);
    const blob = await dataUrlToBlob(rendered.dataUrl);
    zip.file(`${options.filename}_slide_${i + 1}.${options.format}`, blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownloadBlob(zipBlob, `${options.filename}_slides.zip`);
}
