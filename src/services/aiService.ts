import { AIGeneratedPackage } from '../types/studio';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export async function callGenerateSingleContent(
  payload: Record<string, unknown>
): Promise<AIGeneratedPackage> {
  return postJson<AIGeneratedPackage>('/api/ai/generate-content', payload);
}

export async function callGenerateMultiPlatform(
  payload: Record<string, unknown>
): Promise<Record<string, unknown>> {
  return postJson<Record<string, unknown>>('/api/ai/generate-multiplatform', payload);
}

export async function callGenerateStudioImage(payload: {
  prompt: string;
  style?: string;
  aspectRatio?: string;
  quality?: 'standard' | 'pro';
  mood?: string;
  background?: string;
  subject?: string;
}): Promise<{ mimeType: string; base64: string; modelUsed: string }> {
  return postJson('/api/ai/generate-image', payload);
}
