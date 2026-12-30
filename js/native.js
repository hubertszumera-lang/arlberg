// Most do aplikacji na iPhone'a. W przeglądarce `native` jest puste i działa zwykła geolokalizacja.
const h = globalThis.webkit?.messageHandlers?.arlberg;
export const native = h ? (cmd, data = {}) => h.postMessage({ cmd, ...data }) : null;
export const fromNative = p => ({ t: p[0], lat: p[1], lon: p[2], acc: p[3], spd: p[4] < 0 ? null : p[4], alt: p[5] });
