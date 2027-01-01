const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
} = require('@expo/config-plugins');

const ICON_VARIANTS = [
  'classic', 'ocean', 'forest', 'berry', 'grape', 'sunset', 'graphite', 'teal',
  'night', 'sapphire', 'emerald', 'amethyst', 'ruby', 'onyx',
  'gold', 'silver', 'copper',
  'blossom', 'mint', 'lilac', 'matcha', 'coffee', 'mono',
  'rainbow', 'transgender', 'bisexual', 'pansexual', 'lesbian', 'non_binary',
  'desert', 'aurora', 'autumn', 'monsoon', 'marigold', 'galaxy',
  'diwali', 'holi', 'eid', 'christmas', 'halloween',
  'glass', 'neon', 'sticker', 'chrome', 'clay', 'frosted', 'cyber', 'retro',
];

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function removeConflictingWebpIcons(resDir) {
  if (!fs.existsSync(resDir)) return;
  for (const entry of fs.readdirSync(resDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('mipmap-')) continue;
    const mipmapDir = path.join(resDir, entry.name);
    for (const file of fs.readdirSync(mipmapDir)) {
      if (file.startsWith('ic_launcher') && file.endsWith('.webp')) {
        fs.unlinkSync(path.join(mipmapDir, file));
      }
    }
  }
}

function deduplicateLauncherBackgroundColor(resDir) {
  const colorsPath = path.join(resDir, 'values', 'colors.xml');
  if (!fs.existsSync(colorsPath)) return;
  const raw = fs.readFileSync(colorsPath, 'utf8');
  const cleaned = raw.replace(/\s*<color name="ic_launcher_background">[^<]*<\/color>\s*/g, '\n');
  if (cleaned !== raw) {
    fs.writeFileSync(colorsPath, cleaned, 'utf8');
  }
}

function buildKotlinModule(packageName) {
  const aliasList = ICON_VARIANTS.map((v) => `".Icon_${v}"`).join(', ');
  return `package ${packageName}

import android.content.ComponentName
import android.content.pm.PackageManager
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class FinoraIconSwitcherModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private val ALL_ALIASES = listOf(${aliasList})
    }

    override fun getName(): String = "FinoraIconSwitcher"

    @ReactMethod
    fun setIcon(iconId: String, promise: Promise) {
        try {
            val pm = reactContext.packageManager
            val pkg = reactContext.packageName
            val targetAlias = ".Icon_$iconId"
            if (!ALL_ALIASES.contains(targetAlias)) {
                promise.reject("INVALID_ICON", "Unknown icon variant: $iconId")
                return
            }
            for (alias in ALL_ALIASES) {
                val component = ComponentName(pkg, "$pkg$alias")
                val state = if (alias == targetAlias) {
                    PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                } else {
                    PackageManager.COMPONENT_ENABLED_STATE_DISABLED
                }
                pm.setComponentEnabledSetting(component, state, PackageManager.DONT_KILL_APP)
            }
            promise.resolve(iconId)
        } catch (e: Exception) {
            promise.reject("ICON_SWITCH_ERROR", e.message, e)
        }
    }
}
`;
}

function buildKotlinPackage(packageName) {
  return `package ${packageName}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class FinoraIconSwitcherPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
        listOf(FinoraIconSwitcherModule(reactContext))

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}
`;
}

const withFinoraIcons = (config) => {
  const pkgName = config.android?.package || 'sse.world.finora';

  // 1. Clean Expo's generated .webp launcher icons, copy Finora PNG res/, & write Kotlin switcher
  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const androidRoot = modConfig.modRequest.platformProjectRoot;

      const srcRes = path.join(projectRoot, 'assets', 'finora-icons', 'android', 'app', 'src', 'main', 'res');
      const dstRes = path.join(androidRoot, 'app', 'src', 'main', 'res');

      removeConflictingWebpIcons(dstRes);
      deduplicateLauncherBackgroundColor(dstRes);
      copyDirRecursive(srcRes, dstRes);

      const javaDir = path.join(androidRoot, 'app', 'src', 'main', 'java', ...pkgName.split('.'));
      fs.mkdirSync(javaDir, { recursive: true });
      fs.writeFileSync(path.join(javaDir, 'FinoraIconSwitcherModule.kt'), buildKotlinModule(pkgName), 'utf8');
      fs.writeFileSync(path.join(javaDir, 'FinoraIconSwitcherPackage.kt'), buildKotlinPackage(pkgName), 'utf8');

      return modConfig;
    },
  ]);

  // 2. Inject activity-alias entries & strip LAUNCHER from MainActivity
  config = withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    const app = manifest.application?.[0];
    if (!app) return modConfig;

    // Remove MAIN/LAUNCHER from MainActivity so only the active activity-alias creates a launcher icon
    const activities = app.activity || [];
    for (const act of activities) {
      if (act.$?.['android:name'] === '.MainActivity' && Array.isArray(act['intent-filter'])) {
        act['intent-filter'] = act['intent-filter'].filter((f) => {
          const hasMain = (f.action || []).some((a) => a.$?.['android:name'] === 'android.intent.action.MAIN');
          const hasLauncher = (f.category || []).some((c) => c.$?.['android:name'] === 'android.intent.category.LAUNCHER');
          return !(hasMain && hasLauncher);
        });
      }
    }

    const existing = (app['activity-alias'] || []).filter(
      (a) => !(a.$?.['android:name'] || '').startsWith('.Icon_')
    );

    const aliases = ICON_VARIANTS.map((variant) => {
      const isClassic = variant === 'classic';
      return {
        $: {
          'android:name': `.Icon_${variant}`,
          'android:targetActivity': '.MainActivity',
          'android:enabled': isClassic ? 'true' : 'false',
          'android:exported': 'true',
          'android:icon': isClassic ? '@mipmap/ic_launcher' : `@mipmap/ic_launcher_${variant}`,
          'android:roundIcon': isClassic ? '@mipmap/ic_launcher_round' : `@mipmap/ic_launcher_${variant}_round`,
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
            category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
          },
        ],
      };
    });

    app['activity-alias'] = [...existing, ...aliases];
    return modConfig;
  });

  // 3. Register FinoraIconSwitcherPackage in MainApplication.kt
  config = withMainApplication(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (!contents.includes('FinoraIconSwitcherPackage')) {
      if (contents.includes('PackageList(this).packages.apply {')) {
        contents = contents.replace(
          'PackageList(this).packages.apply {',
          'PackageList(this).packages.apply {\n              add(FinoraIconSwitcherPackage())'
        );
      } else if (contents.includes('val packages = PackageList(this).packages')) {
        contents = contents.replace(
          'val packages = PackageList(this).packages',
          'val packages = PackageList(this).packages\n        packages.add(FinoraIconSwitcherPackage())'
        );
      }
      modConfig.modResults.contents = contents;
    }
    return modConfig;
  });

  return config;
};

module.exports = withFinoraIcons;
