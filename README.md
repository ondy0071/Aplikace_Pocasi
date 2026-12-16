# Aplikace Počasí

Mobilní a webová aplikace vytvořená pomocí Ionic a Angularu. Uživatel může sledovat aktuální počasí a předpověď podle své GPS polohy nebo vyhledaného města, ukládat si oblíbená místa do cloudu pod vlastním účtem a prohlížet přehled svátků.

## Funkce

* Zobrazení aktuálního počasí (teplota, stav počasí, vítr a další údaje) a vícedenní předpovědi.
* Získání aktuální polohy zařízení přes Capacitor Geolocation (`ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`); pokud se polohu nepodaří zjistit nebo není povolena, použije se záložní lokalita.
* Vyhledávání a našeptávání měst přes Open-Meteo Geocoding API.
* Přihlašování a registrace uživatelů pomocí e-mailu a hesla přes Firebase Authentication.
* Ukládání, načítání a mazání oblíbených míst v Cloud Firestore odděleně pro každého přihlášeného uživatele, včetně rychlého otevření počasí pro uložené místo.
* Přehled svátků v samostatné záložce navigace.
* Responzivní tmavé rozhraní navržené pro mobilní zařízení s vlastní ikonou aplikace vygenerovanou přes `@capacitor/assets`.

## Použité technologie

* Ionic, Angular a TypeScript – uživatelské rozhraní a aplikační logika.
* Capacitor – běh aplikace jako nativní mobilní aplikace; plugin `@capacitor/geolocation` pro získání polohy.
* Firebase Authentication – správa uživatelských účtů a přihlašování; Cloud Firestore – synchronizace oblíbených míst v cloudu.
* Open-Meteo Forecast API a Geocoding API – předpověď počasí a vyhledávání souřadnic měst.
* SCSS – styly a barevné schéma aplikace.
* Vitest – unit testy; Playwright – end-to-end testy.

## Předpoklady

* Nainstalovaný Node.js a npm.
* Pro Android aplikaci také Android Studio a Android SDK.
* Pro cloudovou synchronizaci musí být ve Firebase projektu povolené přihlašování e-mailem a heslem a vytvořená databáze Cloud Firestore. Konfigurace Firebase je v `src/environments/environment.ts` (a `environment.prod.ts`) a inicializace v `src/app/firebase.client.ts`.

## Instalace a spuštění

V kořenové složce projektu:

```bash
npm install
npm start