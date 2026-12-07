import React, { useState } from 'react';
import { Check, Save } from 'lucide-react';
import { BrandKit, RegionName } from '../types/studio';
import { STUDIO_FONT_LIBRARY } from '../systems/typographySystem';

const REGIONS: RegionName[] = ['Solo', 'Sragen', 'Sukoharjo', 'Karanganyar', 'Boyolali', 'Klaten', 'Jogja'];

export const DEFAULT_BRAND_KIT: BrandKit = {
  ownerId: '',
  brandName: 'Dampingcare',
  tagline: 'Create. Educate. Connect.',
  website: 'https://dampingcare.web.id',
  whatsapp: '',
  defaultCta: 'Konsultasi hangat bersama tim Dampingcare di dampingcare.web.id',
  primaryColors: ['#F8BBD0', '#B3E5FC', '#0F172A'],
  secondaryColors: ['#FCE4EC', '#FFFFFF', '#DDD6FE'],
  headingFont: "'Plus Jakarta Sans', sans-serif",
  bodyFont: "'DM Sans', sans-serif",
  regionalLogos: {},
  captionTemplates: [
    'Pendampingan hangat dan terstruktur untuk orang tersayang bersama Dampingcare.',
  ],
  regionalHashtags: {
    Solo: ['#DampingcareSolo', '#CaregiverSolo', '#PendampinganLansiaSolo'],
    Sragen: ['#DampingcareSragen', '#CaregiverSragen'],
    Sukoharjo: ['#DampingcareSukoharjo', '#CaregiverSukoharjo'],
    Karanganyar: ['#DampingcareKaranganyar'],
    Boyolali: ['#DampingcareBoyolali'],
    Klaten: ['#DampingcareKlaten'],
    Jogja: ['#DampingcareJogja', '#CaregiverJogja'],
  },
  updatedAt: new Date().toISOString(),
};

interface Props {
  brandKit: BrandKit;
  onSave: (kit: BrandKit) => Promise<void>;
}

export const BrandKitPanel: React.FC<Props> = ({ brandKit, onSave }) => {
  const [kit, setKit] = useState<BrandKit>(brandKit);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeRegion, setActiveRegion] = useState<RegionName>('Solo');

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(kit);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Brand Kit Dampingcare</h1>
        <p className="text-sm text-slate-500">
          Panduan identitas visual Dampingcare — berfungsi sebagai rekomendasi cepat, bukan pengunci warna atau font editor.
        </p>
      </div>

      <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-2">
        <div className="space-y-3 text-xs">
          <label className="block font-medium text-slate-700">
            Brand Name
            <input value={kit.brandName} onChange={(e) => setKit({ ...kit, brandName: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" />
          </label>
          <label className="block font-medium text-slate-700">
            Tagline
            <input value={kit.tagline} onChange={(e) => setKit({ ...kit, tagline: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" />
          </label>
          <label className="block font-medium text-slate-700">
            Website
            <input value={kit.website} onChange={(e) => setKit({ ...kit, website: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" />
          </label>
          <label className="block font-medium text-slate-700">
            WhatsApp Contact
            <input value={kit.whatsapp} onChange={(e) => setKit({ ...kit, whatsapp: e.target.value })} placeholder="Contoh: +62 812-xxxx-xxxx" className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" />
          </label>
          <label className="block font-medium text-slate-700">
            Default CTA
            <input value={kit.defaultCta} onChange={(e) => setKit({ ...kit, defaultCta: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5" />
          </label>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <span className="font-semibold text-slate-700">Primary Colors</span>
            <div className="mt-1.5 flex gap-2">
              {kit.primaryColors.map((c, idx) => (
                <input
                  key={idx}
                  type="color"
                  value={c}
                  onChange={(e) => {
                    const next = [...kit.primaryColors];
                    next[idx] = e.target.value;
                    setKit({ ...kit, primaryColors: next });
                  }}
                  className="h-9 w-12 cursor-pointer rounded-lg border"
                />
              ))}
            </div>
          </div>

          <div>
            <span className="font-semibold text-slate-700">Secondary Colors</span>
            <div className="mt-1.5 flex gap-2">
              {kit.secondaryColors.map((c, idx) => (
                <input
                  key={idx}
                  type="color"
                  value={c}
                  onChange={(e) => {
                    const next = [...kit.secondaryColors];
                    next[idx] = e.target.value;
                    setKit({ ...kit, secondaryColors: next });
                  }}
                  className="h-9 w-12 cursor-pointer rounded-lg border"
                />
              ))}
            </div>
          </div>

          <label className="block font-medium text-slate-700">
            Heading Font
            <select value={kit.headingFont} onChange={(e) => setKit({ ...kit, headingFont: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5">
              {STUDIO_FONT_LIBRARY.map((f) => (
                <option key={f.label} value={f.cssFamily}>{f.label}</option>
              ))}
            </select>
          </label>

          <label className="block font-medium text-slate-700">
            Body Font
            <select value={kit.bodyFont} onChange={(e) => setKit({ ...kit, bodyFont: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 p-2.5">
              {STUDIO_FONT_LIBRARY.map((f) => (
                <option key={f.label} value={f.cssFamily}>{f.label}</option>
              ))}
            </select>
          </label>

          <div>
            <span className="font-semibold text-slate-700">Hashtags Wilayah ({activeRegion})</span>
            <div className="mt-1 flex gap-1.5 overflow-x-auto pb-1">
              {REGIONS.map((r) => (
                <button
                  key={r}
                  onClick={() => setActiveRegion(r)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${activeRegion === r ? 'bg-slate-900 text-white' : 'border bg-slate-50'}`}
                >
                  {r}
                </button>
              ))}
            </div>
            <input
              value={(kit.regionalHashtags[activeRegion] || []).join(' ')}
              onChange={(e) =>
                setKit({
                  ...kit,
                  regionalHashtags: {
                    ...kit.regionalHashtags,
                    [activeRegion]: e.target.value.split(/\s+/).filter(Boolean),
                  },
                })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 p-2.5"
            />
          </div>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {saved ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
        {saving ? 'Menyimpan...' : saved ? 'Brand Kit Tersimpan' : 'Save Brand Kit'}
      </button>
    </div>
  );
};
