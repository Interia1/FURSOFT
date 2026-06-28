const express = require('express');
const router = express.Router();
const db = require('../db/schema');

// GET all
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM cennik ORDER BY kategoria, nazov').all();
  res.json(rows);
});

// GET one
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM cennik WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Položka cenníka nenájdená' });
  res.json(row);
});

// CREATE
router.post('/', (req, res) => {
  const { nazov, popis, jednotka, cena, kategoria } = req.body;
  if (!nazov) return res.status(400).json({ error: 'Názov je povinný' });
  const result = db.prepare(
    'INSERT INTO cennik (nazov, popis, jednotka, cena, kategoria) VALUES (?,?,?,?,?)'
  ).run(nazov, popis || null, jednotka || 'ks', cena || 0, kategoria || 'Ostatné');
  res.status(201).json({ id: result.lastInsertRowid });
});

// UPDATE
router.put('/:id', (req, res) => {
  const { nazov, popis, jednotka, cena, kategoria } = req.body;
  if (!nazov) return res.status(400).json({ error: 'Názov je povinný' });
  const result = db.prepare(
    'UPDATE cennik SET nazov=?, popis=?, jednotka=?, cena=?, kategoria=? WHERE id=?'
  ).run(nazov, popis || null, jednotka || 'ks', cena || 0, kategoria || 'Ostatné', req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Položka nenájdená' });
  res.json({ ok: true });
});

// DELETE
router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM cennik WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Položka nenájdená' });
  res.json({ ok: true });
});

module.exports = router;
