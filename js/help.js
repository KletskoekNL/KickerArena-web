// The help page: how everything works.
import { GLOBE, GITHUB } from './ui.js';
import { S, me, settings, isWeb, isHosted, goalsFor } from './store.js';
import { BADGES } from './stats.js';

const sec = (id, title, body) => `<section class="card help-sec" id="h-${id}"><h2>${title}</h2>${body}</section>`;

export function viewHelp() {
  const set = settings();
  const games = set.gamesPerMatch;
  const goals = goalsFor(null);
  const auto = set.scoring === 'auto';
  const parts = [
    ['start', '👋 Aan de slag', `
      <p>KickerArena houdt bij wie er tafelvoetbalt, deelt eerlijke teams in en bewaart alle uitslagen. Je kunt het op twee manieren gebruiken:</p>
      <ul>
        <li><b>De website</b>: in de browser of op je telefoon, op het adres van de server op het lokale netwerk.</li>
        <li><b>De webapp op internet</b>: dezelfde pagina, op een vast adres op internet, ook buiten kantoor en op een iPhone. Je vult één keer de koppelcode in, of je scant de QR-code onder <i>Instellingen</i> op de website van de server.</li>
      </ul>
      <p>De eerste keer kies je <b>wie je bent</b>. Dat wordt onthouden. Wisselen kan altijd onder <i>Instellingen → Jij → Wisselen</i>. Sta je er nog niet tussen? Kies <i>Nieuwe speler</i> en geef jezelf een naam, avatar en shirtkleur.</p>
      <p>Onder <b>Spelers</b> staat iedereen, met een groen bolletje bij wie online is. Je sorteert op naam of met de online spelers eerst. Zet je een profiel op <i>Gestopt</i>, dan verdwijnt het uit de app (de gespeelde wedstrijden blijven staan) en is de naam weer vrij: wie zich daarna met dezelfde naam aanmeldt, krijgt een nieuw profiel. Een gestopte speler weer activeren kan alleen in het beheer van de server, onder <i>Gegevens</i>.</p>`],
    ['queue', '🧍 Aanmelden en de wachtrij', `
      <p>Op de <b>Arena</b> meld je je aan voor <b>1 tegen 1</b>, <b>2 tegen 2</b> of <b>Beide</b> (maakt je niet uit). Je komt achteraan in de wachtrij. Met <i>+ Iemand anders</i> meld je ook een collega aan, en met ✕ haal je iemand uit de rij.</p>
      <p><b>Moet je op tijd weg?</b> Kies bij <b>Tot hoe laat?</b> een tijdstip: dan ga je vanzelf uit de wachtrij. Een wedstrijd waarvoor je al bent opgeroepen, gaat gewoon door.</p>
      <p><b>✋ Zelf opstellen</b>: kies zelf wie met wie speelt, ook als de wachtrij leeg is. Met <i>⚖️ Eerlijk verdelen</i> maakt KickerArena van jouw vier spelers de eerlijkste teams. De wedstrijd gaat voor de wachtrij, telt gewoon mee en iedereen ziet wie de opstelling maakte. Valt er iemand in, dan blijven de teams verder zoals je ze koos.</p>
      <p><b>Wie er speelt</b> gaat strikt op volgorde van aanmelding:</p>
      <ol>
        <li>KickerArena kijkt naar de eerste in de rij. Wil die 2 tegen 2 en staan er (vanaf die persoon) vier 2v2-spelers klaar, dan spelen de eerste vier.</li>
        <li>Lukt 2 tegen 2 nog niet en wil de eerste ook 1 tegen 1, dan wordt het die persoon tegen de eerstvolgende 1v1-speler.</li>
        <li>Kan de eerste nog niet (bijvoorbeeld: alleen 2v2 en pas drie spelers), dan mag de volgende in de rij alvast. De eerste houdt gewoon zijn plek.</li>
      </ol>
      <p>Onder <b>Volgende partij</b> zie je wie het wordt. Met <b>📣 Naar de tafel!</b> roep je de spelers op; zij krijgen een melding. Is de tafel nog bezet, dan wordt dat <b>📣 Oproepen (wacht op tafel)</b>: de partij komt onder <i>Wacht op de tafel</i> en de spelers horen dat zij de volgende zijn. De echte oproep krijgen ze vanzelf zodra de tafel vrij is.</p>
      <p><b>Pas later kunnen?</b> Kies bij het aanmelden onder <b>Wanneer?</b> een tijdstip (later vandaag). Je houdt dan je plek in de rij, maar wordt tot dat tijdstip overgeslagen: de anderen kunnen gewoon spelen. Je staat er gedimd bij met 🕐 en krijgt een melding als het zover is. Kies je alsnog <b>Nu</b>, dan doe je meteen mee.</p>
      <p><b>Opgeroepen, maar het komt niet uit?</b> Dan heb je drie knoppen (niet bij toernooiwedstrijden). Ze staan ook onderin de grote melding <i>Jij bent aan de beurt!</i>:</p>
      <ul>
        <li><b>⏳ 5 min uitstel</b>: bij de tafel loopt een klok; een van de andere spelers van de wedstrijd kiest daar <b>Wachten</b> of <b>Doorgaan met</b> de eerstvolgende in de rij. Dat beslist voor iedereen, net als de aftrap. Wie niet meespeelt, ziet het verzoek wel maar beslist niet mee. Valt er iemand in, dan worden de teams opnieuw eerlijk ingedeeld en sta jij weer op je oude plek in de rij, vanaf het einde van je uitstel. Ben je er eerder? Kies dan <b>✅ Ik kan toch al</b>; het uitstel stopt en iedereen kan naar de tafel. Is de tijd om, dan krijgt iedereen opnieuw de oproep; heb je nog meer tijd nodig, vraag dan gerust nog een keer uitstel. <b>🕐 Ander tijdstip…</b> binnen een kwartier is ook uitstel, waarover de anderen zo beslissen. Kies je een later tijdstip, dan zie je eerst een waarschuwing: de eerstvolgende in de rij valt dan meteen voor je in.</li>
        <li><b>🕐 Ander tijdstip…</b>: de eerstvolgende valt meteen in en jij doet weer mee vanaf het tijdstip dat je kiest.</li>
        <li><b>✖ Ik kan niet</b>: de eerstvolgende valt in en jij gaat uit de rij.</li>
      </ul>
      <p>Staat er niemand in de rij die nu kan invallen, dan kan er alleen gewacht worden; bij <i>Ander tijdstip</i> of <i>Ik kan niet</i> gaat de wedstrijd dan niet door en krijgen de anderen hun plek in de rij terug.</p>
      <p>Na een wedstrijd sta je niet automatisch weer in de rij: wil je nog een potje, meld je dan opnieuw aan.</p>
      <p><b>Opruimen:</b> de beheerder van de server kan instellen dat wie te lang in de wachtrij staat er automatisch uit wordt gehaald, en/of dat de hele rij elke dag op een vast tijdstip (bijvoorbeeld na kantoortijd) wordt leeggemaakt. Je krijgt dan een melding.</p>`],
    ['teams', '⚖️ Eerlijke teams', `
      <p>Bij 2 tegen 2 bekijkt KickerArena de drie mogelijke indelingen van de vier gekozen spelers en kiest de indeling waarbij de <b>winkans het dichtst bij 50/50</b> ligt, op basis van ieders rating. Duo's die de laatste wedstrijden al samen speelden, krijgen een klein strafpunt, zodat de teams blijven wisselen.</p>
      <p>De winkans per spel staat bij de volgende partij en boven de tafel. Wie <b>Zwart</b> en wie <b>Wit</b> is, kun je voor de aftrap nog omdraaien met <i>⇄ Kleuren wisselen</i>.</p>
      <p><b>De sterkste kleur.</b> Wint één kleur aan jullie tafel duidelijk vaker dan de andere, dan krijgt het team met de kleinste winkans die kleur. Dat gebeurt pas na 200 gespeelde spellen en alleen als het verschil groter is dan toeval kan verklaren; tot dan bepaalt de volgorde van aanmelden wie Zwart is. De winkans en de rating veranderen er niet door. Het staat erbij onder <i>Volgende partij</i> als de regel is toegepast.</p>`],
    ['match', '🏟️ Een wedstrijd spelen', `
      <p>Op <b>DE TAFEL</b> spelen de poppetjes ondertussen zelf een potje, zonder te scoren: ze vangen de bal op, tikken hem naar elkaar, spelen hem naar voren en de spits schiet op het doel, maar de keeper houdt hem altijd. Voer je een goal of een gewonnen spel in, dan schiet een speler de bal alsnog in het doel en zie je de goal vallen.</p>
      <p>Een wedstrijd bestaat uit <b>${games} ${games === 1 ? 'spel' : 'spellen'}</b> (in te stellen onder <i>Instellingen → Spelregels</i>). Druk op <b>🎬 Aftrap</b> als jullie beginnen; dat mag ook overgeslagen worden.</p>
      <p>De uitslag wordt ${auto ? '<b>per goal</b> bijgehouden als de knoppendoos wordt gebruikt, en anders <b>per spel</b>' : goals ? '<b>per goal</b> bijgehouden' : '<b>per spel</b> bijgehouden'} (ook in te stellen bij Spelregels):</p>
      <ul>
        <li><b>Per spel de winnaar</b>: na elk spel druk je op <b>Zwart wint</b> of <b>Wit wint</b>. Scoorden de verliezers niet? Zet dan eerst <b>🐌 Kruipen</b> aan: zij moeten onder de tafel door, en het telt iets zwaarder mee voor de rating.</li>
        <li><b>Goals live</b>: druk bij elke goal op <b>GOAL ZWART</b> of <b>GOAL WIT</b>; iedereen ziet de stand meebewegen. Een spel is uit bij ${set.goalsToWin} goals. Met ↶ Zwart / ↶ Wit draai je een goal terug.</li>
      </ul>
      <p><b>Vergissing?</b> <i>↶ Vorig spel</i> haalt het laatst ingevoerde spel weer weg.</p>
      <p><b>Geen tijd meer?</b> Met <b>✔ Afronden na spel …</b> stop je: de gespeelde spellen tellen mee, de rest vervalt. Druk je op <b>✖ Annuleren</b> terwijl er al gespeeld is, dan kies je: alleen de open spellen annuleren (gespeelde tellen mee) of de hele wedstrijd annuleren (dan telt niets en gaan de spelers terug in de wachtrij).</p>
      <p><b>Tafelmodus</b> (⛶ rechtsboven de tafel) laat het scorebord groot zien, handig op een tablet naast de tafel. Met <b>Scorebord</b> (het knopje ernaast) wordt je telefoon of tablet een knoppendoos: hetzelfde scherm als het aanraakdoosje, schermvullend, en het scherm blijft aan. Leg hem naast de tafel en tik de goals of de winnaar aan; ✕ rechtsboven sluit het.</p>
      <p><b>🎡 Kermisomroeper</b>: zet hem onder <i>Instellingen → Jij</i> aan op één apparaat bij de tafel, met het geluid aan. Hij roept met kermismuziek bij naam om wie zich aanmeldt (ook voor later), wie aan de tafel moet, de aftrap, goals, wie een spel wint, wie moet kruipen en de winnaars. Zet hem niet op elk apparaat aan, anders roepen ze allemaal tegelijk.</p>
      <p><b>Staat de tafel stil?</b> Op de tafel spelen de poppetjes normaal een potje. Vraagt je apparaat om minder beweging (in Windows: <i>Animatie-effecten</i> uit, ook vaak op een server of via extern bureaublad), dan staat hij stil. Onder <i>Instellingen → Jij</i> zet je de <b>bewegende tafel</b> aan of uit.</p>`],
    ['rating', '📈 Rating en ranglijst', `
      <p>Iedereen begint op <b>1000</b>, met een aparte rating voor 1 tegen 1 en 2 tegen 2. Na elk gespeeld spel gaan de winnaars omhoog en de verliezers omlaag (Elo-systeem). In het kort:</p>
      <ul>
        <li>Win je van sterkere tegenstanders, dan krijg je er meer bij dan andersom.</li>
        <li>Een grote overwinning (kruipen, of een groot doelsaldo als je goals bijhoudt) telt iets zwaarder.</li>
        <li>Nieuwe spelers (minder dan 10 spellen) bewegen sneller, zodat ze snel op hun niveau zitten. Op de ranglijst en in de Hall of Fame tellen ze nog niet mee: een nieuwkomer staat met 1000 meteen boven de helft, en dat zegt nog niets. Met <b>Met nieuwe</b> zie je ze toch, met het label <i>nieuw</i>. Ook hun <b>piekrating</b> telt pas vanaf hun 10e spel.</li>
        <li>In 2 tegen 2 telt de gemiddelde rating van het team.</li>
        <li>Spelen twee even sterke teams 1-1 gelijk, dan blijft iedereen precies staan waar hij stond.</li>
      </ul>
      <p><b>Seizoen of aller tijden.</b> Boven de ranglijst staat een schakelaar: <b>Aller tijden</b> telt elke wedstrijd die ooit gespeeld is, <b>Seizoen</b> alleen die van dit seizoen (standaard vanaf 1 januari; de beheerder kan een andere dag kiezen). Een seizoen wordt helemaal opnieuw geteld: iedereen begint weer op 1000 <i>en weer als nieuwkomer</i>, dus met de snellere K van 32 over de eerste 10 spellen, zodat je binnen een paar potjes weer op je niveau staat. Daardoor staat in de eerste dagen van januari iedereen nog dicht bij elkaar, is de winkans meestal rond de 50% en deelt de server de teams dus willekeuriger in; dat trekt snel bij. Welke ranglijst de arena opent, kiest de beheerder; schakel je zelf, dan geldt dat voor dit bezoek. Er gaat niets verloren: je wedstrijden blijven allemaal staan, en je <b>badges</b> en records worden altijd over alles geteld, dus die raak je op 1 januari niet kwijt. Op je profiel zie je bovendien per week, maand en jaar wat je deed, met dezelfde periode van een jaar eerder ernaast.</p>
      <details><summary><b>Zo wordt het precies berekend</b></summary>
        <p><b>1. De winkans.</b> Bij het begin van de wedstrijd berekent KickerArena de kans dat elk team een spel wint, uit het verschil in rating (in 2 tegen 2: het gemiddelde van de twee spelers):</p>
        <p class="formula">winkans = 1 / (1 + 10<sup>(rating tegenstander − eigen rating) / 400</sup>)</p>
        <p>Gelijke ratings geven 50%. Ben je 100 punten sterker, dan is je winkans 64%; bij 200 punten 76%. Dit is ook de winkans die je bij een wedstrijd ziet.</p>
        <p><b>2. Per spel.</b> Na elk spel verandert je rating met:</p>
        <p class="formula">K × factor × (uitslag − winkans)</p>
        <ul>
          <li><b>uitslag</b> is 1 als je het spel wint en 0 als je het verliest.</li>
          <li><b>K</b> is 20, of 32 voor wie in deze spelvorm nog geen 10 spellen heeft gespeeld.</li>
          <li><b>factor</b> is normaal 1, en 1,25 bij kruipen 🐌. Houd je goals bij, dan hangt hij af van het doelsaldo: 0,75 + 0,5 × doelsaldo ÷ score van de winnaar. 10-0 geeft 1,25, 10-5 geeft 1,0 en 10-9 geeft 0,8.</li>
        </ul>
        <p>De winkans en K liggen vast vanaf het begin van de wedstrijd, ook als er tussendoor een spel gewonnen is. De volgorde van de spellen maakt dus niets uit.</p>
        <p><b>Voorbeelden</b> (K = 20, zonder kruipen):</p>
        <ul>
          <li>1000 tegen 1000: de winnaar van een spel krijgt <b>+10</b>, de verliezer <b>−10</b>. Bij 1-1 kom je dus op 0 uit.</li>
          <li>1100 tegen 1000: de favoriet heeft 64% winkans. Wint hij een spel, dan is dat <b>+7,2</b>; verliest hij er een, dan <b>−12,8</b>. Bij 1-1 verliest de favoriet dus 5,6 punten en wint de underdog er 5,6. Van de favoriet werd immers meer verwacht.</li>
        </ul>
        <p>In 2 tegen 2 krijgen beide spelers van een team dezelfde verandering, behalve als een van de twee nog <i>nieuw</i> is (die heeft K = 32).</p>
      </details>
      <p><b>De ranglijst</b> staat op volgorde van rating, apart voor 2 tegen 2 en 1 tegen 1. Je staat erop zodra je in die spelvorm een spel hebt gespeeld. Toernooiwedstrijden tellen gewoon mee. De rating wordt ook gebruikt om eerlijke teams te maken. Naast de losse spellen zie je ook de hele <b>wedstrijden</b>: hoeveel je er gewonnen (W) en verloren (V) hebt, en gelijk gespeeld (G) als dat voorkomt. Klik op een kolomkop om de tabel op iets anders te sorteren, zoals spellen, gewonnen, verloren, gewonnen wedstrijden of reeks; nog een keer klikken draait de volgorde om. De plaats vooraan en het podium blijven die van de rating. Onder <b>Badges</b> zie je hoeveel badges iemand heeft. De beheerder kan de aantallen spellen en wedstrijden verbergen; dan staat in de Hall of Fame de <i>Scherpschutter</i> (het beste winstpercentage) in plaats van de <i>Tafelvreter</i>.</p>
      <p>1 tegen 1 en 2 tegen 2 zijn twee aparte competities. Ook je <b>vorm</b> (de bolletjes met je laatste spellen) en je <b>reeks</b> (🔥 gewonnen of 🥶 verloren op rij) worden per spelvorm bijgehouden: een verloren duel breekt je 2-tegen-2-reeks niet.</p>
      <p>Wordt een oude uitslag aangepast of verwijderd, dan rekent KickerArena alle ratings opnieuw uit: alle wedstrijden worden op volgorde van tijd opnieuw doorgerekend.</p>`],
    ['king', '👑 Koning 1 tegen 1', `
      <p>Er is altijd één <b>koning van 1 tegen 1</b>. De eerste is de hoogste op de 1 tegen 1-ranglijst. Op de <b>Arena</b> kan iedereen de koning <b>⚔️ uitdagen</b>; er staat één uitdaging tegelijk open. De koning drukt op <b>📣 Nu spelen</b> als het uitkomt. Wie wint, is koning; bij gelijkspel blijft de koning. De wedstrijd telt gewoon mee voor de rating en er valt niemand in.</p>
      <p>De koning raakt de titel ook kwijt door te weigeren, te stoppen, of door 14 dagen niet te spelen of een uitdaging zo lang te laten liggen. De titel gaat dan naar de hoogste op de ranglijst. In een vakantie gebeurt dat niet: er moet in die tijd op minstens 5 dagen gespeeld zijn. Alle koningen staan in de <b>Hall of Fame</b>.</p>`],
    ['tourney', '🏅 Toernooien', `
      <p>Onder <b>Toernooi</b> start je een toernooi. Er loopt er altijd hooguit één tegelijk. Je kiest:</p>
      <ul>
        <li><b>Vaste teams (knock-out)</b>: wie verliest ligt eruit, tot er één team over is. KickerArena maakt de teams zelf eerlijk (de sterkste speler met de zwakste) en zet de favorieten zo dat ze elkaar pas laat tegenkomen. Bij een oneven aantal teams krijgen de sterksten een vrije ronde.</li>
        <li><b>Wisselende teams (rondes)</b>: een aantal rondes; elke ronde worden nieuwe wedstrijden ingedeeld, met spelers met een vergelijkbare stand en zo weinig mogelijk dezelfde partner. Een gewonnen wedstrijd is een punt; wie na de laatste ronde de meeste punten heeft, wint. Zijn er spelers over, dan zit telkens iemand anders een ronde uit. Met een <b>finale</b> erbij spelen na de laatste ronde de beste twee tegen elkaar (2 tegen 2: nummer 1 en 4 tegen 2 en 3); wie die wint, is kampioen.</li>
        <li><b>Wedstrijdlengte</b>: in een toernooi moet elke wedstrijd een winnaar hebben. Bij <i>1 spel</i> beslist één spel, bij <i>best of 3</i> speel je door tot een team 2 spellen heeft gewonnen, bij <i>best of 5</i> tot 3.</li>
      </ul>
      <p>Iedereen meldt zich aan met <b>Ik doe mee</b> (of je voegt spelers toe). Na <b>Start toernooi</b> verschijnt de volgende toernooiwedstrijd op de Arena; roep hem op met <b>Naar de tafel!</b> en speel hem zoals altijd. Toernooiwedstrijden tellen ook mee voor de rating. Een toernooi dat je afbreekt voordat er een wedstrijd is gespeeld, verdwijnt gewoon weer en telt niet mee. Na afloop zie je de <b>eindstand</b> met ieders plaats; eerdere toernooien staan eronder.</p>
      <p><b>Is iemand er niet?</b> Bij een potje dat nog niet begonnen is (ook als het al is opgeroepen) staat <b>🔁 Vervangen</b>. Kies wie er niet is en wie er voor in de plaats speelt. Dat geldt alleen voor dat potje: wie vervangen is, doet daarna gewoon weer mee. Ook iemand die nog niet meedeed kan invallen; die doet daarna mee. Speelt de invaller zelf ook al, dan kies je in een pop-up: <b>ruilen</b> (de twee wisselen van plaats, als hun potje nog niet begonnen is), <b>vervangen</b> (de invaller speelt dit potje erbij) of <b>annuleren</b>. Bij wisselende teams zet je iemand met <b>⏸</b> in de stand op pauze: die wordt bij de volgende rondes niet ingedeeld tot je op ▶ drukt. Bij vaste teams kan een team ook <b>opgeven</b>; de tegenstander gaat dan door. Wat al gespeeld is, blijft altijd staan. Dit kan iedereen die meedoet aan het toernooi.</p>
      <p><b>Iemand even niet te vinden?</b> Met <b>⏭️ Later</b> gaat het potje achteraan en wordt het volgende opgeroepen. Kies je toch een invaller, dan staan de beste keuzes vooraan met 👍: eerst wie deze ronde uitzit, dan wie het minst speelde.</p>`],
    ['history', '📜 Historie aanpassen', `
      <p>Onder <b>Historie</b> staan alle wedstrijden, per dag, met de ratingwijziging per speler. Met ✏️ pas je een uitslag aan (per spel de winnaar, en desgewenst de score), met 🗑️ verwijder je een wedstrijd. Dat kan tot <b>2 uur</b> nadat de uitslag is vastgelegd; daarna staat hij vast en kan alleen de beheerder hem nog aanpassen, in het beheer van de server onder <b>Historie</b>. Een wedstrijd die je achteraf invoert, kun je ook 2 uur lang nog verbeteren, ook als hij eerder gespeeld is.</p>
      <p>Een wedstrijd gespeeld zonder de wachtrij? <b>📝 Wedstrijd invoeren</b> zet hem er alsnog in, ook met een datum in het verleden.</p>`],
    ['fame', '🏛️ Hall of Fame en badges', `
      <p>De <b>Hall of Fame</b> toont de records: koning van de tafel, langste winstreak, de verzamelaar (de meeste badges), grootste verrassing, de sterkste kleur, gouden duo's en de kruiphoek. Onder <b>Kampioenen per jaar</b> staat de top 3 van elk afgelopen jaar; in de eerste twee weken van januari feliciteert de arena de kampioen. Daar staan ook de <b>trofeeën</b> van deze week, maand en dit jaar: 🏆 <i>speler</i> (de meeste spellen gewonnen; bij gelijk aantal het beste winstpercentage), 📈 <i>stijger</i> en 📉 <i>daler</i> (de meeste ratingpunten erbij of eraf, 1 tegen 1 en 2 tegen 2 samen). Is de periode om, dan gaat de trofee naar je profiel. Van 1 december tot en met 31 januari staat op je profiel ook je <b>KickerArena Wrapped</b> (en bovenaan de tafel een melding, tot je hem bekeken hebt): je jaar aan de tafel als een reeks kaarten, met je winst, maatjes, aartsvijand, kruipmeters en wat voor speler je bent. Tik rechts voor de volgende kaart, links voor de vorige, en houd vast om te pauzeren. Op je eigen <b>profiel</b> (klik op je naam) staan je statistieken, ratinggrafiek, beste bondje, nemesis en badges. Er zijn er ${BADGES.length}: voor wie veel wint, voor wie vooral veel speelt, en voor wie het vaak nét niet haalt. Haal je een nieuwe badge, dan krijg je hem met confetti in beeld, en op je profiel staat er <b>NIEUW</b> bij tot je er geweest bent (in de kop van de pagina zie je zolang een bolletje bij je naam). Een badge die je eenmaal hebt, houd je: wie ooit bovenaan of onderaan stond, blijft <i>Koning van de tafel</i> of <i>Bodemschat</i> (dat telt pas als je niet meer <i>nieuw</i> bent, en met minstens 4 zulke spelers op de lijst). Op je profiel staan je badges vooraan; bij de rest zie je hoe ver je bent. Reeksen tellen binnen één spelvorm.</p>
      <div class="badges help-badges">${BADGES.map((b) => `<div class="badge"><span class="ic">${b.ic}</span><div><b>${b.name}</b><small>${b.desc}</small></div></div>`).join('')}</div>`],
    ['notify', '🔔 Meldingen en geluid', `
      <p>Word je opgeroepen, dan verschijnt er een grote melding met geluid. Zet je <i>meldingen</i> aan onder <i>Instellingen</i>, dan krijg je ook een melding van je browser als de pagina op de achtergrond staat (op een iPhone of iPad alleen als KickerArena op het beginscherm staat). Dezelfde melding krijg je als het tijdstip aanbreekt waarop je wilde meedoen. Het geluid (goal, fluitje, fanfare) zet je aan of uit onder <i>Instellingen → Jij</i>.</p>`],
    ['box', '🎛️ Knoppendoos bij de tafel', `
      <p>Bij de tafel kan een <b>knoppendoos</b> staan: een doosje met een <b>aanraakscherm</b>, een accu en geluid. Het toont wie er speelt en de stand, en je tikt gewoon op de knop: <i>Wint</i> of <i>+ Goal</i> bij het team, <i>🐌 Kruipen</i> ertussen (eerst aanzetten, dan op het winnende team tikken, net als op de website), <i>Aftrap</i>, en <i>Vorig potje terug</i> of <i>Goal terug</i> om te verbeteren. Heeft het doosje sensoren in de doelen, dan telt het de goals vanzelf.</p>
      <p>Geen doosje? Met <b>Scorebord</b> (het knopje naast de tafelmodus) wordt een telefoon of tablet hetzelfde scherm.</p>
      <p>Alles wat je op het doosje doet zie je meteen op de website en in de webapp, en andersom.</p>`],
    ['net', '📡 Verbinding en privacy', `
      <p>De server en de apps praten met elkaar via vier gratis, publieke internetdiensten (MQTT-brokers). De server zit op alle vier; een app of de webapp gebruikt er twee tegelijk en houdt de andere in reserve. Valt er een weg, dan neemt de volgende het over: zolang er één werkt, werkt KickerArena. Er hoeven op internet geen poorten open; alles gaat via uitgaand internet. Alle berichten zijn <b>versleuteld</b>: de brokers zien alleen onleesbare data.</p>
      <p>De server en de webapp vinden elkaar met de <b>koppelcode</b> (zoiets als <code>K7XQ-3MWD-9HTA</code>). De server maakt die zelf, één keer. De webapp vraagt er de eerste keer om en onthoudt hem. De code staat in het beheervenster van de server en op de website onder <i>Instellingen</i>, met een QR-code die de webapp meteen gekoppeld opent. Uit de code wordt de sleutel én de naam van het kanaal berekend, dus meerdere servers kunnen naast elkaar werken zonder elkaar te zien.</p>
      <p>De <b>webapp</b> is dezelfde interface als gewone webpagina op internet, voor wie geen app kan of wil installeren (ook op een iPhone of iPad). ${isHosted ? 'Die gebruik je nu. ' : ''}Hij praat net als de apps via de brokers met de server. De koppelcode wordt in de browser onthouden: op een gedeelde computer wis je hem met <i>Instellingen → Verbinding → Vergeten</i>. Met de QR-code daar zet je de webapp gekoppeld op een ander apparaat. Via het menu van je browser (<i>Installeren</i> of <i>Zet op beginscherm</i>) opent hij als een app.</p>
      <p>De <b>website</b> komt rechtstreeks van de server op het lokale netwerk. ${isWeb ? 'Herstart de server, dan maakt deze pagina vanzelf opnieuw verbinding.' : ''} In de apps en de webapp zie je bovenin de status: <i>🔒 Live · 2 brokers</i> of <i>⚡ Live · direct</i> betekent dat alles goed is. Onder <i>Instellingen → Verbinding</i> zie je hoe je verbonden bent, en per broker of hij verbonden is, in reserve staat of niet bereikbaar is.</p>
      <p>De server draait op één pc en heeft een eigen <b>beheerscherm</b>: wie er verbonden is, de website-instellingen, back-ups (elke dag automatisch) en export en import van alle gegevens, bijvoorbeeld om naar een nieuwe versie over te stappen.</p>`],
    ['server', '🖥️ Beheer van de server', `
      <p>Het beheer (verbindingen, back-ups, import en export, instellingen, en de historie waarin je ook oudere uitslagen aanpast of verwijdert) staat in het venster van de server. Alle serverinstellingen staan daar en zijn alleen daar te wijzigen, nooit vanuit een app of de website.</p>
      <ul>
        <li><b>Beheer vanaf een andere pc</b>: met een eigen poort en een beheerwachtwoord. Het gaat over gewoon http op het lokale netwerk, dus gebruik het alleen op een netwerk dat je vertrouwt.</li>
        <li><b>Als service</b>: de server start dan vanzelf met de computer (Windows-service of systemd op Linux). Het beheer open je dan met het beheerwachtwoord: op de servercomputer via <code>http://localhost:47829</code>, en vanaf een andere computer via het adres van de server met de poort die je bij <b>Beheer via het netwerk</b> hebt ingesteld. De service draait met beperkte rechten: op Windows onder een eigen account (<i>NT SERVICE\\KickerArena</i>) dat alleen bij het programma en de gegevensmap mag, op Linux als de gebruiker die hem met <code>sudo</code> installeerde. Een service van vóór versie 1.10.1 draait nog als <i>LocalSystem</i> of <i>root</i>: verwijder hem en installeer hem opnieuw. Op Linux verwijder je de service met <code>sudo kickerarena-server -uninstall-service</code>.</li>
        <li><b>Beheer in de browser</b>: je blijft aangemeld als de server herstart, en de pagina maakt dan vanzelf weer verbinding.</li>
        <li><b>Beschadigde gegevens</b>: kan de server zijn gegevens niet lezen, dan gaat hij verder met de laatste goede dagelijkse back-up en meldt dat in het beheer. Het beschadigde bestand blijft bewaard.</li>
        <li><b>Webapp op internet</b>: de server onthoudt het adres van de eerste webapp die verbinding maakt; spelers zien het bij <i>Instellingen → Website</i>. Onder <i>Instellingen</i> vul je zo nodig een ander adres in.</li>
        <li><b>Verbonden</b>: in het overzicht zie je per verbinding wat het is: ${GITHUB} webapp, ${GLOBE} browser of 🎛️ knoppendoos.</li>
        <li><b>Logboek</b>: elke actie komt erin met de naam van wie hem deed en over wie het gaat. Het wordt standaard 90 dagen bewaard; dat is instelbaar.</li>
      </ul>`],
    ['safe', '🔒 Veiligheid', `
      <p><b>Kan iemand via internet bij de server-pc komen?</b> Nee. De server en de apps maken zelf verbinding naar buiten, met de brokers; er staat voor KickerArena geen poort open op internet. De berichten zijn versleuteld met AES-256 en een sleutel die uit de koppelcode wordt berekend. Een bericht dat niet met die sleutel is gemaakt, gooit de server weg; de brokers kunnen niets lezen en niets namaken.</p>
      <p><b>Wat kan iemand mét de koppelcode?</b> Alles wat een speler kan: spelers en uitslagen zien, wedstrijden invoeren, en ze kort daarna aanpassen of verwijderen, de titel veranderen en een melding sturen via <i>Help</i>. Meer niet: de server kent alleen deze vaste spelopdrachten. Bestanden op de pc, programma's starten of het beheer (wachtwoord, service, GitHub-token, nieuwe koppelcode, back-up terugzetten) zijn via de koppelcode niet te bereiken. Het GitHub-token gaat nooit naar de apps. Elke opdracht wordt maar één keer uitgevoerd: een kopie van een oud bericht die later nog eens langskomt, wordt genegeerd.</p>
      <p><b>Behandel de koppelcode als een wachtwoord</b> van de competitie: deel hem alleen met wie meedoet en zet hem niet in een openbare chat of op een schermafbeelding. Uitgelekt? Maak in het beheervenster een nieuwe (zie <i>Vragen en tips</i>). Ging er iets mis met de uitslagen, dan staat elke wijziging in het logboek en zet je een back-up van de server terug.</p>
      <p><b>De website en het beheer op afstand</b> gaan over gewoon http, zonder versleuteling; Wie de website van de server opent, ziet ook de koppelcode. Houd die poorten daarom alleen bereikbaar op het interne netwerk of via een VPN, en nooit rechtstreeks vanaf internet. Kies voor het beheer een sterk wachtwoord dat je nergens anders gebruikt; na vijf foute pogingen moet je een minuut wachten.</p>
      <p><b>Als service</b> draait de server met zo weinig rechten als hij nodig heeft (zie <i>Beheer van de server</i>). Mocht iemand ooit toch een gat in de server vinden, dan kan die nog steeds niet bij de rest van de computer.</p>
      <p><b>De webapp</b> op internet bestaat alleen uit de pagina's zelf; zonder koppelcode kan hij niets met je server. De code wordt in de browser onthouden: op een gedeelde computer wis je hem met <i>Instellingen → Verbinding → Vergeten</i>.</p>`],
    ['faq', '💡 Vragen en tips', `
      <details><summary><b>Bovenin staat "Zoekt de server…"</b></summary><p>De webapp vindt de server niet. Draait <i>KickerArena-Server</i> op de server-pc, en heeft die internet? Klopt de koppelcode? Controleer die onder <i>Instellingen → Verbinding → Wijzigen</i> en vergelijk met de code in het beheervenster van de server. Met de verkeerde code zie je de server nooit; na 25 seconden krijg je de keuze om opnieuw te proberen of een andere code in te vullen. Zodra alles klopt, gaat het vanzelf verder.</p></details>
      <details><summary><b>De koppelcode is kwijt of moet veranderen</b></summary><p>De code staat op de website van de server (<i>Instellingen</i>) en in het beheervenster. Een nieuwe code, bijvoorbeeld omdat de oude is uitgelekt? In het beheervenster, bij de koppelcode: <b>Nieuwe code…</b>. De oude code werkt dan meteen niet meer. Wie de webapp gebruikt, vult de nieuwe code in bij <i>Instellingen → Verbinding → Wijzigen</i>; wie de website van de server gebruikt merkt er niets van.</p></details>
      <details><summary><b>Hoe wissel ik van speler?</b></summary><p>Onder <i>Instellingen → Jij → Wisselen</i>. Kies <i>Alleen kijken</i> als je niet meespeelt.</p></details>
      <details><summary><b>Wie mag uitslagen aanpassen?</b></summary><p>Iedereen, tot 2 uur nadat de uitslag is vastgelegd; daarna alleen de beheerder, in het beheer van de server. Er zit geen wachtwoord op: het is van en voor het team. Elke wijziging komt in het logboek van de server, en de server maakt elke dag een back-up.</p></details>
      <details><summary><b>Iemand is weg terwijl hij opgeroepen is</b></summary><p>Wie is opgeroepen kan zelf <b>5 min uitstel</b> vragen, een <b>ander tijdstip</b> kiezen of <b>Ik kan niet</b> aangeven; dan valt de eerstvolgende in de rij in (zie <i>Aanmelden en de wachtrij</i>). Reageert iemand helemaal niet, annuleer dan de wedstrijd: de spelers komen terug op hun oude plek in de wachtrij. Haal de afwezige eruit met ✕.</p></details>
      <details><summary><b>Kan ik op mijn telefoon meedoen?</b></summary><p>Ja. Via de website van de server op het lokale netwerk, of met de webapp als je beheerder die heeft klaargezet (ook op een iPhone). Alles werkt daar hetzelfde.</p></details>`],
  ];
  if (S.state?.feedback) parts.push(['melden', '📮 Probleem of idee melden', reportForm()]);
  return `<h1 class="page">❓ Help <small>hoe KickerArena werkt</small></h1>
    <div class="help">
      <nav class="card help-toc"><h2>📚 Inhoud</h2>${parts.map(([id, t]) => `<a href="#/help" data-jump="h-${id}">${t}</a>`).join('')}</nav>
      <div class="help-body">${parts.map(([id, t, b]) => sec(id, t, b)).join('')}</div>
    </div>`;
}

// A report goes to the server, which turns it into a GitHub issue. The
// fields are data-static so a live update does not wipe what was typed.
function reportForm() {
  if (!me()) return '<p>Kies eerst wie je bent (<i>Instellingen → Jij</i>), dan kun je hier een probleem of idee melden.</p>';
  return `<p>Werkt er iets niet, of heb je een idee? Laat het hier weten. Je melding komt bij de beheerder terecht, met je naam en je versie van KickerArena erbij.</p>
    <form data-form="report" class="col report">
      <div class="row kinds">
        <label class="kind"><input type="radio" name="kind" value="bug" data-static checked> 🐞 Er werkt iets niet</label>
        <label class="kind"><input type="radio" name="kind" value="idea" data-static> 💡 Idee of wens</label>
      </div>
      <label class="f">Titel <input type="text" name="title" maxlength="100" data-static placeholder="Kort, bijvoorbeeld: de wachtrij doet raar na een goal"></label>
      <label class="f">Wat gebeurde er, of wat zou je willen? <textarea name="text" rows="5" maxlength="4000" data-static placeholder="Wat deed je, wat verwachtte je en wat gebeurde er?"></textarea></label>
      <div class="row"><button class="btn primary" type="submit">📮 Versturen</button></div>
    </form>`;
}
