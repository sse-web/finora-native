import { requireNativeModule } from 'expo';

interface NativeFinora {
  updateWidgets(json: string): void;
  pinWidget(kind: string): boolean;
  updateInfo(): string;
  installedSha(): Promise<string>;
  canInstallPackages(): boolean;
  openInstallSettings(): void;
  isMetered(): boolean;
  prepareUpdate(plan: string): Promise<string>;
  updateProgress(): string;
  cancelUpdate(): void;
  installUpdate(): void;
  updateResult(): string;
  clearUpdateFiles(): void;
}

let native: NativeFinora | null = null;
try {
  native = requireNativeModule<NativeFinora>('FinoraNative');
} catch {
  native = null;
}

export const FinoraNative = {
  available: native !== null,

  // Native Android Home Screen Widgets
  updateWidgets: (json: string) => {
    try {
      native?.updateWidgets(json);
    } catch {}
  },
  pinWidget: (kind: 'financial-summary' | 'quick-add' | 'recent-tx' | 'account' | string): boolean => {
    try {
      return native?.pinWidget(kind) ?? false;
    } catch {
      return false;
    }
  },

  // In-app Differential Updater
  updateInfo: (): { versionCode: number; versionName: string; size: number } | null => {
    try {
      return native ? JSON.parse(native.updateInfo()) : null;
    } catch {
      return null;
    }
  },
  installedSha: async (): Promise<string> => (native ? await native.installedSha() : ''),
  canInstallPackages: (): boolean => native?.canInstallPackages() ?? false,
  openInstallSettings: () => native?.openInstallSettings(),
  isMetered: (): boolean => native?.isMetered() ?? true,
  prepareUpdate: async (plan: string): Promise<string> => {
    if (!native) throw new Error('In-app updates require the installed Android app.');
    return native.prepareUpdate(plan);
  },
  updateProgress: (): {
    stage: string;
    done: number;
    total: number;
    error: string | null;
    usedPatch: boolean;
    patchProblem: string | null;
    downloaded: number;
  } => {
    try {
      return native
        ? JSON.parse(native.updateProgress())
        : { stage: 'idle', done: 0, total: 0, error: null, usedPatch: false, patchProblem: null, downloaded: 0 };
    } catch {
      return { stage: 'idle', done: 0, total: 0, error: null, usedPatch: false, patchProblem: null, downloaded: 0 };
    }
  },
  cancelUpdate: () => native?.cancelUpdate(),
  installUpdate: () => native?.installUpdate(),
  updateResult: (): { state: string; message: string | null; completedAt: number } => {
    try {
      return native ? { completedAt: 0, ...JSON.parse(native.updateResult()) } : { state: '', message: null, completedAt: 0 };
    } catch {
      return { state: '', message: null, completedAt: 0 };
    }
  },
  clearUpdateFiles: () => native?.clearUpdateFiles(),
};
