import { S } from './settings.js';
// Języki: polski jest w kodzie, tu są niemieckie i angielskie odpowiedniki. Wiersz: polski | niemiecki | angielski.
const T = `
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
Zacznij nagrywać|Aufnahme starten|Start recording
Wczytaj GPX|GPX laden|Import GPX
Przykładowy dzień|Beispieltag|Sample day
Dane zostają w tym telefonie.|Deine Daten bleiben auf diesem Handy.|Your data stays on this phone.
Pauza|Pause|Pause
Szukam GPS…|Suche GPS …|Finding GPS…
w dół|bergab|down
dystans|Strecke|distance
maks.|max.|max
w ruchu|in Fahrt|moving
rekord|Rekord|record
Możesz zablokować telefon i schować go do kieszeni. Nagrywanie trwa dalej.|Du kannst das Handy sperren und einstecken. Die Aufnahme läuft weiter.|You can lock the phone and put it in your pocket. Recording continues.
Schowaj do kieszeni|In die Tasche stecken|Pocket mode
Wznów|Fortsetzen|Resume
Zakończ dzień|Tag beenden|Finish day
Nie zamykaj aplikacji przesunięciem w górę, bo to kończy pomiar.|Schließe die App nicht durch Hochwischen, sonst endet die Messung.|Do not swipe the app closed, or tracking will stop.
Nie blokuj telefonu bocznym przyciskiem, bo iPhone zatrzyma wtedy GPS.|Sperre das Handy nicht mit der Seitentaste, sonst stoppt das iPhone das GPS.|Do not lock the phone with the side button, or iPhone will stop GPS.
Lokalizacja wyłączona|Ortung ist aus|Location is off
Brak zgody na lokalizację. Włącz ją w Ustawieniach telefonu dla tej aplikacji lub Safari i spróbuj ponownie.|Kein Zugriff auf den Standort. Erlaube ihn in den Handy-Einstellungen für diese App oder Safari und versuche es erneut.|Location access is not allowed. Turn it on in the phone settings for this app or Safari and try again.
Telefon nie może teraz ustalić pozycji.|Das Handy kann die Position gerade nicht bestimmen.|The phone cannot find your position right now.
GPS nie odpowiada. Wyjdź na otwartą przestrzeń.|GPS antwortet nicht. Geh ins Freie.|GPS is not responding. Move to an open area.
Wyciąg|Lift|Lift
wyciąg|Lift|lift
Jesteś w rejonie {0}|Du bist im Gebiet {0}|You are in {0}
Pobrać mapę tras i wyciągów (ok. {0} MB)? Nagrywanie trwa cały czas.|Karte mit Pisten und Liften laden (ca. {0} MB)? Die Aufnahme läuft weiter.|Download the map of pistes and lifts (about {0} MB)? Recording continues.
Pobierz mapę|Karte laden|Download map
Nie teraz|Nicht jetzt|Not now
Zwolnij: {0}|Langsamer: {0}|Slow down: {0}
Nagrywam|Aufnahme läuft|Recording
Zakończyć dzień?|Tag beenden?|Finish the day?
Nagranie zapisze się w historii.|Die Aufnahme wird im Verlauf gespeichert.|The recording will be saved to your history.
Zakończ i pokaż dzień|Beenden und Tag zeigen|Finish and show day
Nagrywaj dalej|Weiter aufnehmen|Keep recording
Jeszcze bez śladu|Noch keine Spur|No track yet
Nagraj dzień, wczytaj plik GPX (na przykład z zegarka) albo obejrzyj przykład.|Nimm einen Tag auf, lade eine GPX-Datei (zum Beispiel von der Uhr) oder sieh dir das Beispiel an.|Record a day, import a GPX file (for example from a watch) or view the sample.
Symulacja na prawdziwych trasach|Simulation auf echten Pisten|Simulation on real pistes
Odtwórz cały dzień|Ganzen Tag abspielen|Replay the whole day
Zrób kartę dnia|Tageskarte erstellen|Make a day card
Przerwy w sygnale GPS: {0}. W tym czasie prędkość nie była mierzona.|Lücken im GPS-Signal: {0}. In dieser Zeit wurde keine Geschwindigkeit gemessen.|Gaps in the GPS signal: {0}. Speed was not measured during them.
W tym śladzie nie ma zjazdów.|Diese Spur enthält keine Abfahrten.|There are no runs in this track.
Odtwórz zjazd {0}|Abfahrt {0} abspielen|Replay run {0}
Zjazd|Abfahrt|Run
zjazd|Abfahrt|run
postój|Pause|stop
średnio|Schnitt|average
Zapisz GPX|GPX speichern|Save GPX
Usuń dzień|Tag löschen|Delete day
Cały dzień|Ganzer Tag|Whole day
postoje są pomijane|Pausen werden übersprungen|stops are skipped
Zjazd {0} z {1}|Abfahrt {0} von {1}|Run {0} of {1}
Dzień na nartach|Skitag|Ski day
Karta dnia ze śladem i statystykami|Tageskarte mit Spur und Statistik|Day card with track and statistics
Udostępnij|Teilen|Share
Zamknij|Schließen|Close
Usunąć ten dzień?|Diesen Tag löschen?|Delete this day?
Tego nie da się cofnąć.|Das lässt sich nicht rückgängig machen.|This cannot be undone.
Zostaw|Behalten|Keep
Usuń|Löschen|Delete
To rejon {0}|Das ist {0}|This is {0}
Pobierz jego mapę (ok. {0} MB), a rozpoznam trasy i wyciągi z tego śladu.|Lade die Karte (ca. {0} MB), dann erkennt die App Pisten und Lifte dieser Spur.|Download its map (about {0} MB) to recognise the pistes and lifts in this track.
Historia|Verlauf|History
Tu pojawią się zapisane dni, zdobyte góry i kolekcja przejechanych tras.|Hier erscheinen deine Tage, bezwungene Berge und gefahrene Pisten.|Your saved days, conquered mountains and collected pistes will appear here.
Zobacz przykładowy dzień|Beispieltag ansehen|View the sample day
Następna góra: {0}|Nächster Berg: {0}|Next mountain: {0}
Wszystkie góry zdobyte|Alle Berge bezwungen|All mountains conquered
Kilimandżaro|Kilimandscharo|Kilimanjaro
Trzy Everesty|Dreimal Everest|Three Everests
Dziesięć Everestów|Zehnmal Everest|Ten Everests
Kolekcja tras: {0}|Pistensammlung: {0}|Piste collection: {0}
Przejechane trasy|Gefahrene Pisten|Pistes skied
Zdobyte trasy świecą na mapie na żółto.|Gefahrene Pisten leuchten auf der Karte gelb.|Pistes you have skied glow yellow on the map.
Przejedź trasę z numerem lub nazwą, a pojawi się tutaj.|Fahre eine Piste mit Nummer oder Namen, dann erscheint sie hier.|Ski a numbered or named piste and it will appear here.
Dni|Tage|Days
Ustawienia|Einstellungen|Settings
Znajomi|Freunde|Friends
Gdy nagrywasz, znajomi widzą Twoją pozycję.|Während der Aufnahme sehen Freunde deine Position.|While you record, friends can see your position.
Znajomi widzą Twoją pozycję.|Freunde sehen deine Position.|Friends can see your position.
Znikną wszystkie dni, pobrane rejony i znajomi. Tego nie da się cofnąć.|Alle Tage, geladenen Gebiete und Freunde werden gelöscht. Das lässt sich nicht rückgängig machen.|All days, downloaded areas and friends will be deleted. This cannot be undone.
Nie udało się skopiować linku.|Der Link konnte nicht kopiert werden.|Could not copy the link.
Link skopiowany.|Link kopiert.|Link copied.
Twój link|Dein Link|Your link
teraz|jetzt|now
{0} min temu|vor {0} Min.|{0} min ago
{0} h temu|vor {0} Std.|{0} h ago
Teraz nie udostępnia pozycji|Teilt gerade keine Position|Not sharing right now
{0} od Ciebie|{0} von dir|{0} from you
Nowy znajomy: {0}|Neu bei deinen Freunden: {0}|New friend: {0}
Dziś|Heute|Today
Dziś: {0}|Heute: {0}|Today: {0}
Sezon|Saison|Season
Ranking|Rangliste|Leaderboard
Ty|Du|You
zjazdy|Abfahrten|runs
Pokaż na mapie|Auf der Karte zeigen|Show on map
Brak statystyk. Pojawią się, gdy ta osoba zacznie jeździć i je udostępni.|Noch keine Statistik. Sie erscheint, sobald diese Person fährt und sie teilt.|No statistics yet. They appear once this person skis and shares them.
Dziś nikt jeszcze nie jeździł.|Heute ist noch niemand gefahren.|Nobody has skied yet today.
Brak dni w tym sezonie.|Keine Tage in dieser Saison.|No days this season.
Pokazuj też moje statystyki|Auch meine Statistik zeigen|Also show my statistics
Dzień i sezon. Zostają widoczne po zakończeniu jazdy, pozycja znika.|Tag und Saison. Sie bleiben nach dem Fahren sichtbar, die Position verschwindet.|Day and season. They stay visible after you finish, your position disappears.
Twoje imię|Dein Name|Your name
Tak zobaczą Cię znajomi.|So sehen dich deine Freunde.|This is how friends see you.
Pokazuj mnie znajomym|Mich Freunden zeigen|Show me to friends
Tylko podczas nagrywania. Widzi to każdy, kto ma Twój link.|Nur während der Aufnahme. Jeder mit deinem Link sieht deine Position.|Only while recording. Anyone with your link can see your position.
Zaproś znajomego|Freund einladen|Invite a friend
Wklej link od znajomego|Link eines Freundes einfügen|Paste a friend's link
Dodaj|Hinzufügen|Add
Pozycje są szyfrowane w telefonie, więc serwer nie wie, gdzie jesteście. Bez zasięgu zobaczysz ostatnie znane miejsce.|Positionen werden auf dem Handy verschlüsselt, der Server weiß also nicht, wo ihr seid. Ohne Empfang siehst du den letzten bekannten Ort.|Positions are encrypted on the phone, so the server does not know where you are. Without signal you see the last known place.
Brak internetu, pozycje mogą być nieaktualne.|Kein Internet, Positionen können veraltet sein.|No internet, positions may be out of date.
Nie masz jeszcze znajomych. Wyślij im swój link.|Noch keine Freunde. Schick ihnen deinen Link.|No friends yet. Send them your link.
Najpierw wpisz swoje imię.|Gib zuerst deinen Namen ein.|Enter your name first.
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
Prowadź do miejsca|Navigation|Directions
Dokąd prowadzić?|Wohin?|Where to?
Dotknij miejsca na mapie albo wpisz nazwę.|Tippe auf die Karte oder gib einen Namen ein.|Tap a place on the map or type a name.
Trasa, numer lub wyciąg|Piste, Nummer oder Lift|Piste, number or lift
Ruszaj|Losfahren|Start
Zmień cel|Ziel ändern|Change destination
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
O ośrodku i mapka|Gebiet und Plan|Resort and map
Słońce i cień|Sonne, Schatten|Sun and shade
w górę|bergauf|up
Zjazdy, wyciągi i odznaki liczą sporty zjazdowe. Pozostałe mierzą dystans, tempo i metry w górę.|Abfahrten, Lifte und Abzeichen zählen bei Abfahrtssport. Andere messen Strecke, Tempo und Aufstieg.|Runs, lifts and badges count for downhill sports. Others measure distance, speed and climb.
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
Do otwarcia mapki potrzebny jest internet.|Zum Öffnen des Plans brauchst du Internet.|You need the internet to open the trail map.
Otwórz mapkę|Plan öffnen|Open trail map
Szukaj mapki w sieci|Plan im Netz suchen|Search for the map online
Strona ośrodka|Website|Resort website
Zmień zdjęcie mapki|Foto des Plans ändern|Change map photo
Dodaj własne zdjęcie mapki|Eigenes Foto des Plans hinzufügen|Add your own map photo
Mapki otwierają się w archiwum Skimap.org. Zdjęcie mapki z telefonu działa też bez internetu.|Pläne öffnen sich im Archiv Skimap.org. Ein eigenes Foto funktioniert auch offline.|Maps open in the Skimap.org archive. Your own photo also works offline.
Zdjęcie mapki z telefonu działa też bez internetu.|Ein eigenes Foto des Plans funktioniert auch offline.|Your own map photo also works offline.
Profil góry|Bergprofil|Mountain profile
Słońce i cień na mapie|Sonne und Schatten auf der Karte|Sun and shade on the map
Stromizna liczona z modelu terenu wzdłuż tras, na odcinkach ok. 60 m. Krótkie ścianki mogą być bardziej strome.|Neigung aus dem Geländemodell entlang der Pisten, über ca. 60 m. Kurze Steilstücke können steiler sein.|Steepness comes from a terrain model along the pistes, over about 60 m. Short pitches can be steeper.
dziś|heute|today
Godzina|Uhrzeit|Time
Najwięcej słońca|Am meisten Sonne|Most sun
Cień gór policzony z terenu. Nie uwzględnia chmur ani drzew.|Schatten der Berge aus dem Gelände berechnet, ohne Wolken und Bäume.|Mountain shadows worked out from the terrain. Clouds and trees are not included.
{0}% tras w słońcu|{0} % der Pisten in der Sonne|{0}% of pistes in the sun
O tej porze trasy są głównie w cieniu.|Um diese Zeit liegen die Pisten meist im Schatten.|At this time the pistes are mostly in shade.
ośrodki|Skigebiete|ski areas
kraje|Länder|countries
na świecie|weltweit|worldwide
Otwórz mapę świata|Weltkarte öffnen|Open world map
od|seit|since
Ośrodek zaznaczy się po pierwszym zjeździe.|Ein Skigebiet erscheint nach der ersten Abfahrt.|A ski area is marked after your first run there.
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
Twoje dni i cele na każdym telefonie.|Deine Tage und Ziele auf jedem Handy.|Your days and goals on every phone.
Twoje konto|Dein Konto|Your account
Po zalogowaniu dni, cele i ustawienia z tego telefonu zapiszą się na koncie.|Nach dem Anmelden werden Tage, Ziele und Einstellungen dieses Handys im Konto gespeichert.|After you log in, the days, goals and settings on this phone are saved to your account.
Zaloguj przez Google|Mit Google anmelden|Continue with Google
albo|oder|or
Hasło|Passwort|Password
Załóż konto|Konto erstellen|Sign up
Nie pamiętam hasła|Passwort vergessen|Forgot password
Kopię widzisz Ty, a technicznie może ją odczytać też właściciel bazy aplikacji. Zawiera ślady Twoich jazd. Znajomych dodajesz na każdym telefonie osobno.|Die Sicherung siehst du, technisch kann sie auch der Betreiber der App-Datenbank lesen. Sie enthält deine Spuren. Freunde fügst du auf jedem Handy einzeln hinzu.|You can see your backup, and technically so can the owner of the app's database. It includes your tracks. Friends are added on each phone separately.
Dodać dni z tego telefonu?|Tage von diesem Handy hinzufügen?|Add the days on this phone?
Na tym telefonie są dni zapisane przy innym koncie. Dodać je do konta {0}?|Auf diesem Handy sind Tage eines anderen Kontos. Zum Konto {0} hinzufügen?|This phone has days saved under another account. Add them to {0}?
Dodaj je|Hinzufügen|Add them
Wyloguj|Abmelden|Log out
Zapisz kopię teraz|Jetzt sichern|Back up now
Zmień imię i zdjęcie|Name und Foto ändern|Change name and photo
Usuń konto|Konto löschen|Delete account
Usunąć konto?|Konto löschen?|Delete your account?
Zniknie konto i kopia w chmurze. Dni w tym telefonie zostaną.|Konto und Cloud-Sicherung werden gelöscht. Die Tage auf diesem Handy bleiben.|Your account and cloud backup will be deleted. The days on this phone stay.
Ostatni dzień: {0}|Letzter Tag: {0}|Last day: {0}
Ta osoba jeszcze dziś nie jeździła.|Diese Person ist heute noch nicht gefahren.|This person has not skied yet today.
Zdjęcie profilowe|Profilfoto|Profile photo
Usuń zdjęcie|Foto entfernen|Remove photo
Bez podejścia się nie da: ok. {0} pieszo, {1} w górę.|Ohne Aufstieg geht es nicht: ca. {0} zu Fuß, {1} bergauf.|You cannot avoid walking here: about {0} on foot, {1} up.
Kawałek płaski do przejścia: ok. {0}.|Ein flaches Stück zu Fuß: ca. {0}.|A flat stretch on foot: about {0}.
Zaloguj się ponownie na konto.|Bitte melde dich erneut an.|Please log in again.
Nie udało się zapisać kopii. Spróbuj później.|Sicherung fehlgeschlagen. Versuche es später.|Backup failed. Try again later.
Zalogowano.|Angemeldet.|Logged in.
Wylogowano. Dni zostały w telefonie.|Abgemeldet. Die Tage bleiben auf dem Handy.|Logged out. Your days are still on this phone.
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
Pogoda na cały dzień|Wetter für den ganzen Tag|All-day weather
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
To prognoza z modelu, na grani bywa inaczej.|Das ist eine Modellvorhersage, am Grat kann es anders sein.|This is a model forecast, conditions on the ridge may differ.
Jutro|Morgen|Tomorrow
Cel osiągnięty: {0}|Ziel erreicht: {0}|Goal reached: {0}
Cel osiągnięty|Ziel erreicht|Goal reached
Nowe odznaki|Neue Abzeichen|New badges
Nowa odznaka|Neues Abzeichen|New badge
Super|Super|Great
Jak było?|Wie war es?|How was it?
Opis dnia|Notiz zum Tag|Day note
Warunki, z kim, co się udało…|Bedingungen, mit wem, was gelungen ist …|Conditions, who with, what went well…
Zapisz|Speichern|Save
Pomiń|Überspringen|Skip
To pytanie wyłączysz w ustawieniach.|Diese Frage kannst du in den Einstellungen ausschalten.|You can turn this question off in settings.
Zmień opis|Notiz ändern|Edit note
Odtwórz dzień|Tag abspielen|Replay day
Karta dnia|Tageskarte|Day card
Dodaj opis|Notiz|Add note
Pierwsze do porównania|Erste Auswahl|First to compare
Drugie do porównania|Zweite Auswahl|Second to compare
Tu pojawią się zapisane dni, porównania i odznaki.|Hier erscheinen deine Tage, Vergleiche und Abzeichen.|Your saved days, comparisons and badges will appear here.
Porównaj|Vergleich|Compare
Odznaki|Abzeichen|Badges
Średni dzień|Durchschnittstag|Average day
Rekordy|Rekorde|Records
Ten sezon razem|Diese Saison gesamt|This season total
Wszystko razem|Alles zusammen|All time total
Ostatnie dni|Letzte Tage|Recent days
Obok siebie|Nebeneinander|Side by side
Liczę…|Wird berechnet …|Working it out…
Ośrodki|Skigebiete|Ski areas
kraje: {0}|Länder: {0}|countries: {0}
Odznakę dostajesz po pierwszym zjeździe w nowym ośrodku. Srebrna od 3 dni, złota od 7.|Ein Abzeichen gibt es nach der ersten Abfahrt in einem neuen Skigebiet. Silber ab 3 Tagen, Gold ab 7.|You earn a badge after your first run in a new ski area. Silver from 3 days, gold from 7.
Zdobyte góry|Bezwungene Berge|Mountains conquered
Cele|Ziele|Goals
zostało {0}|noch {0}|{0} to go
zostało {0}, {1} do końca|noch {0}, {1} übrig|{0} to go, {1} left
zostało {0}, {1}|noch {0}, {1}|{0}, {1} left
Usuń cel|Ziel löschen|Delete goal
Ustaw, ile chcesz przejechać dziś, w sezonie albo w roku. Postęp liczy się sam.|Lege fest, wie viel du heute, in der Saison oder im Jahr fahren willst. Der Fortschritt zählt von selbst.|Set how much you want to ski today, this season or this year. Progress is tracked for you.
Dodaj cel|Ziel hinzufügen|Add goal
Cele odnawiają się same: dzienny codziennie, tygodniowy w poniedziałek, sezonowy 1 lipca.|Ziele beginnen von selbst neu: täglich, montags für die Woche, am 1. Juli für die Saison.|Goals restart on their own: daily, weekly on Monday, seasonal on 1 July.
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
Ostatnie kółko to dowolny kolor z całej palety.|Der letzte Kreis öffnet die ganze Farbpalette.|The last circle opens the full colour palette.
Ikona zmieni się od razu.|Das Symbol ändert sich sofort.|The icon changes right away.
Wybraną ikonę zobaczysz po dodaniu strony do ekranu początkowego. Jeśli już tam jest, usuń ją i dodaj ponownie.|Das Symbol erscheint, wenn du die Seite zum Home-Bildschirm hinzufügst. Ist sie schon dort, entferne sie und füge sie neu hinzu.|You will see the icon after adding this page to your home screen. If it is already there, remove it and add it again.
Prowadź do tej osoby|Zu dieser Person führen|Directions to this person
Nie udało się zmienić ikony.|Symbol konnte nicht geändert werden.|Could not change the icon.
Kolor aplikacji|Farbe der App|App colour
Liquid glass|Liquid Glass|Liquid glass
Panele jak ze szkła, mapa prześwituje pod spodem.|Flächen wie aus Glas, die Karte scheint durch.|Glass-like panels with the map showing through.
Ikona aplikacji|App-Symbol|App icon
Wzór|Motiv|Design
Kolor ikony|Farbe des Symbols|Icon colour
Nawigacja|Navigation|Navigation
Którędy prowadzić|Welche Strecke|Which way
Łatwe trasy|Leichte Pisten|Easy pistes
Bez czarnych|Ohne schwarze|No blacks
Najszybciej|Schnellste|Fastest
Głos wskazówek|Sprachansagen|Spoken directions
Mówi, gdzie skręcić i do którego wyciągu jechać.|Sagt, wo du abbiegst und welchen Lift du nimmst.|Tells you where to turn and which lift to take.
Opis po jeździe|Notiz nach dem Fahren|Note after skiing
Po zakończeniu dnia zapyta, czy chcesz coś dopisać.|Fragt am Ende des Tages, ob du etwas notieren willst.|Asks if you want to add a note when you finish the day.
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
Wybierz start na mapie|Start auf der Karte wählen|Choose start on map
Start jest daleko od tras w tym rejonie.|Der Start liegt weit weg von den Pisten dieses Gebiets.|The start is far from the pistes in this area.
Ten punkt jest daleko od tras i wyciągów.|Dieser Punkt liegt weit weg von Pisten und Liften.|This point is far from pistes and lifts.
Nie ma stąd połączenia trasami i wyciągami. Może trzeba podjechać skibusem.|Von hier gibt es keine Verbindung über Pisten und Lifte. Vielleicht hilft der Skibus.|There is no connection from here by pistes and lifts. You may need the ski bus.
Dotknij na mapie miejsca, z którego ruszasz.|Tippe auf der Karte auf deinen Startpunkt.|Tap the place you start from on the map.
Czekam na Twoją pozycję z GPS…|Warte auf deine GPS-Position …|Waiting for your GPS position…
czas|Zeit|time
wyciągi|Lifte|lifts
Na tej drodze jest czarna trasa albo skiroute. Inaczej się nie da lub jest dużo dalej.|Diese Strecke enthält eine schwarze Piste oder Skiroute. Anders geht es nicht oder es ist viel weiter.|This way includes a black piste or ski route. There is no other way, or it is much longer.
Prowadź|Losfahren|Start
Licz od mojej pozycji|Von meiner Position aus|Use my position
Mapa nie wie, co jest dziś otwarte. Sprawdź tablice w ośrodku.|Die Karte weiß nicht, was heute geöffnet ist. Beachte die Anzeigen im Skigebiet.|The map does not know what is open today. Check the boards at the resort.
Droga kończy się {0} od punktu.|Die Strecke endet {0} vor dem Punkt.|The way ends {0} from the point.
Poza trasą|Abseits der Strecke|Off the route
Wróć na trasę lub do wyciągu.|Fahre zurück zur Piste oder zum Lift.|Head back to a piste or lift.
Koniec prowadzenia|Navigation beenden|End directions
jedziesz: {0}|du fährst: {0}|you are on: {0}
Opinia|Bewertung|Feedback
Oceń aplikację|App bewerten|Rate the app
Jak Ci się jeździło z aplikacją?|Wie war dein Skitag mit der App?|How was your day with the app?
Wybierz liczbę gwiazdek.|Wähle die Anzahl der Sterne.|Choose a number of stars.
Gwiazdki: {0} z 5|Sterne: {0} von 5|Stars: {0} of 5
Co Ci się podoba, a co poprawić? (nieobowiązkowe)|Was gefällt dir, was sollen wir verbessern? (freiwillig)|What do you like, what could be better? (optional)
Twój opis|Deine Beschreibung|Your comment
Wyślij opinię|Bewertung senden|Send feedback
Przypomnij później|Später erinnern|Remind me later
Nie pytaj więcej|Nicht mehr fragen|Don't ask again
Opinia trafi do twórcy aplikacji bez Twojego imienia i pozycji.|Die Bewertung geht ohne Namen und Position an den Entwickler der App.|Your feedback goes to the app's creator without your name or location.
Dziękuję za opinię!|Danke für deine Bewertung!|Thanks for your feedback!
Dziękuję! Opinia wyśle się, gdy będzie internet.|Danke! Die Bewertung wird gesendet, sobald Internet da ist.|Thanks! Your feedback will be sent when you are online.
Nie udało się wysłać opinii.|Die Bewertung konnte nicht gesendet werden.|Could not send your feedback.
Wszystko jest zapisane tylko w tym telefonie.|Alles ist nur auf diesem Handy gespeichert.|Everything is stored only on this phone.
Wszystko jest zapisane tylko w tym telefonie. Zajęte miejsce: {0} MB.|Alles ist nur auf diesem Handy gespeichert. Belegt: {0} MB.|Everything is stored only on this phone. Space used: {0} MB.
Rejony|Skigebiete|Ski areas
Zapisz kopię|Sicherung speichern|Save backup
Wczytaj kopię|Sicherung laden|Load backup
Domyślne ustawienia|Zurücksetzen|Reset settings
Usuń wszystko|Alles löschen|Delete everything
Usunąć wszystko?|Alles löschen?|Delete everything?
Wczytane dni: {0}|Geladene Tage: {0}|Days loaded: {0}
Pobierz|Laden|Download
Nie znalazłem takiego ośrodka. Spróbuj nazwy najbliższej miejscowości.|Kein solches Gebiet gefunden. Versuche den nächsten Ort.|No such ski area found. Try the nearest town.
Do pobrania nowego rejonu potrzebny jest internet.|Zum Laden eines neuen Gebiets brauchst du Internet.|You need the internet to download a new area.
W telefonie|Auf dem Handy|On this phone
otwarty|geöffnet|open
wbudowany|eingebaut|built in
Wyślij|Senden|Send
Znalezione|Gefunden|Results
Najbliżej Ciebie|In deiner Nähe|Near you
Największe na świecie|Die größten der Welt|Largest in the world
Wczytaj mapę z pliku|Karte aus Datei laden|Load map from file
Pobranie zużyje ok. {0} MB, najlepiej przez Wi-Fi. Potem mapa działa bez internetu.|Der Download braucht ca. {0} MB, am besten über WLAN. Danach funktioniert die Karte offline.|The download uses about {0} MB, best over Wi-Fi. The map then works offline.
Anuluj|Abbrechen|Cancel
Usunąć {0}?|{0} löschen?|Delete {0}?
Nagrane dni zostaną. Mapę można pobrać ponownie.|Aufgenommene Tage bleiben. Die Karte kannst du erneut laden.|Recorded days will stay. You can download the map again.
Szukam tras i wyciągów…|Suche Pisten und Lifte …|Finding pistes and lifts…
Pobieram góry: {0}%|Lade Berge: {0} %|Downloading mountains: {0}%
Wczytuję mapę|Karte wird geladen|Loading map
Pomoc na stoku|Hilfe am Berg|Help on the slope
Numer alarmowy|Notruf|Emergency number
Ratownictwo górskie|Bergrettung|Mountain rescue
Pogotowie|Rettungsdienst|Ambulance
GOPR i TOPR|GOPR und TOPR|GOPR and TOPR
Bliska osoba|Kontaktperson|Emergency contact
Twoja pozycja|Deine Position|Your position
sprzed {0} min|vor {0} Min.|{0} min ago
Pozycja nieznana. Dotknij strzałki na mapie, żeby ją ustalić.|Position unbekannt. Tippe auf den Pfeil auf der Karte.|Position unknown. Tap the arrow on the map to find it.
bardzo łatwa|sehr leicht|very easy
łatwa|leicht|easy
średnia|mittel|intermediate
trudna|schwer|difficult
skiroute|Skiroute|ski route
Nic nie znaleziono.|Nichts gefunden.|Nothing found.
Nagranie zostało przerwane|Die Aufnahme wurde unterbrochen|The recording was interrupted
{0}, ostatni punkt o {1}. Nic nie zginęło.|{0}, letzter Punkt um {1}. Nichts ist verloren.|{0}, last point at {1}. Nothing was lost.
Zakończ ten dzień|Diesen Tag beenden|Finish this day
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
Tryb prywatny: dzień nie zapisze się po zamknięciu.|Privater Modus: Der Tag geht beim Schließen verloren.|Private mode: the day will be lost when you close it.
Za mało danych GPS, nic nie zapisano.|Zu wenig GPS-Daten, nichts gespeichert.|Not enough GPS data, nothing was saved.
Nie udało się zapisać dnia.|Der Tag konnte nicht gespeichert werden.|Could not save the day.
Nie udało się zrobić karty.|Die Karte konnte nicht erstellt werden.|Could not make the card.
Nie udało się zapisać pliku.|Die Datei konnte nicht gespeichert werden.|Could not save the file.
W tym pliku jest za mało punktów.|Diese Datei enthält zu wenige Punkte.|This file has too few points.
Nie udało się zapisać dnia w telefonie.|Der Tag konnte nicht auf dem Handy gespeichert werden.|Could not save the day on this phone.
Nie udało się wczytać danych mapy.|Kartendaten konnten nicht geladen werden.|Could not load the map data.
Nie udało się wczytać|Laden fehlgeschlagen|Could not load
Nie udało się pobrać mapy|Karte konnte nicht geladen werden|Could not download the map
Przywrócono ustawienia domyślne.|Einstellungen zurückgesetzt.|Settings have been reset.
Najpierw zakończ nagrywanie.|Beende zuerst die Aufnahme.|Finish recording first.
Usunięto wszystkie dane.|Alle Daten gelöscht.|All data deleted.
Nie ma jeszcze żadnych dni do zapisania.|Es gibt noch keine Tage zum Speichern.|There are no days to save yet.
To nie jest kopia zapasowa z tej aplikacji.|Das ist keine Sicherung aus dieser App.|This is not a backup from this app.
Nie udało się przygotować pliku.|Die Datei konnte nicht vorbereitet werden.|Could not prepare the file.
Ten rejon jest teraz nagrywany.|In diesem Gebiet läuft gerade eine Aufnahme.|This area is being recorded right now.
Jedna mapa już się pobiera.|Es wird bereits eine Karte geladen.|A map is already downloading.
Mapa jest w telefonie i działa bez internetu.|Die Karte ist gespeichert und funktioniert offline.|The map is saved and works offline.
Sprawdź internet i spróbuj ponownie.|Prüfe das Internet und versuche es erneut.|Check your internet and try again.
To nie jest plik z mapą rejonu.|Das ist keine Kartendatei.|This is not an area map file.
Szukam Twojej pozycji…|Suche deine Position …|Finding your position…
Nie udało się wczytać mapy. Sprawdź połączenie.|Karte konnte nicht geladen werden. Prüfe die Verbindung.|Could not load the map. Check your connection.
Mapa pobrana. Aplikacja działa bez internetu.|Karte gespeichert. Die App funktioniert offline.|Map saved. The app works offline.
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
Przytrzymaj, aby odblokować|Zum Entsperren halten|Hold to unlock
Numer lub nazwa trasy, wyciąg|Pistennummer, Name oder Lift|Piste number, name or lift
Szukaj|Suchen|Search
Gotowe|Fertig|Done
Szukaj ośrodka na świecie|Skigebiet weltweit suchen|Search ski areas worldwide
Szukaj ośrodka|Skigebiet suchen|Search ski areas
Język|Sprache|Language
Język aplikacji|Sprache der App|App language
Jak telefon|Wie Handy|Same as phone
Wygląd|Aussehen|Appearance
Motyw|Design|Theme
Noc|Nacht|Night
Kolor|Farbe|Colour
Zorza|Polarlicht|Aurora
Lodowiec|Gletscher|Glacier
Alpenglow|Alpenglühen|Alpenglow
Słońce|Sonne|Sun
Jagoda|Beere|Berry
Światło ambientowe|Ambientelicht|Ambient light
Brzegi ekranu świecą kolorem prędkości.|Der Bildschirmrand leuchtet in der Farbe der Geschwindigkeit.|The screen edges glow in the colour of your speed.
Wył.|Aus|Off
Delikatne|Dezent|Soft
Mocne|Stark|Strong
Duże cyfry|Große Ziffern|Large digits
Łatwiej odczytać prędkość w goglach.|Mit Skibrille leichter abzulesen.|Easier to read your speed in goggles.
Mapa|Karte|Map
Wypukłość gór w 3D|Höhe der Berge in 3D|Mountain height in 3D
Prawdziwa|Echt|Real
Lekka|Leicht|Light
Mocna|Stark|Strong
Prawdziwe słońce w 3D|Echtes Sonnenlicht in 3D|Real sunlight in 3D
Światło pada tak jak o danej godzinie.|Das Licht fällt wie zur jeweiligen Uhrzeit.|Light falls as it does at that time of day.
Obracaj mapę w kierunku jazdy|Karte in Fahrtrichtung drehen|Rotate map to direction of travel
Nazwy tras i wyciągów|Namen von Pisten und Liften|Piste and lift names
Lasy, drogi i zabudowa|Wälder, Straßen und Orte|Forests, roads and buildings
Dostępne dla Ski Arlberg.|Verfügbar für Ski Arlberg.|Available for Ski Arlberg.
Warstwice|Höhenlinien|Contour lines
Dostępne dla Ski Arlberg, po zbliżeniu.|Verfügbar für Ski Arlberg, beim Heranzoomen.|Available for Ski Arlberg when zoomed in.
Podczas jazdy|Während der Fahrt|While riding
Cel dnia: metry w dół|Tagesziel: Höhenmeter|Daily goal: vertical metres
Brak|Keins|None
Ostrzegaj o prędkości|Bei Geschwindigkeit warnen|Speed warning
Dźwięk po przekroczeniu. Działa przy włączonym ekranie.|Ton beim Überschreiten. Nur bei eingeschaltetem Bildschirm.|Sounds when you go over. Works while the screen is on.
Głos po każdym zjeździe|Ansage nach jeder Abfahrt|Voice after every run
Czyta prędkość i metry w dół. Działa przy włączonym ekranie.|Liest Geschwindigkeit und Höhenmeter vor. Nur bei eingeschaltetem Bildschirm.|Reads out speed and vertical drop. Works while the screen is on.
Nie wygaszaj ekranu podczas nagrywania|Bildschirm beim Aufnehmen anlassen|Keep screen on while recording
W Safari zostaw włączone, bo po wygaszeniu GPS się zatrzyma.|In Safari eingeschaltet lassen, sonst stoppt das GPS.|Keep this on in Safari, or GPS stops when the screen turns off.
Odtwarzanie zjazdów|Abfahrten abspielen|Run replay
Tempo na start|Tempo zu Beginn|Starting speed
Kamera jedzie za mną|Kamera folgt mir|Camera follows me
Po zjeździe włącz następny|Danach nächste Abfahrt abspielen|Play the next run automatically
Jednostki|Einheiten|Units
Prędkość i wysokość|Geschwindigkeit und Höhe|Speed and altitude
km/h i metry|km/h und Meter|km/h and metres
mph i stopy|mph und Fuß|mph and feet
Bezpieczeństwo|Sicherheit|Safety
Telefon bliskiej osoby|Telefon einer Kontaktperson|Emergency contact number
Pojawi się pod przyciskiem SOS. Zostaje tylko w tym telefonie.|Erscheint unter der SOS-Taste. Bleibt nur auf diesem Handy.|Appears under the SOS button. Stays only on this phone.
Internet|Internet|Internet
Pogoda w rejonie|Wetter im Gebiet|Area weather
Wysyła do Open-Meteo położenie rejonu, nie Twoje.|Sendet den Ort des Gebiets an Open-Meteo, nicht deinen.|Sends the location of the area to Open-Meteo, not yours.
Oszczędzaj internet|Daten sparen|Save data
Bez pogody i bez terenu poza pobranymi rejonami.|Kein Wetter und kein Gelände außerhalb geladener Gebiete.|No weather and no terrain outside downloaded areas.`;
export const DICT = new Map(T.trim().split('\n').map(l => { const [k, de, en] = l.split('|'); return [k, { de, en }]; }));
const PLU = {
  zjazd: { pl: ['zjazd', 'zjazdy', 'zjazdów'], de: ['Abfahrt', 'Abfahrten'], en: ['run', 'runs'] },
  dzień: { pl: ['dzień', 'dni', 'dni'], de: ['Tag', 'Tage'], en: ['day', 'days'] },
  trasa: { pl: ['trasa', 'trasy', 'tras'], de: ['Piste', 'Pisten'], en: ['piste', 'pistes'] },
  wyciąg: { pl: ['wyciąg', 'wyciągi', 'wyciągów'], de: ['Lift', 'Lifte'], en: ['lift', 'lifts'] },
};
// „Jak telefon”: pierwszy znany język z listy telefonu, inaczej angielski.
export const lang = () => S.lang !== 'auto' ? S.lang : (globalThis.navigator?.languages ?? ['pl']).map(x => x.slice(0, 2)).find(x => ['pl', 'de', 'en'].includes(x)) ?? 'en';
export const locale = () => ({ pl: 'pl-PL', de: 'de-AT', en: 'en-GB' })[lang()];
export const speech = () => ({ pl: 'pl-PL', de: 'de-DE', en: 'en-GB' })[lang()];
export const t = (k, ...a) => (DICT.get(k)?.[lang()] ?? String(k ?? '')).replace(/\{(\d)\}/g, (_, i) => a[i] ?? '');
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
