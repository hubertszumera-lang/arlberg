// Adres bazy Firebase dla znajomych. Pusty: znajomi i opinie są ukryte. Reguły bazy: firebase/rules.json
export const SERVER = (globalThis.ARLBERG_SERVER ?? 'https://arlberg-94972-default-rtdb.europe-west1.firebasedatabase.app').replace(/\/+$/, '');
// Logowanie. Klucz internetowego API Firebase jest jawny z założenia, chronią reguły bazy. Pusty: konto jest ukryte.
export const API_KEY = globalThis.ARLBERG_KEY ?? '';
// Identyfikator klienta OAuth „Web client”. Pusty: przycisk Google jest ukryty.
export const GOOGLE = globalThis.ARLBERG_GOOGLE ?? '';
export const AUTH = globalThis.ARLBERG_AUTH ?? 'https://identitytoolkit.googleapis.com/v1', TOKEN = globalThis.ARLBERG_TOKEN ?? 'https://securetoken.googleapis.com/v1/token';
export const SITE = 'https://hubertszumera-lang.github.io/arlberg/';
