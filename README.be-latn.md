<!-- Made from README.be.md by extension/scripts/site-sync.ts. Edit that file, then run "npm run site:sync" in extension/. -->
<h1 align="center">Multitrack Switcher<br><sub>Biaspłatnaja alternatyva AutoPod z adkrytym kodam dla Adobe Premiere Pro</sub></h1>

<p align="center">
  <img src="docs/images/premiere.svg" alt="Biahučy redaktar — Premiere Pro">
  <a href="https://github.com/it-beard/multitrack-switcher-davinci/blob/main/README.be-latn.md"><img src="docs/images/resolve.svg" alt="Multitrack Switcher · DaVinci Resolve ↗"></a>
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.be.md">Беларуская</a> · <b>Łacinka</b> · <a href="README.pl.md">Polski</a></p>

<p align="center">
  <b>Aŭtamatyčny šmatkamierny mantaž padkastaŭ i intervju.</b><br>
  Płahin słuchaje kožny mikrafon i pieraklučaje kamieru na taho, chto havoryć. Biez padpiski, bieź licenzijnaha kluča, a kožnaje rašeńnie možna padładzić pad siabie.
</p>

<p align="center">
  <a href="https://github.com/it-beard/multitrack-switcher/releases/latest"><img src="https://img.shields.io/github/v/release/it-beard/multitrack-switcher?label=download&color=2ea44f" alt="Apošni reliz"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/it-beard/multitrack-switcher" alt="Licenzija Apache-2.0"></a>
  <img src="https://img.shields.io/badge/Premiere%20Pro-27.0%2B-9999ff" alt="Premiere Pro 27.0 abo naviejšy">
  <img src="https://img.shields.io/badge/price-free-brightgreen" alt="Biaspłatna">
  <a href="https://github.com/it-beard/multitrack-switcher/stargazers"><img src="https://img.shields.io/github/stars/it-beard/multitrack-switcher?style=flat&color=e3b341" alt="Zorki na GitHub"></a>
</p>

<p align="center">
  <img src="docs/images/hero.be-latn.png" width="880" alt="Multitrack Switcher: biaspłatny płahin z adkrytym kodam dla Premiere Pro, jaki słuchaje kožny mikrafon i pieraklučaje šmatkamierny padkast na taho, chto havoryć">
</p>

Multitrack Switcher — heta biaspłatny płahin z adkrytym zychodnym kodam dla Adobe Premiere Pro, jaki aŭtamatyčna manciruje šmatkamiernyja padkasty i intervju. Jon vymiaraje huk ź mikrafona kožnaha ŭdzielnika, vyznačaje, chto i kali havoryć, i adpaviedna pieraklučaje kamiery: kamiera ŭdzielnika, pakul jon havoryć, ahulny płan, kali ludzi havorać adnačasova, i karotkaja pierabiŭka, kali adzin čałaviek havoryć daŭžej za 35 siekund.

Multitrack Switcher pracuje jak panel unutry Premiere Pro 27.0 abo naviejšaha, na vašym kampjutary. Jon robić tuju samuju asnoŭnuju pracu, što i płatny płahin [AutoPod](https://www.autopod.fm/), — šmatkamierny mantaž, — ale ničoha nie kaštuje, jaho zychodny kod apublikavany pad licenzijaj Apache-2.0, i jamu nie patrebny ni ŭlikovy zapis, ni licenzijny kluč.

**[Spampavać apošniuju viersiju](https://github.com/it-beard/multitrack-switcher/releases/latest)** · [Sajt](https://it-beard.github.io/multitrack-switcher/be-latn/) · [Ustalavańnie](#jak-ustalavać-multitrack-switcher) · [Chutki start](#chutki-start-jak-zmantavać-vypusk) · [Nałady](#što-možna-naładzić-u-multitrack-switcher) · [Paraŭnańnie z AutoPod](#čym-multitrack-switcher-adroźnivajecca-ad-autopod) · [Chutkaść](#nakolki-chutki-multitrack-switcher) · [Pytańni](#častyja-pytańni)

| Koratka | |
| --- | --- |
| Cana | Biaspłatna ($0) |
| Licenzija | [Apache-2.0](LICENSE), adkryty zychodny kod |
| Biahučaja viersija | 2.2.1, vyjšła 21 śniežnia 2026 hoda |
| Pracuje z | Adobe Premiere Pro 27.0 (2027) abo naviejšym |
| Płatformy | macOS (pravierana), Windows (jašče nie pravierana) |
| Typ płahina | Panel [UXP](https://developer.adobe.com/premiere-pro/uxp/), u mieniu **Window > UXP Plugins** |
| Chutkaść | 90 s na analiz vypusku praciahłaściu 2 h 25 chv, kala 1 s na mantaž ([jak vymiarałasia](#nakolki-chutki-multitrack-switcher)) |
| Nałady | 3 presiety tempu i 9 naład, z papiarednim prahladam mantažu |
| Movy paneli | Anhlijskaja, biełaruskaja (kirylicaj abo łacinkaj) i polskaja, pieraklučajucca ŭ samoj paneli |
| Internet | Tolki dla pravierki abnaŭleńniaŭ; huk zastajecca na vašym kampjutary |

Nazvy knopak i naład padadzieny tut tak, jak jany napisany ŭ biełaruskaj paneli. Panel adkryvajecca pa-anhlijsku: kab pieraklučyć movu, vybierycie **Łacinka** ŭ poli **Language · Мова · Język** unizie paneli. Mieniu samoha Premiere Pro zastajucca anhlijskimi.

## Navošta patrebny Multitrack Switcher?

<img src="docs/images/panel-demo.be-latn.gif" align="right" width="350" alt="Panel Multitrack Switcher u pracy: vybar mikrafonaŭ i kamier, analiz huku i prymierka stylaŭ «Uraŭnavažany», «Žvavy» i «Spakojny» da płana mantažu">

Multitrack Switcher biare na siabie samuju marudnuju častku šmatkamiernaha mantažu — pieraklučeńnie kamier uručnuju — i pakidaje rašeńni za vami.

- **Biaspłatna.** Ni padpiski, ni probnaha pieryjadu, jaki zakančvajecca, ni licenzijnaha kluča, ni ŭlikovaha zapisu. Ustaloŭvajcie płahin na kožny kampjutar, na jakim mancirujecie.
- **Adkryty zychodny kod.** Apache-2.0. Možna pračytać, jak płahin prymaje rašeńni, źmianić jaho i sabrać ułasnuju viersiju.
- **Chutka.** Dvuchkamierny vypusk na 2 h 25 chv analizujecca za 90 siekund i režacca prykładna za siekundu. [Jak heta vymiarałasia](#nakolki-chutki-multitrack-switcher).
- **Hnutkija nałady.** Presiet tempu dla chutkaha startu i dzieviać naład za im: najkaraciejšy płan, pierabiŭki, adnačasovaja havorka, adčuvalnaść da maŭleńnia, čužy hołas u mikrafonie i inšaje.
- **Mantaž vidać zahadzia.** Panel maluje płan mantažu jak tajmłajn ź ličbami. Źmianicie styl — i płan adrazu abnovicca, biez paŭtornaha renderynhu huku.
- **Vaš mantaž u biaśpiecy.** Vynik traplaje ŭ novuju siekviencyju, a taja, što była, zastajecca takoj, jak była.
- **Pradkazalna.** Toj samy huk i tyja samyja nałady zaŭsiody dajuć adnolkavy mantaž. Ničoha vypadkovaha.
- **Pryvatna.** Usio pracuje na vašym kampjutary. Huk jaho nie pakidaje; adzinaje, pra što panel pytajecca ŭ internecie, — ci jość na GitHub naviejšaja viersija.
- **Abnaŭleńni prosta z paneli.** Kali vychodzić novaja viersija, banier prapanuje jaje ŭstalavać.

<sub>Animacyja pakazvaje sapraŭdnuju panel z vydumanaj razmovaj, adrenderanuju pa-za Premiere. U prahramie knopki i vypadnyja śpisy vyhladajuć krychu inakš.</sub>

<br clear="right">

## Jak pracuje Multitrack Switcher?

Vy adkryvajecie sinchranizavanuju siekviencyju, pakazvajecie paneli, jaki mikrafon adpaviadaje jakoj kamiery, i naciskajecie dźvie knopki. Astatniaje Multitrack Switcher robić sam, za piać krokaŭ.

1. **Adkryjcie siekviencyju.** Panel sčytvaje jaje darožki kamier i mikrafonaŭ.
2. **Pakažycie, chto dzie.** Adznačcie aŭdyjadarožki, jakija źjaŭlajucca mikrafonami, i pakažycie paneli, kaho zdymaje kožnaja kamiera abo što heta ahulny płan. Panel sama prapanuje pary `V1`/`A1`, `V2`/`A2` i hetak dalej, tamu časta mianiać ničoha nie treba.
3. **Naciśnicie Analizavać.** Premiere renderyć kožny mikrafon asobna, panel vymiaraje jaho i maluje płan: pa adnoj pałasie na kožnuju kamieru i na kožnaha ŭdzielnika, z kolkaściu sklejek i siaredniaj daŭžynioj płana.
4. **Vybierycie styl.** «Spakojny», «Uraŭnavažany» abo «Žvavy», ź pierabiŭkami abo biez. Płan pieramaloŭvajecca adrazu, tamu varyjanty možna paraŭnać, pakul ničoha nie parezana.
5. **Naciśnicie Zmantavać.** Źjaŭlajecca novaja siekviencyja, zmantavanaja płan za płanam.

Jašče sumniavajeciesia? **Tolki markiery** zamiest mantažu stavić markier na kožnaj zapłanavanaj sklejcy, kab płan možna było pravieryć na sapraŭdnym tajmłajnie. Adna admiena (Undo) ich prybiraje.

<p align="center">
  <img src="docs/images/premiere-timeline.png" width="880" alt="Tajmłajn Premiere Pro z vypuskam padkasta paśla mantažu ŭ Multitrack Switcher: dźvie darožki kamier razrezany na kožnaj źmienie ŭdzielnika, kamiera pa-za kadram adklučana">
</p>
<p align="center"><sub>Sapraŭdny vypusk na 2 h 25 chv u Premiere Pro adrazu paśla naciskańnia <b>Zmantavać</b>: abiedźvie darožki kamier razrezany na kožnaj źmienie płana, a kamiera, jakoj niama ŭ kadry, adklučana.</sub></p>

## Dla čaho pryznačany Multitrack Switcher?

Multitrack Switcher zrobleny dla zapisaŭ, dzie ŭ kožnaha ŭdzielnika jość svaja mikrafonnaja darožka:

- **Videapadkasty** z asobnaj kamieraj na kožnaha viadoŭcu i hościa, z ahulnym płanam abo bieź jaho.
- **Intervju** i razmovy, źniatyja na dźvie ci try kamiery.
- **Kruhłyja stały i panelnyja dyskusii** ź niekalkimi ŭdzielnikami, u kožnaha ź jakich svoj mikrafon.
- **Dystancyjnyja zapisy**, dzie kožny ŭdzielnik prychodzić asobnaj videa- i aŭdyjadarožkaj.
- **Doŭhija vypuski.** Dźvie z pałovaj hadziny analizujucca za paŭtary chviliny.

Vy vybirajecie temp, praviarajecie płan da taho, jak niešta budzie parezana, i paśla ŭsio roŭna možacie źmianić lubuju asobnuju sklejku, jak u luboj inšaj siekviencyi.

## Jak ustalavać Multitrack Switcher?

Spampujcie fajł `.ccx`, dvojčy pstryknicie pa im i adkryjcie panel ź mieniu **Window** u Premiere Pro. Patrebny Adobe Premiere Pro 27.0 (2027) abo naviejšy i prahrama Creative Cloud dla kampjutara.

1. Spampujcie `multitrack-switcher-<viersija>.ccx` z [apošniaha reliza](https://github.com/it-beard/multitrack-switcher/releases/latest).
2. Dvojčy pstryknicie pa fajle. Creative Cloud paprosić paćviardžeńnia i ŭstaluje płahin.
3. U Premiere Pro adkryjcie prajekt i vybierycie **Window > UXP Plugins > Multitrack Switcher**. Kali takoha punkta niama, pierazapuścicie Premiere.

Panel prymacoŭvajecca jak lubaja inšaja panel Premiere: pieraciahnicie jaje za ŭkładku.

Multitrack Switcher raspracoŭvajecca i praviarajecca na macOS. Jon napisany tak, kab pracavać i na Windows, ale tam jašče nie praviaraŭsia.

## Chutki start: jak zmantavać vypusk?

Sinchranizujcie kamiery i mikrafony ŭ siekviencyi, pakažycie paneli, chto dzie, naciśnicie **Analizavać**, a potym **Zmantavać**.

### 1. Padrychtujcie tajmłajn

Sinchranizujcie kamiery i mikrafony tak, jak rabili b dla ručnoha mantažu. Kožnamu ŭdzielniku patrebny mikrafon na asobnaj aŭdyjadarožcy, bo mienavita tak panel vyznačaje, chto havoryć. Častata kadraŭ moža być lubaja.

Panel umieje rezać tajmłajny dvuch vidaŭ. Vybar pamiž imi — u poli **Cut** uviersie paneli.

| Vaš tajmłajn | Što vybrać u **Cut** | Premiere Pro | Što atrymajecca |
| --- | --- | --- | --- |
| Kamiery lažać adna nad adnoj na videadarožkach siekviencyi (`V1`, `V2`, ...) jak klipy abo ŭkładzienyja siekviencyi | The camera tracks of this sequence | 27.1 abo naviejšy | Kopija siekviencyi z nazvaj `<vaša siekviencyja> - cut`, razrezanaja na kožnaj sklejcy, dzie kamiery pa-za kadram adklučany abo vydaleny |
| U siekviencyi lažyć šmatkamierny klip | A multi-camera clip | 27.0 abo naviejšy | Novaja siekviencyja z nazvaj `<vaša siekviencyja> - multicam cut`, u jakoj šmatkamierny klip mianiaje kamieru na kožnaj sklejcy |

Dla narezki darožak kamier patrebna kamanda razrezańnia (razor), jakaja źjaviłasia ŭ Premiere Pro 27.1. U starejšym Premiere panel paviedamlaje pra heta i prapanuje dla takoha tajmłajna markiery; u Premiere Pro (Beta) hetaja kamanda ŭžo jość.

Dla šmatkamiernaha klipa: u zychodnaj šmatkamiernaj siekviencyi na kožnaj videadarožcy lažyć adna kamiera, a na kožnaj aŭdyjadarožcy — adzin mikrafon. Padydzie i zvyčajnaja ŭkładzienaja siekviencyja, kali pstryknuć pa joj pravaj knopkaj i vybrać **Multi-Camera > Enable**. Klip moža pačynacca ŭ lubym miescy siekviencyi i być abrezanym, ale chutkaść u jaho musić być niaźmiennaja.

### 2. Mantaž

1. Adkryjcie siekviencyju i naciśnicie **Abnavić** u paneli.
2. U raździele **Microphones** adznačcie aŭdyjadarožki, na jakich zapisany mikrafon adnaho čałavieka. U raździele **Kamiery** pakažycie, chto ŭ kadry kožnaj kamiery: udzielnik, ahulny płan abo heta ŭvohule nie kamiera.
3. Naciśnicie **Analizavać**. Na karotki čas astatnija aŭdyjadarožki vyklučajucca (mute), pakul renderycca kožny mikrafon; potym knopki mute viartajucca ŭ raniejšy stan.
4. Padbiarycie **Style**, pakul płan nie budzie vyhladać jak treba.
5. Naciśnicie **Zmantavać** abo **Tolki markiery**.

Karysna viedać:

- **Uziać WAV…** pobač ź mikrafonam vymiaraje WAV-fajł, jaki vy adrenderyli sami, zamiest darožki. Jon musić pačynacca tam, dzie pačynajecca siekviencyja z kamierami.
- Dla šmatkamiernaha klipa novaja siekviencyja impartujecca z kopii fajła prajekta, tamu Premiere dadaje pobač i kopiju zychodnaj šmatkamiernaj siekviencyi. Kali vybrana **Vynik > Asobny fajł prajekta** abo kali impart nie ŭdaŭsia, mantaž zachoŭvajecca jak `<prajekt> - multicam cut.prproj` pobač z vašym prajektam.
- Panel razmaŭlaje pa-anhlijsku, pa-biełarusku (kirylicaj abo łacinkaj) i pa-polsku. Adkryvajecca jana pa-anhlijsku; kab pieraklučyć, vybierycie movu ŭ poli **Language · Мова · Język** unizie paneli. Vybar zapaminajecca.
- Narezka darožak kamier — režym, jakim dahetul manciravalisia sapraŭdnyja vypuski. Mantaž šmatkamiernaha klipa pakryty aŭtamatyčnymi testami na sapraŭdnych fajłach prajektaŭ, ale ŭ realnaj pracy vykarystoŭvaŭsia mienš. Kali tam niešta pojdzie nie tak, kali łaska, [stvarycie issue](https://github.com/it-beard/multitrack-switcher/issues).

## Što možna naładzić u Multitrack Switcher?

U Multitrack Switcher try presiety tempu — «Spakojny», «Uraŭnavažany» i «Žvavy», — dzieviać naład za imi i try paramietry taho, u jakim vyhladzie addajecca vynik. Pry źmienie nałady stylu płan pieramaloŭvajecca adrazu, biez paŭtornaha renderynhu huku.

<p align="center">
  <img src="docs/images/panel-settings.be-latn.png" width="430" alt="Tonkija nałady Multitrack Switcher: najkaraciejšy płan, ihnaravańnie karotkich replik, apiaredžańnie sklejki, ahulny płan pry adnačasovaj havorcy, momant i daŭžynia pierabiŭki, adčuvalnaść da maŭleńnia i adsiačeńnie čužoha hołasu ŭ mikrafonie">
</p>

Nałady zapaminajucca pamiž sieansami. **Skinuć nałady** viartaje značeńni z tablicy nižej.

| Nałada | Pa zmaŭčańni | Što robić |
| --- | --- | --- |
| Temp | Uraŭnavažany | «Spakojny», «Uraŭnavažany» abo «Žvavy». Adrazu zadaje čatyry značeńni času z tablicy pad hetaj. |
| Pierabiŭki | Surazmoŭca i ahulny płan | Što pakazvać, kali adzin čałaviek havoryć doŭha: surazmoŭcu (taho, chto słuchaje), ahulny płan, abodva pa čarzie abo ničoha. |
| Najkaraciejšy płan | 2 s | Nivodzin płan nie byvaje karaciejšy. |
| Nie zvažać na repliki, karaciejšyja za | 1 s | «Aha» abo śmiech nie vyklikajuć pieraklučeńnia. |
| Sklejka raniej za pieršaje słova na | 150 ms | Sklejka stavicca krychu raniej, čym čałaviek pačynaje havaryć, — tak, jak pastaviŭ by jaje mantažor. |
| Ahulny płan, kali havorać adnačasova daŭžej za | 1,5 s | Kali ludzi havorać adnačasova daŭžej, pakazvajecca ahulny płan. `0` vyklučaje heta. |
| Pierabiŭka, kali płan daŭžejšy za | 35 s | Kolki moža doŭžycca adzin płan da pierabiŭki. |
| Daŭžynia pierabiŭki | 3,5 s | Kolki doŭžycca pierabiŭka, pierš čym mantaž vierniecca da taho, chto havoryć. |
| Adčuvalnaść da maŭleńnia | 0 dB (aŭtamatyčna) | Pavialičcie, kali prapuskajecca cichaje maŭleńnie; źmienšycie, kali za maŭleńnie prymajecca šum. |
| Adsiačeńnie čužoha hołasu | 6 dB | Nakolki hučniejšy musić być hołas u svaim mikrafonie, čym u astatnich, kab ličycca maŭleńniem hetaha čałavieka. |
| Vynik (šmatkamierny klip) | Siekviencyja ŭ prajekcie | Abo asobny fajł prajekta. |
| Kamiery pa-za kadram (darožki kamier) | Adklučać | Abo vydalać klipy, jakich niama ŭ kadry. |
| Pracavać z kopijaj siekviencyi (darožki kamier) | Uklučana | Pakidaje vašu siekviencyju takoj, jak była. |

Što zadajuć presiety tempu:

| Temp | Najkaraciejšy płan | Nie zvažać na repliki, karaciejšyja za | Pierabiŭka, kali płan daŭžejšy za | Daŭžynia pierabiŭki |
| --- | --- | --- | --- | --- |
| Spakojny | 3,5 s | 1,8 s | 50 s | 4,5 s |
| Uraŭnavažany | 2 s | 1 s | 35 s | 3,5 s |
| Žvavy | 1,2 s | 0,6 s | 20 s | 2,5 s |

## Čym Multitrack Switcher adroźnivajecca ad AutoPod?

Multitrack Switcher biaspłatny i maje adkryty zychodny kod; [AutoPod](https://www.autopod.fm/), viadomy płatny płahin dla aŭtamatyčnaha šmatkamiernaha mantažu padkastaŭ, kaštuje $29 u miesiac. Abodva aŭtamatyčna mancirujuć šmatkamiernyja padkasty ŭnutry Premiere Pro. AutoPod taksama pracuje ŭ starejšych viersijach Premiere Pro i ŭ DaVinci Resolve, robić klipy dla sacsietak i vyrazaje paŭzy (jump cuts); Multitrack Switcher robić tolki šmatkamierny mantaž.

| | Multitrack Switcher | AutoPod |
| --- | --- | --- |
| Cana | Biaspłatna | $29 u miesiac abo $313,20 u hod; 30 dzion probnaha pieryjadu na miesiačnym płanie |
| Košt za hod | $0 | $348 na miesiačnym płanie, $313,20 na hadavym |
| Zychodny kod | Adkryty, Apache-2.0 | Zakryty |
| Licenzija | Nie patrebna: biez kluča, biez ulikovaha zapisu, na luboj kolkaści kampjutaraŭ | Licenzijny kluč, adzin kampjutar na licenziju |
| Nałady mantažu | Presiet tempu, krynica pierabivak, najkaraciejšy płan, ihnaravańnie karotkich replik, apiaredžańnie sklejki, ahulny płan pry adnačasovaj havorcy, momant i daŭžynia pierabiŭki, adčuvalnaść da maŭleńnia, adsiačeńnie čužoha hołasu ŭ mikrafonie | Na jaho sajcie nazvany mietad mantažu, častata ahulnych płanaŭ i zachavanyja presiety |
| Jak robicca mantaž | Novaja šmatkamiernaja siekviencyja; abo razrezać i adklučyć ci vydalić; abo tolki markiery | Zvyčajnaja narezka, šmatkamierny režym abo ŭklučeńnie/adklučeńnie |
| Chutkaść | Vypusk na 2 h 25 chv: 90 s na analiz, kala 1 s na mantaž ([vymierana](#nakolki-chutki-multitrack-switcher)) | Apublikavanych ličbaŭ niama |
| Kamiery | Lubaja kolkaść kamier i mikrafonaŭ; kožnaja kamiera — heta płan adnaho ŭdzielnika abo ahulny płan | Da 10 kamier i 10 mikrafonaŭ; płany na adnaho, dvuch, troch i čatyroch čałaviek i ahulnyja płany |
| Viersii Premiere Pro | 27.0 (2027) i naviejšyja | 2023 i naviejšyja |
| Inšyja redaktary | [DaVinci Resolve](https://github.com/it-beard/multitrack-switcher-davinci/blob/main/README.be-latn.md) | DaVinci Resolve |
| Inšyja instrumienty | Niama: tolki šmatkamierny mantaž i bolš ničoha | Social Clip Creator, Jump Cut Editor |
| Typ płahina | Panel UXP (**Window > UXP Plugins**) | Panel-pašyreńnie (**Window > Extensions**) |

Vybirajcie Multitrack Switcher, kali vam patrebny šmatkamierny mantaž biez padpiski, kali chočacie bačyć i naładžvać, jak prymajucca rašeńni, abo mieć mahčymaść źmianić sam instrumient. AutoPod padydzie lepš, kali ŭ vas starejšy Premiere Pro, kali vam patrebny jaho instrumienty dla klipaŭ u sacsietki i vyrazańnia paŭz, abo kali vašy kamiery zdymajuć adrazu dvuch ci troch čałaviek i dla hetaha vam patrebna asobnaja rola kamiery.

<sub>Krynicy: słupok AutoPod uziaty sa <a href="https://www.autopod.fm/pricing">staronki cen</a>, <a href="https://www.autopod.fm/">hałoŭnaj staronki</a> i <a href="https://autopod.lemonsqueezy.com/">kramy</a> AutoPod u tym vyhladzie, jaki jany mieli 21 śniežnia 2026 hoda; $348 — heta dvanaccać miesiačnych płaciažoŭ pa $29. Kali tam niešta źmianiłasia, kali łaska, stvarycie issue. Multitrack Switcher — niezaležny prajekt, nie źviazany z AutoPod.</sub>

## Nakolki chutki Multitrack Switcher?

Multitrack Switcher praanalizavaŭ dvuchkamierny vypusk padkasta praciahłaściu 2 hadziny 25 chvilin za 90 siekund i zrabiŭ mantaž prykładna za 1 siekundu.

| Krok | Čas |
| --- | --- |
| Premiere renderyć dva mikrafony | pa 43 s na kožny |
| Panel vymiaraje kožny mikrafon | pa 2 s na kožny |
| Płanavańnie 480 źmien kamiery | Imhnienna |
| **Ad naciskańnia Analizavać da hatovaha płana** | **90 s** |
| Inšy temp abo styl pierabivak | Imhnienna; huk nanova nie renderycca |
| **Zmantavać**: 960 razrezaŭ na dźviuch darožkach kamier, 481 klip pieraklučany | **Kala 1 s** |

Jak heta vymiarałasia: 21 śniežnia 2026 hoda, Multitrack Switcher 2.0.0 u Premiere Pro 27.2 (beta) na MacBook Pro z M3 Max. Vypusk sapraŭdny, nie dema: 2 h 25 chv, 25 kadraŭ/s, dźvie kamiery, dva mikrafony. Čas uziaty z žurnała samoj paneli.

Amal usio čakańnie — heta renderynh huku ŭ Premiere. Tamu panel prosić tolki nievialiki mona-fajł 16 kHc na kožny mikrafon i bolš ničoha. AutoPod nie publikuje vymiareńniaŭ, ź jakimi heta možna było b paraŭnać. Aŭtar hetaha prajekta karystaŭsia abodvuma płahinami i ličyć, što Multitrack Switcher chutčejšy; abodva možna pasprabavać biaspłatna, tak što čas možna zamierać na ŭłasnym materyjale.

## Jak Multitrack Switcher vyrašaje, jakuju kamieru pakazać?

Multitrack Switcher vymiaraje hučnaść na kožnym mikrafonie i ŭžyvaje stałyja mantažnyja praviły. Nijakaj madeli ŠI tut niama, i ničoha vypadkovaha taksama: toj samy huk i tyja samyja nałady zaŭsiody dajuć adnolkavy mantaž. Ličby nižej — značeńni pa zmaŭčańni presieta «Uraŭnavažany», i kožnuju ź ich možna źmianić.

- **Krok 10 ms.** Hučnaść vymiarajecca kožnyja 10 milisiekund, a huł nižej za 110 Hc adfiltroŭvajecca.
- **Svoj paroh dla kožnaha mikrafona.** Paroh raźličvajecca z ułasnaha ŭzroŭniu šumu i maŭleńnia kožnaha mikrafona, tamu niavažna, što adzin zapisany hučniej za druhi.
- **6 dB suprać čužoha hołasu.** Hołas ličycca maŭleńniem čałavieka tolki tam, dzie na jaho ŭłasnym mikrafonie jon prynamsi na 6 dB hučniejšy, čym na astatnich. Hołas, jaki prosta trapiŭ u susiedni mikrafon, maŭleńniem tam nie ličycca.
- **Paŭzy i repliki da 1 siekundy.** Paŭzy, karaciejšyja za 1 siekundu, nie razryvajuć vykazvańnie, a repliki, karaciejšyja za 1 siekundu, nie vyklikajuć pieraklučeńnia.
- **Najkaraciejšy płan — 2 siekundy.** Nivodzin płan nie byvaje karaciejšy za 2 siekundy; płany, jakija vyjšli b karaciejšymi, abjadnoŭvajucca.
- **1,5 siekundy adnačasovaj havorki.** Kali havoryć adzin čałaviek, pakazvajecca jaho kamiera. Kali ludzi havorać adnačasova daŭžej za 1,5 siekundy, pakazvajecca ahulny płan. Padčas cišyni zastajecca biahučy płan.
- **Płany da 35 siekund.** Płan, daŭžejšy za 35 siekund, atrymlivaje pierabiŭku na 3,5 siekundy, jakaja pačynajecca ŭ kancy frazy.
- **Na 150 ms raniej i dakładna pa kadry.** Kožnaja sklejka stavicca za 150 ms da pieršaha słova i pryviazvajecca da kadra vašaj siekviencyi.

## Častyja pytańni

### Ci jość biaspłatnaja alternatyva AutoPod?

Tak, dla šmatkamiernaha mantažu. Multitrack Switcher — biaspłatny płahin z adkrytym zychodnym kodam, jaki aŭtamatyčna manciruje šmatkamiernyja padkasty ŭnutry Adobe Premiere Pro 27.0 abo naviejšaha.

### Ci praŭda, što Multitrack Switcher biaspłatny? U čym padvoch?

Tak. Multitrack Switcher raspaŭsiudžvajecca pad licenzijaj Apache-2.0, u jaho niama płatnaj viersii, ulikovaha zapisu i licenzijnaha kluča. Padvoch — u jaho zadačach: jon robić tolki šmatkamierny mantaž, i jamu patrebny Premiere Pro 27.0 abo naviejšy.

### U čym roźnica pamiž Multitrack Switcher i AutoPod?

Multitrack Switcher biaspłatny, maje adkryty zychodny kod i robić adnu reč — aŭtamatyčny šmatkamierny mantaž, ź dzieviaćciu naładami i papiarednim prahladam mantažu. AutoPod — płatny płahin za $29 u miesiac, jaki pracuje taksama ŭ starejšych viersijach Premiere Pro i ŭ DaVinci Resolve i dadaje Social Clip Creator i Jump Cut Editor. Padrabiaznaści — u [tablicy paraŭnańnia](#čym-multitrack-switcher-adroźnivajecca-ad-autopod).

### Ci moža Multitrack Switcher zamianić AutoPod?

Multitrack Switcher zamianiaje Multi-Camera Editor z AutoPod. Adpaviednikaŭ Social Clip Creator i Jump Cut Editor u jaho niama.

### Kolki kaštuje AutoPod u paraŭnańni z Multitrack Switcher?

AutoPod kaštuje $29 u miesiac, heta $348 za hod, abo $313,20 pry apłacie za hod — pavodle jaho [staronki cen](https://www.autopod.fm/pricing) na 21 śniežnia 2026 hoda. Multitrack Switcher nie kaštuje ničoha.

### Jak aŭtamatyčna pieraklučać kamiery ŭ Premiere Pro?

Ustalujcie panel Multitrack Switcher, adkryjcie sinchranizavanuju šmatkamiernuju siekviencyju, adznačcie darožki mikrafonaŭ, naciśnicie **Analizavać**, a potym **Zmantavać**. Panel pieraklučaje mantaž na kamieru taho, chto havoryć; padrabiaznaści — u [chutkim starcie](#chutki-start-jak-zmantavać-vypusk).

### Kolki času zajmaje aŭtamatyčny mantaž dvuchhadzinnaha šmatkamiernaha padkasta?

Z Multitrack Switcher — kala paŭtary chviliny. Vypusk na 2 hadziny 25 chvilin ź dźviuma kamierami i dvuma mikrafonami byŭ praanalizavany za 90 siekund i zmantavany prykładna za 1 siekundu na MacBook Pro z M3 Max. [Jak heta vymiarałasia](#nakolki-chutki-multitrack-switcher).

### Ź jakimi viersijami Premiere Pro pracuje Multitrack Switcher?

Multitrack Switcher pracuje z Premiere Pro 27.0 (2027) i naviejšymi. Kab rezać niepasredna darožki kamier, patrebny Premiere Pro 27.1 abo naviejšy; mantaž šmatkamiernaha klipa i rasstanoŭka markieraŭ pracujuć i ŭ viersii 27.0. Dla starejšych viersij jość [raniejšaja nastolnaja prahrama](docs/legacy-desktop-app.md) (apisańnie na anhlijskaj movie), značna bolš abmiežavanaja.

### Ci pracuje Multitrack Switcher z DaVinci Resolve, Final Cut Pro abo CapCut?

Dla [DaVinci Resolve](https://github.com/it-beard/multitrack-switcher-davinci/blob/main/README.be-latn.md) jość dźvie mahčymaści. U biaspłatnaj viersii karystajciesia veb-prahramaj, a ŭ Resolve Studio — płahinam. Multitrack Switcher nie padtrymlivaje Final Cut Pro i CapCut.

### Ci pracuje Multitrack Switcher na Windows?

Multitrack Switcher napisany dla macOS i Windows, ale pakul praviaraŭsia tolki na macOS. Kali na Windows niešta nie pracuje, kali łaska, stvarycie issue.

### Kolki kamier i ŭdzielnikaŭ padtrymlivaje Multitrack Switcher?

U Multitrack Switcher niama žorstkaha abmiežavańnia. Kožnaja darožka mikrafona moža być udzielnikam, a kožnaja videadarožka — kamieraj. Niekalki kamier mohuć zdymać adnaho ŭdzielnika, a ŭdzielniku nie abaviazkova mieć ułasnuju kamieru.

### Ci moža kamiera zdymać dvuch čałaviek?

U Multitrack Switcher kamiera — heta abo płan adnaho ŭdzielnika, abo ahulny płan usich. U płana, na jakim tolki častka ŭdzielnikaŭ, asobnaj roli pakul niama; paznačcie jaho jak ahulny płan abo jak kamieru adnaho z udzielnikaŭ.

### Ci patrebny asobny mikrafon kožnamu čałavieku?

Tak. Multitrack Switcher prymaje rašeńni, paraŭnoŭvajučy mikrafony, tamu ludziej, jakija havorać u adzin mikrafon, abo adnu źviedzienuju darožku jon adroźnić nie moža. Kali mikrafony čujuć hałasy adzin adnaho, heta nie pieraškoda: dla hetaha i jość nałada Adsiačeńnie čužoha hołasu.

### Ci pracuje Multitrack Switcher z dystancyjnymi zapisami?

Tak, kali kožny ŭdzielnik — heta asobnaja videa- i aŭdyjadarožka ŭ vašaj siekviencyi. Multitrack Switcher patrabuje pa adnoj darožcy mikrafona na čałavieka.

### Ci źmianiaje Multitrack Switcher maju zychodnuju siekviencyju?

Nie. Multitrack Switcher robić mantaž u novaj siekviencyi, kali tolki vy nie zdymiecie adznaku **Pracavać z kopijaj siekviencyi** pry narezcy darožak kamier. Markiery dadajucca ŭ adkrytuju siekviencyju, i adna admiena (Undo) ich prybiraje.

### Ci zahružajecca moj huk kudyści?

Nie. Premiere Pro renderyć kožny mikrafon u časovy fajł na vašym dysku, Multitrack Switcher vymiaraje jaho i vydalaje. Adziny sietkavy zapyt — pravierka novaj viersii na GitHub.

### Ci vykarystoŭvaje Multitrack Switcher ŠI abo vobłačny servis?

Nie. Multitrack Switcher vymiaraje hučnaść kožnaha mikrafona i ŭžyvaje mantažnyja praviły — usio na vašym kampjutary. Tamu jon chutki, pracuje bieź internetu i kožny raz daje adnolkavy mantaž.

### Ci patrebna Multitrack Switcher padklučeńnie da internetu?

Nie. Biez padklučeńnia Multitrack Switcher prosta prapuskaje pravierku novaj viersii.

## Kali niešta nie pracuje

- **Paneli niama ŭ mieniu.** Pierazapuścicie Premiere i pahladzicie ŭ **Window > UXP Plugins**. Kali jaje ŭsio roŭna niama, ustalujcie `.ccx` jašče raz.
- **«Maŭleńnia nie znojdziena na …»** Praviercie, ci adznačany patrebnyja aŭdyjadarožki, abo pavialičcie **Adčuvalnaść da maŭleńnia** ŭ raździele **Tonkija nałady**.
- **Mantaž pieraklučajecca nie na taho čałavieka.** Praviercie ŭ raździele **Kamiery**, ci kožnaj kamiery pryznačany patrebny mikrafon. Kali adzin mikrafon mocna łović čužy hołas, pavialičcie **Adsiačeńnie čužoha hołasu**.
- **Zanadta šmat sklejek abo zanadta mała.** Pasprabujcie inšy **Temp** abo źmianicie **Najkaraciejšy płan** i **Nie zvažać na repliki, karaciejšyja za**.
- **Knopka «Zmantavać» nieaktyŭnaja dla darožak kamier.** Vaš Premiere starejšy za 27.1. Skarystajciesia **Tolki markiery** abo składzicie kamiery ŭ šmatkamierny klip i režcie jaho.
- **Układzienaja siekviencyja nie prymajecca jak šmatkamierny klip.** Pstryknicie pa klipie na tajmłajnie pravaj knopkaj i vybierycie **Multi-Camera > Enable**.
- **Usio astatniaje.** Naciśnicie **Kapiravać** u raździele žurnała paneli i ŭstaŭcie žurnał u [novy issue](https://github.com/it-beard/multitrack-switcher/issues).

## Jak abnavić abo vydalić Multitrack Switcher?

Multitrack Switcher abnaŭlajecca prosta sa svajoj paneli, a vydalajecca ŭ prahramie Creative Cloud dla kampjutara.

Panel šukaje novuju viersiju pry zapusku, nie čaściej čym raz na 12 hadzin, i kali vy naciskajecie **Abnaŭleńni**. Kali novaja viersija jość, źjaŭlajecca banier; **Ustalavać abnaŭleńnie** spampoŭvaje pakiet i pieradaje jaho Creative Cloud. Paśla hetaha pierazapuścicie Premiere.

Kab vydalić panel, adkryjcie prahramu Creative Cloud dla kampjutara, pierajdzicie ŭ **Plugins > Manage plugins** i vydalicie jaje tam.

## Raspracoŭščykam

Panel napisana na TypeScript i lažyć u [`extension/`](extension/). Zborka, testy i vypusk relizaŭ apisany ŭ [extension/README.md](extension/README.md) (na anhlijskaj movie). Paviedamleńni pra pamyłki i puł-rekviesty vitajucca.

Pieršaj viersii hetaha prajekta — asobnaj prahramy na .NET, jakaja pracuje z fajłami prajektaŭ, — u hałoŭnaj halinie ŭžo niama. Jana zachoŭvajecca pad [teham `v1.2`](https://github.com/it-beard/multitrack-switcher/tree/v1.2) i apisana ŭ [docs/legacy-desktop-app.md](docs/legacy-desktop-app.md) (na anhlijskaj movie).

## Dapamažycie inšym znajści prajekt

Kali Multitrack Switcher zekanomiŭ vam viečar ručnoha pieraklučeńnia kamier, [pastaŭcie repazitoryju zorku](https://github.com/it-beard/multitrack-switcher/stargazers): tak pra jaho daviedvajucca inšyja mantažory. Idei i prablemy čakajucca ŭ [issues](https://github.com/it-beard/multitrack-switcher/issues).

## Licenzija

[Apache-2.0](LICENSE).

Adobe i Premiere Pro — tavarnyja znaki Adobe Inc. AutoPod — tavarny znak jaho ŭładalnika. Hety prajekt nie źviazany ni z adnym ź ich, nie finansujecca i nie ŭchvaleny imi.
