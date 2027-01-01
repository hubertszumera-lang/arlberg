import { native } from './native.js';
// Ustawienia: jeden obiekt, zapis w telefonie, natychmiastowe działanie.
export const DEF = {
  theme: 'auto', accent: 'zorza', vivid: true, card: 'noc', ambient: 1, big: false, font: 1,
  contours: true, names: true, ground: true, relief: 1.25, sun: true, turn: false,
  limit: 0, voice: false, awake: !native, goal: 0,
  glass: false, sport: 'ski', icon: 'szczyt', iconColor: 'zorza', note: true, navVoice: true, ghostVoice: true, navMode: 'red',
  tempo: 10, camera: true, next: true,
  unit: 'km', lang: 'auto', photos: true, backup: true, ice: '', saver: false, weather: true, region: 'arlberg',
};
const KEY = 'arlberg.ustawienia', subs = new Set();
let v = { ...DEF };
try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}'); for (const k in DEF) if (typeof s[k] === typeof DEF[k]) v[k] = s[k]; } catch { /* tryb prywatny */ }
export const S = new Proxy({}, { get: (_, k) => v[k] });
export function set(k, x) {
  if (!(k in DEF) || v[k] === x) return; v[k] = x;
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* zostaje do zamknięcia */ }
  subs.forEach(f => f(k, x));
}
export const reset = () => { for (const k in DEF) if (k !== 'region' && k !== 'lang') set(k, DEF[k]); };
export const all = () => ({ ...v });
export const onChange = f => subs.add(f);

// Opis ekranu ustawień. t: seg (wybór), sw (przełącznik), tel (numer)
export const FORM = [
  ['Język', [{ k: 'lang', t: 'seg', n: 'Język aplikacji', o: [['auto', 'Jak telefon'], ['pl', 'Polski'], ['de', 'Deutsch'], ['en', 'English']] }]],
  ['Wygląd', [
    { k: 'theme', t: 'seg', n: 'Motyw', o: [['auto', 'Jak telefon'], ['light', 'Dzień'], ['dark', 'Noc']] },
    { k: 'accent', t: 'pal', n: 'Kolor aplikacji', own: true },
    { k: 'vivid', t: 'sw', n: 'Więcej kolorów', d: 'Każda zakładka i każdy wynik ma swój kolor.' },
    { k: 'glass', t: 'sw', n: 'Liquid glass', d: 'Panele jak ze szkła, mapa prześwituje pod spodem.' },
    { k: 'ambient', t: 'seg', n: 'Światło ambientowe', d: 'Brzegi ekranu świecą kolorem prędkości.', o: [[0, 'Wył.'], [1, 'Delikatne'], [2, 'Mocne']] },
    { k: 'font', t: 'seg', n: 'Wielkość liter', o: [[1, 'Zwykłe'], [1.12, 'Większe'], [1.25, 'Największe']] },
    { k: 'big', t: 'sw', n: 'Duże cyfry', d: 'Łatwiej odczytać prędkość w goglach.' },
  ]],
  ['Ikona aplikacji', [
    { k: 'icon', t: 'icon', n: 'Wzór' },
    { k: 'iconColor', t: 'pal', n: 'Kolor ikony' },
  ]],
  ['Nawigacja', [
    { k: 'navMode', t: 'seg', n: 'Którędy prowadzić', o: [['blue', 'Łatwe trasy'], ['red', 'Bez czarnych'], ['all', 'Najszybciej']] },
    { k: 'navVoice', t: 'sw', n: 'Głos wskazówek', d: 'Mówi, gdzie skręcić i do którego wyciągu jechać.' },
    { k: 'ghostVoice', t: 'sw', n: 'Głos wyścigu', d: 'Mówi, ile sekund zyskujesz albo tracisz do ducha.' },
  ]],
  ['Mapa', [
    { k: 'relief', t: 'seg', n: 'Wypukłość gór w 3D', o: [[1, 'Prawdziwa'], [1.25, 'Lekka'], [1.7, 'Mocna']] },
    { k: 'sun', t: 'sw', n: 'Prawdziwe słońce w 3D', d: 'Światło pada tak jak o danej godzinie.' },
    { k: 'turn', t: 'sw', n: 'Obracaj mapę w kierunku jazdy' },
    { k: 'names', t: 'sw', n: 'Nazwy tras i wyciągów' },
    { k: 'ground', t: 'sw', n: 'Lasy, drogi i zabudowa', d: 'Dostępne dla Ski Arlberg.' },
    { k: 'contours', t: 'sw', n: 'Warstwice', d: 'Dostępne dla Ski Arlberg, po zbliżeniu.' },
  ]],
  ['Podczas jazdy', [
    { k: 'limit', t: 'seg', n: 'Ostrzegaj o prędkości', d: 'Dźwięk po przekroczeniu. Działa przy włączonym ekranie.', o: [[0, 'Wył.'], [40, '40'], [50, '50'], [60, '60'], [70, '70'], [80, '80']] },
    { k: 'voice', t: 'sw', n: 'Głos po każdym zjeździe', d: 'Czyta prędkość i metry w dół. Działa przy włączonym ekranie.' },
    { k: 'note', t: 'sw', n: 'Opis po jeździe', d: 'Po zakończeniu dnia zapyta, czy chcesz coś dopisać.' },
    { k: 'photos', t: 'sw', n: 'Zdjęcia z dnia', d: 'Po jeździe dodaje zdjęcia zrobione przy Twoim śladzie. Zostają w telefonie.' },
    { k: 'awake', t: 'sw', n: 'Nie wygaszaj ekranu podczas nagrywania', d: 'W Safari zostaw włączone, bo po wygaszeniu GPS się zatrzyma.' },
  ]],
  ['Odtwarzanie zjazdów', [
    { k: 'tempo', t: 'seg', n: 'Tempo na start', d: 'Dotyczy zjazdów. Wyjazdy wyciągiem lecą zawsze 100×.', o: [[1, '1×'], [5, '5×'], [10, '10×'], [20, '20×']] },
    { k: 'camera', t: 'sw', n: 'Kamera jedzie za mną' },
    { k: 'next', t: 'sw', n: 'Po zjeździe włącz następny' },
  ]],
  ['Jednostki', [{ k: 'unit', t: 'seg', n: 'Prędkość i wysokość', o: [['km', 'km/h i metry'], ['mi', 'mph i stopy']] }]],
  ['Bezpieczeństwo', [{ k: 'ice', t: 'tel', n: 'Telefon bliskiej osoby', d: 'Pojawi się pod przyciskiem SOS. Zostaje tylko w tym telefonie.' }]],
  ['Internet', [
    { k: 'weather', t: 'sw', n: 'Pogoda w rejonie', d: 'Wysyła do Open-Meteo położenie rejonu, nie Twoje.' },
    { k: 'saver', t: 'sw', n: 'Oszczędzaj internet', d: 'Bez pogody i bez terenu poza pobranymi rejonami.' },
  ]],
];
