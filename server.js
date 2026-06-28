const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');
const db = require('./db/schema');

const app = express();
const PORT = process.env.PORT || 3000;

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api', apiLimiter);

// Routes
app.use('/api/zakaznici', require('./routes/zakaznici'));
app.use('/api/zakazky',   require('./routes/zakazky'));
app.use('/api/materialy', require('./routes/materialy'));
app.use('/api/faktury',   require('./routes/faktury'));
app.use('/api/cennik',    require('./routes/cennik'));

// Dashboard stats
app.get('/api/stats', (req, res) => {
  const pocetZakaznikov  = db.prepare('SELECT COUNT(*) AS n FROM zakaznici').get().n;
  const pocetZakaziek    = db.prepare("SELECT COUNT(*) AS n FROM zakazky WHERE stav NOT IN ('dokoncena','storno')").get().n;
  const pocetMaterialov  = db.prepare('SELECT COUNT(*) AS n FROM materialy').get().n;
  const nezaplatene      = db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(suma_celkom),0) AS suma FROM faktury WHERE stav = 'vystavena'").get();
  const topprojekty      = db.prepare(`
    SELECT z.id, z.nazov, z.stav, z.cena_celkom, z.datum_do,
           zn.meno || ' ' || zn.priezvisko AS zakaznik
    FROM zakazky z
    LEFT JOIN zakaznici zn ON zn.id = z.zakaznik_id
    ORDER BY z.created_at DESC LIMIT 5
  `).all();
  res.json({ pocetZakaznikov, pocetZakaziek, pocetMaterialov, nezaplatene, topprojekty });
});

// Fallback to SPA
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`FURSOFT beží na http://localhost:${PORT}`);
});

module.exports = app;
