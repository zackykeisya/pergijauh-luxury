import * as THREE from 'three';
const make = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
export const makePlateTexture = (text) => make(512, 112, (g, w, h) => {
  g.fillStyle = '#121110'; g.beginPath(); g.roundRect(0, 0, w, h, 14); g.fill();
  g.strokeStyle = '#D4AF6A'; g.lineWidth = 6; g.beginPath(); g.roundRect(7, 7, w - 14, h - 14, 10); g.stroke();
  const t = (text || 'PERGIJAUH').toUpperCase().slice(0, 12);
  let size = 78; g.font = `700 ${size}px "Courier New", monospace`;
  while (g.measureText(t).width > w - 56 && size > 24) { size -= 2; g.font = `700 ${size}px "Courier New", monospace`; }
  g.fillStyle = '#F4EFE6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 4);
});
export const makeFabricTexture = (hex) => {
  const t = make(128, 128, (g, w, h) => {
    g.fillStyle = hex; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * .09})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; [32, 96].forEach((x) => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); });
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
};
export const makeFloorTexture = () => make(512, 512, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
  r.addColorStop(0, '#2f2a24'); r.addColorStop(.55, '#1d1916'); r.addColorStop(1, 'rgba(21,19,17,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(212,175,106,.18)'; g.lineWidth = 2;
  [.28, .4].forEach((k) => { g.beginPath(); g.arc(w / 2, h / 2, w * k, 0, Math.PI * 2); g.stroke(); });
});