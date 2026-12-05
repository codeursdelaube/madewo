/** Motifs décoratifs en SVG (data URI), identiques à l'écran et dans les exports. */
function uri(svg: string) {
  return `data:image/svg+xml;base64,${typeof btoa === "function" ? btoa(svg) : Buffer.from(svg).toString("base64")}`;
}

function kente(w: number, h: number) {
  const band = Math.round(h * 0.05);
  const colors = ["#E9C46A", "#1B5E20", "#B3261E", "#E9C46A", "#111111"];
  const cell = Math.round(w / 24);
  let rects = "";
  for (const y of [0, h - band]) {
    for (let i = 0; i < 24; i++) {
      rects += `<rect x="${i * cell}" y="${y}" width="${cell}" height="${band}" fill="${colors[i % colors.length]}"/>`;
      rects += `<rect x="${i * cell + cell * 0.35}" y="${y + band * 0.2}" width="${cell * 0.3}" height="${band * 0.6}" fill="${colors[(i + 2) % colors.length]}"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${rects}</svg>`;
}

function wax(w: number, h: number) {
  const r = Math.round(w / 22);
  let shapes = "";
  for (let y = r; y < h + r; y += r * 3.2) {
    for (
      let x = (Math.round(y / (r * 3.2)) % 2) * r * 1.6;
      x < w + r;
      x += r * 3.2
    ) {
      shapes += `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#C0562A" stroke-width="${r * 0.18}"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#E9A23B"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" opacity="0.16">${shapes}</svg>`;
}

function floral(w: number, h: number) {
  const s = w * 0.22;
  const rose = (cx: number, cy: number, k: number) => {
    let petals = "";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      petals += `<ellipse cx="${cx + Math.cos(a) * k * 0.35}" cy="${cy + Math.sin(a) * k * 0.35}" rx="${k * 0.32}" ry="${k * 0.22}" transform="rotate(${(a * 180) / Math.PI} ${cx + Math.cos(a) * k * 0.35} ${cy + Math.sin(a) * k * 0.35})" fill="#C8102E" opacity="0.55"/>`;
    }
    return `${petals}<circle cx="${cx}" cy="${cy}" r="${k * 0.22}" fill="#7A0F2B"/><ellipse cx="${cx + k * 0.7}" cy="${cy + k * 0.5}" rx="${k * 0.35}" ry="${k * 0.13}" fill="#2E7D5B" opacity="0.6"/>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${rose(s * 0.3, s * 0.3, s * 0.5)}${rose(w - s * 0.3, s * 0.35, s * 0.42)}${rose(s * 0.35, h - s * 0.3, s * 0.42)}${rose(w - s * 0.3, h - s * 0.3, s * 0.5)}</svg>`;
}

export function patternUri(pattern: string | null, w: number, h: number) {
  if (pattern === "kente") return uri(kente(w, h));
  if (pattern === "wax") return uri(wax(w, h));
  if (pattern === "floral") return uri(floral(w, h));
  return null;
}
