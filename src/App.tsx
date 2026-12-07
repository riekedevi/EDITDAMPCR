import React, { useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Calendar,
  Camera,
  Clock,
  Copy,
  Download,
  FolderKanban,
  Heart,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  PenTool,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './services/firebase';
import { studioRepo } from './services/studioRepository';
import {
  AIGeneratedPackage,
  BrandKit,
  ContentCategory,
  ContentHistoryRecord,
  NavSection,
  PhotoAsset,
  PlannerItem,
  RegionName,
  SocialPlatform,
  StudioProject,
} from './types/studio';
import { BUILTIN_TEMPLATES, StudioTemplate } from './systems/templatePresets';
import { AIContentGenerator } from './components/AIContentGenerator';
import { MultiPlatformGenerator } from './components/MultiPlatformGenerator';
import { TemplateLibrary } from './components/TemplateLibrary';
import { DesignEditor } from './components/DesignEditor';
import { PhotoStudio } from './components/PhotoStudio';
import { AIImageGenerator } from './components/AIImageGenerator';
import { BrandKitPanel, DEFAULT_BRAND_KIT } from './components/BrandKitPanel';
import { ContentPlanner } from './components/ContentPlanner';
import { ExportCenter } from './components/ExportCenter';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'ai-generator', label: 'AI Content Generator', icon: Sparkles },
  { id: 'multi-platform', label: 'Multi-Platform Generator', icon: Layers },
  { id: 'templates', label: 'Template Library', icon: Palette },
  { id: 'editor', label: 'Design Editor', icon: PenTool },
  { id: 'photo-studio', label: 'Photo Studio', icon: Camera },
  { id: 'ai-image', label: 'AI Image Generator', icon: Wand2 },
  { id: 'brand-kit', label: 'Brand Kit', icon: ImageIcon },
  { id: 'planner', label: 'Content Planner', icon: Calendar },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'history', label: 'Content History', icon: Clock },
  { id: 'export', label: 'Export Center', icon: Download },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function createBlankProject(uid = '', title = 'Proyek Baru Dampingcare'): StudioProject {
  const now = new Date().toISOString();
  return {
    id: `proj_${Date.now()}`,
    ownerId: uid,
    title,
    platform: 'Instagram',
    category: 'Edukasi / Cara Sehat',
    region: 'Solo',
    slides: [
      {
        id: `slide_${Date.now()}`,
        name: 'Slide 1',
        width: 1080,
        height: 1350,
        backgroundColor: '#FFFFFF',
        fabricJson: { version: '7.4.0', objects: [] },
      },
    ],
    caption: '',
    hashtags: ['#Dampingcare'],
    favorite: false,
    status: 'Draft',
    createdAt: now,
    updatedAt: now,
  };
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [projects, setProjects] = useState<StudioProject[]>([]);
  const [activeProject, setActiveProject] = useState<StudioProject>(createBlankProject());
  const [customTemplates, setCustomTemplates] = useState<StudioTemplate[]>([]);
  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  const [planner, setPlanner] = useState<PlannerItem[]>([]);
  const [history, setHistory] = useState<ContentHistoryRecord[]>([]);
  const [brandKit, setBrandKit] = useState<BrandKit>(DEFAULT_BRAND_KIT);
  const [favoriteTplIds, setFavoriteTplIds] = useState<string[]>(['tpl-edu-bento-ig', 'tpl-photo-poster-care']);

  const [projectSearch, setProjectSearch] = useState('');
  const [projectPlatformFilter, setProjectPlatformFilter] = useState('All');
  const [historySearch, setHistorySearch] = useState('');
  const [historyPlatformFilter, setHistoryPlatformFilter] = useState('All');

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        setLoadingData(true);
        try {
          await studioRepo.ensureUserProfile(u.uid, u.email || `${u.uid}@dampingcare.web.id`, u.displayName);
          const [projs, tpls, phs, pls, hist, bk] = await Promise.all([
            studioRepo.listProjects(u.uid),
            studioRepo.listCustomTemplates(u.uid),
            studioRepo.listPhotos(u.uid),
            studioRepo.listPlanner(u.uid),
            studioRepo.listHistory(u.uid),
            studioRepo.getBrandKit(u.uid),
          ]);
          setProjects(projs);
          if (projs.length) {
            setActiveProject(projs[0]);
          } else {
            setActiveProject(createBlankProject(u.uid));
          }
          setCustomTemplates(tpls);
          setPhotos(phs);
          setPlanner(pls);
          setHistory(hist);
          if (bk) {
            setBrandKit(bk);
          } else {
            setBrandKit({ ...DEFAULT_BRAND_KIT, ownerId: u.uid });
          }
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Gagal memuat data studio');
        } finally {
          setLoadingData(false);
        }
      }
    });
  }, []);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFC] text-sm text-slate-600">
        Menyiapkan Dampingcare Content Studio...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#FCE4EC] via-[#FAFAFC] to-[#E1F5FE] p-4">
        <div className="w-full max-w-md space-y-5 rounded-3xl border border-slate-200 bg-white p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Create. Educate. Connect.
            </p>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">Dampingcare Content Studio</h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Workspace terpadu untuk AI copywriting, design editor, foto studio, kalender konten, dan ekspor hingga 4K.
            </p>
          </div>

          {authError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {authError}
            </div>
          )}

          <button
            onClick={() => {
              setAuthError(null);
              void signInWithPopup(auth, googleProvider).catch((e) => setAuthError(e.message));
            }}
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Masuk dengan Akun Google
          </button>

          <p className="text-center text-[11px] text-slate-400">
            https://dampingcare.web.id
          </p>
        </div>
      </div>
    );
  }

  const saveProject = async (proj: StudioProject) => {
    const saved = await studioRepo.saveProject(user.uid, { ...proj, ownerId: user.uid });
    setProjects((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);
    setActiveProject(saved);
  };

  const openTemplateInEditor = (tpl: StudioTemplate) => {
    const now = new Date().toISOString();
    const proj: StudioProject = {
      id: `proj_${Date.now()}`,
      ownerId: user.uid,
      title: tpl.name,
      platform: tpl.platform,
      category: tpl.category,
      region: 'Solo',
      slides: [
        {
          id: `slide_${Date.now()}`,
          name: 'Slide 1',
          width: tpl.width,
          height: tpl.height,
          backgroundColor: tpl.backgroundColor,
          fabricJson: { version: '7.4.0', objects: tpl.objects },
        },
      ],
      caption: '',
      hashtags: ['#Dampingcare'],
      favorite: false,
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
    };
    setActiveProject(proj);
    setActiveNav('editor');
  };

  const sendAiToEditor = (
    pkg: AIGeneratedPackage,
    meta: { platform: SocialPlatform; category: ContentCategory; region: RegionName; topic: string }
  ) => {
    const now = new Date().toISOString();
    const isVertical = meta.platform === 'TikTok' || meta.platform === 'WhatsApp';
    const slides = pkg.slides.map((sl, idx) => ({
      id: `slide_${Date.now()}_${idx}`,
      name: `Slide ${sl.slideNumber}`,
      width: 1080,
      height: isVertical ? 1920 : 1350,
      backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FCE4EC',
      fabricJson: {
        version: '7.4.0',
        objects: [
          {
            type: 'Textbox',
            left: 90,
            top: 180,
            width: 900,
            text: sl.title,
            fontSize: 58,
            fontWeight: '700',
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fill: '#0F172A',
          },
          {
            type: 'Textbox',
            left: 90,
            top: 440,
            width: 900,
            text: sl.body,
            fontSize: 36,
            fontFamily: "'DM Sans', sans-serif",
            fill: '#1E293B',
          },
          {
            type: 'Textbox',
            left: 90,
            top: isVertical ? 1720 : 1200,
            width: 900,
            text: `Dampingcare · ${meta.region} · dampingcare.web.id`,
            fontSize: 24,
            fontFamily: "'DM Sans', sans-serif",
            fill: '#64748B',
          },
        ],
      },
    }));

    const proj: StudioProject = {
      id: `proj_${Date.now()}`,
      ownerId: user.uid,
      title: meta.topic || pkg.headline,
      platform: meta.platform,
      category: meta.category,
      region: meta.region,
      slides,
      caption: pkg.caption,
      hashtags: pkg.hashtags,
      favorite: false,
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
    };
    setActiveProject(proj);
    setActiveNav('editor');
  };

  const openPhotoInEditor = (url: string, title: string) => {
    const proj = createBlankProject(user.uid, `Desain: ${title}`);
    proj.slides[0].fabricJson = {
      version: '7.4.0',
      objects: [
        { type: 'Image', src: url, left: 90, top: 180, scaleX: 0.65, scaleY: 0.65 },
      ],
    };
    setActiveProject(proj);
    setActiveNav('editor');
  };

  const filteredProjects = projects
    .filter((p) => projectPlatformFilter === 'All' || p.platform === projectPlatformFilter)
    .filter((p) => p.title.toLowerCase().includes(projectSearch.toLowerCase()));

  const filteredHistory = history
    .filter((h) => historyPlatformFilter === 'All' || h.platform === historyPlatformFilter)
    .filter((h) => `${h.promptSummary} ${h.caption}`.toLowerCase().includes(historySearch.toLowerCase()));

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFC] md:flex-row">
      {/* Mobile Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <span className="font-display text-sm font-bold text-slate-900">Dampingcare Studio</span>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-lg border border-slate-200 p-2 text-slate-700"
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } w-full shrink-0 border-r border-slate-200 bg-white p-4 md:block md:w-64`}
      >
        <div className="mb-5 rounded-2xl border border-slate-200 bg-gradient-to-br from-[#FCE4EC] to-[#E1F5FE] p-4">
          <p className="font-display text-sm font-extrabold text-slate-900">Dampingcare Studio</p>
          <p className="mt-0.5 text-[11px] text-slate-700">Create. Educate. Connect.</p>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setActiveNav(id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition whitespace-nowrap ${
                activeNav === id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-6 space-y-2 border-t border-slate-200 pt-4">
          {!isInstalled && isInstallable && (
            <button
              onClick={() => void install()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#E1F5FE] px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <Download className="h-3.5 w-3.5" /> Install Studio App
            </button>
          )}
          {!isInstalled && isIOS && (
            <button
              onClick={() => setShowIOSGuide(true)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700"
            >
              Install di iOS Safari
            </button>
          )}
          <button
            onClick={() => void signOut(auth)}
            className="flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            <span className="truncate">Keluar ({user.email?.split('@')[0]})</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 overflow-y-auto">
        {!isOnline && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
            Mode Offline — Menampilkan data tersimpan lokal; sinkronisasi otomatis saat kembali online.
          </div>
        )}

        {activeNav === 'dashboard' && (
          <div className="space-y-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Dashboard Studio</h1>
                <p className="text-sm text-slate-500">
                  Operasional konten media sosial Dampingcare · dampingcare.web.id
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveNav('ai-generator')}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
                >
                  + Quick Create Content
                </button>
                <button
                  onClick={() => {
                    setActiveProject(createBlankProject(user.uid));
                    setActiveNav('editor');
                  }}
                  className="rounded-xl bg-[#FCE4EC] px-4 py-2 text-xs font-semibold text-slate-900 whitespace-nowrap"
                >
                  + Quick Design
                </button>
                <button
                  onClick={() => setActiveNav('photo-studio')}
                  className="rounded-xl bg-[#E1F5FE] px-4 py-2 text-xs font-semibold text-slate-900 whitespace-nowrap"
                >
                  + Quick Upload Photo
                </button>
              </div>
            </div>

            {loadingData ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  ['Total Konten Dibuat', history.length],
                  ['Total Proyek Tersimpan', projects.length],
                  ['Draft Konten', planner.filter((p) => p.status === 'Draft').length],
                  ['Siap Dipublikasikan', planner.filter((p) => p.status === 'Ready').length],
                  ['Sudah Dipublikasikan', planner.filter((p) => p.status === 'Published').length],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{val}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Template Favorit</h2>
                  <button onClick={() => setActiveNav('templates')} className="text-xs font-medium text-slate-500 hover:text-slate-900">
                    Lihat Semua
                  </button>
                </div>
                <div className="space-y-2">
                  {BUILTIN_TEMPLATES.filter((t) => favoriteTplIds.includes(t.id) || t.id === 'tpl-mitos-fakta-split')
                    .slice(0, 3)
                    .map((t) => (
                      <div key={t.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs">
                        <div className="min-w-0 pr-2">
                          <p className="truncate font-semibold text-slate-900">{t.name}</p>
                          <p className="text-[11px] text-slate-500">{t.platform} · {t.style}</p>
                        </div>
                        <button onClick={() => openTemplateInEditor(t)} className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white">
                          Edit
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Kalender Konten Terdekat</h2>
                  <button onClick={() => setActiveNav('planner')} className="text-xs font-medium text-slate-500 hover:text-slate-900">
                    Buka Planner
                  </button>
                </div>
                {planner.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada rencana konten terjadwal.</p>
                ) : (
                  <div className="space-y-2">
                    {planner.slice(0, 4).map((item) => (
                      <div key={item.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          {item.date} · {item.time} · {item.platform} · {item.status}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Aktivitas Terbaru</h2>
                  <button onClick={() => setActiveNav('history')} className="text-xs font-medium text-slate-500 hover:text-slate-900">
                    Riwayat
                  </button>
                </div>
                {history.length === 0 && projects.length === 0 ? (
                  <p className="text-xs text-slate-400">Aktivitas pembuatan konten dan proyek akan tampil di sini.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {projects.slice(0, 2).map((p) => (
                      <div key={p.id} className="rounded-xl border border-slate-100 p-3">
                        <p className="font-semibold text-slate-900">{p.title}</p>
                        <p className="text-[11px] text-slate-500">Proyek · {p.platform} · {p.slides.length} slide</p>
                      </div>
                    ))}
                    {history.slice(0, 2).map((h) => (
                      <div key={h.id} className="rounded-xl border border-slate-100 p-3">
                        <p className="truncate font-semibold text-slate-900">{h.promptSummary}</p>
                        <p className="text-[11px] text-slate-500">AI Content · {h.platform} · {h.region}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeNav === 'ai-generator' && (
          <AIContentGenerator
            onSendToEditor={sendAiToEditor}
            onSaveToHistoryAndProject={async (pkg, meta) => {
              const rec: ContentHistoryRecord = {
                id: `hist_${Date.now()}`,
                ownerId: user.uid,
                promptSummary: meta.topic,
                platform: meta.platform,
                category: meta.category,
                region: meta.region,
                caption: pkg.caption,
                hashtags: pkg.hashtags,
                output: pkg as unknown as Record<string, unknown>,
                createdAt: new Date().toISOString(),
              };
              const savedHist = await studioRepo.saveHistory(user.uid, rec);
              setHistory((h) => [savedHist, ...h]);
            }}
          />
        )}

        {activeNav === 'multi-platform' && (
          <MultiPlatformGenerator
            onSaveAllProjects={async (topic, region, data) => {
              const rec: ContentHistoryRecord = {
                id: `hist_${Date.now()}`,
                ownerId: user.uid,
                promptSummary: topic,
                platform: 'Multi-Platform',
                category: 'Multi-Platform',
                region,
                caption: '',
                hashtags: [],
                output: data,
                createdAt: new Date().toISOString(),
              };
              const savedHist = await studioRepo.saveHistory(user.uid, rec);
              setHistory((h) => [savedHist, ...h]);
            }}
          />
        )}

        {activeNav === 'templates' && (
          <TemplateLibrary
            customTemplates={customTemplates}
            favoriteIds={favoriteTplIds}
            onToggleFav={(id) =>
              setFavoriteTplIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
              )
            }
            onUseTemplate={openTemplateInEditor}
            onDuplicateTemplate={async (tpl) => {
              const copy: StudioTemplate = {
                ...tpl,
                id: `tpl_copy_${Date.now()}`,
                name: `${tpl.name} (Salinan)`,
              };
              await studioRepo.saveCustomTemplate(user.uid, copy);
              setCustomTemplates((prev) => [copy, ...prev]);
            }}
            onDeleteCustomTemplate={async (id) => {
              await studioRepo.deleteCustomTemplate(user.uid, id);
              setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
            }}
          />
        )}

        {activeNav === 'editor' && (
          <DesignEditor
            project={activeProject}
            photos={photos}
            brandKit={brandKit}
            onSaveProject={saveProject}
            onSaveAsTemplate={async (tpl) => {
              await studioRepo.saveCustomTemplate(user.uid, tpl);
              setCustomTemplates((prev) => [tpl, ...prev]);
            }}
            onGoToExport={(proj) => {
              setActiveProject(proj);
              setActiveNav('export');
            }}
          />
        )}

        {activeNav === 'photo-studio' && (
          <PhotoStudio
            photos={photos}
            onUploadPhoto={async (blob, name, src) => {
              const asset = await studioRepo.uploadPhoto(user.uid, blob, name, src);
              setPhotos((p) => [asset, ...p]);
              return asset;
            }}
            onDeletePhoto={async (ph) => {
              await studioRepo.deletePhoto(user.uid, ph);
              setPhotos((p) => p.filter((x) => x.id !== ph.id));
            }}
            onToggleFavorite={async (ph) => {
              const updated = { ...ph, favorite: !ph.favorite };
              await studioRepo.updatePhotoMeta(user.uid, updated);
              setPhotos((p) => p.map((x) => (x.id === ph.id ? updated : x)));
            }}
            onRenamePhoto={async (ph, newName) => {
              const updated = { ...ph, name: newName.trim() || ph.name };
              await studioRepo.updatePhotoMeta(user.uid, updated);
              setPhotos((p) => p.map((x) => (x.id === ph.id ? updated : x)));
            }}
            onSendPhotoToEditor={openPhotoInEditor}
          />
        )}

        {activeNav === 'ai-image' && (
          <AIImageGenerator
            onSaveToLibrary={async (blob, name, src) => {
              const asset = await studioRepo.uploadPhoto(user.uid, blob, name, src);
              setPhotos((p) => [asset, ...p]);
              return asset;
            }}
            onUseInDesign={openPhotoInEditor}
          />
        )}

        {activeNav === 'brand-kit' && (
          <BrandKitPanel
            brandKit={brandKit}
            onSave={async (kit) => {
              const saved = await studioRepo.saveBrandKit(user.uid, kit);
              setBrandKit(saved);
            }}
          />
        )}

        {activeNav === 'planner' && (
          <ContentPlanner
            items={planner}
            onSaveItem={async (item) => {
              const saved = await studioRepo.savePlannerItem(user.uid, { ...item, ownerId: user.uid });
              setPlanner((p) => [saved, ...p.filter((x) => x.id !== saved.id)]);
            }}
            onDeleteItem={async (id) => {
              await studioRepo.deletePlannerItem(user.uid, id);
              setPlanner((p) => p.filter((x) => x.id !== id));
            }}
          />
        )}

        {activeNav === 'projects' && (
          <div className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">My Projects</h1>
                <p className="text-sm text-slate-500">Semua objek desain tetap editable dan dapat dibuka atau diekspor kembali.</p>
              </div>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                    placeholder="Cari proyek..."
                    className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
                  />
                </div>
                <select
                  value={projectPlatformFilter}
                  onChange={(e) => setProjectPlatformFilter(e.target.value)}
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

            {filteredProjects.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Belum ada proyek tersimpan. Buat desain di Design Editor atau gunakan Template Library.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProjects.map((proj) => (
                  <div key={proj.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {proj.platform} · {proj.region} · {proj.slides.length} slide
                        </p>
                        <h3 className="mt-1 font-bold text-slate-900">{proj.title}</h3>
                      </div>
                      <button
                        onClick={() => void saveProject({ ...proj, favorite: !proj.favorite })}
                        className={proj.favorite ? 'text-pink-600' : 'text-slate-300'}
                      >
                        <Heart className="h-4 w-4" fill={proj.favorite ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400 tabular-nums">
                      Diperbarui: {new Date(proj.updatedAt).toLocaleDateString('id-ID')}
                    </p>
                    <div className="mt-3 flex gap-1.5">
                      <button
                        onClick={() => {
                          setActiveProject(proj);
                          setActiveNav('editor');
                        }}
                        className="flex-1 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
                      >
                        Edit Proyek
                      </button>
                      <button
                        onClick={async () => {
                          const dup: StudioProject = {
                            ...proj,
                            id: `proj_${Date.now()}`,
                            title: `${proj.title} (Copy)`,
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                          };
                          await saveProject(dup);
                        }}
                        title="Duplicate"
                        className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          setActiveProject(proj);
                          setActiveNav('export');
                        }}
                        title="Re-download"
                        className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={async () => {
                          if (!window.confirm(`Hapus proyek "${proj.title}"?`)) return;
                          await studioRepo.deleteProject(user.uid, proj.id);
                          setProjects((p) => p.filter((x) => x.id !== proj.id));
                        }}
                        title="Delete"
                        className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeNav === 'history' && (
          <div className="space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-bold text-slate-900">Content History</h1>
              <div className="flex gap-2">
                <input
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Cari prompt atau caption..."
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={historyPlatformFilter}
                  onChange={(e) => setHistoryPlatformFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="All">Semua Platform</option>
                  <option>Instagram</option>
                  <option>TikTok</option>
                  <option>Threads</option>
                  <option>Facebook</option>
                  <option>WhatsApp</option>
                  <option>Multi-Platform</option>
                </select>
              </div>
            </div>
            {filteredHistory.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
                Belum ada riwayat konten AI yang tersimpan.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredHistory.map((h) => (
                  <div key={h.id} className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
                    <p className="font-bold text-slate-900">{h.promptSummary}</p>
                    <p className="mt-0.5 text-slate-500 tabular-nums">
                      {h.platform} · {h.category} · {h.region} · {new Date(h.createdAt).toLocaleString('id-ID')}
                    </p>
                    {h.caption && <p className="mt-2 whitespace-pre-wrap text-slate-700">{h.caption}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeNav === 'export' && <ExportCenter project={activeProject} />}

        {activeNav === 'settings' && (
          <div className="max-w-xl space-y-4 p-6">
            <h1 className="text-2xl font-bold text-slate-900">Settings & Studio Info</h1>
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs leading-relaxed text-slate-600">
              <p>
                <strong className="text-slate-900">Akun Aktif:</strong> {user.email}
              </p>
              <p>
                <strong className="text-slate-900">Workflow Publikasi:</strong> Gunakan alur <em>Export 4K → Upload Manual</em> ke Instagram, TikTok, Threads, Facebook, dan WhatsApp agar tetap akurat dan aman.
              </p>
              <p>
                <strong className="text-slate-900">Penyimpanan Permanen:</strong> Proyek desain (editable), jadwal Content Planner, Brand Kit, dan riwayat AI disimpan di Cloud Firestore; foto disimpan di Firebase Storage.
              </p>
              <p>
                <strong className="text-slate-900">Keamanan & Aturan:</strong> Harap tinjau dan sesuaikan <code>firestore.rules</code> serta <code>storage.rules</code> sebelum membagikan aplikasi ke tim yang lebih luas.
              </p>
            </div>
          </div>
        )}
      </main>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6">
            <h3 className="text-base font-bold text-slate-900">Install Dampingcare Studio di iOS</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              1. Ketuk tombol <strong>Share</strong> di bilah Safari.<br />
              2. Gulir ke bawah dan pilih <strong>Add to Home Screen</strong>.
            </p>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
