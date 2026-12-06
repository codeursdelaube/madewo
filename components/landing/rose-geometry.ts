/**
 * Géométrie d'une rose vue de dessus, en couronnes de pétales (SVG, viewBox centré sur 0,0).
 * Partagée entre la rose statique (ornements) et la rose qui s'épanouit au scroll.
 */

/** Pétale en goutte, base à l'origine, pointe vers le haut. */
export function petalPath(length: number, width: number) {
  const w = width / 2;
  return `M0 0 C ${-w * 1.3} ${-length * 0.25}, ${-w * 1.1} ${-length * 0.95}, 0 ${-length} C ${w * 1.1} ${-length * 0.95}, ${w * 1.3} ${-length * 0.25}, 0 0 Z`;
}

export type RoseRing = {
  count: number;
  length: number;
  width: number;
  /** Décalage angulaire de la couronne (degrés). */
  offset: number;
  fill: string;
  /** Ombre interne simulée par un second pétale plus court. */
  shade: string;
};

export const ROSE_RINGS: RoseRing[] = [
  {
    count: 6,
    length: 46,
    width: 40,
    offset: 0,
    fill: "#8E0F2A",
    shade: "#6E0A20",
  },
  {
    count: 6,
    length: 38,
    width: 32,
    offset: 30,
    fill: "#B3122F",
    shade: "#8E0F2A",
  },
  {
    count: 5,
    length: 29,
    width: 26,
    offset: 12,
    fill: "#C8102E",
    shade: "#A10E28",
  },
  {
    count: 5,
    length: 20,
    width: 19,
    offset: 48,
    fill: "#D92B45",
    shade: "#B3122F",
  },
  {
    count: 4,
    length: 12,
    width: 13,
    offset: 20,
    fill: "#E5485F",
    shade: "#C8102E",
  },
];

export const LEAF_PATH = "M0 0 C -10 -14, -8 -36, 0 -48 C 8 -36, 10 -14, 0 0 Z";
