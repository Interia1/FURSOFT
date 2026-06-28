const express = require('express');
const router = express.Router();
const db = require('../db/schema');

// GET all
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT z.*,
           (SELECT COUNT(*) FROM zakazky WHERE zakaznik_id = z.id) AS pocet_zakaziek
    FROM zakaznici z
    ORDER BY z.priezvisko, z.meno
  `).all();
  res.json(rows);
});

// GET one
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM zakaznici WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Zákazník nenájdený' });
  res.json(row);
});

// CREATE
router.post('/', (req, res) => {
  const { meno, priezvisko, firma, telefon, email, adresa, poznamka } = req.body;
  if (!meno || !priezvisko) return res.status(400).json({ error: 'Meno a priezvisko sú povinné' });
  const result = db.prepare(
    'INSERT INTO zakaznici (meno, priezvisko, firma, telefon, email, adresa, poznamka) VALUES (?,?,?,?,?,?,?)'
  ).run(meno, priezvisko, firma || null, telefon || null, email || null, adresa || null, poznamka || null);
  res.status(201).json({ id: result.lastInsertRowid });
});

// UPDATE
router.put('/:id', (req, res) => {
  const { meno, priezvisko, firma, telefon, email, adresa, poznamka } = req.body;
  if (!meno || !priezvisko) return res.status(400).json({ error: 'Meno a priezvisko sú povinné' });
  const result = db.prepare(
    'UPDATE zakaznici SET meno=?, priezvisko=?, firma=?, telefon=?, email=?, adresa=?, poznamka=? WHERE id=?'
  ).run(meno, priezvisko, firma || null, telefon || null, email || null, adresa || null, poznamka || null, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Zákazník nenájdený' });
  res.json({ ok: true });
});

// DELETE
router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM zakaznici WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Zákazník nenájdený' });
  res.json({ ok: true });
});

module.exports = router;
