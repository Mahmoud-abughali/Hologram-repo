import * as THREE from "three";

const W = 512, H = 768;

function wrap(g, text, y, lineH, maxLines) {
  let line = "", n = 0;
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > W - 90) {
      g.fillText(line, W / 2, y + n++ * lineH, W - 90);
      line = word;
      if (n === maxLines) return;
    } else line = next;
  }
  g.fillText(line, W / 2, y + n * lineH, W - 90);
}

export function makeTexture(book, kind) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  const draw = (img) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = book.color + "22";
    g.fillRect(0, 0, W, H);
    if (img) { g.globalAlpha = 0.75; g.drawImage(img, 0, 0, W, H); g.globalAlpha = 1; }
    g.strokeStyle = book.color; g.lineWidth = 8;
    g.strokeRect(18, 18, W - 36, H - 36);
    g.direction = "rtl"; g.textAlign = "center";
    g.fillStyle = "#fff"; g.shadowColor = book.color; g.shadowBlur = 18;
    g.font = "700 56px 'Reem Kufi', sans-serif";
    wrap(g, book.title, kind === "cover" ? 150 : 110, 70, 3);
    g.font = "400 34px Tajawal, sans-serif";
    if (kind === "cover") g.fillText(book.author || "", W / 2, H - 80, W - 90);
    else wrap(g, book.about || "", 360, 52, 7);
    tex.needsUpdate = true;
  };
  draw();
  const img = new Image();
  const useImg = kind === "cover" && book.image;
  img.onload = () => draw(img);
  if (useImg) img.src = book.image;
  document.fonts.ready.then(() => draw(useImg && img.complete ? img : undefined));
  return tex;
}
