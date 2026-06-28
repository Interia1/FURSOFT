const express = require('express');
const router = express.Router();
const db = require('../db/schema');

// GET all
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM materialy ORDER BY nazov').all();
  res.json(rows);
});

// GET one
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM materialy WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Materiál nenájdený' });
  res.json(row);
});

// CREATE
router.post('/', (req, res) => {
  const { nazov, popis, jednotka, cena_za_jednotku, sklad_mnozstvo, dodavatel, poznamka } = req.body;
  if (!nazov) return res.status(400).json({ error: 'Názov materiálu je povinný' });
  const result = db.prepare(
    'INSERT INTO materialy (nazov, popis, jednotka, cena_za_jednotku, sklad_mnozstvo, dodavatel, poznamka) VALUES (?,?,?,?,?,?,?)'
  ).run(nazov, popis || null, jednotka || 'ks', cena_za_jednotku || 0, sklad_mnozstvo || 0, dodavatel || null, poznamka || null);
  res.status(201).json({ id: result.lastInsertRowid });
});

// UPDATE
router.put('/:id', (req, res) => {
  const { nazov, popis, jednotka, cena_za_jednotku, sklad_mnozstvo, dodavatel, poznamka } = req.body;
  if (!nazov) return res.status(400).json({ error: 'Názov materiálu je povinný' });
  const result = db.prepare(
    'UPDATE materialy SET nazov=?, popis=?, jednotka=?, cena_za_jednotku=?, sklad_mnozstvo=?, dodavatel=?, poznamka=? WHERE id=?'
  ).run(nazov, popis || null, jednotka || 'ks', cena_za_jednotku || 0, sklad_mnozstvo || 0, dodavatel || null, poznamka || null, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Materiál nenájdený' });
  res.json({ ok: true });
});

// DELETE
router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM materialy WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Materiál nenájdený' });
  res.json({ ok: true });
});

module.exports = router;
