# Aplikace Počasí (pocasi-app)

Mobilní a webová aplikace postavená na **Ionic** a **Angular** s napojením na **Open-Meteo REST API**, **Firebase Authentication**, **Cloud Firestore** a **Capacitor** pro běh na Androidu.

## Hlavní funkce
- **Počasí (Tab 1):** Aktuální počasí, vyhledávání měst přes Open-Meteo Geocoding API, aktuální poloha a ukládání oblíbených míst.
- **Oblíbená místa (Tab 2):** Synchronizace položek uživatele v Cloud Firestore, otevření počasí pro místo, mazání a odhlášení.
- **Svátky (Tab 3):** Přehled svátků.
- **Vlastní ikony:** Vygenerováno pro Android přes @capacitor/assets.

## Sestavení APK
1. ionic build
2. npx cap sync android
3. V android: .\gradlew assembleDebug (výstup: android/app/build/outputs/apk/debug/app-debug.apk)
