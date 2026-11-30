// Une illustration par lieu, utilisée par la carte, le dossier et la cinématique.
export function campusArt(n, className = '') {
  const src = new URL(`../../assets/campus/lieu-${n}.webp`, import.meta.url);
  return `<img class="${className}" src="${src.href}" alt="" decoding="async" draggable="false">`;
}
