# Front Gier

Aby uruchomić patrol w Brave lub Chrome, załaduj [dist/](dist/) jako rozpakowane rozszerzenie i kliknij ikonę Front Gier. Kliknięcie otwiera [ekran patrolu](dist/seria/index.html). [Katalog gier](dist/index.html) możesz też otworzyć bezpośrednio w przeglądarce.

| Co chcesz zmienić? | Gdzie szukać |
| --- | --- |
| Wszystkie napisy interfejsu | [dist/_locales/pl/messages.json](dist/_locales/pl/messages.json) |
| Lista gier w katalogu i oznaczanie ich jako ukończone | [dist/katalog/karty.js](dist/katalog/karty.js) |
| Uprawnienia i lista skryptów ładowanych przez przeglądarkę | [dist/manifest.json](dist/manifest.json) |
| Kliknięcie ikony, kolejność gier i przejścia między etapami | [dist/wtyczka/tlo/worker.js](dist/wtyczka/tlo/worker.js) |
| Liczenie punktów i rekordów | [dist/wtyczka/tlo/scoring.js](dist/wtyczka/tlo/scoring.js) |
| Panel na stronach gier, odczyt wyników i komunikacja ze stroną patrolu | [dist/wtyczka/integracje/](dist/wtyczka/integracje/) — odpowiednio `game.js`, `readers.js` i `bridge.js` |
| Ekran startowy, podsumowanie i archiwum patroli | [dist/seria/](dist/seria/) |
| Uruchamianie minigier finałowych i tryb testowy | [dist/proby/](dist/proby/) · [wejście do testów](dist/proby/test.html) |
| Zasady i mechanika minigier | [dist/proby/gry/](dist/proby/gry/) |
| Zdjęcie i dźwięk używane w minigrach | [dist/proby/media/](dist/proby/media/) |
| Wspólne style, ikona i animowana scena | [dist/wspolne/](dist/wspolne/) |
| Opis przebiegu patrolu | [docs/flow-patrolu.html](docs/flow-patrolu.html) |

## Scena patrolu

[Animacja](dist/seria/scena.js) zajmuje całą kartę startu, wyniku i archiwum. W prawym górnym rogu są przyciski dźwięku, pauzy i pełnego ekranu. Klawisz **M** włącza lub wycisza dźwięk. Najedź na głośnik albo ustaw na nim fokus, aby zmienić głośność. **P** pokazuje patrol, **H** śmigłowiec, **W** wybuchy, a **→** kolejną animację.

[Dźwięki](dist/seria/audio/) są lokalne i wczytują się dopiero po włączeniu. Nowa karta zaczyna bez dźwięku. W obrębie karty rozszerzenie pamięta głośność, wyciszenie i pauzę podczas przechodzenia między ekranami. Pauza i ukrycie karty wyciszają scenę. Przy systemowym ograniczeniu ruchu scena pozostaje nieruchoma i cicha. Odsłuch działa w rozszerzeniu i przez HTTP(S). Źródłem części próbek są [kroki](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) i [wybuch](https://opengameart.org/content/explosion-0) autorstwa TinyWorlds (CC0). Pozostałe efekty powstały przez syntezę dźwięku.

## Edycja napisów

Zmień wartość `message` w [polskim katalogu napisów](dist/_locales/pl/messages.json). Nazwa klucza wskazuje miejsce użycia, np. `panel_odliczanie` oznacza licznik w panelu patrolu, a `mini_skrzynka_start` przycisk otwierający skrzynkę. Wartości w nawiasach klamrowych, takie jak `{sekundy}`, podstawia wtyczka. Możesz zmienić ich kolejność w zdaniu.

Po zapisaniu JSON-a przeładuj Front Gier w rozszerzeniach i odśwież otwarte karty gry. Aby zaktualizować też podgląd stron otwieranych z dysku, uruchom w katalogu projektu `python3 scripts/teksty_www.py`. GitHub Pages wykonuje to polecenie przy publikacji.
