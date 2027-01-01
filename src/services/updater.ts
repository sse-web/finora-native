import Constants from 'expo-constants';

export interface UpdateManifest {
  version: string;
  versionCode: number;
  notes?: string;
  downloadUrl?: string;
}

export async function checkForUpdates(): Promise<UpdateManifest | null> {
  try {
    const extra = Constants.expoConfig?.extra as { updates?: { baseUrl?: string; slug?: string } } | undefined;
    const baseUrl = extra?.updates?.baseUrl || 'https://sse-stores.vercel.app';
    const slug = extra?.updates?.slug || 'sse-finora';
    const res = await fetch(`${baseUrl}/api/updates/${slug}/latest.json`);
    if (!res.ok) return null;
    const data = (await res.json()) as UpdateManifest;
    const currentCode = Number(Constants.expoConfig?.android?.versionCode || 10000);
    if (data && data.versionCode > currentCode) return data;
    return null;
  } catch {
    return null;
  }
}
