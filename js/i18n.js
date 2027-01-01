import { S } from './settings.js';
import { APP } from './nazwa.js';
// Języki: polski jest w kodzie, tu są niemieckie i angielskie odpowiedniki. Wiersz: klucz | niemiecki | angielski | krótszy polski, jeśli inny niż klucz.
// Każdy język ma brzmieć naturalnie i krótko, nie musi być dosłowny.
const T = `
trasa|Piste|piste
najstromiej|steilste Stelle|steepest
długość|Länge|length
start|Start|start
koniec|Ziel|end
wyjazd ok.|Fahrzeit ca.|ride about
do {0}°|bis {0}°|under {0}°
ponad {0}°|über {0}°|over {0}°
Ile trasy ma jakie nachylenie|Verteilung der Neigung auf der Piste|How steep the piste is along its length
Profil trasy|Pistenprofil|Piste profile
pod górę|bergauf|uphill
Przesuń palcem po profilu.|Über das Profil wischen|Slide along the profile|Przesuń palcem po profilu
Prowadź do dolnej stacji|Zur Talstation|Go to the bottom station
Prowadź na początek trasy|Zum Start der Piste|Go to the start
Skiroute zwykle nie jest ratrakowana ani kontrolowana. Przed wjazdem sprawdź tablicę.|Skirouten sind meist nicht präpariert und nicht kontrolliert. Vorher die Tafel prüfen.|Ski routes are usually ungroomed and not patrolled. Check the board first.
Najbardziej stroma z {0} w tym rejonie|Die steilste der {0} hier|The steepest of the {0} here
Bardziej stroma niż {0}% {1} w tym rejonie|Steiler als {0} % der {1} hier|Steeper than {0}% of {1} here
Łagodniejsza niż {0}% {1} w tym rejonie|Flacher als {0} % der {1} hier|Gentler than {0}% of {1} here
zielonych|grünen Pisten|green pistes|zielonych tras
niebieskich|blauen Pisten|blue pistes|niebieskich tras
czerwonych|roten Pisten|red pistes|czerwonych tras
czarnych|schwarzen Pisten|black pistes|czarnych tras
skiroutes|Skirouten|ski routes|tras skiroute
Kierunek stoku|Ausrichtung|Slope faces
zmienny|wechselnd|varies
północ|Norden|north
północny wschód|Nordosten|north-east
wschód|Osten|east
południowy wschód|Südosten|south-east
południe|Süden|south
południowy zachód|Südwesten|south-west
zachód|Westen|west
północny zachód|Nordwesten|north-west
Słońce na trasie|Sonne heute|Sun today|Słońce dziś
dziś głównie cień|meist Schatten|mostly shade|głównie cień
Twoje przejazdy|Schon gefahren|You skied it
jeszcze nie jechana|noch nie|not yet|jeszcze nie
Warianty i odnogi|Varianten|Variants
Dojazd wyciągiem|Lift zum Start|Lift to the start
Wyciąg na dole|Lift am Ende|Lift at the bottom
Zjazdy z górnej stacji|Pisten ab Bergstation|Pistes from the top
gondola|Gondelbahn|gondola
kolej linowa|Seilbahn|cable car
krzesełko|Sessellift|chairlift
krzesełka i gondole|Kombibahn|chairs and gondolas
orczyk|Schlepplift|drag lift
talerzyk|Tellerlift|platter lift
wyciąg z liną|Seillift|rope tow
taśma|Förderband|magic carpet
Tu jeszcze nie byłeś|Neu für dich|New for you|Nowa dla Ciebie
Trasa na dziś|Piste des Tages|Piste of the day
Inna|Andere|Another
Jutro na {0}|Morgen auf {0}|Tomorrow at {0}
Kolekcja tras|Gefahrene Pisten|Pistes skied
z {0}|von {0}|of {0}
{0}% tras w tym rejonie|{0} % der Pisten hier|{0}% of pistes here|{0}% tras rejonu
Pierwsza czeka na Ciebie|Die erste wartet|The first one awaits
Rekord prędkości|Temporekord|Top speed record
Ten tydzień|Diese Woche|This week
poprzedni: {0}|letzte Woche: {0}|last week: {0}
Rekordy jednego dnia|Tagesrekorde|Best days
Najdłuższy dystans|Längste Strecke|Longest distance
Najwięcej zjazdów|Meiste Abfahrten|Most runs
Podpowiedzi|Vorschläge|Suggestions
masz już {0}|bisher {0}|so far {0}
Cel dodany.|Ziel gespeichert|Goal added|Cel dodany
poza trasą|abseits der Piste|off piste
Kolory prędkości w {0}|Farben der Geschwindigkeit in {0}|Speed colours in {0}
Zjazd pierwszy. Dobra robota.|Erste Abfahrt. Gut gemacht.|First run. Nice work.
Zjazd {0}. Maksymalnie {1} kilometrów na godzinę. {2} metrów w dół.|Abfahrt {0}. Maximal {1} Kilometer pro Stunde. {2} Höhenmeter.|Run {0}. Top speed {1} kilometres per hour. {2} metres down.
Zjazd {0}. Maksymalnie {1} mil na godzinę. {2} stóp w dół.|Abfahrt {0}. Maximal {1} Meilen pro Stunde. {2} Fuß abwärts.|Run {0}. Top speed {1} miles per hour. {2} feet down.
Zachód {0}, za {1}|Sonnenuntergang {0}, in {1}|Sunset {0}, in {1}
Wschód {0}|Sonnenaufgang {0}|Sunrise {0}
wiatr {0}|Wind {0}|wind {0}
świeży śnieg {0} cm|Neuschnee {0} cm|fresh snow {0} cm
bezchmurnie|klar|clear
lekkie chmury|leicht bewölkt|partly cloudy
pochmurno|bedeckt|overcast
mgła|Nebel|fog
deszcz|Regen|rain
śnieg|Schnee|snow
przelotny deszcz|Schauer|showers
burza|Gewitter|thunderstorm
Cel dnia|Tagesziel|Daily goal
{0} z {1}|{0} von {1}|{0} of {1}
Zacznij nagrywać|Start|Start recording|Start
Wczytaj GPX|GPX laden|Import GPX|Import GPX
Przykładowy dzień|Demo|Demo|Demo
Dane zostają w tym telefonie.|Daten bleiben auf dem Handy|Data stays on your phone|Dane zostają w telefonie
Pauza|Pause|Pause
Szukam GPS…|GPS …|Finding GPS…
w dół|bergab|down
dystans|Strecke|distance
maks.|max.|max
w ruchu|in Fahrt|moving
rekord|Rekord|record
Możesz zablokować telefon i schować go do kieszeni. Nagrywanie trwa dalej.|Handy sperren ist okay, die Aufnahme läuft weiter.|You can lock your phone. Recording continues.|Możesz zablokować telefon, nagrywanie trwa.
Schowaj do kieszeni|Taschenmodus|Pocket mode|Tryb kieszeni
Wznów|Fortsetzen|Resume
Zakończ dzień|Beenden|Finish|Zakończ
Nie zamykaj aplikacji przesunięciem w górę, bo to kończy pomiar.|App nicht wegwischen, sonst endet die Aufnahme.|Don't swipe the app away, it stops recording.|Nie zamykaj aplikacji, bo nagrywanie się skończy.
Nie blokuj telefonu bocznym przyciskiem, bo iPhone zatrzyma wtedy GPS.|Bildschirm nicht sperren, sonst stoppt das GPS.|Don't lock the screen, or GPS stops.|Nie blokuj ekranu, bo GPS się zatrzyma.
Lokalizacja wyłączona|Ortung aus|Location off|Brak lokalizacji
Brak zgody na lokalizację. Włącz ją w Ustawieniach telefonu dla tej aplikacji lub Safari i spróbuj ponownie.|Erlaube den Standort in den Handy-Einstellungen für diese App oder Safari.|Allow location for this app or Safari in your phone settings.|Włącz lokalizację dla tej aplikacji lub Safari w ustawieniach telefonu.
Telefon nie może teraz ustalić pozycji.|Kein GPS-Signal|No GPS signal|Brak sygnału GPS
GPS nie odpowiada. Wyjdź na otwartą przestrzeń.|Kein GPS. Geh ins Freie.|No GPS. Move into the open.|Brak GPS. Wyjdź na otwartą przestrzeń.
Wyciąg|Lift|Lift
wyciąg|Lift|lift
Jesteś w rejonie {0}|Du bist in {0}|You're in {0}|Jesteś w {0}
Pobrać mapę tras i wyciągów (ok. {0} MB)? Nagrywanie trwa cały czas.|Karte laden (ca. {0} MB)? Die Aufnahme läuft weiter.|Get the map (about {0} MB)? Recording continues.|Pobrać mapę (ok. {0} MB)? Nagrywanie trwa.
Pobierz mapę|Karte laden|Download map
Nie teraz|Später|Not now|Później
Zwolnij: {0}|Langsamer: {0}|Slow down: {0}
Nagrywam|Aufnahme läuft|Recording
Zakończyć dzień?|Beenden?|Finish?|Zakończyć?
Nagranie zapisze się w historii.|Der Tag landet im Verlauf.|It will be saved to History.|Dzień trafi do historii.
Zakończ i pokaż dzień|Beenden|Finish|Zakończ
Nagrywaj dalej|Weiter|Keep going|Jadę dalej
Jeszcze bez śladu|Noch kein Tag|No days yet|Brak dni
Nagraj dzień, wczytaj plik GPX (na przykład z zegarka) albo obejrzyj przykład.|Nimm einen Tag auf, lade ein GPX oder sieh dir die Demo an.|Record a day, import a GPX or try the demo.|Nagraj dzień, wczytaj GPX albo zobacz demo.
Symulacja na prawdziwych trasach|Simulation|Simulation|Symulacja
Odtwórz cały dzień|Ganzen Tag abspielen|Replay the whole day
Zrób kartę dnia|Tageskarte erstellen|Make a day card
Przerwy w sygnale GPS: {0}. W tym czasie prędkość nie była mierzona.|GPS-Lücken: {0}. Dort fehlt das Tempo.|GPS gaps: {0}. No speed was measured then.|Przerwy w GPS: {0}. Wtedy nie mierzyłem prędkości.
W tym śladzie nie ma zjazdów.|Keine Abfahrten|No runs here|Brak zjazdów
Odtwórz zjazd {0}|Abfahrt {0} abspielen|Replay run {0}
Zjazd|Abfahrt|Run
zjazd|Abfahrt|run
postój|Pause|stop
średnio|Schnitt|average
Zapisz GPX|GPX speichern|Save GPX
Usuń dzień|Tag löschen|Delete day
Cały dzień|Ganzer Tag|Whole day
postoje są pomijane|ohne Pausen|stops skipped|bez postojów
Zjazd {0} z {1}|Abfahrt {0} von {1}|Run {0} of {1}
Dzień na nartach|Skitag|Ski day
Motyw kartki|Kartenmotiv|Card theme
Zmień zdjęcie|Foto ändern|Change photo
Dodaj zdjęcie|Foto hinzufügen|Add photo
Zachód słońca|Abendrot|Sunset|Zachód
Świeży puch|Powder|Powder|Puch
Neon|Neon|Neon
Retro|Retro|Retro
Wynik|Rekord|Score
Zdjęcie|Foto|Photo
Więcej kolorów|Mehr Farben|More colours
Każda zakładka i każdy wynik ma swój kolor.|Jeder Tab und jeder Wert hat seine eigene Farbe.|Every tab and every stat gets its own colour.
Teraz|Jetzt|Now
Statystyki|Statistik|Stats
Ostatni zjazd|Letzte Abfahrt|Last run
Trwa zjazd|Läuft gerade|In progress
Odcinek|Abschnitt|Leg
Czas na stoku: {0}|Auf der Piste: {0}|On the slopes: {0}
jazda|Fahrt|riding
postoje|Pausen|breaks
Zachód {0}|Sonnenuntergang {0}|Sunset {0}
Do zachodu|Bis Sonnenuntergang|Until sunset
Pogoda na {0}|Wetter auf {0}|Weather at {0}
Jesteś na|Du bist auf|You are at
Zjechane jak z góry|Schon abgefahren|Down so far
W górę jak na|Schon aufgestiegen|Up so far
Ekipa na stoku|Crew auf der Piste|Crew on the slopes
Jeździsz z kimś?|Fährst du mit jemandem?|Riding with someone?
Zaproś znajomego i zobacz go na mapie.|Lade Freunde ein und sieh sie auf der Karte.|Invite a friend and see them on the map.
Tu pojawią się Twoje zjazdy|Hier erscheinen deine Abfahrten|Your runs will show up here
Pierwszy zobaczysz po chwili jazdy w dół.|Die erste siehst du kurz nach dem Losfahren.|The first one appears shortly after you set off.
Najszybszy dziś|Heute am schnellsten|Fastest today
Najdłuższy dziś|Heute am längsten|Longest today
Najwięcej w dół|Meiste Höhenmeter|Most vertical
Najwięcej w górę|Meister Anstieg|Most climb
Odtwórz|Abspielen|Replay
Na mapie|Auf der Karte|On the map
Wybierz zjazd|Abfahrt wählen|Choose a run
Wyjazd {0}×|Lift {0}×|Lift {0}×
tempo|Tempo|speed
Dotyczy zjazdów. Wyjazdy wyciągiem lecą zawsze 100×.|Gilt für Abfahrten. Liftfahrten laufen immer 100×.|For runs. Lift rides always play at 100×.
Zapis w telefonie chwilowo nie działa. Próbuję dalej, trasa nie zginie.|Speichern klappt gerade nicht. Ich versuche es weiter, nichts geht verloren.|Saving is not working right now. Trying again, your track is safe.
Nie udało się jeszcze zapisać dnia. Próbuję dalej, nie zamykaj aplikacji.|Tag noch nicht gespeichert. Ich versuche es weiter, App bitte offen lassen.|Day not saved yet. Still trying, please keep the app open.
Dzień zapisany.|Tag gespeichert.|Day saved.
Karta dnia ze śladem i statystykami|Tageskarte mit Spur und Statistik|Day card with track and statistics
Udostępnij|Teilen|Share
Zamknij|Schließen|Close
Usunąć ten dzień?|Diesen Tag löschen?|Delete this day?
Trafi do kosza w Historii. Przez {0} dni możesz go przywrócić.|Er kommt in den Papierkorb im Verlauf. {0} Tage lang kannst du ihn wiederherstellen.|It goes to the trash in History. You can restore it for {0} days.
Dzień jest w koszu.|Der Tag ist im Papierkorb.|The day is in the trash.
Usunąć na zawsze?|Endgültig löschen?|Delete forever?
Dzień wrócił do Historii.|Der Tag ist wieder im Verlauf.|The day is back in History.
Dni w koszu: {0}.|Tage im Papierkorb: {0}.|Days in the trash: {0}.
Kosz|Papierkorb|Trash
Zniknie za {0}|Noch {0}|{0} left
Przywróć|Wiederherstellen|Restore
Usuń na zawsze|Endgültig löschen|Delete forever|Na zawsze
Opróżnij kosz|Papierkorb leeren|Empty trash
Tego nie da się cofnąć.|Das lässt sich nicht rückgängig machen.|This cannot be undone.
Zostaw|Behalten|Keep
Usuń|Löschen|Delete
To rejon {0}|Das ist {0}|This is {0}
Pobierz jego mapę (ok. {0} MB), a rozpoznam trasy i wyciągi z tego śladu.|Lade die Karte (ca. {0} MB), um Pisten und Lifte zu erkennen.|Get the map (about {0} MB) to see pistes and lifts.|Pobierz mapę (ok. {0} MB), żeby zobaczyć trasy i wyciągi.
Historia|Verlauf|History
Tu pojawią się zapisane dni, zdobyte góry i kolekcja przejechanych tras.|Hier erscheinen deine Tage, bezwungene Berge und gefahrene Pisten.|Your saved days, conquered mountains and collected pistes will appear here.
Zobacz przykładowy dzień|Demo ansehen|View demo|Zobacz demo
Następna góra: {0}|Nächster Berg: {0}|Next mountain: {0}
Wszystkie góry zdobyte|Alles geschafft|All conquered|Wszystkie zdobyte
Kilimandżaro|Kilimandscharo|Kilimanjaro
Trzy Everesty|Dreimal Everest|Three Everests
Dziesięć Everestów|Zehnmal Everest|Ten Everests
Kolekcja tras: {0}|Pisten: {0}|Pistes: {0}|Trasy: {0}
Przejechane trasy|Gefahren|Skied|Przejechane
Zdobyte trasy świecą na mapie na żółto.|Auf der Karte gelb|Shown in yellow on the map|Na mapie świecą na żółto
Przejedź trasę z numerem lub nazwą, a pojawi się tutaj.|Gefahrene Pisten erscheinen hier.|Pistes you ski appear here.|Tu pojawią się przejechane trasy.
Dni|Tage|Days
Ustawienia|Einstellungen|Settings
Znajomi|Freunde|Friends
Gdy nagrywasz, znajomi widzą Twoją pozycję.|Freunde sehen dich beim Aufnehmen|Friends see you while recording|Znajomi widzą Cię podczas nagrywania
Znajomi widzą Twoją pozycję.|Freunde sehen dich|Friends can see you|Znajomi Cię widzą
Znikną wszystkie dni, pobrane rejony i znajomi. Tego nie da się cofnąć.|Alle Tage, geladenen Gebiete und Freunde werden gelöscht. Das lässt sich nicht rückgängig machen.|All days, downloaded areas and friends will be deleted. This cannot be undone.
Nie udało się skopiować linku.|Der Link konnte nicht kopiert werden.|Could not copy the link.
Link skopiowany.|Link kopiert.|Link copied.
Twój link|Dein Link|Your link
teraz|jetzt|now
{0} min temu|vor {0} Min.|{0} min ago
{0} h temu|vor {0} Std.|{0} h ago
Teraz nie udostępnia pozycji|Offline|Not sharing|Nie udostępnia
{0} od Ciebie|{0} von dir|{0} from you
Nowy znajomy: {0}|Neu bei deinen Freunden: {0}|New friend: {0}
Dziś|Heute|Today
Dziś: {0}|Heute: {0}|Today: {0}
Sezon|Saison|Season
Ranking|Rangliste|Leaderboard
Ty|Du|You
zjazdy|Abfahrten|runs
Pokaż na mapie|Auf der Karte zeigen|Show on map
Brak statystyk. Pojawią się, gdy ta osoba zacznie jeździć i je udostępni.|Noch keine Statistik|No stats yet|Brak statystyk
Dziś nikt jeszcze nie jeździł.|Heute noch niemand|Nobody yet today|Dziś jeszcze nikt
Brak dni w tym sezonie.|Keine Tage in dieser Saison.|No days this season.
Pokazuj też moje statystyki|Statistik teilen|Share my stats|Pokazuj statystyki
Dzień i sezon. Zostają widoczne po zakończeniu jazdy, pozycja znika.|Tag und Saison. Sie bleiben nach dem Fahren sichtbar, die Position verschwindet.|Day and season. They stay visible after you finish, your position disappears.
Twoje imię|Dein Name|Your name
Tak zobaczą Cię znajomi.|Für deine Freunde|What friends see|Widoczne dla znajomych
Pokazuj mnie znajomym|Mich Freunden zeigen|Show me to friends
Tylko podczas nagrywania. Widzi to każdy, kto ma Twój link.|Nur während der Aufnahme. Jeder mit deinem Link sieht deine Position.|Only while recording. Anyone with your link can see your position.
Start. Goń ducha.|Start. Jag den Geist.|Go. Chase the ghost.
Start. Ścigasz się z: {0}.|Start. Du fährst gegen {0}.|Go. You are racing {0}.
Łeb w łeb.|Kopf an Kopf.|Neck and neck.
Przewaga: {0}.|Vorsprung: {0}.|Ahead by {0}.
Strata: {0}.|Rückstand: {0}.|Behind by {0}.
Wyprzedzasz ducha.|Du überholst den Geist.|You are passing the ghost.
Duch Cię wyprzedził.|Der Geist hat dich überholt.|The ghost has passed you.
Meta. Wygrywasz. Przewaga: {0}.|Ziel. Du gewinnst. Vorsprung: {0}.|Finish. You win by {0}.
Meta. Strata: {0}.|Ziel. Rückstand: {0}.|Finish. Behind by {0}.
Meta. Remis.|Ziel. Unentschieden.|Finish. It is a tie.
Koniec wyścigu, to inna trasa.|Rennen beendet, das ist eine andere Strecke.|Race over, this is a different route.
Meta! Wygrywasz: {0}|Ziel! Gewonnen: {0}|Finish! You win: {0}
Meta! Strata: {0}|Ziel! Rückstand: {0}|Finish! Behind: {0}
Duch: {0}|Geist: {0}|Ghost: {0}
przed duchem|vor dem Geist|ahead of the ghost
za duchem|hinter dem Geist|behind the ghost
Ostatnio: {0}|Zuletzt: {0}|Last: {0}
najlepiej: {0}|bestes: {0}|best: {0}
Wyścig ruszy sam na starcie trasy.|Das Rennen startet am Pistenanfang von selbst.|The race starts by itself at the top.
Usuń ducha|Geist entfernen|Remove the ghost
Rzuć wyzwanie znajomemu|Freund herausfordern|Challenge a friend
Rzuć wyzwanie|Herausfordern|Challenge
Ścigaj się|Rennen fahren|Race this
Duch gotowy|Geist ist bereit|Ghost is ready
Włącz nagrywanie i rusz z tego samego miejsca. Wyścig zacznie się sam, a telefon powie, ile masz przewagi.|Starte die Aufnahme und fahr an derselben Stelle los. Das Rennen beginnt von selbst, und das Handy sagt dir deinen Vorsprung.|Start recording and set off from the same spot. The race begins by itself and your phone tells you how far ahead you are.
Ścigaj się tylko na pustej trasie i tak, żeby zawsze móc się zatrzymać.|Fahr nur auf freier Piste um die Wette und so, dass du immer anhalten kannst.|Race only on an empty piste, and always be able to stop.
Pobijesz mój czas? {0}: {1}. Ścigaj się z moim duchem w aplikacji {app}:|Schlägst du meine Zeit? {0}: {1}. Fahr gegen meinen Geist in der App {app}:|Can you beat my time? {0}: {1}. Race my ghost in the {app} app:
W linku jest ślad tego jednego zjazdu i Twoje imię.|Der Link enthält die Spur dieser einen Abfahrt und deinen Namen.|The link holds the track of this one run and your name.
Ten zjazd jest za krótki na wyścig.|Diese Abfahrt ist zu kurz für ein Rennen.|This run is too short for a race.
{0} rzuca Ci wyzwanie|{0} fordert dich heraus|{0} challenges you
Ktoś rzuca Ci wyzwanie|Du wirst herausgefordert|You have been challenged
Pojedź tę samą trasę z włączonym nagrywaniem. Duch pojedzie razem z Tobą.|Fahr dieselbe Strecke mit laufender Aufnahme. Der Geist fährt mit.|Ski the same route while recording. The ghost rides along with you.
Przyjmuję|Annehmen|Accept
Duch czeka na starcie.|Der Geist wartet am Start.|The ghost is waiting at the start.
Głos wyścigu|Rennansagen|Race voice
Mówi, ile sekund zyskujesz albo tracisz do ducha.|Sagt, wie viele Sekunden du vor oder hinter dem Geist bist.|Tells you how many seconds you gain or lose on the ghost.
Zaproś znajomego|Einladen|Invite|Zaproś
Skanuj kod znajomego|Code scannen|Scan a friend's code|Skanuj kod
Kod QR z zaproszeniem|QR-Code mit Einladung|QR code with the invite
Znajomy skanuje kod aparatem telefonu.|Dein Freund scannt den Code mit der Handykamera.|Your friend scans the code with their phone camera.
Wyślij wiadomość|Nachricht senden|Send a message
Inna aplikacja|Andere App|Another app
Dodaj mnie do znajomych w aplikacji {app}:|Füge mich in der App {app} als Freund hinzu:|Add me as a friend in the {app} app:
Skieruj aparat na kod znajomego.|Richte die Kamera auf den Code.|Point the camera at your friend's code.
Brak dostępu do aparatu|Kein Zugriff auf die Kamera|No camera access
Włącz aparat dla aplikacji w ustawieniach iPhone’a albo zeskanuj kod zwykłym aparatem.|Erlaube der App die Kamera in den iPhone-Einstellungen oder scanne den Code mit der normalen Kamera.|Allow camera access in iPhone Settings, or scan the code with the regular Camera app.
To nie jest kod znajomego.|Das ist kein Freundescode.|This is not a friend code.
Otwórz w aplikacji {app}|In der App {app} öffnen|Open in the {app} app
Wielkość liter|Schriftgröße|Text size
Zwykłe|Normal|Normal
Większe|Größer|Larger
Największe|Am größten|Largest
Wklej link od znajomego|Link einfügen|Paste a link|Wklej link
Dodaj|Hinzufügen|Add
Pozycje są szyfrowane w telefonie, więc serwer nie wie, gdzie jesteście. Bez zasięgu zobaczysz ostatnie znane miejsce.|Positionen werden auf dem Handy verschlüsselt, der Server weiß also nicht, wo ihr seid. Ohne Empfang siehst du den letzten bekannten Ort.|Positions are encrypted on the phone, so the server does not know where you are. Without signal you see the last known place.
Brak internetu, pozycje mogą być nieaktualne.|Offline, Positionen evtl. alt|Offline, positions may be old|Offline, pozycje mogą być stare
Nie masz jeszcze znajomych. Wyślij im swój link.|Noch niemand hier. Schick deinen Link.|No friends yet. Send your link.|Pusto. Wyślij komuś swój link.
Najpierw wpisz swoje imię.|Erst Namen eingeben|Enter your name first|Najpierw wpisz imię
To nie jest link od znajomego.|Das ist kein Einladungslink.|This is not a friend link.
Ta osoba przestanie widzieć Twoją pozycję, a Twój stary link przestanie działać.|Diese Person sieht deine Position nicht mehr, und dein alter Link gilt nicht mehr.|This person will no longer see your position, and your old link will stop working.
To Twój własny link.|Das ist dein eigener Link.|That is your own link.
Ta osoba już jest na liście.|Diese Person ist schon auf der Liste.|This person is already on your list.
Dodano: {0}|Hinzugefügt: {0}|Added: {0}
{0} zaprasza Cię do znajomych|{0} lädt dich ein|{0} invites you to be friends
Zobaczycie się na mapie, gdy będziecie nagrywać i włączycie „Pokazuj mnie znajomym”.|Ihr seht euch auf der Karte, wenn ihr aufnehmt und „Mich Freunden zeigen“ einschaltet.|You will see each other on the map when you record with Show me to friends turned on.
Dodaj znajomego|Freund hinzufügen|Add friend
Kopiuj link|Link kopieren|Copy link
Masz aplikację na ekranie początkowym? Skopiuj link i wklej go tam w Znajomych.|Hast du die App auf dem Startbildschirm? Kopiere den Link und füge ihn dort unter Freunde ein.|Is the app on your home screen? Copy the link and paste it there under Friends.
Dane|Daten|Data
Chwila…|Moment …|One moment…
Zdjęcia z dnia|Fotos vom Tag|Photos of the day
Po jeździe dodaje zdjęcia zrobione przy Twoim śladzie. Zostają w telefonie.|Fügt Fotos entlang deiner Spur hinzu. Bleiben auf dem Handy.|Adds photos taken along your track. They stay on your phone.|Dodaje zdjęcia zrobione przy śladzie. Zostają w telefonie.
Dodaj zdjęcia z dnia|Fotos hinzufügen|Add photos|Dodaj zdjęcia
Zdjęcie, {0}|Foto, {0}|Photo, {0}
Brak dostępu do zdjęć|Kein Zugriff auf Fotos|No photo access
Włącz go w Ustawieniach iPhone’a: Aplikacje, {app}, Zdjęcia.|Erlaube ihn in den iPhone-Einstellungen unter Apps, {app}, Fotos.|Turn it on in iPhone Settings: Apps, {app}, Photos.
Dodane zdjęcia: {0}|Neue Fotos: {0}|Photos added: {0}
Brak zdjęć przy tym śladzie.|Keine Fotos an dieser Spur|No photos along this track|Brak zdjęć przy tym śladzie
Sprawdzam zdjęcia…|Fotos werden geprüft …|Checking photos…
Dodane: {0}. Pominięte: {1}, nie z tego dnia lub miejsca.|Neu: {0}. Übersprungen: {1}, anderer Tag oder Ort.|Added: {0}. Skipped: {1}, other day or place.
Usunięte z aplikacji. W galerii zostaje.|Aus der App entfernt, bleibt in Fotos|Removed here, still in Photos
Wstecz|Zurück|Back
Prędkość, trasy i znajomi na jednej mapie.|Tempo, Pisten und Freunde auf einer Karte.|Speed, pistes and friends on one map.
Mam już konto|Ich habe ein Konto|I have an account
Hasło, min. 6 znaków|Passwort, mind. 6 Zeichen|Password, 6+ characters
Pokaż hasło|Passwort zeigen|Show password
Brak internetu. Zalogujesz się następnym razem.|Kein Internet. Melde dich beim nächsten Mal an.|No internet. You can log in next time.
Dalej offline|Offline weiter|Continue offline
Dni ze śladem, cele i ustawienia zapisują się na koncie. Technicznie może je odczytać też właściciel bazy aplikacji.|Tage mit Spur, Ziele und Einstellungen werden im Konto gespeichert. Technisch kann sie auch der Betreiber der App-Datenbank lesen.|Your days with tracks, goals and settings are saved to your account. Technically the owner of the app's database can read them too.
Kopia dni na koncie|Tage im Konto sichern|Back up days
Wyłączona: dni zostają tylko w telefonie.|Aus: Tage bleiben nur auf dem Handy|Off: days stay only on this phone
Ekipa|Crew|Crew
Mój profil|Mein Profil|My profile
Brak dni w tym okresie.|Keine Tage|No days here|Brak dni
Twoja zima|Dein Winter|Your winter
Twój rok|Dein Jahr|Your year
Kraje: {0}|Länder: {0}|Countries: {0}
Najczęściej: {0}|Meistens: {0}|Mostly on {0}
Przejechane|Gefahren|You covered
To jak {0}|Das ist {0}|That's {0}
{0}× {1}|{0}× {1}|{0}× {1}
W dół|Bergab|Vertical
Top speed|Top-Speed|Top speed
Najlepszy dzień|Dein bester Tag|Your best day
Ulubiona trasa|Lieblingspiste|Favourite piste
W {0} dniach|An {0} Tagen|On {0} days
Nowe ośrodki|Neue Skigebiete|New ski areas
Razem z ekipą|Mit der Crew|With your crew
Najwięcej: {0}, {1}|Am meisten: {0}, {1}|Most with {0}, {1}
Największy rywal|Größter Rivale|Biggest rival
Ta runda dla Ciebie.|Die Runde geht an dich.|This round is yours.
Czas na rewanż.|Zeit für eine Revanche.|Time for a rematch.
Remis. Będzie dogrywka.|Unentschieden. Fortsetzung folgt.|A tie. To be continued.
Twój typ|Dein Typ|Your type
Odkrywca|Entdecker|Explorer
Nowy ośrodek? Już tam jesteś.|Neues Skigebiet? Du bist schon da.|New resort? You're already there.
Rakieta|Rakete|Rocket
Najpierw prędkość, potem widoki.|Erst Tempo, dann Aussicht.|Speed first, views later.
Maratończyk|Dauerläufer|Marathoner
Zjeżdżasz, aż zamkną wyciągi.|Du fährst, bis die Lifte schließen.|Last lift? You're on it.
Ranny ptaszek|Frühaufsteher|Early bird
Pierwszy sztruks jest Twój.|Die erste Spur gehört dir.|First tracks are yours.
Dusza ekipy|Teamplayer|Team player
Razem jeździ się lepiej.|Zusammen fährt es sich besser.|Better together.
Zimowy maniak|Winterfan|Winter addict
Lato to tylko przerwa.|Der Sommer ist nur Pause.|Summer is just a break.
Mistrz luzu|Genießer|Easy rider
Dobry zjazd i dobra herbata.|Gute Abfahrt, guter Tee.|Good runs, good tea.
Jeszcze raz|Nochmal|Again
Prowadź do miejsca|Navigation|Directions
Dokąd prowadzić?|Wohin?|Where to?|Dokąd?
Dotknij miejsca na mapie albo wpisz nazwę.|Karte antippen oder Namen eingeben|Tap the map or type a name|Dotknij mapy albo wpisz nazwę
Trasa, numer lub wyciąg|Piste oder Lift|Piste or lift|Trasa lub wyciąg
Ruszaj|Los|Go|Jedź
Zmień cel|Anderes Ziel|Change
Sport|Sport|Sport
Narty|Ski|Skiing
Snowboard|Snowboard|Snowboarding
Freeride|Freeride|Freeride
Telemark|Telemark|Telemark
Sanki|Rodeln|Sledging
Monoski|Monoski|Monoski
Biegówki|Langlauf|Cross-country
Skitury|Skitour|Ski touring
Rakiety śnieżne|Schneeschuhe|Snowshoeing
Zimowa wędrówka|Winterwandern|Winter hike
Łyżwy|Eislaufen|Ice skating
Bieg po śniegu|Schneelauf|Snow running
Rower na śniegu|Fatbike|Fat biking
Snowkite|Snowkite|Snowkiting
Psi zaprzęg|Hundeschlitten|Dog sledding
Skijöring|Skijöring|Skijoring
Skuter śnieżny|Schneemobil|Snowmobile
O ośrodku i mapka|Skigebiet|Resort|Ośrodek
Słońce i cień|Sonne|Sun|Słońce
w górę|bergauf|up
Zjazdy, wyciągi i odznaki liczą sporty zjazdowe. Pozostałe mierzą dystans, tempo i metry w górę.|Abzeichen gibt es nur im Abfahrtssport.|Badges count for downhill sports only.|Odznaki dają tylko sporty zjazdowe.
Odcinek {0}|Abschnitt {0}|Leg {0}
Odcinek {0} z {1}|Abschnitt {0} von {1}|Leg {0} of {1}
Zjazdowe|Abfahrt|Downhill
Mapa świata|Weltkarte|World map
Zmień|Wechseln|Change
trasy|Pisten|pistes
najwyżej|höchster|highest
najniżej|tiefster|lowest
Trasy według koloru|Pisten nach Farbe|Pistes by colour
Mapka ośrodka|Pistenplan|Trail map
Twoje zdjęcie mapki|Dein Foto des Plans|Your photo of the map
Do otwarcia mapki potrzebny jest internet.|Dafür brauchst du Internet.|You need internet for this.|Do mapki potrzebny jest internet.
Otwórz mapkę|Plan öffnen|Open trail map
Szukaj mapki w sieci|Plan suchen|Search online|Szukaj mapki
Strona ośrodka|Website|Website|Strona www
Zmień zdjęcie mapki|Foto ändern|Change photo|Zmień zdjęcie
Dodaj własne zdjęcie mapki|Eigenes Foto|Add a photo|Dodaj zdjęcie
Mapki otwierają się w archiwum Skimap.org. Zdjęcie mapki z telefonu działa też bez internetu.|Plan von Skimap.org. Dein Foto geht auch offline.|Map from Skimap.org. Your photo works offline.|Mapka ze Skimap.org. Zdjęcie działa też offline.
Zdjęcie mapki z telefonu działa też bez internetu.|Dein Foto geht auch offline.|Your photo works offline.|Zdjęcie działa też offline.
Profil góry|Bergprofil|Mountain profile
Słońce i cień na mapie|Sonne auf der Karte|Sun on the map|Słońce na mapie
Stromizna liczona z modelu terenu wzdłuż tras, na odcinkach ok. 60 m. Krótkie ścianki mogą być bardziej strome.|Neigung über ca. 60 m. Kurze Stücke können steiler sein.|Steepness over about 60 m. Short pitches can be steeper.|Stromizna na odcinkach ok. 60 m. Krótkie ścianki bywają bardziej strome.
dziś|heute|today
Godzina|Uhrzeit|Time
Najwięcej słońca|Am meisten Sonne|Most sun
Cień gór policzony z terenu. Nie uwzględnia chmur ani drzew.|Ohne Wolken und Bäume|Clouds and trees not included|Bez chmur i drzew
{0}% tras w słońcu|{0} % der Pisten in der Sonne|{0}% of pistes in the sun
O tej porze trasy są głównie w cieniu.|Fast alles im Schatten|Mostly in shade|Prawie wszystko w cieniu
ośrodki|Skigebiete|ski areas
kraje|Länder|countries
na świecie|weltweit|worldwide
Otwórz mapę świata|Weltkarte|World map|Mapa świata
od|seit|since
Ośrodek zaznaczy się po pierwszym zjeździe.|Erscheint nach der ersten Abfahrt|Appears after your first run|Pojawi się po pierwszym zjeździe
Mapka zapisana w telefonie.|Plan auf dem Handy gespeichert.|Map saved on this phone.
Dziś słońce tu nie wschodzi.|Heute geht hier die Sonne nicht auf.|The sun does not rise here today.
Metry w górę|Aufstieg|Climb
Świat|Welt|World
Czas ruchu|Zeit in Bewegung|Moving time
średnia: {0}|Schnitt: {0}|average: {0}
średnia: Europa|Schnitt: Europa|average: Europe
średnia: świat|Schnitt: Welt|average: world
Rozkład stromizny tras|Verteilung der Neigung|Spread of piste steepness
bardziej strome|steiler|steeper
łagodniejsze|flacher|gentler
typowe|typisch|typical
Niebieskie i zielone|Blau und grün|Blue and green
Czerwone|Rot|Red
Czarne|Schwarz|Black
Stromizna według koloru|Neigung nach Farbe|Steepness by colour
bardziej strome niż w {0}% ośrodków w Europie|steiler als in {0} % der Gebiete in Europa|steeper than at {0}% of ski areas in Europe
bardziej strome niż w {0}% ośrodków na świecie|steiler als in {0} % der Gebiete weltweit|steeper than at {0}% of ski areas worldwide
Mała kropka to jeden ośrodek w Europie, duża to ten.|Ein kleiner Punkt ist ein Skigebiet in Europa, der große ist dieses.|Each small dot is a ski area in Europe, the big one is this one.
Mała kropka to jeden ośrodek na świecie, duża to ten.|Ein kleiner Punkt ist ein Skigebiet weltweit, der große ist dieses.|Each small dot is a ski area worldwide, the big one is this one.
Typowe nachylenie to {0}, więcej niż w {1}% ośrodków w Europie.|Die typische Neigung ist {0}, mehr als in {1} % der Gebiete in Europa.|The typical pitch is {0}, steeper than at {1}% of ski areas in Europe.
Typowe nachylenie to {0}, więcej niż w {1}% ośrodków na świecie.|Die typische Neigung ist {0}, mehr als in {1} % der Gebiete weltweit.|The typical pitch is {0}, steeper than at {1}% of ski areas worldwide.
Za mało tras, żeby policzyć stromiznę.|Zu wenige Pisten, um die Neigung zu berechnen.|Too few pistes to work out steepness.
Śnieg na szczycie|Schnee am Gipfel|Snow at the summit
Ostatnie 7 dni: {0} cm. Najbliższe 7 dni: {1} cm.|Letzte 7 Tage: {0} cm. Nächste 7 Tage: {1} cm.|Last 7 days: {0} cm. Next 7 days: {1} cm.
Świeży śnieg w cm według modelu Open-Meteo, {0}.|Neuschnee in cm laut Open-Meteo-Modell, {0}.|Fresh snow in cm from the Open-Meteo model, {0}.
Pobrane dni: {0}|Geladene Tage: {0}|Days downloaded: {0}
Kopia jest aktualna.|Die Sicherung ist aktuell.|Your backup is up to date.
Zapisuję kopię…|Sicherung läuft …|Backing up…
Kopia z {0}|Sicherung vom {0}|Backed up {0}
Zaloguj się|Anmelden|Log in
Twoje dni i cele na każdym telefonie.|Tage und Ziele überall|Your days on every phone|Dni i cele na każdym telefonie
Twoje konto|Dein Konto|Your account
Po zalogowaniu dni, cele i ustawienia z tego telefonu zapiszą się na koncie.|Nach dem Anmelden werden Tage, Ziele und Einstellungen dieses Handys im Konto gespeichert.|After you log in, the days, goals and settings on this phone are saved to your account.
Zaloguj przez Google|Mit Google|Continue with Google
albo|oder|or
Hasło|Passwort|Password
Załóż konto|Konto erstellen|Sign up
Nie pamiętam hasła|Passwort vergessen|Forgot password
Kopię widzisz Ty, a technicznie może ją odczytać też właściciel bazy aplikacji. Zawiera ślady Twoich jazd. Znajomych dodajesz na każdym telefonie osobno.|Die Sicherung siehst du, technisch kann sie auch der Betreiber der App-Datenbank lesen. Sie enthält deine Spuren. Freunde fügst du auf jedem Handy einzeln hinzu.|You can see your backup, and technically so can the owner of the app's database. It includes your tracks. Friends are added on each phone separately.
Dodać dni z tego telefonu?|Tage von diesem Handy hinzufügen?|Add the days on this phone?
Na tym telefonie są dni zapisane przy innym koncie. Dodać je do konta {0}?|Auf diesem Handy sind Tage eines anderen Kontos. Zum Konto {0} hinzufügen?|This phone has days saved under another account. Add them to {0}?
Dodaj je|Hinzufügen|Add them
Wyloguj|Abmelden|Log out
Zapisz kopię teraz|Jetzt sichern|Back up now|Zapisz teraz
Zmień imię i zdjęcie|Profil ändern|Edit profile|Edytuj profil
Usuń konto|Konto löschen|Delete account
Usunąć konto?|Konto löschen?|Delete your account?
Zniknie konto i kopia w chmurze. Dni w tym telefonie zostaną.|Konto und Cloud-Sicherung werden gelöscht. Die Tage auf diesem Handy bleiben.|Your account and cloud backup will be deleted. The days on this phone stay.
Ostatni dzień: {0}|Letzter Tag: {0}|Last day: {0}
Ta osoba jeszcze dziś nie jeździła.|Heute noch nicht gefahren|Not skied yet today|Dziś jeszcze nie jeździ
Zdjęcie profilowe|Profilfoto|Profile photo
Usuń zdjęcie|Foto entfernen|Remove photo
Bez podejścia się nie da: ok. {0} pieszo, {1} w górę.|Ohne Aufstieg geht es nicht: ca. {0} zu Fuß, {1} bergauf.|You cannot avoid walking here: about {0} on foot, {1} up.
Kawałek płaski do przejścia: ok. {0}.|Ein flaches Stück zu Fuß: ca. {0}.|A flat stretch on foot: about {0}.
Zaloguj się ponownie na konto.|Bitte melde dich erneut an.|Please log in again.
Nie udało się zapisać kopii. Spróbuj później.|Sicherung fehlgeschlagen. Versuche es später.|Backup failed. Try again later.
Zalogowano.|Angemeldet.|Logged in.
Wylogowano. Dni zostały w telefonie.|Abgemeldet. Tage bleiben hier.|Logged out. Your days stay here.
Konto usunięte.|Konto gelöscht.|Account deleted.
Nie udało się usunąć konta. Spróbuj później.|Konto konnte nicht gelöscht werden. Versuche es später.|Could not delete the account. Try again later.
Nie udało się wczytać zdjęcia.|Foto konnte nicht geladen werden.|Could not load the photo.
Najpierw wpisz adres e-mail.|Gib zuerst deine E-Mail-Adresse ein.|Enter your email first.
Wysłałem link do zmiany hasła. Sprawdź pocztę.|Der Link zum Ändern des Passworts ist unterwegs. Prüfe dein Postfach.|A password reset link is on its way. Check your email.
Konto z tym adresem już istnieje. Zaloguj się.|Für diese Adresse gibt es schon ein Konto. Melde dich an.|An account with this email already exists. Log in.
Zły adres lub hasło.|Falsche E-Mail oder falsches Passwort.|Wrong email or password.
Sprawdź adres e-mail.|Prüfe die E-Mail-Adresse.|Check the email address.
Wpisz hasło.|Gib ein Passwort ein.|Enter a password.
Hasło musi mieć co najmniej 6 znaków.|Das Passwort braucht mindestens 6 Zeichen.|The password needs at least 6 characters.
To hasło jest za słabe.|Dieses Passwort ist zu schwach.|This password is too weak.
Za dużo prób. Spróbuj za kilka minut.|Zu viele Versuche. Versuche es in ein paar Minuten.|Too many attempts. Try again in a few minutes.
To konto jest wyłączone.|Dieses Konto ist deaktiviert.|This account is disabled.
Zaloguj się jeszcze raz i powtórz.|Melde dich erneut an und wiederhole es.|Log in again and retry.
Ten sposób logowania nie jest jeszcze włączony.|Diese Anmeldung ist noch nicht aktiviert.|This way to log in is not enabled yet.
Brak połączenia. Sprawdź internet.|Keine Verbindung. Prüfe das Internet.|No connection. Check your internet.
Nie udało się zalogować. Spróbuj ponownie.|Anmeldung fehlgeschlagen. Versuche es erneut.|Could not log in. Try again.
Pogoda godzina po godzinie|Wetter Stunde für Stunde|Hourly weather
Pogoda na cały dzień|Wetter|Forecast|Prognoza
Pogoda|Wetter|Weather
Pogoda jest wyłączona w ustawieniach.|Das Wetter ist in den Einstellungen ausgeschaltet.|Weather is turned off in settings.
Sprawdzam prognozę…|Vorhersage wird geladen …|Checking the forecast…
Nie udało się pobrać prognozy. Sprawdź internet i spróbuj ponownie.|Vorhersage konnte nicht geladen werden. Prüfe das Internet und versuche es erneut.|Could not load the forecast. Check your internet and try again.
Brak prognozy.|Keine Vorhersage.|No forecast.
Dolna stacja|Talstation|Base station
Szczyt|Gipfel|Summit
szczyt|Gipfel|summit
dół|Tal|base
Wiatr|Wind|Wind
porywy {0}|Böen {0}|gusts {0}
śnieg {0} cm|Schnee {0} cm|snow {0} cm
deszcz {0} mm|Regen {0} mm|rain {0} mm
Temperatura w ciągu dnia|Temperatur im Tagesverlauf|Temperature through the day
To prognoza z modelu, na grani bywa inaczej.|Modellwerte, am Grat oft anders|Model forecast, ridges can differ|Prognoza z modelu, na grani bywa inaczej
Jutro|Morgen|Tomorrow
Cel osiągnięty: {0}|Ziel erreicht: {0}|Goal reached: {0}
Cel osiągnięty|Ziel erreicht|Goal reached
Nowe odznaki|Neue Abzeichen|New badges
Nowa odznaka|Neues Abzeichen|New badge
Super|Super|Great
Jak było?|Wie war es?|How was it?
Opis dnia|Notiz|Note|Opis
Warunki, z kim, co się udało…|Schnee, Leute, Highlights …|Snow, friends, highlights…|Śnieg, ekipa, wrażenia…
Zapisz|Speichern|Save
Pomiń|Überspringen|Skip
To pytanie wyłączysz w ustawieniach.|In den Einstellungen abschaltbar|Turn off in Settings|Wyłączysz to w ustawieniach
Zmień opis|Notiz ändern|Edit note
Odtwórz dzień|Abspielen|Replay|Odtwórz
Karta dnia|Karte|Card|Karta
Dodaj opis|Notiz|Note|Opis
Pierwsze do porównania|Erste Auswahl|First to compare
Drugie do porównania|Zweite Auswahl|Second to compare
Tu pojawią się zapisane dni, porównania i odznaki.|Hier erscheinen deine Tage, Vergleiche und Abzeichen.|Your saved days, comparisons and badges will appear here.
Porównaj|Vergleich|Compare
Odznaki|Abzeichen|Badges
Średni dzień|Durchschnittstag|Average day
Rekordy|Rekorde|Records
Ten sezon razem|Saison|Season|Sezon
Wszystko razem|Gesamt|All time|Łącznie
Ostatnie dni|Letzte Tage|Recent days
Obok siebie|Nebeneinander|Side by side
Liczę…|Wird berechnet …|Working it out…
Ośrodki|Skigebiete|Ski areas
kraje: {0}|Länder: {0}|countries: {0}
Odznakę dostajesz po pierwszym zjeździe w nowym ośrodku. Srebrna od 3 dni, złota od 7.|Nach der ersten Abfahrt. Silber ab 3 Tagen, Gold ab 7.|Earned on your first run. Silver from 3 days, gold from 7.|Za pierwszy zjazd. Srebro od 3 dni, złoto od 7.
Zdobyte góry|Berge|Mountains|Góry
Cele|Ziele|Goals
zostało {0}|noch {0}|{0} to go|jeszcze {0}
zostało {0}, {1} do końca|noch {0}, {1}|{0} to go, {1} left|jeszcze {0}, {1}
zostało {0}, {1}|noch {0}, {1}|{0}, {1} left|jeszcze {0}, {1}
Usuń cel|Ziel löschen|Delete goal
Ustaw, ile chcesz przejechać dziś, w sezonie albo w roku. Postęp liczy się sam.|Setz dir ein Ziel für heute, die Saison oder das Jahr.|Set a goal for today, the season or the year.|Ustaw cel na dziś, sezon albo rok.
Dodaj cel|Neues Ziel|New goal|Nowy cel
Cele odnawiają się same: dzienny codziennie, tygodniowy w poniedziałek, sezonowy 1 lipca. Cel na jutro jest jednorazowy.|„Heute“ zählt täglich neu, „Morgen“ einmal. Woche ab Montag, Saison ab 1. Juli.|Today resets daily, tomorrow counts once. Weeks start Monday, seasons on 1 July.|„Dziś” liczy się codziennie, „Jutro” tylko raz. Tydzień od poniedziałku, sezon od 1 lipca.
Nowy cel|Neues Ziel|New goal
Ile|Wie viel|How much
Zapisz cel|Ziel speichern|Save goal
Wpisz liczbę większą od zera.|Gib eine Zahl größer als null ein.|Enter a number above zero.
Dystans|Strecke|Distance
Metry w dół|Höhenmeter|Vertical
Zjazdy|Abfahrten|Runs
Dni na nartach|Skitage|Ski days
Tydzień|Woche|Week
Miesiąc|Monat|Month
Rok|Jahr|Year
Prędkość maks.|Höchsttempo|Top speed
Średnia prędkość|Ø Tempo|Average speed
Wyciągi|Lifte|Lifts
Czas jazdy|Fahrzeit|Moving time
Najwyższy punkt|Höchster Punkt|Highest point
Własny kolor|Eigene Farbe|Custom colour
Ostatnie kółko to dowolny kolor z całej palety.|Letzter Kreis: jede Farbe|Last circle: any colour|Ostatnie kółko: dowolny kolor
Ikona zmieni się od razu.|Ändert sich sofort|Changes right away|Zmienia się od razu
Wybraną ikonę zobaczysz po dodaniu strony do ekranu początkowego. Jeśli już tam jest, usuń ją i dodaj ponownie.|Sichtbar nach „Zum Home-Bildschirm“. Schon dort? Neu hinzufügen, vorher sichern.|Shows after you add the page to your home screen. Already there? Back up, then add it again.|Pojawi się po dodaniu do ekranu początkowego. Już tam jest? Zapisz kopię i dodaj ponownie.
Prowadź do tej osoby|Hinführen|Directions|Prowadź
Nie udało się zmienić ikony.|Symbol konnte nicht geändert werden.|Could not change the icon.
Kolor aplikacji|Farbe|Colour|Kolor
Liquid glass|Liquid Glass|Liquid glass
Panele jak ze szkła, mapa prześwituje pod spodem.|Glas-Look|Glass look|Panele jak ze szkła
Ikona aplikacji|App-Symbol|App icon
Wzór|Motiv|Design
Kolor ikony|Farbe des Symbols|Icon colour
Nawigacja|Navigation|Navigation
Którędy prowadzić|Strecke|Route|Trasa
Łatwe trasy|Leicht|Easy|Łatwe
Bez czarnych|Ohne schwarze|No blacks
Najszybciej|Schnell|Fast|Szybko
Głos wskazówek|Ansagen|Voice|Głos
Mówi, gdzie skręcić i do którego wyciągu jechać.|Sagt Abzweige und Lifte an|Turns and lifts|Mówi skręty i wyciągi
Opis po jeździe|Notiz nach dem Tag|Note after the day|Opis dnia
Po zakończeniu dnia zapyta, czy chcesz coś dopisać.|Fragt am Tagesende|Asks when you finish|Pyta po zakończeniu
Turkus|Türkis|Turquoise
Laguna|Lagune|Lagoon
Szafir|Saphir|Sapphire
Indygo|Indigo|Indigo
Fiolet|Violett|Violet
Fuksja|Fuchsia|Fuchsia
Malina|Himbeere|Raspberry
Czerwień|Rot|Red
Pomarańcz|Orange|Orange
Bursztyn|Bernstein|Amber
Limonka|Limette|Lime
Kakao|Kakao|Cocoa
Łupek|Schiefer|Slate
Atrament|Tinte|Ink
Ślad|Spur|Track
Prędkość|Tempo|Speed
Gogle|Skibrille|Goggles
Gondola|Gondel|Gondola
Świt|Morgenrot|Dawn
Płatek|Flocke|Snowflake
przejście|Verbindung|connection
łącznik|Verbindungspiste|link piste
{0} stóp|{0} Fuß|{0} feet
{0} metrów|{0} Metern|{0} metres
Jesteś na miejscu.|Du bist am Ziel.|You have arrived.
wyciąg {0}|Lift {0}|lift {0}
trasa {0}|Piste {0}|piste {0}
trasa bez nazwy|Piste ohne Namen|unnamed piste
przejdź kawałek|ein Stück gehen|walk a short way
Na górze {0}.|Oben {0}.|At the top, {0}.
Za {0} {1}.|In {0} {1}.|In {0}, {1}.
Teraz {0}.|Jetzt {0}.|Now {0}.
Zacznij: {0}.|Start: {0}.|Start: {0}.
jedź w dół|bergab fahren|ski down
prosto|geradeaus|straight on
zawróć|wenden|turn back
w lewo|links|left
w prawo|rechts|right
Zmieniam drogę.|Neue Route.|Rerouting.
Zaznaczony punkt|Markierter Punkt|Marked point
Wybierz start na mapie|Start wählen|Pick start|Wybierz start
Start jest daleko od tras w tym rejonie.|Du bist weit weg von den Pisten.|You're far from the pistes.|Jesteś daleko od tras.
Ten punkt jest daleko od tras i wyciągów.|Zu weit weg von Pisten und Liften|Too far from pistes and lifts|Za daleko od tras i wyciągów
Nie ma stąd połączenia trasami i wyciągami. Może trzeba podjechać skibusem.|Keine Verbindung auf Ski. Vielleicht per Skibus?|No way there on skis. Try the ski bus.|Na nartach nie dojedziesz. Może skibus?
Dotknij na mapie miejsca, z którego ruszasz.|Tippe auf deinen Start|Tap your start point|Dotknij startu na mapie
Czekam na Twoją pozycję z GPS…|Warte auf GPS …|Waiting for GPS…|Czekam na GPS…
czas|Zeit|time
wyciągi|Lifte|lifts
Na tej drodze jest czarna trasa albo skiroute. Inaczej się nie da lub jest dużo dalej.|Achtung: schwarze Piste oder Skiroute dabei|Heads up: includes a black piste or ski route|Uwaga: po drodze czarna trasa lub skiroute
Prowadź|Losfahren|Start
Licz od mojej pozycji|Von hier|From here|Ode mnie
Mapa nie wie, co jest dziś otwarte. Sprawdź tablice w ośrodku.|Prüfe vor Ort, was heute offen ist.|Check locally what's open today.|Sprawdź na miejscu, co jest dziś otwarte.
Droga kończy się {0} od punktu.|Die Strecke endet {0} vor dem Punkt.|The way ends {0} from the point.
Poza trasą|Abseits der Strecke|Off the route
Wróć na trasę lub do wyciągu.|Fahre zurück zur Piste oder zum Lift.|Head back to a piste or lift.
Koniec prowadzenia|Navigation beenden|End directions
jedziesz: {0}|du fährst: {0}|you are on: {0}
Wszystko jest zapisane tylko w tym telefonie.|Alles ist nur auf diesem Handy gespeichert.|Everything is stored only on this phone.
Wszystko jest zapisane tylko w tym telefonie. Zajęte miejsce: {0} MB.|Alles ist nur auf diesem Handy gespeichert. Belegt: {0} MB.|Everything is stored only on this phone. Space used: {0} MB.
Rejony|Skigebiete|Ski areas
Zapisz kopię|Sicherung speichern|Save backup
Wczytaj kopię|Sicherung laden|Load backup
Domyślne ustawienia|Zurücksetzen|Reset|Resetuj
Usuń wszystko|Alles löschen|Delete all
Usunąć wszystko?|Alles löschen?|Delete everything?
Wczytane dni: {0}|Geladene Tage: {0}|Days loaded: {0}
Pobierz|Laden|Download
Nie znalazłem takiego ośrodka. Spróbuj nazwy najbliższej miejscowości.|Nichts gefunden. Versuche den nächsten Ort.|Nothing found. Try the nearest town.|Brak wyników. Wpisz najbliższą miejscowość.
Do pobrania nowego rejonu potrzebny jest internet.|Zum Laden brauchst du Internet.|You need internet to download.|Do pobrania potrzebny jest internet.
W telefonie|Auf dem Handy|On this phone|Pobrane
otwarty|geöffnet|open
wbudowany|eingebaut|built in
Wyślij|Senden|Send
Znalezione|Gefunden|Results
Najbliżej Ciebie|In der Nähe|Nearby|W pobliżu
Największe na świecie|Die größten|Largest|Największe
Wczytaj mapę z pliku|Karte aus Datei|Map from file|Mapa z pliku
Pobranie zużyje ok. {0} MB, najlepiej przez Wi-Fi. Potem mapa działa bez internetu.|Ca. {0} MB. Danach auch offline.|About {0} MB. Then it works offline.|Ok. {0} MB. Potem działa offline.
Anuluj|Abbrechen|Cancel
Usunąć {0}?|{0} löschen?|Delete {0}?
Nagrane dni zostaną. Mapę można pobrać ponownie.|Deine Tage bleiben.|Your days stay.|Twoje dni zostaną.
Szukam tras i wyciągów…|Pisten und Lifte …|Pistes and lifts…|Trasy i wyciągi…
Pobieram góry: {0}%|Gelände: {0} %|Terrain: {0}%|Teren: {0}%
Wczytuję mapę|Karte wird geladen|Loading map
Pomoc na stoku|Hilfe|Help|Pomoc
Numer alarmowy|Notruf|Emergency number
Ratownictwo górskie|Bergrettung|Mountain rescue
Pogotowie|Rettungsdienst|Ambulance
GOPR i TOPR|GOPR und TOPR|GOPR and TOPR
Bliska osoba|Kontaktperson|Emergency contact
Twoja pozycja|Deine Position|Your position
sprzed {0} min|vor {0} Min.|{0} min ago
Pozycja nieznana. Dotknij strzałki na mapie, żeby ją ustalić.|Position unbekannt. Tippe auf den Pfeil auf der Karte.|Position unknown. Tap the arrow on the map.|Pozycja nieznana. Dotknij strzałki na mapie.
bardzo łatwa|sehr leicht|very easy
łatwa|leicht|easy
średnia|mittel|intermediate
trudna|schwer|difficult
skiroute|Skiroute|ski route
Nic nie znaleziono.|Nichts gefunden.|Nothing found.
Nagranie zostało przerwane|Aufnahme unterbrochen|Recording interrupted|Nagrywanie przerwane
{0}, ostatni punkt o {1}. Nic nie zginęło.|{0}, bis {1}. Alles gespeichert.|{0}, until {1}. Nothing lost.|{0}, do {1}. Wszystko zapisane.
Zakończ ten dzień|Beenden|Finish|Zakończ
Zamknij odtwarzacz|Wiedergabe schließen|Close player
Poprzedni|Vorherige|Previous
Następny|Nächste|Next
godzina|Uhrzeit|time
wysokość|Höhe|altitude
nachylenie|Neigung|gradient
Przesuń po przejeździe|Durch die Fahrt ziehen|Scrub through the run
Zmień tempo|Tempo ändern|Change playback speed
Maks.|Max.|Max
Odtwarzaj|Abspielen|Play
Zatrzymaj|Anhalten|Pause
Kamera|Kamera|Camera
Całość|Ganz|All
Przykładowy dzień (symulacja)|Beispieltag (Simulation)|Sample day (simulation)
Profil wysokości w ciągu dnia|Höhenprofil des Tages|Altitude profile of the day
Włącz „Dokładne położenie” w Ustawieniach, bez tego pomiar nie zadziała.|Schalte „Genauer Standort“ in den Einstellungen ein, sonst klappt die Messung nicht.|Turn on Precise Location in Settings, or tracking will not work.
Ta przeglądarka nie udostępnia lokalizacji.|Dieser Browser bietet keine Ortung.|This browser does not provide location.
Ustaw w telefonie autoblokadę na „Nigdy”, żeby ekran nie zgasł.|Stelle die automatische Sperre auf „Nie“, damit der Bildschirm an bleibt.|Set Auto-Lock to Never so the screen stays on.
Nie mogę zapisać danych w telefonie. Zwolnij miejsce.|Speichern nicht möglich. Bitte Platz schaffen.|Cannot save data. Free up some space.
Tryb prywatny: dzień nie zapisze się po zamknięciu.|Privater Modus: Tag wird nicht gespeichert.|Private mode: this day won't be saved.|Tryb prywatny: dzień się nie zapisze.
Za mało danych GPS, nic nie zapisano.|Zu wenig GPS, nichts gespeichert.|Too little GPS, nothing saved.|Za mało GPS, nic nie zapisano.
Nie udało się zapisać dnia.|Der Tag konnte nicht gespeichert werden.|Could not save the day.
Nie udało się zrobić karty.|Die Karte konnte nicht erstellt werden.|Could not make the card.
Nie udało się zapisać pliku.|Die Datei konnte nicht gespeichert werden.|Could not save the file.
W tym pliku jest za mało punktów.|Diese Datei enthält zu wenige Punkte.|This file has too few points.
Nie udało się zapisać dnia w telefonie.|Der Tag konnte nicht auf dem Handy gespeichert werden.|Could not save the day on this phone.
Nie udało się wczytać danych mapy.|Kartendaten konnten nicht geladen werden.|Could not load the map data.
Nie udało się wczytać|Laden fehlgeschlagen|Could not load
Nie udało się pobrać mapy|Karte konnte nicht geladen werden|Could not download the map
Przywrócono ustawienia domyślne.|Zurückgesetzt|Reset|Zresetowano
Najpierw zakończ nagrywanie.|Erst Aufnahme beenden|Finish recording first|Najpierw zakończ nagrywanie
Usunięto wszystkie dane.|Alles gelöscht|All deleted|Usunięto
Nie ma jeszcze żadnych dni do zapisania.|Noch keine Tage|No days yet|Brak dni do zapisania
To nie jest kopia zapasowa z tej aplikacji.|Das ist keine Sicherung aus dieser App.|This is not a backup from this app.
Nie udało się przygotować pliku.|Die Datei konnte nicht vorbereitet werden.|Could not prepare the file.
Ten rejon jest teraz nagrywany.|Hier läuft eine Aufnahme|Recording here now|Tu trwa nagrywanie
Jedna mapa już się pobiera.|Karte wird schon geladen|Already downloading|Mapa już się pobiera
Mapa jest w telefonie i działa bez internetu.|Karte ist offline bereit|Map ready offline|Mapa gotowa, działa offline
Sprawdź internet i spróbuj ponownie.|Prüfe das Internet und versuche es erneut.|Check your internet and try again.
To nie jest plik z mapą rejonu.|Das ist keine Kartendatei.|This is not an area map file.
Szukam Twojej pozycji…|Suche dich …|Finding you…|Szukam Cię…
Nie udało się wczytać mapy. Sprawdź połączenie.|Karte konnte nicht geladen werden. Prüfe die Verbindung.|Could not load the map. Check your connection.
Mapa pobrana. Aplikacja działa bez internetu.|Bereit für offline|Ready to use offline|Gotowe do pracy offline
Tego rejonu nie ma już w telefonie.|Dieses Gebiet ist nicht mehr auf dem Handy.|This area is no longer on the phone.
W tym miejscu nie ma tras ani wyciągów.|Hier gibt es keine Pisten oder Lifte.|There are no pistes or lifts here.
Ten obszar jest za duży. Wybierz mniejszy rejon.|Dieses Gebiet ist zu groß. Wähle ein kleineres.|This area is too large. Choose a smaller one.
Połączenie się przerwało. Spróbuj ponownie, pobrane części zostaną.|Verbindung unterbrochen. Versuche es erneut, geladene Teile bleiben.|The connection was lost. Try again, downloaded parts are kept.
W tym pliku nie ma tras ani wyciągów.|Diese Datei enthält keine Pisten oder Lifte.|This file has no pistes or lifts.
W tym pliku nie ma śladu GPS.|Diese Datei enthält keine GPS-Spur.|This file has no GPS track.
Ślad nie ma zapisanych godzin, więc nie da się policzyć prędkości.|Die Spur enthält keine Uhrzeiten, daher lässt sich keine Geschwindigkeit berechnen.|The track has no times, so speed cannot be calculated.
Mapa tras|Pistenkarte|Piste map
Szukaj trasy lub wyciągu|Piste oder Lift suchen|Search pistes and lifts
Pokaż moją pozycję|Meine Position zeigen|Show my position
Zmień rejon|Gebiet wechseln|Change area
Rozwiń lub zwiń panel|Bereich auf- oder zuklappen|Expand or collapse panel
Jazda|Fahren|Ride
Dzień|Tag|Day
Przytrzymaj, aby odblokować|Halten zum Entsperren|Hold to unlock|Przytrzymaj
Numer lub nazwa trasy, wyciąg|Piste oder Lift|Piste or lift|Trasa lub wyciąg
Szukaj|Suchen|Search
Gotowe|Fertig|Done
Szukaj ośrodka na świecie|Skigebiet suchen|Search ski areas|Szukaj ośrodka
Szukaj ośrodka|Skigebiet suchen|Search ski areas
Język|Sprache|Language
Język aplikacji|Sprache|Language|Język
Jak telefon|System|System|Auto
Wygląd|Aussehen|Appearance
Motyw|Design|Theme
Noc|Nacht|Night
Kolor|Farbe|Colour
Zorza|Polarlicht|Aurora
Lodowiec|Gletscher|Glacier
Alpenglow|Alpenglühen|Alpenglow
Słońce|Sonne|Sun
Jagoda|Beere|Berry
Światło ambientowe|Ambientelicht|Ambient light|Ambient
Brzegi ekranu świecą kolorem prędkości.|Rand leuchtet in Tempofarbe|Edges glow in your speed colour|Brzegi świecą kolorem prędkości
Wył.|Aus|Off
Delikatne|Dezent|Soft
Mocne|Stark|Strong
Duże cyfry|Große Ziffern|Large digits
Łatwiej odczytać prędkość w goglach.|Besser lesbar mit Skibrille|Easier to read in goggles|Lepiej widać w goglach
Mapa|Karte|Map
Wypukłość gór w 3D|Berge in 3D|3D mountains|Góry w 3D
Prawdziwa|Echt|Real
Lekka|Leicht|Light
Mocna|Stark|Strong
Prawdziwe słońce w 3D|Echtes Licht in 3D|Real light in 3D|Słońce w 3D
Światło pada tak jak o danej godzinie.|Je nach Uhrzeit|By time of day|Zależnie od godziny
Obracaj mapę w kierunku jazdy|Karte mitdrehen|Rotate with me|Obracaj mapę ze mną
Nazwy tras i wyciągów|Namen|Names|Nazwy
Lasy, drogi i zabudowa|Wald, Straßen, Orte|Forests, roads, towns|Lasy, drogi, domy
Dostępne dla Ski Arlberg.|Nur Ski Arlberg|Ski Arlberg only|Tylko Ski Arlberg
Warstwice|Höhenlinien|Contour lines
Dostępne dla Ski Arlberg, po zbliżeniu.|Nur Ski Arlberg, beim Zoomen|Ski Arlberg only, zoomed in|Tylko Ski Arlberg, po zbliżeniu
Podczas jazdy|Unterwegs|While riding|Jazda
Cel dnia: metry w dół|Tagesziel: Höhenmeter|Daily goal: vertical metres
Brak|Keins|None
Ostrzegaj o prędkości|Tempowarnung|Speed alert|Alert prędkości
Dźwięk po przekroczeniu. Działa przy włączonym ekranie.|Ton, nur bei aktivem Bildschirm|Sound, screen must be on|Dźwięk, przy włączonym ekranie
Głos po każdym zjeździe|Ansage nach Abfahrt|Voice after a run|Głos po zjeździe
Czyta prędkość i metry w dół. Działa przy włączonym ekranie.|Tempo und Höhenmeter, nur bei aktivem Bildschirm|Speed and vertical, screen must be on|Czyta wynik, przy włączonym ekranie
Nie wygaszaj ekranu podczas nagrywania|Bildschirm anlassen|Keep screen on|Nie wygaszaj ekranu
W Safari zostaw włączone, bo po wygaszeniu GPS się zatrzyma.|In Safari anlassen, sonst stoppt das GPS|Keep on in Safari, or GPS stops|W Safari zostaw włączone, inaczej GPS stanie
Odtwarzanie zjazdów|Wiedergabe|Replay|Odtwarzanie
Tempo na start|Tempo|Speed|Tempo
Kamera jedzie za mną|Kamera folgt|Follow camera|Kamera za mną
Po zjeździe włącz następny|Automatisch weiter|Autoplay next|Następny automatycznie
Jednostki|Einheiten|Units
Prędkość i wysokość|Einheiten|Units|Jednostki
km/h i metry|km/h, m|km/h, m|km/h, m
mph i stopy|mph, ft|mph, ft|mph, ft
Bezpieczeństwo|Sicherheit|Safety
Telefon bliskiej osoby|Notfallkontakt|Emergency contact|Kontakt awaryjny
Pojawi się pod przyciskiem SOS. Zostaje tylko w tym telefonie.|Unter SOS. Bleibt auf dem Handy.|Under SOS. Stays on your phone.|Pod przyciskiem SOS. Zostaje w telefonie.
Internet|Internet|Internet
Pogoda w rejonie|Wetter|Weather|Pogoda
Wysyła do Open-Meteo położenie rejonu, nie Twoje.|Sendet den Ort des Gebiets an Open-Meteo, nicht deinen.|Sends the location of the area to Open-Meteo, not yours.
Oszczędzaj internet|Daten sparen|Save data
Bez pogody i bez terenu poza pobranymi rejonami.|Kein Wetter, kein neues Gelände|No weather, no new terrain|Bez pogody i nowego terenu`;
export const DICT = new Map(T.trim().split('\n').map(l => { const [k, de, en, pl = k] = l.split('|'); return [k, { pl, de, en }]; }));
const PLU = {
  sekunda: { pl: ['sekunda', 'sekundy', 'sekund'], de: ['Sekunde', 'Sekunden'], en: ['second', 'seconds'] },
  zjazd: { pl: ['zjazd', 'zjazdy', 'zjazdów'], de: ['Abfahrt', 'Abfahrten'], en: ['run', 'runs'] },
  dzień: { pl: ['dzień', 'dni', 'dni'], de: ['Tag', 'Tage'], en: ['day', 'days'] },
  trasa: { pl: ['trasa', 'trasy', 'tras'], de: ['Piste', 'Pisten'], en: ['piste', 'pistes'] },
  wyciąg: { pl: ['wyciąg', 'wyciągi', 'wyciągów'], de: ['Lift', 'Lifte'], en: ['lift', 'lifts'] },
};
// „Jak telefon”: pierwszy znany język z listy telefonu, inaczej angielski.
export const lang = () => S.lang !== 'auto' ? S.lang : (globalThis.navigator?.languages ?? ['pl']).map(x => x.slice(0, 2)).find(x => ['pl', 'de', 'en'].includes(x)) ?? 'en';
export const locale = () => ({ pl: 'pl-PL', de: 'de-AT', en: 'en-GB' })[lang()];
export const speech = () => ({ pl: 'pl-PL', de: 'de-DE', en: 'en-GB' })[lang()];
export const t = (k, ...a) => (DICT.get(k)?.[lang()] ?? String(k ?? '')).replaceAll('{app}', APP).replace(/\{(\d)\}/g, (_, i) => a[i] ?? '');
export function plu(n, w) { const f = PLU[w][lang()]; if (f.length === 2) return f[n === 1 ? 0 : 1]; const d = n % 10, h = n % 100; return n === 1 ? f[0] : d > 1 && d < 5 && (h < 12 || h > 14) ? f[1] : f[2]; }
// Stałe napisy z index.html: polski oryginał zapamiętujemy przy pierwszym przejściu.
let nodes;
export function statics() {
  if (!nodes) {
    nodes = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const x = w.currentNode, k = x.data.trim(); if (DICT.has(k)) nodes.push(s => x.data = s(k)); }
    for (const e of document.querySelectorAll('[aria-label],[placeholder]')) for (const a of ['aria-label', 'placeholder']) { const k = e.getAttribute(a); if (DICT.has(k)) nodes.push(s => e.setAttribute(a, s(k))); }
  }
  document.documentElement.lang = lang(); nodes.forEach(f => f(t));
}
