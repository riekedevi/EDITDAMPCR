import React, { useState } from 'react';
import { Copy, Eye, Heart, Search, Trash2, X } from 'lucide-react';
import { BUILTIN_TEMPLATES, StudioTemplate } from '../systems/templatePresets';

interface Props {
  customTemplates: StudioTemplate[];
  favoriteIds: string[];
  onToggleFav: (id: string) => void;
  onUseTemplate: (tpl: StudioTemplate) => void;
  onDuplicateTemplate: (tpl: StudioTemplate) => Promise<void>;
  onDeleteCustomTemplate: (id: string) => Promise<void>;
}

export const TemplateLibrary: React.FC<Props> = ({
  customTemplates,
  favoriteIds,
  onToggleFav,
  onUseTemplate,
  onDuplicateTemplate,
  onDeleteCustomTemplate,
}) => {
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [previewTpl, setPreviewTpl] = useState<StudioTemplate | null>(null);

  const all = [...customTemplates, ...BUILTIN_TEMPLATES];
  const categories = Array.from(new Set(all.map((t) => t.category)));

  const filtered = all.filter((t) => {
    if (platformFilter !== 'All' && t.platform !== platformFilter) return false;
    if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
    if (
      search &&
      !`${t.name} ${t.category} ${t.style} ${t.platform}`.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Template Library</h1>
          <p className="text-sm text-slate-500">
            Komposisi editorial variatif — seluruh warna, font, dan elemen dapat diubah kapan saja di Design Editor.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari template atau style..."
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="All">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="All">Semua Platform</option>
            <option>Instagram</option>
            <option>TikTok</option>
            <option>Threads</option>
            <option>Facebook</option>
            <option>WhatsApp</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Tidak ada template yang sesuai dengan filter pencarian.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => {
            const isFav = favoriteIds.includes(tpl.id);
            const isCustom = customTemplates.some((c) => c.id === tpl.id);
            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div
                    className="relative mb-3 flex h-48 flex-col justify-end overflow-hidden rounded-xl border p-4"
                    style={{
                      backgroundColor: tpl.backgroundColor,
                      borderColor: tpl.previewAccent,
                    }}
                  >
                    {tpl.previewImage && (
                      <img
                        src={tpl.previewImage}
                        alt={tpl.name}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover opacity-85"
                      />
                    )}
                    <div
                      className={`relative z-10 rounded-xl p-3 ${
                        tpl.previewImage ? 'bg-white/92 backdrop-blur-sm' : ''
                      }`}
                    >
                      <p className="text-[11px] font-medium text-slate-500">
                        {tpl.platform} · {tpl.style}
                      </p>
                      <h3
                        className={`mt-0.5 text-sm font-bold ${
                          !tpl.previewImage && tpl.backgroundColor === '#0F172A'
                            ? 'text-white'
                            : 'text-slate-900'
                        }`}
                      >
                        {tpl.name}
                      </h3>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {tpl.category} · {tpl.width}×{tpl.height} px
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-1.5">
                  <button
                    onClick={() => onUseTemplate(tpl)}
                    className="flex-1 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Use Template
                  </button>
                  <button
                    onClick={() => setPreviewTpl(tpl)}
                    title="Preview"
                    className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => void onDuplicateTemplate(tpl)}
                    title="Duplicate to My Templates"
                    className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onToggleFav(tpl.id)}
                    title="Favorite"
                    className={`rounded-xl border border-slate-200 p-2 ${
                      isFav ? 'text-pink-600' : 'text-slate-400'
                    }`}
                  >
                    <Heart className="h-4 w-4" fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                  {isCustom && (
                    <button
                      onClick={() =>
                        window.confirm(`Hapus template "${tpl.name}"?`) &&
                        void onDeleteCustomTemplate(tpl.id)
                      }
                      title="Delete Custom Template"
                      className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewTpl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900">{previewTpl.name}</h3>
                <p className="text-xs text-slate-500">
                  {previewTpl.platform} · {previewTpl.category} · {previewTpl.style}
                </p>
              </div>
              <button onClick={() => setPreviewTpl(null)} className="rounded-lg p-1.5 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {previewTpl.previewImage && (
              <img
                src={previewTpl.previewImage}
                alt={previewTpl.name}
                referrerPolicy="no-referrer"
                className="mb-4 max-h-72 w-full rounded-2xl object-cover"
              />
            )}
            <p className="text-xs text-slate-600 tabular-nums">
              Ukuran Kanvas: {previewTpl.width} × {previewTpl.height} px · {previewTpl.objects.length} objek desain editable.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setPreviewTpl(null)} className="rounded-xl border px-4 py-2 text-xs">
                Tutup
              </button>
              <button
                onClick={() => {
                  onUseTemplate(previewTpl);
                  setPreviewTpl(null);
                }}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Edit di Design Editor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
