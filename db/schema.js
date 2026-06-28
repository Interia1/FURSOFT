const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'fursoft.db');

const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS zakaznici (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    meno        TEXT NOT NULL,
    priezvisko  TEXT NOT NULL,
    firma       TEXT,
    telefon     TEXT,
    email       TEXT,
    adresa      TEXT,
    poznamka    TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE IF NOT EXISTS zakazky (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    zakaznik_id   INTEGER REFERENCES zakaznici(id) ON DELETE SET NULL,
    nazov         TEXT NOT NULL,
    popis         TEXT,
    datum_od      TEXT,
    datum_do      TEXT,
    stav          TEXT NOT NULL DEFAULT 'nova' CHECK(stav IN ('nova','prebieha','dokoncena','odovzdana','storno')),
    cena_celkom   REAL NOT NULL DEFAULT 0,
    poznamka      TEXT,
    created_at    TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE IF NOT EXISTS zakazky_polozky (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    zakazka_id         INTEGER NOT NULL REFERENCES zakazky(id) ON DELETE CASCADE,
    popis              TEXT NOT NULL,
    mnozstvo           REAL NOT NULL DEFAULT 1,
    jednotka           TEXT NOT NULL DEFAULT 'ks',
    cena_za_jednotku   REAL NOT NULL DEFAULT 0,
    celkova_cena       REAL GENERATED ALWAYS AS (ROUND(mnozstvo * cena_za_jednotku, 2)) STORED
  );

  CREATE TABLE IF NOT EXISTS materialy (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    nazov              TEXT NOT NULL,
    popis              TEXT,
    jednotka           TEXT NOT NULL DEFAULT 'ks',
    cena_za_jednotku   REAL NOT NULL DEFAULT 0,
    sklad_mnozstvo     REAL NOT NULL DEFAULT 0,
    dodavatel          TEXT,
    poznamka           TEXT,
    created_at         TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE IF NOT EXISTS faktury (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    zakazka_id         INTEGER REFERENCES zakazky(id) ON DELETE SET NULL,
    zakaznik_id        INTEGER REFERENCES zakaznici(id) ON DELETE SET NULL,
    cislo_faktury      TEXT NOT NULL UNIQUE,
    datum_vystavenia   TEXT NOT NULL DEFAULT (date('now','localtime')),
    datum_splatnosti   TEXT NOT NULL,
    stav               TEXT NOT NULL DEFAULT 'vystavena' CHECK(stav IN ('vystavena','zaplatena','po_splatnosti','storno')),
    suma_bez_dph       REAL NOT NULL DEFAULT 0,
    dph_sadzba         REAL NOT NULL DEFAULT 20,
    suma_celkom        REAL NOT NULL DEFAULT 0,
    poznamka           TEXT,
    created_at         TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE IF NOT EXISTS faktury_polozky (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    faktura_id         INTEGER NOT NULL REFERENCES faktury(id) ON DELETE CASCADE,
    popis              TEXT NOT NULL,
    mnozstvo           REAL NOT NULL DEFAULT 1,
    jednotka           TEXT NOT NULL DEFAULT 'ks',
    cena_za_jednotku   REAL NOT NULL DEFAULT 0,
    celkova_cena       REAL GENERATED ALWAYS AS (ROUND(mnozstvo * cena_za_jednotku, 2)) STORED
  );

  CREATE TABLE IF NOT EXISTS cennik (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    nazov     TEXT NOT NULL,
    popis     TEXT,
    jednotka  TEXT NOT NULL DEFAULT 'ks',
    cena      REAL NOT NULL DEFAULT 0,
    kategoria TEXT NOT NULL DEFAULT 'Ostatné'
  );
`);

module.exports = db;
