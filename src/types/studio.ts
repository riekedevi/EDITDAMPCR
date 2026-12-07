export type NavSection =
  | 'dashboard'
  | 'ai-generator'
  | 'multi-platform'
  | 'templates'
  | 'editor'
  | 'photo-studio'
  | 'ai-image'
  | 'brand-kit'
  | 'planner'
  | 'projects'
  | 'history'
  | 'export'
  | 'settings';

export type SocialPlatform = 'Instagram' | 'TikTok' | 'Threads' | 'Facebook' | 'WhatsApp';

export type RegionName =
  | 'Solo'
  | 'Sragen'
  | 'Sukoharjo'
  | 'Karanganyar'
  | 'Boyolali'
  | 'Klaten'
  | 'Jogja';

export type ContentCategory =
  | 'Edukasi / Cara Sehat'
  | 'Testimoni Klien'
  | 'Promosi Layanan'
  | 'Informasi Layanan'
  | 'Storytelling'
  | 'Mitos vs Fakta'
  | 'Team Introduction'
  | 'Daily Activity'
  | 'FAQ'
  | 'Announcement'
  | 'Engagement'
  | 'Quiz / Polling'
  | 'Campaign / Hari Nasional'
  | 'Recruitment'
  | 'Appreciation'
  | 'Special Promotion'
  | 'WhatsApp Status';

export type AudienceType =
  | 'Keluarga pasien'
  | 'Pasien / klien'
  | 'Lansia dan keluarga'
  | 'Orang tua'
  | 'Calon klien'
  | 'Calon anggota tim';

export type CommunicationStyle =
  | 'Professional'
  | 'Friendly'
  | 'Educational'
  | 'Informative'
  | 'Persuasive'
  | 'Storytelling'
  | 'Casual'
  | 'Trendy'
  | 'Soft Selling'
  | 'Formal';

export interface SlideCopy {
  slideNumber: number;
  title: string;
  body: string;
  visualNote: string;
}

export interface AIGeneratedPackage {
  contentIdeas: string[];
  headline: string;
  subheadline: string;
  mainCopywriting: string;
  slides: SlideCopy[];
  caption: string;
  cta: string;
  hashtags: string[];
  visualConcept: string;
  layoutRecommendation: string;
  templateRecommendation: string;
}

export interface CanvasSlideData {
  id: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  fabricJson: Record<string, unknown>;
}

export interface StudioProject {
  id: string;
  ownerId: string;
  title: string;
  platform: SocialPlatform;
  category: ContentCategory;
  region: RegionName;
  slides: CanvasSlideData[];
  caption: string;
  hashtags: string[];
  favorite: boolean;
  status: 'Draft' | 'Ready' | 'Published';
  createdAt: string;
  updatedAt: string;
}

export interface PhotoAsset {
  id: string;
  ownerId: string;
  name: string;
  url: string;
  storagePath: string;
  source: 'uploaded' | 'camera' | 'ai-generated';
  favorite: boolean;
  width?: number;
  height?: number;
  createdAt: string;
}

export interface BrandKit {
  ownerId: string;
  brandName: string;
  tagline: string;
  website: string;
  whatsapp: string;
  defaultCta: string;
  primaryColors: string[];
  secondaryColors: string[];
  headingFont: string;
  bodyFont: string;
  mainLogoUrl?: string;
  regionalLogos: Partial<Record<RegionName, string>>;
  captionTemplates: string[];
  regionalHashtags: Record<RegionName, string[]>;
  updatedAt: string;
}

export interface PlannerItem {
  id: string;
  ownerId: string;
  title: string;
  date: string;
  time: string;
  platform: SocialPlatform;
  region: RegionName;
  category: ContentCategory;
  status: 'Draft' | 'Ready' | 'Published';
  notes: string;
  projectId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentHistoryRecord {
  id: string;
  ownerId: string;
  promptSummary: string;
  platform: SocialPlatform | 'Multi-Platform';
  category: string;
  region: RegionName;
  caption: string;
  hashtags: string[];
  output: Record<string, unknown>;
  projectId?: string;
  createdAt: string;
}
