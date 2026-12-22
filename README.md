# Front Gier

## Instalacja w Brave lub Chrome

1. Rozpakuj ZIP do folderu, który zostawisz na dysku.
2. Otwórz `brave://extensions` albo `chrome://extensions` i włącz **Tryb programisty**.
3. Kliknij **Załaduj rozpakowane** i wskaż folder `dist` zawierający `manifest.json`.
4. Kliknij ikonę **Front Gier** w menu rozszerzeń. Wybierz **Start** i graj w karcie otwartej przez wtyczkę. Jeśli przerwiesz patrol, ponownie kliknij ikonę i wybierz **Kontynuuj** na ekranie głównym.

Wersję z ZIP-a aktualizujesz ręcznie. Zastąp całą zawartość tego samego folderu `dist` i kliknij **Przeładuj** na karcie rozszerzenia. Odśwież otwarte karty gier. Nie odinstalowuj wtyczki, żeby zachować lokalne zapisy.

## Patrol

- **Po północy** otwarta karta zachowuje datę startu. Jeśli wczorajszy patrol jest niedokończony, w menu pojawi się **Wznów** z datą. **Start** rozpoczyna dzisiejszy patrol.
- **Pomiń grę** pojawia się po kliknięciu prawym przyciskiem myszy na pasku patrolu podczas gry. Po potwierdzeniu przejdziesz do kolejnej gry lub do podsumowania. Zachowasz zapisane wyniki. Każdy brakujący wynik w tej grze da 0 pkt. Klawisz Esc chowa przycisk.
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
| Wejście tytułu i przycisków na ekranie głównym | [dist/seria/wejscie.js](dist/seria/wejscie.js) |
| Światło, poświata, fale uderzeniowe i kamera | [dist/seria/swiatlo.js](dist/seria/swiatlo.js), źródła światła i pory dnia w [scena.js](dist/seria/scena.js) |
| Pojazdy, samoloty, Goonsi, HECU, Szturman ze strażnikami, Kapitan Price i zrzut: wygląd, ruch, światła i dźwięki | [dist/seria/modele/](dist/seria/modele/) — `pojazdy.js`, `lot.js`, `postacie.js` i `oddzialy.js`, pozostałe pliki to wspólne narzędzia rysowania |
| Miasto, pole i droga oraz schron z załogą i oświetleniem | [dist/seria/sceneria/](dist/seria/sceneria/) — `zaplecze.js` (horyzont i dalekie domy), `miasto.js` (bliskie domy), `przedpole.js`, `schron.js` i `zaloga.js`; `klocki.js` to wspólne narzędzia rysowania |
| Wspólne style, ikona i animowana scena | [dist/wspolne/](dist/wspolne/) |
| Opis przebiegu patrolu | [docs/flow-patrolu.html](docs/flow-patrolu.html) |

## Scena patrolu

[Animacja](dist/seria/scena.js) zajmuje całą kartę startu, wyniku i archiwum. W prawym górnym rogu są przyciski dźwięku i pełnego ekranu. Pełny ekran włączony we wtyczce obejmuje całe okno, więc trwa podczas przechodzenia między grami i na podsumowaniu. Na ekranach Front Gier zamkniesz go przyciskiem lub klawiszem Esc, a w grach klawiszem F11. Klawisz **M** włącza lub wycisza dźwięk. Najedź na głośnik albo ustaw na nim fokus, aby zmienić głośność. Przechodzenie między panelami nie przerywa animacji ani dźwięku.

Ekran główny zaczyna się [wejściem](dist/seria/wejscie.js): noc, litery uderzające po kolei, przelot odrzutowców i wschód słońca. Przyciski działają od pierwszej chwili, a dowolny klawisz lub kliknięcie kończy wejście. Potem scena przechodzi przez zachód słońca, noc z reflektorami i flarami oraz świt; pełny cykl trwa niecałe dwie minuty. Ruch myszy przesuwa tylko chmury i przechyla tytuł, a miasto, droga i schron stoją w miejscu. Kliknięcie w tło wywołuje ostrzał w tym miejscu.

Przez scenę przechodzą po kolei wszystkie [modele](dist/seria/modele/), w losowej kolejności i bez powtórek w jednej rundzie. Po Kapitanie Price zawsze nadlatuje wezwany przez niego A-10. Aby zacząć od wybranego modelu, dopisz do adresu strony np. `?pojazd=himars`. Identyfikatory to pola `id` w plikach modeli.

Pod drogą widać [schron](dist/seria/sceneria/schron.js). Oświetlają go tylko jego własne lampy, niezależnie od pory dnia. Mocny wybuch gasi prąd na ok. sekundę, potem lampy mrugają i zapalają się po kolei. Lampa naftowa i radiostacja działają dalej. Na wąskim ekranie schron ma mniej pomieszczeń.

[Światło](dist/seria/swiatlo.js) liczy karta graficzna przez WebGL2. Bez niego widać tę samą scenę bez oświetlenia i pory nocnej.

[Dźwięki](dist/seria/audio/) są lokalne. We wtyczce dźwięk jest od początku włączony, a wyciszenie i głośność zostają zapamiętane także po zamknięciu przeglądarki. Strona w GitHub Pages zaczyna bez dźwięku i wczytuje go dopiero po włączeniu. Ukrycie karty zatrzymuje i wycisza scenę. Przy systemowym ograniczeniu ruchu scena pozostaje nieruchoma i cicha. Odsłuch działa w rozszerzeniu i przez HTTP(S). Źródła i licencje wszystkich próbek opisuje [ZRODLA.md](dist/seria/audio/ZRODLA.md): to nagrania CC0, własna synteza i głosy syntetyczne z własnymi tekstami. Ucho podąża za kursorem: nad schronem front słychać jak zza betonu, a najlepiej pomieszczenie pod kursorem: agregat, prycze, radiostację, warsztat albo koparki. Pozostałe dobiegają zza zasłon. Po wyjściu na powierzchnię jest odwrotnie. Własne nagrania głosów i broni możesz dodać lokalnie w `dist/seria/audio/gry/` ze spisem `spis.json`. Git pomija ten katalog.

## Edycja napisów

Zmień wartość `message` w [polskim katalogu napisów](dist/_locales/pl/messages.json). Nazwa klucza wskazuje miejsce użycia, np. `panel_odliczanie` oznacza licznik w panelu patrolu, a `panel_podsumowanie` przycisk kończący patrol. Wartości w nawiasach klamrowych, takie jak `{sekundy}`, podstawia wtyczka. Możesz zmienić ich kolejność w zdaniu.

Po zapisaniu JSON-a przeładuj Front Gier w rozszerzeniach i odśwież otwarte karty gry. Aby zaktualizować też podgląd stron otwieranych z dysku, uruchom w katalogu projektu `python3 scripts/teksty_www.py`. GitHub Pages wykonuje to polecenie przy publikacji.
