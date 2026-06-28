const express = require('express');
const router = express.Router();
const db = require('../db/schema');

// GET all with customer name
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT z.*,
           zn.meno || ' ' || zn.priezvisko AS zakaznik_meno,
           zn.firma AS zakaznik_firma
    FROM zakazky z
    LEFT JOIN zakaznici zn ON zn.id = z.zakaznik_id
    ORDER BY z.created_at DESC
  `).all();
  res.json(rows);
});

// GET one with items
router.get('/:id', (req, res) => {
  const row = db.prepare(`
    SELECT z.*,
           zn.meno || ' ' || zn.priezvisko AS zakaznik_meno,
           zn.firma AS zakaznik_firma
    FROM zakazky z
    LEFT JOIN zakaznici zn ON zn.id = z.zakaznik_id
    WHERE z.id = ?
  `).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Zákazka nenájdená' });
  row.polozky = db.prepare('SELECT * FROM zakazky_polozky WHERE zakazka_id = ?').all(req.params.id);
  res.json(row);
});

// CREATE
router.post('/', (req, res) => {
  const { zakaznik_id, nazov, popis, datum_od, datum_do, stav, poznamka, polozky } = req.body;
  if (!nazov) return res.status(400).json({ error: 'Názov zákazky je povinný' });

  const insertZakazka = db.prepare(
    'INSERT INTO zakazky (zakaznik_id, nazov, popis, datum_od, datum_do, stav, poznamka) VALUES (?,?,?,?,?,?,?)'
  );
  const insertPolozka = db.prepare(
    'INSERT INTO zakazky_polozky (zakazka_id, popis, mnozstvo, jednotka, cena_za_jednotku) VALUES (?,?,?,?,?)'
  );
  const updateCena = db.prepare('UPDATE zakazky SET cena_celkom = (SELECT COALESCE(SUM(celkova_cena),0) FROM zakazky_polozky WHERE zakazka_id = ?) WHERE id = ?');

  const run = db.transaction(() => {
    const result = insertZakazka.run(
      zakaznik_id || null, nazov, popis || null, datum_od || null,
      datum_do || null, stav || 'nova', poznamka || null
    );
    const zakazkaId = result.lastInsertRowid;
    if (Array.isArray(polozky)) {
      for (const p of polozky) {
        insertPolozka.run(zakazkaId, p.popis, p.mnozstvo || 1, p.jednotka || 'ks', p.cena_za_jednotku || 0);
      }
    }
    updateCena.run(zakazkaId, zakazkaId);
    return zakazkaId;
  });

  const id = run();
  res.status(201).json({ id });
});

// UPDATE
router.put('/:id', (req, res) => {
  const { zakaznik_id, nazov, popis, datum_od, datum_do, stav, poznamka, polozky } = req.body;
  if (!nazov) return res.status(400).json({ error: 'Názov zákazky je povinný' });

  const existing = db.prepare('SELECT id FROM zakazky WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Zákazka nenájdená' });

  const updateZakazka = db.prepare(
    'UPDATE zakazky SET zakaznik_id=?, nazov=?, popis=?, datum_od=?, datum_do=?, stav=?, poznamka=? WHERE id=?'
  );
  const deletePolozky = db.prepare('DELETE FROM zakazky_polozky WHERE zakazka_id = ?');
  const insertPolozka = db.prepare(
    'INSERT INTO zakazky_polozky (zakazka_id, popis, mnozstvo, jednotka, cena_za_jednotku) VALUES (?,?,?,?,?)'
  );
  const updateCena = db.prepare('UPDATE zakazky SET cena_celkom = (SELECT COALESCE(SUM(celkova_cena),0) FROM zakazky_polozky WHERE zakazka_id = ?) WHERE id = ?');

  db.transaction(() => {
    updateZakazka.run(zakaznik_id || null, nazov, popis || null, datum_od || null, datum_do || null, stav || 'nova', poznamka || null, req.params.id);
    deletePolozky.run(req.params.id);
    if (Array.isArray(polozky)) {
      for (const p of polozky) {
        insertPolozka.run(req.params.id, p.popis, p.mnozstvo || 1, p.jednotka || 'ks', p.cena_za_jednotku || 0);
      }
    }
    updateCena.run(req.params.id, req.params.id);
  })();

  res.json({ ok: true });
});

// DELETE
router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM zakazky WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Zákazka nenájdená' });
  res.json({ ok: true });
});

module.exports = router;
