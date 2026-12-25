<h1 align="center">Multitrack Switcher<br><sub>Darmowa alternatywa dla AutoPod z otwartym kodem dla Adobe Premiere Pro</sub></h1>

<p align="center">
  <img src="docs/images/premiere.svg" alt="Wybrany program — Premiere Pro">
  <a href="https://github.com/it-beard/multitrack-switcher-davinci/blob/main/README.pl.md"><img src="docs/images/resolve.svg" alt="Multitrack Switcher · DaVinci Resolve ↗"></a>
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.be.md">Беларуская</a> · <a href="README.be-latn.md">Łacinka</a> · <b>Polski</b></p>

<p align="center">
  <b>Automatyczny montaż wielokamerowy podcastów i wywiadów.</b><br>
  Wtyczka słucha każdego mikrofonu i przełącza kamerę na tego, kto mówi. Bez subskrypcji, bez klucza licencji, a każdą decyzję możesz dostroić.
</p>

<p align="center">
  <a href="https://github.com/it-beard/multitrack-switcher/releases/latest"><img src="https://img.shields.io/github/v/release/it-beard/multitrack-switcher?label=download&color=2ea44f" alt="Najnowsze wydanie"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/it-beard/multitrack-switcher" alt="Licencja Apache-2.0"></a>
  <img src="https://img.shields.io/badge/Premiere%20Pro-27.0%2B-9999ff" alt="Premiere Pro 27.0 lub nowszy">
  <img src="https://img.shields.io/badge/price-free-brightgreen" alt="Za darmo">
  <a href="https://github.com/it-beard/multitrack-switcher/stargazers"><img src="https://img.shields.io/github/stars/it-beard/multitrack-switcher?style=flat&color=e3b341" alt="Gwiazdki na GitHubie"></a>
</p>

<p align="center">
  <img src="docs/images/hero.pl.png" width="880" alt="Multitrack Switcher: darmowa wtyczka open source do Premiere Pro, która słucha każdego mikrofonu i przełącza wielokamerowy podcast na tego, kto mówi">
</p>

Multitrack Switcher to darmowa wtyczka open source do Adobe Premiere Pro, która automatycznie montuje wielokamerowe podcasty i wywiady. Mierzy dźwięk z mikrofonu każdego rozmówcy, ustala, kto i kiedy mówi, i odpowiednio przełącza kamery: kamera rozmówcy, dopóki mówi, plan ogólny, gdy rozmówcy mówią jednocześnie, i krótka przebitka, gdy jedna osoba mówi dłużej niż 35 sekund.

Multitrack Switcher działa jako panel wewnątrz Premiere Pro 27.0 lub nowszego, na twoim własnym komputerze. Wykonuje to samo podstawowe zadanie co płatna wtyczka [AutoPod](https://www.autopod.fm/), czyli montaż wielokamerowy, ale nic nie kosztuje, jego kod źródłowy jest opublikowany na licencji Apache-2.0 i nie wymaga konta ani klucza licencji.

**[Pobierz najnowszą wersję](https://github.com/it-beard/multitrack-switcher/releases/latest)** · [Strona](https://it-beard.github.io/multitrack-switcher/pl/) · [Instalacja](#jak-zainstalować-multitrack-switcher) · [Szybki start](#szybki-start-jak-zmontować-odcinek) · [Ustawienia](#co-można-ustawić-w-multitrack-switcher) · [Porównanie z AutoPod](#czym-multitrack-switcher-różni-się-od-autopod) · [Szybkość](#jak-szybki-jest-multitrack-switcher) · [Pytania](#najczęstsze-pytania)

| W skrócie | |
| --- | --- |
| Cena | Za darmo ($0) |
| Licencja | [Apache-2.0](LICENSE), otwarty kod źródłowy |
| Aktualna wersja | 2.2.1, wydana 21 grudnia 2026 |
| Działa z | Adobe Premiere Pro 27.0 (2027) lub nowszym |
| Platformy | macOS (przetestowano), Windows (jeszcze nie przetestowano) |
| Rodzaj wtyczki | Panel [UXP](https://developer.adobe.com/premiere-pro/uxp/), w menu **Window > UXP Plugins** |
| Szybkość | 90 s na analizę odcinka trwającego 2 godz. 25 min, około 1 s na montaż ([jak to zmierzono](#jak-szybki-jest-multitrack-switcher)) |
| Ustawienia | 3 ustawienia tempa i 9 parametrów, z podglądem montażu |
| Języki panelu | Angielski, białoruski (cyrylicą lub łacinką) i polski, przełączane w samym panelu |
| Internet | Tylko do sprawdzania aktualizacji; dźwięk zostaje na twoim komputerze |

Nazwy przycisków i ustawień podano tu tak, jak wyglądają w polskim panelu. Panel otwiera się po angielsku: aby przełączyć język, wybierz **Polski** w polu **Language · Мова · Język** na dole panelu. Menu samego Premiere Pro pozostają angielskie.

## Dlaczego warto używać Multitrack Switcher?

<img src="docs/images/panel-demo.pl.gif" align="right" width="350" alt="Panel Multitrack Switcher w działaniu: wybór mikrofonów i kamer, analiza dźwięku i przymierzanie stylów „Zrównoważone”, „Żywe” i „Spokojne” do planu montażu">

Multitrack Switcher przejmuje najwolniejszą część montażu wielokamerowego, czyli ręczne przełączanie kamer, a decyzje zostawia tobie.

- **Za darmo.** Bez subskrypcji, bez okresu próbnego, który się kończy, bez klucza licencji, bez konta. Zainstaluj go na każdym komputerze, na którym montujesz.
- **Otwarty kod.** Apache-2.0. Możesz przeczytać, jak podejmuje decyzje, zmienić go i zbudować własną wersję.
- **Szybki.** Odcinek z dwóch kamer trwający 2 godz. 25 min jest analizowany w 90 sekund i montowany w około sekundę. [Jak to zmierzono](#jak-szybki-jest-multitrack-switcher).
- **Regulowany.** Ustawienie tempa na szybki początek i dziewięć parametrów za nim: najkrótsze ujęcie, przebitki, mówienie jednocześnie, czułość na mowę, cudzy głos w mikrofonie i inne.
- **Widzisz montaż, zanim powstanie.** Panel rysuje plan montażu jako oś czasu z liczbami. Zmień styl, a plan zaktualizuje się od razu, bez ponownego renderowania dźwięku.
- **Twój montaż jest bezpieczny.** Cięcia trafiają do nowej sekwencji, a dotychczasowa zostaje taka, jaka była.
- **Przewidywalny.** Ten sam dźwięk i te same ustawienia zawsze dają ten sam montaż. Nic nie jest losowe.
- **Prywatny.** Wszystko działa na twoim komputerze. Twój dźwięk nigdy go nie opuszcza; jedyne, o co panel pyta internet, to czy na GitHubie jest nowsza wersja.
- **Aktualizacje z samego panelu.** Gdy wychodzi nowa wersja, baner proponuje jej instalację.

<sub>Animacja pokazuje prawdziwy panel z wymyśloną rozmową, wyrenderowany poza Premiere. W samej aplikacji przyciski i listy rozwijane wyglądają nieco inaczej.</sub>

<br clear="right">

## Jak działa Multitrack Switcher?

Otwierasz zsynchronizowaną sekwencję, wskazujesz panelowi, który mikrofon należy do której kamery, i naciskasz dwa przyciski. Resztę Multitrack Switcher robi w pięciu krokach.

1. **Otwórz sekwencję.** Panel odczytuje jej ścieżki kamer i mikrofonów.
2. **Wskaż, kto jest gdzie.** Zaznacz ścieżki audio, które są mikrofonami, i wskaż panelowi, którego rozmówcę pokazuje każda kamera albo że jest to plan ogólny. Panel sam proponuje pary `V1`/`A1`, `V2`/`A2` i tak dalej, więc często nie trzeba nic zmieniać.
3. **Naciśnij „Analizuj”.** Premiere renderuje każdy mikrofon osobno, panel mierzy go i rysuje plan: po jednym pasku na kamerę i na rozmówcę, z liczbą cięć i średnią długością ujęcia.
4. **Wybierz styl.** „Spokojne”, „Zrównoważone” albo „Żywe”, z przebitkami lub bez. Plan przerysowuje się od razu, więc możesz porównać warianty, zanim cokolwiek zostanie pocięte.
5. **Naciśnij „Zmontuj”.** Pojawia się nowa sekwencja, zmontowana ujęcie po ujęciu.

Nie masz jeszcze pewności? **Tylko znaczniki** zamiast tego stawia znacznik na każdym zaplanowanym cięciu, żeby można było sprawdzić plan na prawdziwej osi czasu. Jedno cofnięcie (Undo) je usuwa.

<p align="center">
  <img src="docs/images/premiere-timeline.png" width="880" alt="Oś czasu Premiere Pro z odcinkiem podcastu po montażu w Multitrack Switcher: dwie ścieżki kamer pocięte przy każdej zmianie rozmówcy, kamera poza kadrem wyłączona">
</p>
<p align="center"><sub>Prawdziwy odcinek trwający 2 godz. 25 min w Premiere Pro tuż po naciśnięciu <b>Zmontuj</b>: obie ścieżki kamer są pocięte przy każdej zmianie ujęcia, a kamera, której nie ma w kadrze, jest wyłączona.</sub></p>

## Do czego służy Multitrack Switcher?

Multitrack Switcher jest przeznaczony do nagrań, w których każdy rozmówca ma własną ścieżkę mikrofonu:

- **Podcasty wideo** z kamerą na każdego prowadzącego i gościa, z planem ogólnym lub bez.
- **Wywiady** i rozmowy nagrane dwiema lub trzema kamerami.
- **Okrągłe stoły i dyskusje panelowe** z kilkoma rozmówcami, każdy z własnym mikrofonem.
- **Nagrania zdalne**, w których każdy uczestnik jest osobną ścieżką wideo i audio.
- **Długie odcinki.** Dwie i pół godziny są analizowane w półtorej minuty.

Ty wybierasz tempo, sprawdzasz plan, zanim cokolwiek zostanie pocięte, a potem i tak możesz zmienić każde pojedyncze cięcie, jak w każdej innej sekwencji.

## Jak zainstalować Multitrack Switcher?

Pobierz plik `.ccx`, kliknij go dwukrotnie i otwórz panel z menu **Window** w Premiere Pro. Potrzebujesz Adobe Premiere Pro 27.0 (2027) lub nowszego i aplikacji Creative Cloud na komputer.

1. Pobierz `multitrack-switcher-<wersja>.ccx` z [najnowszego wydania](https://github.com/it-beard/multitrack-switcher/releases/latest).
2. Kliknij plik dwukrotnie. Creative Cloud prosi o potwierdzenie i instaluje go.
3. W Premiere Pro otwórz projekt i wybierz **Window > UXP Plugins > Multitrack Switcher**. Jeśli tej pozycji nie ma, uruchom Premiere ponownie.

Panel dokuje się jak każdy inny panel Premiere: przeciągnij go za kartę.

Multitrack Switcher jest rozwijany i testowany na macOS. Jest napisany tak, żeby działał także na Windows, ale nie był tam jeszcze testowany.

## Szybki start: jak zmontować odcinek?

Zsynchronizuj kamery i mikrofony w sekwencji, wskaż panelowi, kto jest gdzie, naciśnij **Analizuj**, a potem **Zmontuj**.

### 1. Przygotuj oś czasu

Zsynchronizuj kamery i mikrofony tak, jak do montażu ręcznego. Każdy rozmówca potrzebuje mikrofonu na własnej ścieżce audio, bo właśnie po tym panel rozpoznaje, kto mówi. Liczba klatek na sekundę może być dowolna.

Panel potrafi ciąć dwa rodzaje osi czasu. Wybierz między nimi w polu **Co ciąć** u góry panelu.

| Twoja oś czasu | Wybierz w polu **Co ciąć** | Premiere Pro | Co dostajesz |
| --- | --- | --- | --- |
| Kamery leżą jedna nad drugą na ścieżkach wideo sekwencji (`V1`, `V2`, ...), jako klipy albo jako sekwencje zagnieżdżone | Ścieżki kamer tej sekwencji | 27.1 lub nowszy | Kopię sekwencji o nazwie `<twoja sekwencja> - cut`, pociętą przy każdym cięciu, z kamerami poza kadrem wyłączonymi lub usuniętymi |
| W sekwencji jest klip wielokamerowy | Klip wielokamerowy | 27.0 lub nowszy | Nową sekwencję o nazwie `<twoja sekwencja> - multicam cut`, w której klip wielokamerowy zmienia kamerę przy każdym cięciu |

Cięcie ścieżek kamer korzysta z polecenia razor, które Premiere Pro dostał w wersji 27.1. W starszym Premiere panel informuje o tym i dla takiego układu proponuje znaczniki; Premiere Pro (Beta) ma już to polecenie.

W przypadku klipu wielokamerowego wielokamerowa sekwencja źródłowa zawiera jedną kamerę na ścieżkę wideo i jeden mikrofon na ścieżkę audio. Zwykła sekwencja zagnieżdżona też się nadaje, gdy klikniesz ją prawym przyciskiem i wybierzesz **Multi-Camera > Enable**. Klip może zaczynać się w dowolnym miejscu sekwencji i może być przycięty, ale nie może mieć zmienionej prędkości.

### 2. Zmontuj

1. Otwórz sekwencję i naciśnij w panelu **Odśwież**.
2. W sekcji **Mikrofony** zaznacz ścieżki audio, na których nagrany jest mikrofon jednej osoby. W sekcji **Kamery** wskaż, kogo widać w każdym obrazie: rozmówcę, plan ogólny albo że to w ogóle nie kamera.
3. Naciśnij **Analizuj**. Na chwilę pozostałe ścieżki audio są wyciszane, gdy renderowany jest każdy mikrofon; potem przyciski wyciszenia wracają na miejsce.
4. Poprawiaj **Styl**, aż plan będzie wyglądał dobrze.
5. Naciśnij **Zmontuj** albo **Tylko znaczniki**.

Warto wiedzieć:

- **Użyj WAV…** obok mikrofonu mierzy zamiast ścieżki plik WAV wyrenderowany samodzielnie. Plik musi zaczynać się tam, gdzie zaczyna się sekwencja z kamerami.
- W przypadku klipu wielokamerowego nowa sekwencja jest importowana z kopii pliku projektu, więc Premiere dodaje obok niej także kopię wielokamerowej sekwencji źródłowej. Z opcją **Wynik > Osobny plik projektu** albo gdy import się nie powiedzie, montaż jest zapisywany jako `<projekt> - multicam cut.prproj` obok twojego projektu.
- Panel mówi po angielsku, po białorusku (cyrylicą lub łacinką) i po polsku. Otwiera się po angielsku; aby go przełączyć, wybierz język w polu **Language · Мова · Język** na dole panelu. Wybór jest zapamiętywany.
- Cięcie ścieżek kamer to tryb używany dotąd na prawdziwych odcinkach. Cięcie klipu wielokamerowego jest objęte testami automatycznymi na prawdziwych plikach projektów, ale w prawdziwych sesjach było używane rzadziej. Jeśli coś pójdzie tam nie tak, [zgłoś to](https://github.com/it-beard/multitrack-switcher/issues).

## Co można ustawić w Multitrack Switcher?

Multitrack Switcher ma trzy ustawienia tempa — „Spokojne”, „Zrównoważone” i „Żywe” — dziewięć parametrów za nimi i trzy opcje tego, w jakiej postaci dostajesz wynik. Zmiana ustawienia stylu od razu przerysowuje plan, bez ponownego renderowania dźwięku.

<p align="center">
  <img src="docs/images/panel-settings.pl.png" width="430" alt="Dostrajanie w Multitrack Switcher: najkrótsze ujęcie, pomijane wtrącenia, wyprzedzenie cięcia, plan ogólny przy mówieniu jednocześnie, moment i długość przebitki, czułość na mowę i tłumienie cudzego głosu">
</p>

Ustawienia są zapamiętywane między sesjami. **Przywróć domyślne** przywraca wartości z tabeli poniżej.

| Ustawienie | Domyślnie | Co robi |
| --- | --- | --- |
| Tempo | Zrównoważone | „Spokojne”, „Zrównoważone” albo „Żywe”. Ustawia za jednym razem cztery wartości czasu z tabeli pod spodem. |
| Przebitki | Inny rozmówca i plan ogólny | Co pokazać, gdy jedna osoba mówi długo: innego rozmówcę (tego, który słucha), plan ogólny, oba na zmianę albo nic. |
| Najkrótsze ujęcie | 2 s | Żadne ujęcie nie jest krótsze. |
| Pomijaj wtrącenia krótsze niż | 1 s | „Aha” albo śmiech nie powodują cięcia. |
| Cięcie przed pierwszym słowem o | 150 ms | Cięcia wypadają tuż przed tym, jak rozmówca zaczyna mówić, tak jak postawiłby je montażysta. |
| Plan ogólny, gdy mówią jednocześnie dłużej niż | 1,5 s | Mówienie jednocześnie dłuższe niż ta wartość przechodzi na plan ogólny. `0` to wyłącza. |
| Przebitka, gdy ujęcie trwa dłużej niż | 35 s | Jak długo może trwać jedno ujęcie, zanim pojawi się przebitka. |
| Długość przebitki | 3,5 s | Jak długo trwa przebitka przed powrotem do rozmówcy. |
| Czułość na mowę | 0 dB (automatycznie) | Zwiększ, jeśli cicha mowa jest pomijana; zmniejsz, jeśli szum jest brany za mowę. |
| Tłumienie cudzego głosu | 6 dB | O ile głośniejszy musi być głos na własnym mikrofonie niż na pozostałych, żeby liczył się jako mowa tej osoby. |
| Wynik (klip wielokamerowy) | Nowa sekwencja w projekcie | Albo osobny plik projektu. |
| Kamery poza kadrem (ścieżki kamer) | Wyłączaj | Albo usuwaj klipy, których nie ma w kadrze. |
| Pracuj na kopii sekwencji (ścieżki kamer) | Włączone | Zostawia twoją sekwencję taką, jaka była. |

Co ustawia każde tempo:

| Tempo | Najkrótsze ujęcie | Pomijaj wtrącenia krótsze niż | Przebitka po | Długość przebitki |
| --- | --- | --- | --- | --- |
| Spokojne | 3,5 s | 1,8 s | 50 s | 4,5 s |
| Zrównoważone | 2 s | 1 s | 35 s | 3,5 s |
| Żywe | 1,2 s | 0,6 s | 20 s | 2,5 s |

## Czym Multitrack Switcher różni się od AutoPod?

Multitrack Switcher jest darmowy i ma otwarty kod; [AutoPod](https://www.autopod.fm/), znana płatna wtyczka do automatycznego montażu wielokamerowych podcastów, kosztuje $29 miesięcznie. Oba automatycznie montują wielokamerowe podcasty wewnątrz Premiere Pro. AutoPod obsługuje też starsze wersje Premiere Pro, DaVinci Resolve, klipy do mediów społecznościowych i jump cuty; Multitrack Switcher robi tylko montaż wielokamerowy.

| | Multitrack Switcher | AutoPod |
| --- | --- | --- |
| Cena | Za darmo | $29 miesięcznie albo $313,20 rocznie; 30-dniowy okres próbny w planie miesięcznym |
| Koszt przez rok | $0 | $348 w planie miesięcznym, $313,20 w planie rocznym |
| Kod źródłowy | Otwarty, Apache-2.0 | Zamknięty |
| Licencja | Brak: bez klucza, bez konta, dowolna liczba komputerów | Klucz licencji, jeden komputer na licencję |
| Sterowanie montażem | Tempo, źródło przebitek, najkrótsze ujęcie, pomijane wtrącenia, wyprzedzenie cięcia, plan ogólny przy mówieniu jednocześnie, moment i długość przebitki, czułość na mowę, tłumienie cudzego głosu | Jego strona wymienia metodę montażu, częstotliwość planów ogólnych i zapisane ustawienia |
| Jak nakładany jest montaż | Nowa sekwencja wielokamerowa; albo cięcie i wyłączanie lub usuwanie; albo tylko znaczniki | Zwykłe cięcie, tryb wielokamerowy albo włączanie i wyłączanie |
| Szybkość | Odcinek 2 godz. 25 min: 90 s na analizę, około 1 s na montaż ([zmierzono](#jak-szybki-jest-multitrack-switcher)) | Brak opublikowanych danych |
| Układy kamer | Dowolna liczba kamer i mikrofonów; każda kamera to ujęcie jednego rozmówcy albo plan ogólny | Do 10 kamer i 10 mikrofonów; ujęcia jednej, dwóch, trzech i czterech osób oraz plany ogólne |
| Wersje Premiere Pro | 27.0 (2027) i nowsze | 2023 i nowsze |
| Inne programy montażowe | [DaVinci Resolve](https://github.com/it-beard/multitrack-switcher-davinci/blob/main/README.pl.md) | DaVinci Resolve |
| Inne narzędzia | Brak: robi montaż wielokamerowy i nic więcej | Social Clip Creator, Jump Cut Editor |
| Rodzaj wtyczki | Panel UXP (**Window > UXP Plugins**) | Panel rozszerzenia (**Window > Extensions**) |

Wybierz Multitrack Switcher, jeśli chcesz montażu wielokamerowego bez subskrypcji, chcesz widzieć i regulować to, jak zapadają decyzje o cięciach, albo chcesz móc zmienić samo narzędzie. AutoPod pasuje lepiej, jeśli pracujesz na starszym Premiere Pro, potrzebujesz jego narzędzi do klipów społecznościowych i jump cutów albo twoje kamery kadrują dwie lub trzy osoby naraz i chcesz mieć dla nich osobną rolę kamery.

<sub>Źródła: kolumna AutoPod pochodzi ze <a href="https://www.autopod.fm/pricing">strony z cennikiem</a>, <a href="https://www.autopod.fm/">strony głównej</a> i <a href="https://autopod.lemonsqueezy.com/">sklepu</a> AutoPod w stanie z 21 grudnia 2026; $348 to dwanaście miesięcznych płatności po $29. Jeśli coś się tam zmieniło, zgłoś to, proszę. Multitrack Switcher jest niezależnym projektem i nie jest powiązany z AutoPod.</sub>

## Jak szybki jest Multitrack Switcher?

Multitrack Switcher przeanalizował odcinek podcastu z dwóch kamer trwający 2 godziny 25 minut w 90 sekund i zastosował montaż w około 1 sekundę.

| Krok | Czas |
| --- | --- |
| Premiere renderuje dwa mikrofony | po 43 s |
| Panel mierzy każdy mikrofon | po 2 s |
| Zaplanowanie 480 zmian kamery | Natychmiast |
| **Od naciśnięcia „Analizuj” do gotowego planu** | **90 s** |
| Wypróbowanie innego tempa lub stylu przebitek | Natychmiast; dźwięk nie jest renderowany ponownie |
| **Zmontuj**: 960 cięć na dwóch ścieżkach kamer, 481 przełączonych klipów | **Około 1 s** |

Jak to zmierzono: 21 grudnia 2026, w Multitrack Switcher 2.0.0 i Premiere Pro 27.2 (beta) na MacBooku Pro z M3 Max. Odcinek jest prawdziwy, nie demonstracyjny: 2 godz. 25 min, 25 kl./s, dwie kamery, dwa mikrofony. Czasy pochodzą z dziennika samego panelu.

Prawie całe czekanie to renderowanie dźwięku przez Premiere. Dlatego panel prosi tylko o mały plik mono 16 kHz dla każdego mikrofonu i o nic więcej. AutoPod nie publikuje czasów, z którymi można by to zestawić. Autor tego projektu używał obu i uważa, że Multitrack Switcher jest szybszy; oba można wypróbować za darmo, więc możesz zmierzyć je na własnym materiale.

## Jak Multitrack Switcher decyduje, którą kamerę pokazać?

Multitrack Switcher decyduje, mierząc głośność na każdym mikrofonie i stosując stałe reguły montażu. Nie ma tu modelu AI i nic nie jest losowe: ten sam dźwięk i te same ustawienia zawsze dają ten sam montaż. Poniższe liczby to wartości domyślne ustawienia „Zrównoważone”, a każdą z nich można zmienić.

- **Kroki co 10 ms.** Głośność jest mierzona co 10 milisekund, a dudnienie poniżej 110 Hz jest odfiltrowywane.
- **Próg dla każdego mikrofonu.** Każdy mikrofon dostaje własny próg, wyliczony z jego własnego poziomu szumu i poziomu mowy, więc nie ma znaczenia, że jeden mikrofon jest ustawiony głośniej niż drugi.
- **6 dB tłumienia cudzego głosu.** Głos liczy się jako czyjaś mowa tylko tam, gdzie na własnym mikrofonie tej osoby jest co najmniej o 6 dB głośniejszy niż na pozostałych. Głos, który tylko trafia do mikrofonu sąsiada, nie jest tam liczony jako mowa.
- **Pauzy i wtrącenia do 1 sekundy.** Pauzy krótsze niż 1 sekunda są łączone w jedną kwestię, a wtrącenia krótsze niż 1 sekunda nie powodują cięcia.
- **Najkrótsze ujęcie: 2 sekundy.** Żadne ujęcie nie jest krótsze niż 2 sekundy; ujęcia, które byłyby krótsze, są łączone.
- **1,5 sekundy mówienia jednocześnie.** Jeden rozmówca dostaje swoją kamerę. Gdy rozmówcy mówią jednocześnie dłużej niż 1,5 sekundy, pokazywany jest plan ogólny. Cisza zostawia bieżące ujęcie.
- **Ujęcia do 35 sekund.** Ujęcie dłuższe niż 35 sekund dostaje przebitkę trwającą 3,5 sekundy, która zaczyna się na końcu frazy.
- **150 ms wcześniej, równo na klatce.** Każde cięcie wypada 150 ms przed pierwszym słowem i jest przyciągane do klatki twojej sekwencji.

## Najczęstsze pytania

### Czy istnieje darmowa alternatywa dla AutoPod?

Tak, do montażu wielokamerowego. Multitrack Switcher to darmowa wtyczka open source, która automatycznie montuje wielokamerowe podcasty wewnątrz Adobe Premiere Pro 27.0 lub nowszego.

### Czy Multitrack Switcher naprawdę jest darmowy? Gdzie jest haczyk?

Tak. Multitrack Switcher jest udostępniany na licencji Apache-2.0 i nie ma płatnej wersji, konta ani klucza licencji. Haczykiem jest jego zakres: robi tylko montaż wielokamerowy i wymaga Premiere Pro 27.0 lub nowszego.

### Jaka jest różnica między Multitrack Switcher a AutoPod?

Multitrack Switcher jest darmowy, ma otwarty kod i robi jedną rzecz, automatyczny montaż wielokamerowy, z dziewięcioma regulowanymi parametrami i podglądem montażu. AutoPod to płatna wtyczka za $29 miesięcznie, która działa także w starszych wersjach Premiere Pro i w DaVinci Resolve oraz dodaje Social Clip Creator i Jump Cut Editor. Szczegóły są w [tabeli porównawczej](#czym-multitrack-switcher-różni-się-od-autopod).

### Czy Multitrack Switcher może zastąpić AutoPod?

Multitrack Switcher zastępuje Multi-Camera Editor z AutoPod. Nie ma odpowiednika Social Clip Creator ani Jump Cut Editor z AutoPod.

### Ile kosztuje AutoPod w porównaniu z Multitrack Switcher?

AutoPod kosztuje $29 miesięcznie, czyli $348 przez rok, albo $313,20 przy płatności rocznej, według jego [strony z cennikiem](https://www.autopod.fm/pricing) z 21 grudnia 2026. Multitrack Switcher nic nie kosztuje.

### Jak automatycznie przełączać kamery w Premiere Pro?

Zainstaluj panel Multitrack Switcher, otwórz zsynchronizowaną sekwencję wielokamerową, zaznacz ścieżki mikrofonów, naciśnij **Analizuj**, a potem **Zmontuj**. Panel przełącza montaż na kamerę tego, kto mówi; szczegóły są w [szybkim starcie](#szybki-start-jak-zmontować-odcinek).

### Ile trwa automatyczny montaż dwugodzinnego wielokamerowego podcastu?

Około półtorej minuty z Multitrack Switcher. Analiza odcinka trwającego 2 godziny 25 minut, z dwiema kamerami i dwoma mikrofonami, zajęła 90 sekund, a montaż około 1 sekundy, na MacBooku Pro z M3 Max. [Jak to zmierzono](#jak-szybki-jest-multitrack-switcher).

### Z którymi wersjami Premiere Pro działa Multitrack Switcher?

Multitrack Switcher działa z Premiere Pro 27.0 (2027) i nowszymi. Bezpośrednie cięcie ścieżek kamer wymaga Premiere Pro 27.1 lub nowszego; montaż klipu wielokamerowego i stawianie znaczników działają w wersji 27.0. Dla starszych wersji jest [dawna aplikacja na komputer](docs/legacy-desktop-app.md), która potrafi znacznie mniej.

### Czy Multitrack Switcher działa z DaVinci Resolve, Final Cut Pro lub CapCut?

W bezpłatnej wersji [DaVinci Resolve](https://github.com/it-beard/multitrack-switcher-davinci/blob/main/README.pl.md) skorzystaj z aplikacji internetowej, a w Resolve Studio z wtyczki. Multitrack Switcher nie obsługuje Final Cut Pro ani CapCut.

### Czy Multitrack Switcher działa na Windows?

Multitrack Switcher jest napisany dla macOS i Windows, ale jak dotąd był testowany tylko na macOS. Jeśli coś nie działa na Windows, zgłoś to, proszę.

### Ile kamer i rozmówców obsługuje Multitrack Switcher?

Multitrack Switcher nie ma stałego limitu. Każda ścieżka mikrofonu może być rozmówcą, a każda ścieżka wideo kamerą. Kilka kamer może pokazywać tego samego rozmówcę, a rozmówca nie musi mieć własnej kamery.

### Czy kamera może pokazywać dwie osoby?

W Multitrack Switcher kamera to albo ujęcie jednego rozmówcy, albo plan ogólny wszystkich. Ujęcie dwóch spośród rozmówców nie ma jeszcze własnej roli; oznacz je jako plan ogólny albo jako kamerę jednego rozmówcy.

### Czy potrzebuję jednego mikrofonu na osobę?

Tak. Multitrack Switcher decyduje, porównując mikrofony, więc osób, które dzielą jeden mikrofon, albo jednej zmiksowanej ścieżki nie da się rozróżnić. Mikrofony, które łapią nawzajem swoje głosy, nie są problemem; właśnie do tego służy tłumienie cudzego głosu.

### Czy Multitrack Switcher działa z nagraniami zdalnymi?

Tak, o ile każdy uczestnik jest w twojej sekwencji osobną ścieżką wideo i audio. Multitrack Switcher potrzebuje jednej ścieżki mikrofonu na osobę.

### Czy Multitrack Switcher zmienia moją oryginalną sekwencję?

Nie. Multitrack Switcher robi montaż w nowej sekwencji, chyba że odznaczysz opcję **Pracuj na kopii sekwencji** przy cięciu ścieżek kamer. Znaczniki są dodawane do otwartej sekwencji, a jedno cofnięcie (Undo) je usuwa.

### Czy mój dźwięk jest gdzieś wysyłany?

Nie. Premiere Pro renderuje każdy mikrofon do pliku tymczasowego na twoim dysku, Multitrack Switcher mierzy go i usuwa. Jedyne zapytanie sieciowe to sprawdzenie nowej wersji na GitHubie.

### Czy Multitrack Switcher używa AI lub usługi w chmurze?

Nie. Multitrack Switcher mierzy, jak głośny jest każdy mikrofon, i stosuje reguły montażu, wszystko na twoim własnym komputerze. Dlatego jest szybki, działa bez internetu i za każdym razem daje ten sam montaż.

### Czy Multitrack Switcher musi być online?

Nie. Bez połączenia Multitrack Switcher pomija tylko sprawdzenie nowej wersji.

## Rozwiązywanie problemów

- **Panelu nie ma w menu.** Uruchom Premiere ponownie i zajrzyj do **Window > UXP Plugins**. Jeśli nadal go nie ma, zainstaluj plik `.ccx` jeszcze raz.
- **„Nie znaleziono mowy na ...”** Sprawdź, czy zaznaczone są właściwe ścieżki audio, albo zwiększ **Czułość na mowę** w sekcji **Dostrajanie**.
- **Przełącza na niewłaściwą osobę.** Sprawdź w sekcji **Kamery**, czy każda kamera jest przypisana do właściwego mikrofonu. Jeśli jeden mikrofon łapie dużo drugiego głosu, zwiększ **Tłumienie cudzego głosu**.
- **Za dużo cięć albo za mało.** Wypróbuj inne **Tempo** albo zmień **Najkrótsze ujęcie** i **Pomijaj wtrącenia krótsze niż**.
- **„Zmontuj” jest wyszarzony dla ścieżek kamer.** Twój Premiere jest starszy niż 27.1. Użyj **Tylko znaczniki** albo złóż kamery w klip wielokamerowy i tnij ten klip.
- **Sekwencja zagnieżdżona nie jest przyjmowana jako klip wielokamerowy.** Kliknij klip na osi czasu prawym przyciskiem i wybierz **Multi-Camera > Enable**.
- **Cokolwiek innego.** Naciśnij **Kopiuj** w sekcji dziennika panelu i wklej dziennik do [nowego zgłoszenia](https://github.com/it-beard/multitrack-switcher/issues).

## Jak zaktualizować lub usunąć Multitrack Switcher?

Multitrack Switcher aktualizuje się z własnego panelu, a usuwa się go w aplikacji Creative Cloud na komputer.

Panel szuka nowej wersji przy uruchomieniu, najwyżej raz na 12 godzin, oraz gdy naciśniesz **Aktualizacje**. Jeśli jest nowa wersja, pojawia się baner; **Zainstaluj aktualizację** pobiera pakiet i przekazuje go do Creative Cloud. Potem uruchom Premiere ponownie.

Aby usunąć panel, otwórz aplikację Creative Cloud na komputer, przejdź do **Plugins > Manage plugins** i odinstaluj go tam.

## Dla programistów

Panel jest napisany w TypeScripcie i znajduje się w [`extension/`](extension/). Budowanie, testowanie i wydawanie opisano w [extension/README.md](extension/README.md) (po angielsku). Zgłoszenia błędów i pull requesty są mile widziane.

Pierwszej wersji tego projektu, samodzielnej aplikacji .NET działającej na plikach projektów, nie ma już w głównej gałęzi. Jest zachowana pod [tagiem `v1.2`](https://github.com/it-beard/multitrack-switcher/tree/v1.2) i opisana w [docs/legacy-desktop-app.md](docs/legacy-desktop-app.md).

## Pomóż innym go znaleźć

Jeśli Multitrack Switcher zaoszczędził ci wieczór ręcznego przełączania kamer, [daj repozytorium gwiazdkę](https://github.com/it-beard/multitrack-switcher/stargazers): właśnie tak trafiają na nie inni montażyści. Pomysły i problemy są mile widziane w [zgłoszeniach](https://github.com/it-beard/multitrack-switcher/issues).

## Licencja

[Apache-2.0](LICENSE).

Adobe i Premiere Pro są znakami towarowymi Adobe Inc. AutoPod jest znakiem towarowym swojego właściciela. Ten projekt nie jest z nimi powiązany, nie jest przez nie sponsorowany ani zatwierdzony.
