// Marcadores flutuantes (sprites gerados em canvas) — sem imagens externas.
import * as THREE from 'three';

const texCache = new Map();

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawIcon(ctx, name, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = s * 0.11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (name === 'target') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.moveTo(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4);
      ctx.lineTo(Math.cos(a) * s * 0.56, Math.sin(a) * s * 0.56);
    }
    ctx.stroke();
  } else if (name === 'hanger') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.34, s * 0.16, Math.PI * 0.2, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.18);
    ctx.lineTo(0, -s * 0.02);
    ctx.lineTo(-s * 0.5, s * 0.32);
    ctx.quadraticCurveTo(-s * 0.56, s * 0.44, -s * 0.4, s * 0.44);
    ctx.lineTo(s * 0.4, s * 0.44);
    ctx.quadraticCurveTo(s * 0.56, s * 0.44, s * 0.5, s * 0.32);
    ctx.closePath();
    ctx.stroke();
  } else if (name === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(s * 0.42, -s * 0.34);
    ctx.lineTo(s * 0.42, s * 0.06);
    ctx.quadraticCurveTo(s * 0.38, s * 0.42, 0, s * 0.56);
    ctx.quadraticCurveTo(-s * 0.38, s * 0.42, -s * 0.42, s * 0.06);
    ctx.lineTo(-s * 0.42, -s * 0.34);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, 0);
    ctx.lineTo(-s * 0.03, s * 0.16);
    ctx.lineTo(s * 0.22, -s * 0.16);
    ctx.stroke();
  } else if (name === 'exit') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.46, -s * 0.46);
    ctx.lineTo(-s * 0.12, -s * 0.46);
    ctx.lineTo(-s * 0.12, s * 0.46);
    ctx.lineTo(-s * 0.46, s * 0.46);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.08, 0);
    ctx.lineTo(s * 0.5, 0);
    ctx.moveTo(s * 0.24, -s * 0.24);
    ctx.lineTo(s * 0.5, 0);
    ctx.lineTo(s * 0.24, s * 0.24);
    ctx.stroke();
  } else if (name === 'briefcase') {
    roundRect(ctx, -s * 0.5, -s * 0.26, s, s * 0.7, s * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.26);
    ctx.lineTo(-s * 0.2, -s * 0.44);
    ctx.lineTo(s * 0.2, -s * 0.44);
    ctx.lineTo(s * 0.2, -s * 0.26);
    ctx.moveTo(-s * 0.5, s * 0.02);
    ctx.lineTo(s * 0.5, s * 0.02);
    ctx.stroke();
  } else if (name === 'supply') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.46, 0);
    ctx.lineTo(s * 0.46, 0);
    ctx.moveTo(0, -s * 0.46);
    ctx.lineTo(0, s * 0.46);
    ctx.stroke();
    roundRect(ctx, -s * 0.5, -s * 0.5, s, s, s * 0.16);
    ctx.stroke();
  } else if (name === 'alert') {
    ctx.beginPath();
    ctx.arc(0, 0.36, s * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.1);
    ctx.lineTo(0, 0.24);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0.47, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (name === 'lock') {
    roundRect(ctx, -s * 0.38, -s * 0.05, s * 0.76, s * 0.56, s * 0.08);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -s * 0.08, s * 0.26, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Cria (ou reutiliza) textura de pílula com ícone + texto. */
export function pillTexture({ key, text, bg = '#0c141f', fg = '#f4f1e8', border = '#46e1d0', icon = null, alpha = 0.94 }) {
  if (key && texCache.has(key)) return texCache.get(key);
  const W = 640;
  const H = 160;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  const pad = 10;
  const hasIcon = Boolean(icon);
  // halo suave
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = bg;
  ctx.globalAlpha = alpha;
  roundRectPath(ctx, pad + 4, pad, W - pad * 2 - 8, H - pad * 2, 42);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.globalAlpha = 1;
  ctx.lineWidth = 7;
  ctx.strokeStyle = border;
  roundRectPath(ctx, pad + 4, pad, W - pad * 2 - 8, H - pad * 2, 42);
  ctx.stroke();

  let textLeft = pad + 44;
  if (hasIcon) {
    drawIcon(ctx, icon, pad + 78, H / 2 + 2, 66, border);
    textLeft = pad + 132;
  }
  const textRight = W - pad - 40;
  ctx.fillStyle = fg;
  ctx.textAlign = hasIcon ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  let fontSize = 64;
  const maxW = textRight - textLeft;
  do {
    ctx.font = `900 ${fontSize}px Lato, "Arial Black", Arial, sans-serif`;
    if (ctx.measureText(text).width <= maxW) break;
    fontSize -= 3;
  } while (fontSize > 30);
  const tx = hasIcon ? textLeft : W / 2;
  ctx.fillText(text, tx, H / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  if (key) texCache.set(key, tex);
  return tex;
}

export function makePillSprite(opts, { width = 2.2, depthTest = false, y = 2.3 } = {}) {
  const tex = pillTexture(opts);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest, depthWrite: false, fog: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(width, width * 0.25, 1);
  sp.position.y = y;
  sp.renderOrder = depthTest ? 12 : 30;
  sp.userData.isMarker = true;
  return sp;
}

/** Ícone flutuante de suspeita ("?" ou "!") para NPCs. */
export function suspicionIconTexture(symbol, color) {
  const key = `susp-${symbol}-${color}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(64, 60, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#0b1018';
  ctx.font = '900 74px Lato, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}
