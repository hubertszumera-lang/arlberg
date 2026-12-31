// Adres bazy Firebase dla znajomych. Pusty: znajomi i opinie są ukryte. Reguły bazy: firebase/rules.json
export const SERVER = (globalThis.ARLBERG_SERVER ?? 'https://arlberg-94972-default-rtdb.europe-west1.firebasedatabase.app').replace(/\/+$/, '');
// Logowanie. Klucz internetowego API Firebase jest jawny z założenia, chronią reguły bazy. Pusty: konto jest ukryte.
export const API_KEY = globalThis.ARLBERG_KEY ?? 'AIzaSyD6zKL4AMRwbfigDKKsdPlI6dvZwLQ7dmQ';
// Identyfikator klienta OAuth „Web client”. Przycisk Google pokazuje się dopiero, gdy world/flagi.json ma google: true,
// czyli gdy adres login.html jest dopisany w Google Cloud. Dzięki temu włączenie nie wymaga nowej instalacji.
export const GOOGLE = globalThis.ARLBERG_GOOGLE ?? '936794865004-4dmejsrd5t1hi350hhfh1u51482ie23c.apps.googleusercontent.com';
export const AUTH = globalThis.ARLBERG_AUTH ?? 'https://identitytoolkit.googleapis.com/v1', TOKEN = globalThis.ARLBERG_TOKEN ?? 'https://securetoken.googleapis.com/v1/token';
export const SITE = 'https://hubertszumera-lang.github.io/arlberg/';
