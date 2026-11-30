export const THEMES = ["dark","light"] as const;
export const ACCENTS = ["blue","teal","amber","violet","cyan","slate"] as const;
export const DENSITIES = ["compact","standard","comfortable"] as const;
export type Appearance = { version: 1; theme: typeof THEMES[number]; accent: typeof ACCENTS[number]; density: typeof DENSITIES[number] };
export const DEFAULT_APPEARANCE: Readonly<Appearance> = Object.freeze({version:1,theme:"dark",accent:"teal",density:"compact"});
export const APPEARANCE_KEY = "mlad.appearance.v1";
type StoragePort = Pick<Storage,"getItem"|"setItem">;
export function normalizeAppearance(raw:unknown): Appearance {
  if(!raw || typeof raw!=="object" || !("version" in raw) || raw.version!==1) return {...DEFAULT_APPEARANCE};
  const x=raw as Partial<Appearance>;
  return {version:1,
    theme: THEMES.includes(x.theme as Appearance["theme"])?x.theme!:DEFAULT_APPEARANCE.theme,
    accent: ACCENTS.includes(x.accent as Appearance["accent"])?x.accent!:DEFAULT_APPEARANCE.accent,
    density: DENSITIES.includes(x.density as Appearance["density"])?x.density!:DEFAULT_APPEARANCE.density};
}
export function loadAppearance(storage?:StoragePort): Appearance {
  try {return normalizeAppearance(JSON.parse((storage??globalThis.localStorage).getItem(APPEARANCE_KEY)??"null"));}
  catch {return {...DEFAULT_APPEARANCE};}
}
export function saveAppearance(value:Appearance,storage?:StoragePort):boolean {
  try {(storage??globalThis.localStorage).setItem(APPEARANCE_KEY,JSON.stringify(normalizeAppearance(value)));return true;}
  catch {return false;}
}
