# FURSOFT 🪵

**Kompletný softvér pre nábytkárov** – správa zákazníkov, zákaziek, materiálov, faktúr a cenníka v jednej aplikácii.

## Funkcie

| Modul | Popis |
|---|---|
| 📊 **Dashboard** | Prehľad aktívnych zákaziek, počtu zákazníkov, nevyplatených faktúr |
| 👥 **Zákazníci** | Správa zákazníkov – meno, firma, kontakty, história zákaziek |
| 📋 **Zákazky** | Evidencia zákaziek s položkami, stavmi a termínmi |
| 🏗️ **Materiály** | Skladová evidencia materiálov s cenami a dodávateľmi |
| 🧾 **Faktúry** | Vystavovanie faktúr s DPH, automatické číslovanie, tlač |
| 💰 **Cenník** | Správa cenníka služieb a výrobkov podľa kategórií |
| 🧮 **Kalkulátor** | Rýchla cenová kalkulácia zákazky s maržou a DPH |

## Inštalácia a spustenie

### Požiadavky
- Node.js 18+

### Kroky

```bash
# Klonujte repozitár
git clone https://github.com/Interia1/FURSOFT.git
cd FURSOFT

# Nainštalujte závislosti
npm install

# Spustite aplikáciu
npm start
```

Aplikácia beží na **http://localhost:3000**

### Vývojový režim (auto-reload)

```bash
npm run dev
```

## Technológie

- **Backend**: Node.js + Express 5
- **Databáza**: SQLite (better-sqlite3) – lokálny súbor `fursoft.db`
- **Frontend**: čisté HTML5 / CSS3 / Vanilla JavaScript (žiadne externé knižnice)

## Štruktúra projektu

```
FURSOFT/
├── server.js           # Express server + API endpointy
├── db/
│   └── schema.js       # Databázová schéma a inicializácia
├── routes/
│   ├── zakaznici.js    # API – zákazníci
│   ├── zakazky.js      # API – zákazky
│   ├── materialy.js    # API – materiály
│   ├── faktury.js      # API – faktúry
│   └── cennik.js       # API – cenník
└── public/
    ├── index.html      # SPA shell
    ├── css/style.css   # Štýly
    └── js/
        ├── api.js      # HTTP klient
        ├── utils.js    # Pomocné funkcie
        ├── router.js   # Hash router
        └── pages/      # Moduly pre každú stránku
```

## API

| Metóda | Endpoint | Popis |
|---|---|---|
| GET | `/api/stats` | Štatistiky pre dashboard |
| GET/POST/PUT/DELETE | `/api/zakaznici` | Zákazníci |
| GET/POST/PUT/DELETE | `/api/zakazky` | Zákazky |
| GET/POST/PUT/DELETE | `/api/materialy` | Materiály |
| GET/POST/PUT/DELETE | `/api/faktury` | Faktúry |
| GET/POST/PUT/DELETE | `/api/cennik` | Cenník |
