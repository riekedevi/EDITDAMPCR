import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Edit3,
  Heart,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PhotoAsset } from '../types/studio';
import { STARTER_STUDIO_PHOTOS } from '../systems/templatePresets';

interface PhotoStudioProps {
  photos: PhotoAsset[];
  onUploadPhoto: (file: Blob, name: string, source: PhotoAsset['source']) => Promise<PhotoAsset>;
  onDeletePhoto: (photo: PhotoAsset) => Promise<void>;
  onToggleFavorite: (photo: PhotoAsset) => Promise<void>;
  onRenamePhoto: (photo: PhotoAsset, newName: string) => Promise<void>;
  onSendPhotoToEditor: (url: string, title: string) => void;
}

export const PhotoStudio: React.FC<PhotoStudioProps> = ({
  photos,
  onUploadPhoto,
  onDeletePhoto,
  onToggleFavorite,
  onRenamePhoto,
  onSendPhotoToEditor,
}) => {
  const [filterCat, setFilterCat] = useState<'all' | 'uploaded' | 'camera' | 'ai-generated' | 'favorites'>('all');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  // Camera states
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCameraTracks();
    };
  }, []);

  const startCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setCameraError(null);
    setCapturedDataUrl(null);
    stopCameraTracks();

    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setCameraError('Akses kamera langsung membutuhkan koneksi HTTPS.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Browser ini tidak mendukung pengambilan foto langsung via getUserMedia.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch (err) {
      const e = err as DOMException;
      if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
        setCameraError('Izin kamera ditolak. Aktifkan izin kamera pada browser Anda.');
      } else if (e.name === 'NotFoundError' || e.name === 'DevicesNotFoundError') {
        setCameraError('Perangkat kamera tidak ditemukan pada perangkat ini.');
      } else if (e.name === 'NotReadableError' || e.name === 'TrackStartError') {
        setCameraError('Kamera sedang digunakan oleh aplikasi lain.');
      } else {
        setCameraError(`Gagal membuka kamera: ${e.message}`);
      }
    }
  };

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setCapturedDataUrl(canvas.toDataURL('image/jpeg', 0.92));
  };

  const handleUseCapturedPhoto = async () => {
    if (!capturedDataUrl) return;
    setUploading(true);
    try {
      const res = await fetch(capturedDataUrl);
      const blob = await res.blob();
      await onUploadPhoto(blob, `camera_${Date.now()}.jpg`, 'camera');
      stopCameraTracks();
      setCameraOpen(false);
      setCapturedDataUrl(null);
    } finally {
      setUploading(false);
    }
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) continue;
        await onUploadPhoto(file, file.name, 'uploaded');
      }
    } finally {
      setUploading(false);
    }
  };

  const filteredPhotos = photos.filter((p) => {
    if (filterCat === 'favorites' && !p.favorite) return false;
    if (filterCat !== 'all' && filterCat !== 'favorites' && p.source !== filterCat) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Hapus ${selectedIds.length} foto terpilih secara permanen?`)) return;
    for (const id of selectedIds) {
      const target = photos.find((p) => p.id === id);
      if (target) await onDeletePhoto(target);
    }
    setSelectedIds([]);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Photo Studio</h1>
          <p className="text-sm text-slate-500">
            Unggah foto dari perangkat atau ambil langsung dengan kamera, lalu masukkan ke Design Editor.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handleFilesSelected(e.target.files)}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" /> {uploading ? 'Mengunggah...' : 'Upload Photo'}
          </button>
          <button
            onClick={() => void startCamera(facingMode)}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F8BBD0] to-[#B3E5FC] px-4 py-2.5 text-sm font-semibold text-slate-900"
          >
            <Camera className="h-4 w-4" /> Take Photo
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <strong className="text-slate-900">Privasi Klien & Pasien:</strong> Foto klien atau pasien hanya boleh disimpan dan digunakan bila telah memiliki izin resmi. Utamakan dokumentasi tim berizin, model generik, atau ilustrasi.
      </div>

      {cameraError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {cameraError}
        </div>
      )}

      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-3">
              <span className="font-semibold text-slate-900">Live Camera Studio</span>
              <button
                onClick={() => {
                  stopCameraTracks();
                  setCameraOpen(false);
                }}
                className="rounded-lg p-1.5 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative aspect-video bg-black">
              {!capturedDataUrl ? (
                <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
              ) : (
                <img src={capturedDataUrl} alt="Captured Preview" className="h-full w-full object-cover" />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 p-4">
              {!capturedDataUrl ? (
                <>
                  <button
                    onClick={() => {
                      const next = facingMode === 'environment' ? 'user' : 'environment';
                      setFacingMode(next);
                      void startCamera(next);
                    }}
                    className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Kamera ({facingMode === 'environment' ? 'Belakang' : 'Depan'})
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        stopCameraTracks();
                        setCameraOpen(false);
                      }}
                      className="rounded-xl border px-4 py-2 text-xs font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCapture}
                      className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white"
                    >
                      Capture Photo
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setCapturedDataUrl(null)}
                    className="rounded-xl border px-4 py-2 text-xs font-medium"
                  >
                    Retake Photo
                  </button>
                  <button
                    onClick={() => void handleUseCapturedPhoto()}
                    disabled={uploading}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white"
                  >
                    <Check className="h-4 w-4" /> {uploading ? 'Menyimpan...' : 'Use Photo'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFilesSelected(e.dataTransfer.files);
        }}
        className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500 transition hover:border-slate-500"
      >
        Tarik dan lepaskan beberapa foto (JPG, JPEG, PNG, WEBP) ke area ini untuk menyimpan ke Firebase Storage.
      </div>

      {/* Filters & Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'Semua'],
              ['uploaded', 'Uploaded Photos'],
              ['camera', 'Camera Photos'],
              ['ai-generated', 'Generated Images'],
              ['favorites', 'Favorites'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilterCat(id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                filterCat === id ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              onClick={() => void handleBulkDelete()}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
            >
              Hapus ({selectedIds.length})
            </button>
          )}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari foto..."
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
            />
          </div>
        </div>
      </div>

      {/* User Photo Library */}
      {filteredPhotos.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          Belum ada foto di Photo Library Anda. Unggah foto baru atau ambil dengan kamera.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filteredPhotos.map((ph) => {
            const isSelected = selectedIds.includes(ph.id);
            return (
              <div key={ph.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="relative">
                  <img src={ph.url} alt={ph.name} referrerPolicy="no-referrer" className="h-44 w-full object-cover" />
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() =>
                      setSelectedIds((prev) =>
                        prev.includes(ph.id) ? prev.filter((x) => x !== ph.id) : [...prev, ph.id]
                      )
                    }
                    className="absolute left-2.5 top-2.5 h-4 w-4 rounded"
                  />
                </div>
                <div className="space-y-2 p-3">
                  {renamingId === ph.id ? (
                    <div className="flex gap-1">
                      <input
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        className="w-full rounded border px-2 py-1 text-xs"
                      />
                      <button
                        onClick={async () => {
                          await onRenamePhoto(ph, renameText);
                          setRenamingId(null);
                        }}
                        className="rounded bg-slate-900 px-2 text-[11px] text-white"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <p className="truncate text-xs font-semibold text-slate-800">{ph.name}</p>
                  )}

                  <div className="flex items-center justify-between gap-1">
                    <button
                      onClick={() => onSendPhotoToEditor(ph.url, ph.name)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#E1F5FE] py-1.5 text-[11px] font-semibold text-slate-900"
                    >
                      <Sparkles className="h-3 w-3" /> Ke Editor
                    </button>
                    <button
                      onClick={() => {
                        setRenamingId(ph.id);
                        setRenameText(ph.name);
                      }}
                      title="Rename"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => void onToggleFavorite(ph)}
                      className={`rounded-lg p-1.5 ${ph.favorite ? 'text-pink-600' : 'text-slate-400'}`}
                    >
                      <Heart className="h-4 w-4" fill={ph.favorite ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      onClick={() =>
                        window.confirm(`Hapus foto "${ph.name}" permanen?`) && void onDeletePhoto(ph)
                      }
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Built-in Editorial Starter Photos */}
      <div className="space-y-3 border-t border-slate-200 pt-5">
        <h2 className="text-sm font-bold text-slate-900">Aset Foto Editorial Dampingcare (Siap Pakai)</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STARTER_STUDIO_PHOTOS.map((sp) => (
            <div key={sp.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <img src={sp.url} alt={sp.name} referrerPolicy="no-referrer" className="h-36 w-full object-cover" />
              <div className="space-y-2 p-3">
                <p className="truncate text-xs font-semibold text-slate-800">{sp.name}</p>
                <button
                  onClick={() => onSendPhotoToEditor(sp.url, sp.name)}
                  className="w-full rounded-lg bg-slate-900 py-1.5 text-[11px] font-semibold text-white"
                >
                  Gunakan di Editor
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
