import { ImageSourcePropType, NativeModules, Platform } from 'react-native';

export interface FinoraAppIcon {
  id: string;
  label: string;
  group: 'Colors' | 'Dark' | 'Metal' | 'Pastel' | 'Pride' | 'Nature' | 'Festivals' | 'Materials';
  source: ImageSourcePropType;
}

export const FINORA_APP_ICONS: FinoraAppIcon[] = [
  // Colors
  { id: 'classic', label: 'Classic', group: 'Colors', source: require('../../assets/icon-previews/ic_launcher.png') },
  { id: 'ocean', label: 'Ocean', group: 'Colors', source: require('../../assets/icon-previews/ic_launcher_ocean.png') },
  { id: 'forest', label: 'Forest', group: 'Colors', source: require('../../assets/icon-previews/ic_launcher_forest.png') },
  { id: 'teal', label: 'Teal', group: 'Colors', source: require('../../assets/icon-previews/ic_launcher_teal.png') },
  { id: 'berry', label: 'Berry', group: 'Colors', source: require('../../assets/icon-previews/ic_launcher_berry.png') },
  { id: 'grape', label: 'Grape', group: 'Colors', source: require('../../assets/icon-previews/ic_launcher_grape.png') },
  { id: 'sunset', label: 'Sunset', group: 'Colors', source: require('../../assets/icon-previews/ic_launcher_sunset.png') },
  { id: 'graphite', label: 'Graphite', group: 'Colors', source: require('../../assets/icon-previews/ic_launcher_graphite.png') },
  { id: 'mono', label: 'Mono', group: 'Colors', source: require('../../assets/icon-previews/ic_launcher_mono.png') },

  // Dark
  { id: 'night', label: 'Night', group: 'Dark', source: require('../../assets/icon-previews/ic_launcher_night.png') },
  { id: 'emerald', label: 'Emerald', group: 'Dark', source: require('../../assets/icon-previews/ic_launcher_emerald.png') },
  { id: 'sapphire', label: 'Sapphire', group: 'Dark', source: require('../../assets/icon-previews/ic_launcher_sapphire.png') },
  { id: 'amethyst', label: 'Amethyst', group: 'Dark', source: require('../../assets/icon-previews/ic_launcher_amethyst.png') },
  { id: 'ruby', label: 'Ruby', group: 'Dark', source: require('../../assets/icon-previews/ic_launcher_ruby.png') },
  { id: 'onyx', label: 'Onyx', group: 'Dark', source: require('../../assets/icon-previews/ic_launcher_onyx.png') },

  // Metal
  { id: 'gold', label: 'Gold', group: 'Metal', source: require('../../assets/icon-previews/ic_launcher_gold.png') },
  { id: 'silver', label: 'Silver', group: 'Metal', source: require('../../assets/icon-previews/ic_launcher_silver.png') },
  { id: 'copper', label: 'Copper', group: 'Metal', source: require('../../assets/icon-previews/ic_launcher_copper.png') },

  // Pastel
  { id: 'mint', label: 'Mint', group: 'Pastel', source: require('../../assets/icon-previews/ic_launcher_mint.png') },
  { id: 'blossom', label: 'Blossom', group: 'Pastel', source: require('../../assets/icon-previews/ic_launcher_blossom.png') },
  { id: 'lilac', label: 'Lilac', group: 'Pastel', source: require('../../assets/icon-previews/ic_launcher_lilac.png') },
  { id: 'matcha', label: 'Matcha', group: 'Pastel', source: require('../../assets/icon-previews/ic_launcher_matcha.png') },
  { id: 'coffee', label: 'Coffee', group: 'Pastel', source: require('../../assets/icon-previews/ic_launcher_coffee.png') },

  // Nature
  { id: 'aurora', label: 'Aurora', group: 'Nature', source: require('../../assets/icon-previews/ic_launcher_aurora.png') },
  { id: 'autumn', label: 'Autumn', group: 'Nature', source: require('../../assets/icon-previews/ic_launcher_autumn.png') },
  { id: 'desert', label: 'Desert', group: 'Nature', source: require('../../assets/icon-previews/ic_launcher_desert.png') },
  { id: 'monsoon', label: 'Monsoon', group: 'Nature', source: require('../../assets/icon-previews/ic_launcher_monsoon.png') },
  { id: 'marigold', label: 'Marigold', group: 'Nature', source: require('../../assets/icon-previews/ic_launcher_marigold.png') },
  { id: 'galaxy', label: 'Galaxy', group: 'Nature', source: require('../../assets/icon-previews/ic_launcher_galaxy.png') },

  // Festivals
  { id: 'diwali', label: 'Diwali', group: 'Festivals', source: require('../../assets/icon-previews/ic_launcher_diwali.png') },
  { id: 'holi', label: 'Holi', group: 'Festivals', source: require('../../assets/icon-previews/ic_launcher_holi.png') },
  { id: 'eid', label: 'Eid', group: 'Festivals', source: require('../../assets/icon-previews/ic_launcher_eid.png') },
  { id: 'christmas', label: 'Christmas', group: 'Festivals', source: require('../../assets/icon-previews/ic_launcher_christmas.png') },
  { id: 'halloween', label: 'Halloween', group: 'Festivals', source: require('../../assets/icon-previews/ic_launcher_halloween.png') },

  // Materials
  { id: 'glass', label: 'Glass', group: 'Materials', source: require('../../assets/icon-previews/ic_launcher_glass.png') },
  { id: 'frosted', label: 'Frosted', group: 'Materials', source: require('../../assets/icon-previews/ic_launcher_frosted.png') },
  { id: 'neon', label: 'Neon', group: 'Materials', source: require('../../assets/icon-previews/ic_launcher_neon.png') },
  { id: 'chrome', label: 'Chrome', group: 'Materials', source: require('../../assets/icon-previews/ic_launcher_chrome.png') },
  { id: 'clay', label: 'Clay', group: 'Materials', source: require('../../assets/icon-previews/ic_launcher_clay.png') },
  { id: 'sticker', label: 'Sticker', group: 'Materials', source: require('../../assets/icon-previews/ic_launcher_sticker.png') },
  { id: 'retro', label: 'Retro', group: 'Materials', source: require('../../assets/icon-previews/ic_launcher_retro.png') },
  { id: 'cyber', label: 'Cyber', group: 'Materials', source: require('../../assets/icon-previews/ic_launcher_cyber.png') },

  // Pride
  { id: 'rainbow', label: 'Rainbow', group: 'Pride', source: require('../../assets/icon-previews/ic_launcher_rainbow.png') },
  { id: 'transgender', label: 'Trans', group: 'Pride', source: require('../../assets/icon-previews/ic_launcher_transgender.png') },
  { id: 'bisexual', label: 'Bi', group: 'Pride', source: require('../../assets/icon-previews/ic_launcher_bisexual.png') },
  { id: 'pansexual', label: 'Pan', group: 'Pride', source: require('../../assets/icon-previews/ic_launcher_pansexual.png') },
  { id: 'lesbian', label: 'Lesbian', group: 'Pride', source: require('../../assets/icon-previews/ic_launcher_lesbian.png') },
  { id: 'non_binary', label: 'Non-Binary', group: 'Pride', source: require('../../assets/icon-previews/ic_launcher_non_binary.png') },
];

export const APP_ICON_GROUPS: FinoraAppIcon['group'][] = [
  'Colors',
  'Dark',
  'Metal',
  'Pastel',
  'Nature',
  'Festivals',
  'Materials',
  'Pride',
];

export function getAppIcon(id: string): FinoraAppIcon {
  return FINORA_APP_ICONS.find((i) => i.id === id) || FINORA_APP_ICONS[0];
}

export async function switchNativeAppIcon(id: string): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const switcher = NativeModules.FinoraIconSwitcher;
  if (!switcher || typeof switcher.setIcon !== 'function') return false;
  try {
    await switcher.setIcon(id);
    return true;
  } catch {
    return false;
  }
}
