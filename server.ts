import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada Secrets environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const DAMPINGCARE_SYSTEM_GUARDRAIL = `
Anda adalah Senior Social Media Strategist & Healthcare Copywriter untuk Dampingcare (https://dampingcare.web.id).
Tagline: "Create. Educate. Connect."
Karakter komunikasi: hangat, empatik, edukatif, modern, terpercaya, menghormati privasi dan martabat pasien/lansia.

ATURAN KETAT (WAJIB DIPATUHI):
1. DILARANG mengarang tarif/harga layanan jika tidak diberikan pengguna.
2. DILARANG mengarang testimoni fiktif atau kutipan klien palsu.
3. DILARANG membuat klaim medis absolut ("pasti sembuh", "mengobati", dll) yang tidak diberikan pengguna.
4. Sesuaikan gaya penulisan dengan wilayah audiens (Solo, Sragen, Sukoharjo, Karanganyar, Boyolali, Klaten, atau Jogja) secara natural.
5. Hindari kalimat repetitif dan bahasa robotik.
`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/ai/generate-content', async (req, res) => {
    try {
      const input = req.body ?? {};
      if (!input.topic || !input.platform || !input.category) {
        return res.status(400).json({ error: 'Topik, platform, dan kategori wajib diisi.' });
      }

      const ai = getAiClient();
      const slideCount = Math.min(10, Math.max(1, Number(input.slideCount) || 5));

      const prompt = `
Buat paket konten media sosial untuk Dampingcare dengan spesifikasi:
- Platform: ${String(input.platform)}
- Kategori: ${String(input.category)}
- Wilayah: ${String(input.region || 'Solo')}
- Target Audiens: ${String(input.audience || 'Keluarga pasien')}
- Gaya Bahasa: ${String(input.tone || 'Educational')}
- Topik: ${String(input.topic)}
- Tujuan Konten: ${String(input.goal || '-')}
- Pesan Utama: ${String(input.keyMessage || '-')}
- Informasi Layanan Resmi dari Pengguna: ${String(input.serviceInfo || 'Tidak disertakan (jangan mengarang tarif/detail medis)')}
- CTA: ${String(input.cta || 'Konsultasi hangat bersama tim Dampingcare')}
- Jumlah Slide: ${slideCount}
- Keyword: ${String(input.keywords || '-')}
- Catatan Tambahan: ${String(input.notes || '-')}
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: DAMPINGCARE_SYSTEM_GUARDRAIL,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              contentIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
              headline: { type: Type.STRING },
              subheadline: { type: Type.STRING },
              mainCopywriting: { type: Type.STRING },
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    slideNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    body: { type: Type.STRING },
                    visualNote: { type: Type.STRING },
                  },
                  required: ['slideNumber', 'title', 'body', 'visualNote'],
                },
              },
              caption: { type: Type.STRING },
              cta: { type: Type.STRING },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
              visualConcept: { type: Type.STRING },
              layoutRecommendation: { type: Type.STRING },
              templateRecommendation: { type: Type.STRING },
            },
            required: [
              'contentIdeas',
              'headline',
              'subheadline',
              'mainCopywriting',
              'slides',
              'caption',
              'cta',
              'hashtags',
              'visualConcept',
              'layoutRecommendation',
              'templateRecommendation',
            ],
          },
        },
      });

      const raw = response.text?.trim();
      if (!raw) {
        return res.status(502).json({ error: 'Model tidak mengembalikan output teks.' });
      }
      return res.json(JSON.parse(raw));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi Gemini API';
      return res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/generate-multiplatform', async (req, res) => {
    try {
      const { topic, region, audience, tone, serviceInfo, platforms } = req.body ?? {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Topik utama wajib diisi.' });
      }

      const selectedPlatforms: string[] =
        Array.isArray(platforms) && platforms.length
          ? platforms
          : ['Instagram', 'TikTok', 'Threads', 'Facebook', 'WhatsApp'];

      const ai = getAiClient();
      const prompt = `
ONE TOPIC, ALL PLATFORMS untuk Dampingcare.
Topik Utama: ${topic}
Wilayah: ${String(region || 'Solo')}
Target Audiens: ${String(audience || 'Keluarga pasien')}
Tone: ${String(tone || 'Friendly & Educational')}
Info Layanan Resmi: ${String(serviceInfo || 'Tidak diberikan (jangan mengarang tarif/testimoni/klaim medis)')}
Platform yang Diminta: ${selectedPlatforms.join(', ')}

PENTING: Jangan menyalin teks yang sama antar platform! Sesuaikan panjang tulisan, format, hook, tone, visual, CTA, dan hashtag untuk masing-masing platform yang diminta:
- Instagram: Feed Portrait 4:5 copy, Square Post copy, Instagram Story text, Reels Cover hook, Carousel (5 slide ringkas)
- TikTok: Video Cover title, Slideshow text, Video Script, Hook 3 detik, Storyboard, Voice-over Script, Caption, Hashtags
- Threads: Short Text, Storytelling, Promotional Post, Educational Thread, Thread Series (4 item), Interactive Questions
- Facebook: Feed Post naratif, Promotional Poster copy, Service Information, Announcement, Caption
- WhatsApp: WhatsApp Status, Promotional Poster text, Broadcast Message personal, Service Information, Group Announcement, Follow-up Message, Campaign Message

Kembalikan JSON dengan key sesuai nama platform yang diminta saja.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: DAMPINGCARE_SYSTEM_GUARDRAIL,
          responseMimeType: 'application/json',
        },
      });

      const raw = response.text?.trim();
      if (!raw) {
        return res.status(502).json({ error: 'Model tidak mengembalikan respons multi-platform.' });
      }
      return res.json(JSON.parse(raw));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghasilkan konten multi-platform';
      return res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/generate-image', async (req, res) => {
    try {
      const { prompt, style, aspectRatio, quality, mood, background, subject } = req.body ?? {};
      if (!prompt && !subject) {
        return res.status(400).json({ error: 'Prompt atau subjek gambar wajib diisi.' });
      }

      const ai = getAiClient();
      const model = quality === 'pro' ? 'gemini-nano-banana-2.1' : 'gemini-3.1-flash-lite-image';

      const composedPrompt = [
        `Editorial healthcare and caregiving photography for Dampingcare: ${String(prompt || subject)}.`,
        subject ? `Subject: ${String(subject)}.` : '',
        style ? `Visual style: ${String(style)}.` : 'Clean modern editorial photography.',
        mood ? `Mood: ${String(mood)}.` : 'Warm, respectful, dignified, reassuring.',
        background ? `Background: ${String(background)}.` : 'Soft minimalist Indonesian home or modern clinic.',
        'Do not include fake brand watermarks or distorted text.',
      ]
        .filter(Boolean)
        .join(' ');

      const ratioMap: Record<string, string> = {
        '4:5': '3:4',
        '1:1': '1:1',
        '3:4': '3:4',
        '4:3': '4:3',
        '9:16': '9:16',
        '16:9': '16:9',
      };
      const safeRatio = ratioMap[String(aspectRatio || '3:4')] || '3:4';

      const response = await ai.models.generateContent({
        model,
        contents: {
          parts: [{ text: composedPrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: safeRatio,
            ...(quality === 'pro' ? { imageSize: '1K' } : {}),
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const imagePart = parts.find((p) => p.inlineData?.data);
      if (!imagePart?.inlineData?.data) {
        return res.status(422).json({
          error: 'Model tidak menghasilkan data gambar. Coba sesuaikan deskripsi prompt.',
        });
      }

      return res.json({
        mimeType: imagePart.inlineData.mimeType || 'image/png',
        base64: imagePart.inlineData.data,
        modelUsed: model,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const needsBilling =
        msg.includes('403') ||
        msg.includes('429') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('billing') ||
        msg.includes('API key');
      return res.status(needsBilling ? 402 : 500).json({
        error: needsBilling
          ? 'Model AI Image Generation memerlukan API key Gemini berbayar (billing aktif) pada Settings > Secrets di AI Studio.'
          : msg,
        requiresPaidKey: needsBilling,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dampingcare Content Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
