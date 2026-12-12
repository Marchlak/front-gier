"use strict";

function tekst(klucz, dane = {}) {
  const wzor = globalThis.chrome?.runtime?.id
    ? chrome.i18n.getMessage(klucz)
    : globalThis.tekstyFrontGier?.[klucz];
  return (wzor ?? "").replace(/\{(\w+)\}/g, (token, nazwa) => Object.hasOwn(dane, nazwa) ? dane[nazwa] : token);
}

// Nazwy zapisane w patrolach i odczytywane ze stron gier pozostają niezależne od etykiet.
const kluczeGier = {
  "LoLdle": "loldle",
  "Jaki to hit?": "jakitohit",
  "Songless": "songless",
  "Bandle": "bandle",
  "Krillion": "krill",
  "Celuj w niszę!": "nisza"
};
const kluczeTrybow = {
  "Klasyczny": "klasyczny",
  "Cytat": "cytat",
  "Umiejętność": "umiejetnosc",
  "Emotikony": "emotikony",
  "Splash": "splash",
  "Hip-Hop/Rap": "hip_hop_rap",
  "Pop": "pop",
  "Rock": "rock",
  "Wszystkie": "wszystkie",
  "Top Hits": "top_hits",
  "Hip Hop": "hip_hop",
  "EDM": "edm"
};
function nazwaGry(gra) {
  return kluczeGier[gra] ? tekst("gra_"+kluczeGier[gra]) : gra;
}
function nazwaTrybu(tryb) {
  return kluczeTrybow[tryb] ? tekst("tryb_"+kluczeTrybow[tryb]) : tryb;
}

function opisWyniku(gra, zapis) {
  if (typeof zapis !== "string") return zapis;
  if (zapis === "Pominięto") return tekst("wynik_pominieto");
  if (gra === "LoLdle") {
    const m = zapis.match(/^(.+) · próby: (\d+)$/s);
    if (m) return tekst("wynik_proby", {bohater:m[1], liczba:m[2]});
  }
  const kategorie = zapis.match(/^Kategorie (\d+)\/(\d+)$/);
  if (kategorie) return tekst("wynik_kategorie", {gotowe:kategorie[1], wszystkie:kategorie[2]});
  const pkt = zapis.match(/^(\d+) pkt$/);
  if (pkt) return tekst("punkty", {liczba:pkt[1]});
  const muzyka = zapis.match(/^(?:(\d+)\/(\d+)|Pudło(?: · (\d+) prób)?)(?: · (.+))?$/s);
  if (!muzyka) return zapis;
  const [, proba, limit, liczba, opis] = muzyka;
  const wynik = proba ? tekst("wynik_udane", {proba, limit})
    : liczba ? tekst("wynik_pudlo_proby", {liczba}) : tekst("wynik_pudlo");
  if (!opis) return wynik;
  const utwor = opis.match(/^(.+) — (.+)$/s);
  return tekst("wynik_z_utworem", {wynik, utwor:utwor ? tekst("wynik_utwor", {tytul:utwor[1], artysta:utwor[2]}) : opis});
}
