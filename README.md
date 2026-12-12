# Front Gier

## Instalacja w Brave lub Chrome

1. Rozpakuj ZIP do folderu, który zostawisz na dysku.
2. Otwórz `brave://extensions` albo `chrome://extensions` i włącz **Tryb programisty**.
3. Kliknij **Załaduj rozpakowane** i wskaż folder `dist` zawierający `manifest.json`.
4. Kliknij ikonę **Front Gier** w menu rozszerzeń. Wybierz **Start** i graj w karcie otwartej przez wtyczkę. Ponowne kliknięcie ikony wznawia rozpoczęty patrol.

Wersję z ZIP-a aktualizujesz ręcznie. Podmień zawartość tego samego folderu `dist` i kliknij **Przeładuj** na karcie rozszerzenia. Odśwież otwarte karty gier. Nie odinstalowuj wtyczki, żeby zachować lokalne zapisy.

## Patrol

- **Po północy** otwarta karta zachowuje datę startu. Jeśli wczorajszy patrol jest niedokończony, w menu pojawi się **Wznów** z datą. **Start** rozpoczyna dzisiejszy patrol.
- **Pomiń grę** pojawia się po kliknięciu prawym przyciskiem myszy na pasku patrolu podczas gry. Po potwierdzeniu przejdziesz do kolejnej gry lub do finału. Zachowasz zapisane wyniki. Każdy brakujący wynik w tej grze da 0 pkt. Klawisz Esc chowa przycisk.
- **Archiwum → Eksportuj** pobiera plik JSON z ukończonymi patrolami, w tym zapisanymi pytaniami i odpowiedziami. **Importuj** dodaje tylko brakujące dni. Nie nadpisuje rozpoczętych ani ukończonych patroli.

W Songless i Krillion liczy się data wejścia do gry w Nowym Jorku, w Celuj w niszę! w Warszawie, a w Bandle w lokalnej strefie przeglądarki. Jeśli po resecie gra nie udostępnia już wcześniejszego wyniku, można ją pominąć. LoLdle i Jaki to hit? pokazują wtyczce bieżące wyniki na stronie.

## Dane i dostęp

Front Gier przechowuje postęp, wyniki oraz pytania i odpowiedzi z Krillion i „Celuj w niszę!” w bieżącym profilu przeglądarki. Wtyczka nie synchronizuje archiwum między urządzeniami. Nie potrzebujesz konta Front Gier, tokenu ani dodatkowego oprogramowania.

Skrypty działają na stronach sześciu gier oraz na stronie patrolu w GitHub Pages. W Songless wtyczka sprawdza wyniki lokalnie, a gdy nie znajdzie kolejnego wyniku, pyta również `api.lessgames.com` o sesje z dnia wejścia do gry, korzystając z bieżącego logowania. Do odczytu wyników potrzebny jest dostęp do stron gier.

## Pliki projektu

[Katalog gier](dist/index.html) możesz otworzyć bezpośrednio w przeglądarce. Testy przebiegu patrolu uruchom poleceniem `node --test tests/patrol.test.cjs` w katalogu repozytorium.

| Co chcesz zmienić? | Gdzie szukać |
| --- | --- |
| Wszystkie napisy interfejsu | [dist/_locales/pl/messages.json](dist/_locales/pl/messages.json) |
| Lista gier w katalogu i oznaczanie ich jako ukończone | [dist/katalog/karty.js](dist/katalog/karty.js) |
| Uprawnienia i lista skryptów ładowanych przez przeglądarkę | [dist/manifest.json](dist/manifest.json) |
| Kliknięcie ikony, kolejność gier i przejścia między etapami | [dist/wtyczka/tlo/worker.js](dist/wtyczka/tlo/worker.js) |
| Import i eksport archiwum | [dist/wtyczka/tlo/backup.js](dist/wtyczka/tlo/backup.js) |
| Liczenie punktów i rekordów | [dist/wtyczka/tlo/scoring.js](dist/wtyczka/tlo/scoring.js) |
| Panel na stronach gier, odczyt wyników i komunikacja ze stroną patrolu | [dist/wtyczka/integracje/](dist/wtyczka/integracje/) — odpowiednio `game.js`, `readers.js` i `bridge.js` |
| Ekran startowy, podsumowanie i archiwum patroli | [dist/seria/](dist/seria/) |
| Uruchamianie minigier finałowych i tryb testowy | [dist/proby/](dist/proby/) · [wejście do testów](dist/proby/test.html) |
| Zasady i mechanika minigier | [dist/proby/gry/](dist/proby/gry/) |
| Zdjęcie i dźwięk używane w minigrach | [dist/proby/media/](dist/proby/media/) |
| Wspólne style, ikona i animowana scena | [dist/wspolne/](dist/wspolne/) |
| Opis przebiegu patrolu | [docs/flow-patrolu.html](docs/flow-patrolu.html) |

## Scena patrolu

[Animacja](dist/seria/scena.js) zajmuje całą kartę startu, wyniku i archiwum. W prawym górnym rogu są przyciski dźwięku i pełnego ekranu. Klawisz **M** włącza lub wycisza dźwięk. Najedź na głośnik albo ustaw na nim fokus, aby zmienić głośność. Przechodzenie między panelami nie przerywa animacji ani dźwięku.

[Dźwięki](dist/seria/audio/) są lokalne i wczytują się dopiero po włączeniu. Nowa karta zaczyna bez dźwięku. W obrębie karty rozszerzenie pamięta głośność i wyciszenie podczas przechodzenia między ekranami. Ukrycie karty zatrzymuje i wycisza scenę. Przy systemowym ograniczeniu ruchu scena pozostaje nieruchoma i cicha. Odsłuch działa w rozszerzeniu i przez HTTP(S). Źródłem części próbek są [kroki](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) i [wybuch](https://opengameart.org/content/explosion-0) autorstwa TinyWorlds (CC0). Pozostałe efekty powstały przez syntezę dźwięku.

## Edycja napisów

Zmień wartość `message` w [polskim katalogu napisów](dist/_locales/pl/messages.json). Nazwa klucza wskazuje miejsce użycia, np. `panel_odliczanie` oznacza licznik w panelu patrolu, a `mini_skrzynka_start` przycisk otwierający skrzynkę. Wartości w nawiasach klamrowych, takie jak `{sekundy}`, podstawia wtyczka. Możesz zmienić ich kolejność w zdaniu.

Po zapisaniu JSON-a przeładuj Front Gier w rozszerzeniach i odśwież otwarte karty gry. Aby zaktualizować też podgląd stron otwieranych z dysku, uruchom w katalogu projektu `python3 scripts/teksty_www.py`. GitHub Pages wykonuje to polecenie przy publikacji.
