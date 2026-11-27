import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function getWoodPlankTexture(): THREE.CanvasTexture {
  const key = 'wood_plank';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9a7856';
  ctx.fillRect(0, 0, 256, 256);

  const tones = ['#8f6d4c', '#a2805e', '#967452', '#ad8a67'];
  const plankH = 32;
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * 64;
    for (let col = -1; col < 3; col++) {
      ctx.fillStyle = tones[(row + col + 4) % tones.length];
      ctx.fillRect(col * 128 + offset + 1, row * plankH + 1, 126, plankH - 2);
      ctx.fillStyle = 'rgba(65, 42, 22, 0.14)';
      ctx.fillRect(col * 128 + offset + 1, row * plankH + 12, 126, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getTerrazzoTexture(): THREE.CanvasTexture {
  const key = 'terrazzo_tile';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e1e6ee';
  ctx.fillRect(0, 0, 256, 256);

  // Tile grid lines
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  // Subtle architectural stone flecks
  const flecks = ['#94a3b8', '#cbd5e1', '#b4c0d0', '#d6cfc4'];
  for (let i = 0; i < 160; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = flecks[i % flecks.length];
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getCarpetTexture(): THREE.CanvasTexture {
  const key = 'acoustic_carpet';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#c5cedb';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(51, 65, 85, 0.08)' : 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, y, 128, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getCodeScreenTexture(accentHex: string): THREE.CanvasTexture {
  const key = `code_${accentHex}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(256, 144);
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 256, 144);

  // Sidebar
  ctx.fillStyle = '#131d31';
  ctx.fillRect(0, 0, 44, 144);
  for (let y = 14; y < 110; y += 14) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(8, y, 26, 6);
  }

  // Code lines
  const widths = [120, 86, 150, 96, 134, 72, 160, 110];
  widths.forEach((w, idx) => {
    const y = 16 + idx * 14;
    ctx.fillStyle = idx % 3 === 0 ? accentHex : idx % 2 === 0 ? '#93c5fd' : '#6ee7b7';
    ctx.fillRect(58 + ((idx % 3) * 12), y, w * 0.72, 6);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getWhiteboardTexture(): THREE.CanvasTexture {
  const key = 'whiteboard';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);

  // Diagram nodes
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 22, 60, 34);
  ctx.strokeRect(102, 22, 60, 34);
  ctx.strokeRect(184, 22, 52, 34);

  ctx.fillStyle = '#eab308';
  ctx.fillRect(24, 28, 38, 6);
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(106, 28, 42, 6);
  ctx.fillStyle = '#2f7df6';
  ctx.fillRect(188, 28, 36, 6);

  // Connecting arrows & notes
  ctx.fillStyle = '#64748b';
  ctx.fillRect(82, 37, 18, 3);
  ctx.fillRect(164, 37, 18, 3);
  ctx.fillRect(24, 74, 140, 5);
  ctx.fillRect(24, 88, 190, 5);
  ctx.fillRect(24, 102, 110, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getReceptionSignTexture(): THREE.CanvasTexture {
  const key = 'reception_sign';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = '#2f7df6';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 80);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SIMUOFFICE', 128, 44);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '13px sans-serif';
  ctx.fillText('LOCAL AI STUDIO', 128, 70);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}
