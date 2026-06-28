const express = require('express');
const router = express.Router();
const db = require('../db/schema');

function nextInvoiceNumber() {
  const year = new Date().getFullYear();
  const prefix = String(year);
  const last = db.prepare(
    "SELECT cislo_faktury FROM faktury WHERE cislo_faktury LIKE ? ORDER BY id DESC LIMIT 1"
  ).get(`${prefix}%`);
  if (!last) return `${prefix}0001`;
  const suffix = last.cislo_faktury.slice(prefix.length);
  const seq = /^\d+$/.test(suffix) ? parseInt(suffix, 10) + 1 : 1;
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

// GET all with customer name
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT f.*,
           zn.meno || ' ' || zn.priezvisko AS zakaznik_meno,
           zn.firma AS zakaznik_firma,
           z.nazov AS zakazka_nazov
    FROM faktury f
    LEFT JOIN zakaznici zn ON zn.id = f.zakaznik_id
    LEFT JOIN zakazky z ON z.id = f.zakazka_id
    ORDER BY f.created_at DESC
  `).all();
  res.json(rows);
});

// GET one with items
router.get('/:id', (req, res) => {
  const row = db.prepare(`
    SELECT f.*,
           zn.meno || ' ' || zn.priezvisko AS zakaznik_meno,
           zn.firma AS zakaznik_firma,
           zn.adresa AS zakaznik_adresa,
           zn.email AS zakaznik_email,
           zn.telefon AS zakaznik_telefon,
           z.nazov AS zakazka_nazov
    FROM faktury f
    LEFT JOIN zakaznici zn ON zn.id = f.zakaznik_id
    LEFT JOIN zakazky z ON z.id = f.zakazka_id
    WHERE f.id = ?
  `).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Faktúra nenájdená' });
  row.polozky = db.prepare('SELECT * FROM faktury_polozky WHERE faktura_id = ?').all(req.params.id);
  res.json(row);
});

// CREATE
router.post('/', (req, res) => {
  const { zakazka_id, zakaznik_id, datum_splatnosti, stav, suma_bez_dph, dph_sadzba, poznamka, polozky } = req.body;
  if (!datum_splatnosti) return res.status(400).json({ error: 'Dátum splatnosti je povinný' });

  const cislo = nextInvoiceNumber();
  const sadzba = dph_sadzba !== undefined ? dph_sadzba : 20;
  const suma = suma_bez_dph || 0;
  const sumaSDph = Math.round(suma * (1 + sadzba / 100) * 100) / 100;

  const insertFaktura = db.prepare(
    'INSERT INTO faktury (zakazka_id, zakaznik_id, cislo_faktury, datum_splatnosti, stav, suma_bez_dph, dph_sadzba, suma_celkom, poznamka) VALUES (?,?,?,?,?,?,?,?,?)'
  );
  const insertPolozka = db.prepare(
    'INSERT INTO faktury_polozky (faktura_id, popis, mnozstvo, jednotka, cena_za_jednotku) VALUES (?,?,?,?,?)'
  );

  const run = db.transaction(() => {
    const result = insertFaktura.run(
      zakazka_id || null, zakaznik_id || null, cislo, datum_splatnosti,
      stav || 'vystavena', suma, sadzba, sumaSDph, poznamka || null
    );
    const fakturaId = result.lastInsertRowid;
    if (Array.isArray(polozky)) {
      for (const p of polozky) {
        insertPolozka.run(fakturaId, p.popis, p.mnozstvo || 1, p.jednotka || 'ks', p.cena_za_jednotku || 0);
      }
    }
    return fakturaId;
  });

  const id = run();
  res.status(201).json({ id, cislo_faktury: cislo });
});

// UPDATE
router.put('/:id', (req, res) => {
  const { zakazka_id, zakaznik_id, datum_splatnosti, stav, suma_bez_dph, dph_sadzba, poznamka, polozky } = req.body;
  const existing = db.prepare('SELECT id FROM faktury WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Faktúra nenájdená' });

  const sadzba = dph_sadzba !== undefined ? dph_sadzba : 20;
  const suma = suma_bez_dph || 0;
  const sumaSDph = Math.round(suma * (1 + sadzba / 100) * 100) / 100;

  const updateFaktura = db.prepare(
    'UPDATE faktury SET zakazka_id=?, zakaznik_id=?, datum_splatnosti=?, stav=?, suma_bez_dph=?, dph_sadzba=?, suma_celkom=?, poznamka=? WHERE id=?'
  );
  const deletePolozky = db.prepare('DELETE FROM faktury_polozky WHERE faktura_id = ?');
  const insertPolozka = db.prepare(
    'INSERT INTO faktury_polozky (faktura_id, popis, mnozstvo, jednotka, cena_za_jednotku) VALUES (?,?,?,?,?)'
  );

  db.transaction(() => {
    updateFaktura.run(zakazka_id || null, zakaznik_id || null, datum_splatnosti, stav || 'vystavena', suma, sadzba, sumaSDph, poznamka || null, req.params.id);
    deletePolozky.run(req.params.id);
    if (Array.isArray(polozky)) {
      for (const p of polozky) {
        insertPolozka.run(req.params.id, p.popis, p.mnozstvo || 1, p.jednotka || 'ks', p.cena_za_jednotku || 0);
      }
    }
  })();

  res.json({ ok: true });
});

// DELETE
router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM faktury WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Faktúra nenájdená' });
  res.json({ ok: true });
});

module.exports = router;
