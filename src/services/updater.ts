import { AppState } from 'react-native';
import { useEffect, useState } from 'react';
import Constants from 'expo-constants';
import { FinoraNative } from '../../modules/finora-native';

/**
 * In-app differential & full APK updater for Finora (ported from FocusFlow).
 * Reads the latest release manifest from SSE Stores / GitHub Releases, picks the
 * smallest matching bsdiff-bz2 patch for the currently installed APK's SHA-256,
 * reconstructs and verifies the new APK on-device, and hands it off to Android's
 * PackageInstaller for an in-place update that preserves all user data.
 */
const extraUpdates = (Constants.expoConfig?.extra as {
  updates?: { baseUrl?: string; slug?: string; edition?: string; releasesUrl?: string };
} | undefined)?.updates;

export const UPDATE_BASE = (
  process.env.EXPO_PUBLIC_UPDATE_URL ||
  extraUpdates?.baseUrl ||
  'https://sse-stores.vercel.app'
).replace(/\/+$/, '');

export const UPDATE_SLUG =
  process.env.EXPO_PUBLIC_UPDATE_SLUG ||
  extraUpdates?.slug ||
  'sse-finora';

export const UPDATE_EDITION =
  process.env.EXPO_PUBLIC_UPDATE_EDITION ||
  extraUpdates?.edition ||
  'full';

export const RELEASES_URL = (
  process.env.EXPO_PUBLIC_RELEASES_URL ||
  extraUpdates?.releasesUrl ||
  'https://github.com/sse-web/finora-native/releases'
).replace(/\/+$/, '');

export type PatchNote = 'none' | 'mismatch' | null;

export interface FileRef {
  url: string;
  size: number;
  sha256: string;
}

export interface PatchRef extends FileRef {
  fromVersion: string;
  fromSha256: string;
  algo: string;
}

export interface LatestRelease {
  version: string;
  versionCode: number;
  notes: string;
  apk: FileRef;
  patches: PatchRef[];
}

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'uptodate'
  | 'available'
  | 'downloading'
  | 'ready'
  | 'installing'
  | 'error';

export interface UpdaterState {
  modalOpen: boolean;
  status: UpdateStatus;
  installed: { versionCode: number; versionName: string } | null;
  latest: LatestRelease | null;
  patch: PatchRef | null;
  stage: string;
  done: number;
  total: number;
  usedPatch: boolean | null;
  downloaded: number;
  patchNote: PatchNote;
  message: string | null;
  needsPermission: boolean;
  checkedAt: number;
  autoUpdate: boolean;
}

let state: UpdaterState = {
  modalOpen: false,
  status: 'idle',
  installed: FinoraNative.updateInfo() || {
    versionCode: Number(Constants.expoConfig?.android?.versionCode || 10000),
    versionName: String(Constants.expoConfig?.version || '1.0.0'),
  },
  latest: null,
  patch: null,
  stage: 'idle',
  done: 0,
  total: 0,
  usedPatch: null,
  downloaded: 0,
  patchNote: null,
  message: null,
  needsPermission: false,
  checkedAt: 0,
  autoUpdate: true,
};

const listeners = new Set<() => void>();

function setState(patch: Partial<UpdaterState>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}

export function getUpdaterState(): UpdaterState {
  return state;
}

export function useUpdater(): UpdaterState {
  const [, setTick] = useState(0);
  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return state;
}

export function openUpdateModal(triggerCheck = false) {
  setState({ modalOpen: true });
  if (triggerCheck && (state.status === 'idle' || state.status === 'uptodate' || state.status === 'error')) {
    void checkForUpdate({ manual: true });
  }
}

export function closeUpdateModal() {
  setState({ modalOpen: false });
}

export function setAutoUpdateEnabled(enabled: boolean) {
  setState({ autoUpdate: enabled });
}

export function fmtBytes(n: number): string {
  if (!n || n <= 0) return '0 KB';
  return n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export function compareSemver(a: string, b: string): number {
  const pa = String(a || '0').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = String(b || '0').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export function releaseType(fromVer: string, toVer: string): 'Major update' | 'Feature update' | 'Bug fixes & polish' {
  const a = String(fromVer || '0').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
  const b = String(toVer || '0').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
  if ((b[0] || 0) > (a[0] || 0)) return 'Major update';
  if ((b[1] || 0) > (a[1] || 0)) return 'Feature update';
  return 'Bug fixes & polish';
}

export function pickPatch(latest: LatestRelease, installedSha: string): PatchRef | null {
  if (!installedSha || !Array.isArray(latest.patches)) return null;
  const fit = latest.patches.filter(
    (p) =>
      p.algo === 'bsdiff-bz2' &&
      String(p.fromSha256 || '').toLowerCase() === installedSha.toLowerCase() &&
      p.size > 0 &&
      p.size < latest.apk.size * 0.9
  );
  return fit.sort((a, b) => a.size - b.size)[0] ?? null;
}

async function getJson(url: string): Promise<any> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`The update server answered ${r.status}.`);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function releasePatches(latest: LatestRelease): Promise<PatchRef[]> {
  try {
    const base = `${RELEASES_URL}/download/v${encodeURIComponent(latest.version)}`;
    const m = await getJson(`${base}/Finora-update-${UPDATE_EDITION}.json`);
    if (String(m?.apk?.sha256 || '').toLowerCase() !== latest.apk.sha256.toLowerCase() || !Array.isArray(m.patches)) {
      return [];
    }
    return m.patches.map((p: PatchRef & { name: string }) => ({
      ...p,
      url: p.url || `${base}/${encodeURIComponent(p.name)}`,
    }));
  } catch {
    return [];
  }
}

function normalizeLatest(raw: any): { updateAvailable: boolean; latest: LatestRelease | null } {
  if (!raw || typeof raw !== 'object') return { updateAvailable: false, latest: null };
  // Shape A: FocusFlow / SSE Stores API { updateAvailable, latest: { version, versionCode, notes, apk, patches } }
  if (raw.latest && typeof raw.latest === 'object') {
    const l = raw.latest;
    const apk: FileRef = l.apk || {
      url: l.downloadUrl || '',
      size: Number(l.size || 0),
      sha256: String(l.sha256 || ''),
    };
    return {
      updateAvailable: Boolean(raw.updateAvailable),
      latest: {
        version: String(l.version || ''),
        versionCode: Number(l.versionCode || 0),
        notes: String(l.notes || ''),
        apk,
        patches: Array.isArray(l.patches) ? l.patches : [],
      },
    };
  }
  // Shape B: Direct manifest /latest.json
  if (raw.version) {
    const apk: FileRef = raw.apk || {
      url: raw.downloadUrl || '',
      size: Number(raw.size || 0),
      sha256: String(raw.sha256 || ''),
    };
    return {
      updateAvailable: true,
      latest: {
        version: String(raw.version || ''),
        versionCode: Number(raw.versionCode || 0),
        notes: String(raw.notes || ''),
        apk,
        patches: Array.isArray(raw.patches) ? raw.patches : [],
      },
    };
  }
  return { updateAvailable: false, latest: null };
}

export async function checkForUpdate(opts: { manual?: boolean } = {}): Promise<void> {
  const busy = state.status;
  if (busy === 'checking' || busy === 'downloading' || busy === 'installing') return;

  const info = FinoraNative.updateInfo() || {
    versionCode: Number(Constants.expoConfig?.android?.versionCode || 10000),
    versionName: String(Constants.expoConfig?.version || '1.0.0'),
  };

  setState({ installed: info, status: 'checking', message: null });

  try {
    const q = `edition=${encodeURIComponent(UPDATE_EDITION)}&version=${encodeURIComponent(info.versionName)}`;
    let raw: any;
    try {
      raw = await getJson(`${UPDATE_BASE}/api/updates/${encodeURIComponent(UPDATE_SLUG)}?${q}`);
    } catch {
      raw = await getJson(`${UPDATE_BASE}/api/updates/${encodeURIComponent(UPDATE_SLUG)}/latest.json`);
    }

    setState({ checkedAt: Date.now() });
    const { updateAvailable, latest } = normalizeLatest(raw);

    if (!updateAvailable || !latest || compareSemver(latest.version, info.versionName) <= 0) {
      setState({ status: 'uptodate', latest: latest ?? null });
      return;
    }

    let patch: PatchRef | null = null;
    let patchNote: PatchNote = null;
    if (FinoraNative.available) {
      try {
        const sha = await FinoraNative.installedSha();
        if (sha && latest.apk.sha256 && sha.toLowerCase() === latest.apk.sha256.toLowerCase()) {
          setState({ status: 'uptodate', latest });
          return;
        }
        const offered = latest.patches ?? [];
        patch = pickPatch({ ...latest, patches: offered }, sha);
        if (!patch) {
          const published = await releasePatches(latest);
          patch = pickPatch({ ...latest, patches: published }, sha);
          if (!patch) patchNote = offered.length + published.length > 0 ? 'mismatch' : 'none';
        }
      } catch {
        patch = null;
      }
    }

    setState({ status: 'available', latest, patch, patchNote });
    if (state.autoUpdate && FinoraNative.available && !FinoraNative.isMetered()) {
      void downloadUpdate();
    }
  } catch (e) {
    setState(
      opts.manual
        ? { status: 'error', message: (e as Error).message || 'Could not check for updates.' }
        : { status: state.latest ? 'available' : 'idle' }
    );
  }
}

export async function downloadUpdate(): Promise<void> {
  const { latest, patch, status } = state;
  if (!latest || status === 'downloading') return;
  if (!FinoraNative.available) {
    setState({
      status: 'error',
      message: 'In-app APK updates require the installed Android release build.',
    });
    return;
  }

  setState({
    status: 'downloading',
    message: null,
    stage: 'check',
    done: 0,
    total: 0,
    usedPatch: null,
    downloaded: 0,
  });

  const poll = setInterval(() => {
    const p = FinoraNative.updateProgress();
    setState({ stage: p.stage, done: p.done, total: p.total, downloaded: p.downloaded });
  }, 300);

  try {
    const plan = JSON.stringify({
      apk: latest.apk,
      ...(patch
        ? {
            patch: { url: patch.url, size: patch.size, sha256: patch.sha256 },
            fromSha256: patch.fromSha256,
          }
        : {}),
    });
    await FinoraNative.prepareUpdate(plan);
    const p = FinoraNative.updateProgress();
    setState({
      status: 'ready',
      usedPatch: p.usedPatch,
      downloaded: p.downloaded,
      message: p.patchProblem && !p.usedPatch ? p.patchProblem : null,
    });
  } catch (e) {
    const m = (e as Error).message || 'The download failed.';
    setState(/cancel/i.test(m) ? { status: 'available' } : { status: 'error', message: m });
  } finally {
    clearInterval(poll);
  }
}

export function cancelDownload() {
  FinoraNative.cancelUpdate();
}

export async function installUpdate(): Promise<void> {
  if (!FinoraNative.available) return;
  if (!FinoraNative.canInstallPackages()) {
    setState({ needsPermission: true });
    FinoraNative.openInstallSettings();
    return;
  }
  setState({ status: 'installing', needsPermission: false, message: null });
  try {
    FinoraNative.installUpdate();
  } catch (e) {
    setState({ status: 'ready', message: (e as Error).message || 'Could not launch Android installer.' });
  }
}

export function startUpdates(): () => void {
  if (!FinoraNative.available) return () => {};
  const initRes = FinoraNative.updateResult();
  if (initRes.state === 'installing' || initRes.state === 'success') {
    FinoraNative.clearUpdateFiles();
  }

  const first = setTimeout(() => {
    void checkForUpdate();
  }, 5000);

  const sub = AppState.addEventListener('change', (s) => {
    if (s !== 'active') return;
    const st = state;
    if (st.status === 'installing') {
      const r = FinoraNative.updateResult();
      setState({ status: 'ready', message: r.state === 'failed' ? r.message : null });
    } else if (st.needsPermission && FinoraNative.canInstallPackages()) {
      setState({ needsPermission: false });
    } else if (Date.now() - st.checkedAt > 30 * 60 * 1000) {
      void checkForUpdate();
    }
  });

  return () => {
    clearTimeout(first);
    sub.remove();
  };
}

// Backwards-compatible helper if any screen calls checkForUpdates()
export async function checkForUpdates(): Promise<LatestRelease | null> {
  await checkForUpdate({ manual: true });
  return state.status === 'available' || state.status === 'ready' ? state.latest : null;
}
