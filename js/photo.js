// Zdjęcie profilowe: kwadrat 160 px, kilka kB, bez danych o miejscu zrobienia (rysujemy je od nowa).
export const isPic = s => typeof s === 'string' && s.length < 26000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
export async function crop(file) {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), n = 160, k = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(b, (b.width - k) / 2, (b.height - k) / 2.6, k, k, 0, 0, n, n); b.close?.(); for (let q = .86; q > .3; q -= .1) { const s = c.toDataURL('image/jpeg', q); if (s.length < 15000 || q < .42) { if (!isPic(s)) break; return s; } } throw new Error('Nie udało się wczytać zdjęcia.');
}
export const tag = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
