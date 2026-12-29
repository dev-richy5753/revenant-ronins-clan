/**
 * Every member carries a mon: a round, black-and-white family crest. A crest is
 * three small values, so it can be stored in columns and drawn anywhere.
 */

export const MOTIFS = {
  blade: { label: "Blades", min: 2, max: 8 },
  tomoe: { label: "Tomoe", min: 2, max: 3 },
  shuriken: { label: "Shuriken", min: 3, max: 8 },
  bullet: { label: "Rounds", min: 4, max: 8 },
  feather: { label: "Feathers", min: 2, max: 8 },
  fang: { label: "Fangs", min: 2, max: 7 },
  arrow: { label: "Arrows", min: 3, max: 8 },
  fan: { label: "Fans", min: 3, max: 6 },
  diamond: { label: "Diamonds", min: 3, max: 8 },
  scale: { label: "Scales", min: 3, max: 6 },
  reticle: { label: "Reticle", min: 2, max: 4 },
} as const;

export const RINGS = {
  none: "No ring",
  thin: "Thin",
  thick: "Thick",
  double: "Double",
  cut: "Cut",
  beads: "Beads",
  solid: "Solid",
} as const;

export type Motif = keyof typeof MOTIFS;
export type Ring = keyof typeof RINGS;
export type CrestSpec = { motif: Motif; ring: Ring; count: number };

export const MOTIF_KEYS = Object.keys(MOTIFS) as Motif[];
export const RING_KEYS = Object.keys(RINGS) as Ring[];

export const clampCount = (motif: Motif, count: number) =>
  Math.min(MOTIFS[motif].max, Math.max(MOTIFS[motif].min, Math.round(count)));

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The crest a name is born with. Same name, same crest, every time. */
export function crestFromName(name: string, salt = 0): CrestSpec {
  const h = hash(`${name.toLowerCase()}:${salt}`);
  const motif = MOTIF_KEYS[h % MOTIF_KEYS.length];
  const ring = RING_KEYS[(h >>> 8) % RING_KEYS.length];
  const { min, max } = MOTIFS[motif];
  const count = min + ((h >>> 16) % (max - min + 1));
  return { motif, ring, count };
}
