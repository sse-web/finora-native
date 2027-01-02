import type { AmbientMode, Phase2Config } from '../types';

export interface AmbientThemeMeta {
  id: AmbientMode;
  group: 'season' | 'festival';
  emoji: string;
  short: string;
  label: string;
  months: string;
}

export const AMBIENT_THEMES: AmbientThemeMeta[] = [
  { id: 'auto', group: 'season', emoji: '✨', short: 'Auto', label: 'Auto (Weather · Festival · Season)', months: 'Live weather + calendar' },
  { id: 'winter', group: 'season', emoji: '❄️', short: 'Winter', label: 'Winter · Snowfall', months: 'Dec – Feb' },
  { id: 'spring', group: 'season', emoji: '🌸', short: 'Spring', label: 'Spring · Blossom Petals', months: 'Mar – Apr' },
  { id: 'summer', group: 'season', emoji: '☀️', short: 'Summer', label: 'Summer · Golden Glow', months: 'May – Jun' },
  { id: 'monsoon', group: 'season', emoji: '🌧️', short: 'Monsoon', label: 'Monsoon · Raindrops', months: 'Jul – Sep' },
  { id: 'autumn', group: 'season', emoji: '🍂', short: 'Autumn', label: 'Autumn · Falling Leaves', months: 'Oct – Nov' },
  { id: 'new-year', group: 'festival', emoji: '🎉', short: 'New Year', label: 'New Year · Confetti', months: 'Jan 1 – 3' },
  { id: 'holi', group: 'festival', emoji: '🎨', short: 'Holi', label: 'Holi · Color Splash', months: 'March' },
  { id: 'diwali', group: 'festival', emoji: '🪔', short: 'Diwali', label: 'Diwali · Sky Lanterns', months: 'Oct – Nov' },
  { id: 'christmas', group: 'festival', emoji: '🎄', short: 'Christmas', label: 'Christmas · Snow & Stars', months: 'Dec 24 – 26' },
  { id: 'eid', group: 'festival', emoji: '🌙', short: 'Eid', label: 'Eid · Crescent & Stars', months: 'Festive Moon' },
  { id: 'tricolor', group: 'festival', emoji: '🇮🇳', short: 'National Day', label: 'Republic / Independence', months: 'Jan 26 · Aug 15' },
];

export const ICON_SHAPES: string[] = [
  'Squircle', 'Circle', 'Rounded Rect', 'Sharp', 'Tilted Square',
  'Arch', 'Leaf', 'Teardrop', 'Pill', 'Diamond',
  'Triangle', 'Pentagon', 'Hexagon', 'Octagon', 'Shield',
  'Scallop', 'Clover', 'Flower', 'Burst', 'Heart',
];

export function getIconShapeRadius(shape: string, size: number): number {
  switch (shape) {
    case 'Circle':
    case 'Pill':
    case 'Heart':
      return size / 2;
    case 'Sharp':
    case 'Diamond':
    case 'Triangle':
      return 5;
    case 'Rounded Rect':
    case 'Tilted Square':
    case 'Octagon':
      return Math.round(size * 0.24);
    case 'Arch':
    case 'Teardrop':
    case 'Shield':
    case 'Clover':
      return Math.round(size * 0.42);
    default:
      return Math.round(size * 0.32); // Squircle
  }
}

/**
 * Maps Open-Meteo WMO weather codes to a live ambient effect.
 * Rain/drizzle/showers/thunderstorm => 'monsoon' (raindrops!)
 * Snow/sleet => 'winter' (snowfall!)
 */
export function weatherCodeToAmbient(code: number | null): { effect: AmbientMode | null; condition: string } {
  if (code === null || Number.isNaN(code)) return { effect: null, condition: '' };
  // Drizzle (51-57), Rain (61-67), Rain showers (80-82), Thunderstorm (95-99)
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    (code >= 95 && code <= 99)
  ) {
    const cond = code >= 95 ? 'Thunderstorm' : code >= 80 ? 'Rain Showers' : code >= 61 ? 'Rain' : 'Drizzle';
    return { effect: 'monsoon', condition: cond };
  }
  // Snow (71-77), Snow showers (85-86)
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { effect: 'winter', condition: 'Snowfall' };
  }
  if (code === 45 || code === 48) {
    return { effect: null, condition: 'Foggy' };
  }
  if (code === 0) return { effect: null, condition: 'Clear' };
  if (code >= 1 && code <= 3) return { effect: null, condition: 'Cloudy' };
  return { effect: null, condition: 'Mild' };
}

/**
 * Checks if today matches a major festival window (Indian + global).
 */
export function detectFestivalForDate(date = new Date()): AmbientMode | null {
  const m = date.getMonth() + 1; // 1-12
  const d = date.getDate();
  if (m === 1 && d === 1) return 'new-year';
  if ((m === 1 && d === 26) || (m === 8 && d === 15)) return 'tricolor';
  if (m === 3 && d >= 13 && d <= 25) return 'holi';
  if ((m === 10 && d >= 28) || (m === 11 && d <= 5)) return 'diwali';
  if (m === 12 && d >= 24 && d <= 26) return 'christmas';
  return null;
}

/**
 * Resolves the natural season from the calendar month.
 */
export function detectSeasonForDate(date = new Date()): AmbientMode {
  const m = date.getMonth() + 1;
  if (m === 12 || m <= 2) return 'winter';
  if (m === 3 || m === 4) return 'spring';
  if (m === 5 || m === 6) return 'summer';
  if (m >= 7 && m <= 9) return 'monsoon';
  return 'autumn';
}

export interface ResolvedAmbient {
  effect: Exclude<AmbientMode, 'auto'>;
  emoji: string;
  pillText: string;
  subtitle: string;
  source: 'manual' | 'weather' | 'festival' | 'season';
}

export function resolveAmbientEffect(
  ambient: Phase2Config['ambient'],
  now = new Date()
): ResolvedAmbient {
  if (ambient.mode !== 'auto') {
    const meta = AMBIENT_THEMES.find((t) => t.id === ambient.mode) || AMBIENT_THEMES[1];
    return {
      effect: ambient.mode,
      emoji: meta.emoji,
      pillText: meta.short,
      subtitle: meta.label,
      source: 'manual',
    };
  }

  // 1. Live local weather override (e.g. Raining in Chandigarh -> Raindrops!)
  if (ambient.liveWeatherEnabled && ambient.lastWeatherCode !== null) {
    const w = weatherCodeToAmbient(ambient.lastWeatherCode);
    if (w.effect && w.effect !== 'auto') {
      const tempStr = ambient.lastTempC !== null ? ` ${Math.round(ambient.lastTempC)}°C` : '';
      const cityShort = ambient.city ? ambient.city.split(',')[0] : '';
      return {
        effect: w.effect,
        emoji: w.effect === 'monsoon' ? '🌧️' : '❄️',
        pillText: cityShort ? `${w.condition} · ${cityShort}` : `${w.condition}${tempStr}`,
        subtitle: `Live weather in ${ambient.city || 'your area'}: ${w.condition}${tempStr}`,
        source: 'weather',
      };
    }
  }

  // 2. Festival calendar check
  const fest = detectFestivalForDate(now);
  if (fest && fest !== 'auto') {
    const meta = AMBIENT_THEMES.find((t) => t.id === fest) || AMBIENT_THEMES[1];
    return {
      effect: fest,
      emoji: meta.emoji,
      pillText: meta.short,
      subtitle: `Auto festival · ${meta.label}`,
      source: 'festival',
    };
  }

  // 3. Calendar month season (e.g. Jan -> Winter Snowfall)
  const season = detectSeasonForDate(now) as Exclude<AmbientMode, 'auto'>;
  const meta = AMBIENT_THEMES.find((t) => t.id === season) || AMBIENT_THEMES[1];
  const tempSuffix =
    ambient.liveWeatherEnabled && ambient.lastTempC !== null
      ? ` · ${Math.round(ambient.lastTempC)}°C`
      : '';
  return {
    effect: season,
    emoji: meta.emoji,
    pillText: `${meta.short}${tempSuffix}`,
    subtitle: ambient.city
      ? `${meta.label} · ${ambient.city}${tempSuffix}`
      : `Auto season · ${meta.label}`,
    source: 'season',
  };
}

export interface WeatherFetchResult {
  city: string;
  lat: number;
  lon: number;
  weatherCode: number;
  tempC: number;
  label: string;
}

async function fetchOpenMeteo(lat: number, lon: number, city: string): Promise<WeatherFetchResult | null> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
      lat
    )}&longitude=${encodeURIComponent(lon)}&current=weather_code,temperature_2m`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const cur = json?.current;
    if (!cur || typeof cur.weather_code !== 'number') return null;
    const w = weatherCodeToAmbient(cur.weather_code);
    const temp = typeof cur.temperature_2m === 'number' ? cur.temperature_2m : 0;
    return {
      city,
      lat,
      lon,
      weatherCode: cur.weather_code,
      tempC: temp,
      label: `${w.condition || 'Clear'} · ${Math.round(temp)}°C`,
    };
  } catch {
    return null;
  }
}

export async function fetchLiveWeatherForCity(cityQuery: string): Promise<WeatherFetchResult | null> {
  const q = cityQuery.trim();
  if (!q) return detectCityAndWeather();
  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`
    );
    if (!geoRes.ok) return null;
    const geo = await geoRes.json();
    const hit = geo?.results?.[0];
    if (!hit) return null;
    const displayCity = hit.name || q;
    return fetchOpenMeteo(hit.latitude, hit.longitude, displayCity);
  } catch {
    return null;
  }
}

export async function detectCityAndWeather(): Promise<WeatherFetchResult | null> {
  try {
    const ipRes = await fetch('https://ipwho.is/');
    if (ipRes.ok) {
      const ip = await ipRes.json();
      if (ip && ip.success !== false && typeof ip.latitude === 'number' && typeof ip.longitude === 'number') {
        return fetchOpenMeteo(ip.latitude, ip.longitude, ip.city || 'Your City');
      }
    }
  } catch {
    // Offline or blocked — fall back gracefully
  }
  return null;
}
