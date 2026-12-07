import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ContentCategory, PlannerItem, RegionName, SocialPlatform } from '../types/studio';

const PLATFORMS: SocialPlatform[] = ['Instagram', 'TikTok', 'Threads', 'Facebook', 'WhatsApp'];
const REGIONS: RegionName[] = ['Solo', 'Sragen', 'Sukoharjo', 'Karanganyar', 'Boyolali', 'Klaten', 'Jogja'];

interface Props {
  items: PlannerItem[];
  onSaveItem: (item: PlannerItem) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

export const ContentPlanner: React.FC<Props> = ({ items, onSaveItem, onDeleteItem }) => {
  const [view, setView] = useState<'monthly' | 'weekly' | 'list'>('list');
  const [statusFilter, setStatusFilter] = useState('All');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All');

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('09:00');
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram');
  const [region, setRegion] = useState<RegionName>('Solo');
  const [category, setCategory] = useState<ContentCategory>('Edukasi / Cara Sehat');
  const [notes, setNotes] = useState('');

  const addPlan = async () => {
    if (!title.trim()) return;
    const now = new Date().toISOString();
    await onSaveItem({
      id: `plan_${Date.now()}`,
      ownerId: '',
      title: title.trim(),
      date,
      time,
      platform,
      region,
      category,
      status: 'Draft',
      notes,
      createdAt: now,
      updatedAt: now,
    });
    setTitle('');
    setNotes('');
  };

  const filtered = useMemo(
    () =>
      items
        .filter((i) => statusFilter === 'All' || i.status === statusFilter)
        .filter((i) => platformFilter === 'All' || i.platform === platformFilter)
        .filter((i) => regionFilter === 'All' || i.region === regionFilter)
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [items, statusFilter, platformFilter, regionFilter]
  );

  // Build simple calendar days for current month
  const currentMonthPrefix = date.slice(0, 7);
  const daysInMonth = Array.from({ length: 30 }, (_, idx) => {
    const dayStr = String(idx + 1).padStart(2, '0');
    return `${currentMonthPrefix}-${dayStr}`;
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Content Planner</h1>
          <p className="text-sm text-slate-500">Jadwalkan konten bulanan, mingguan, dan pantau status Draft hingga Published.</p>
        </div>
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {(['monthly', 'weekly', 'list'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                view === v ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {v} View
            </button>
          ))}
        </div>
      </div>

      {/* Add Form */}
      <div className="grid gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-6">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Judul rencana konten..."
          className="rounded-xl border border-slate-200 p-2.5 text-xs md:col-span-2"
        />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-slate-200 p-2.5 text-xs tabular-nums" />
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-xl border border-slate-200 p-2.5 text-xs tabular-nums" />
        <select value={platform} onChange={(e) => setPlatform(e.target.value as SocialPlatform)} className="rounded-xl border border-slate-200 p-2.5 text-xs">
          {PLATFORMS.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select value={region} onChange={(e) => setRegion(e.target.value as RegionName)} className="rounded-xl border border-slate-200 p-2.5 text-xs">
          {REGIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Catatan produksi / CTA..."
          className="rounded-xl border border-slate-200 p-2.5 text-xs md:col-span-4"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value as ContentCategory)} className="rounded-xl border border-slate-200 p-2.5 text-xs">
          <option>Edukasi / Cara Sehat</option>
          <option>Promosi Layanan</option>
          <option>Informasi Layanan</option>
          <option>Testimoni Klien</option>
          <option>Storytelling</option>
          <option>Mitos vs Fakta</option>
          <option>WhatsApp Status</option>
        </select>
        <button
          onClick={() => void addPlan()}
          className="flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" /> Tambah Jadwal
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', 'Draft', 'Ready', 'Published'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
              statusFilter === st ? 'bg-[#FCE4EC] font-bold text-slate-900' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            {st}
          </button>
        ))}
        <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs">
          <option value="All">Semua Platform</option>
          {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs">
          <option value="All">Semua Wilayah</option>
          {REGIONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>

      {view === 'monthly' && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-6">
          {daysInMonth.map((day) => {
            const dayItems = filtered.filter((it) => it.date === day);
            return (
              <div key={day} className="min-h-[110px] rounded-xl border border-slate-200 bg-white p-2.5">
                <p className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">{day.slice(5)}</p>
                <div className="mt-1.5 space-y-1">
                  {dayItems.map((it) => (
                    <div key={it.id} className="rounded-lg bg-slate-50 p-1.5 text-[11px]">
                      <p className="truncate font-semibold text-slate-800">{it.title}</p>
                      <p className="text-[10px] text-slate-500">{it.platform} · {it.status}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'weekly' && (
        <div className="grid gap-3 md:grid-cols-7">
          {daysInMonth.slice(0, 7).map((day) => {
            const dayItems = filtered.filter((it) => it.date === day);
            return (
              <div key={day} className="min-h-[180px] rounded-2xl border border-slate-200 bg-white p-3">
                <p className="border-b border-slate-100 pb-1 font-mono text-xs font-bold text-slate-700 tabular-nums">{day}</p>
                <div className="mt-2 space-y-2">
                  {dayItems.map((it) => (
                    <div key={it.id} className="rounded-xl bg-slate-50 p-2 text-xs">
                      <p className="font-semibold text-slate-900">{it.title}</p>
                      <p className="text-[11px] text-slate-500">{it.time} · {it.platform}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'list' && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
              Belum ada jadwal konten sesuai filter.
            </div>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {item.date} · {item.time} · {item.platform} · {item.region}
                    </p>
                    <h3 className="mt-1 font-bold text-slate-900">{item.title}</h3>
                    {item.notes && <p className="mt-1 text-xs text-slate-600">{item.notes}</p>}
                  </div>
                  <button
                    onClick={() => window.confirm('Hapus jadwal konten ini?') && void onDeleteItem(item.id)}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <select
                    value={item.status}
                    onChange={(e) => void onSaveItem({ ...item, status: e.target.value as PlannerItem['status'] })}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium"
                  >
                    <option>Draft</option>
                    <option>Ready</option>
                    <option>Published</option>
                  </select>
                  <span className="text-[11px] text-slate-500">{item.category}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
