/* Dashboard page */
async function renderDashboard() {
  const area = document.getElementById('contentArea');
  area.innerHTML = '<p class="text-muted">Načítava sa…</p>';
  try {
    const s = await API.get('/stats');
    const unp = s.nezaplatene;
    area.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon">👥</div>
          <div class="stat-value">${s.pocetZakaznikov}</div>
          <div class="stat-label">Zákazníci</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">📋</div>
          <div class="stat-value">${s.pocetZakaziek}</div>
          <div class="stat-label">Aktívne zákazky</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🏗️</div>
          <div class="stat-value">${s.pocetMaterialov}</div>
          <div class="stat-label">Druhy materiálov</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🧾</div>
          <div class="stat-value">${unp.n}</div>
          <div class="stat-label">Nevyplatené faktúry</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">💶</div>
          <div class="stat-value">${fmt(unp.suma)} €</div>
          <div class="stat-label">Čaká na platbu</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="card-title">📋 Posledné zákazky</span>
          <a href="#/zakazky" class="btn btn-outline btn-sm">Všetky zákazky</a>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Názov</th><th>Zákazník</th><th>Stav</th>
              <th>Termín</th><th>Cena</th>
            </tr></thead>
            <tbody>
              ${s.topprojekty.length ? s.topprojekty.map(z => `
                <tr>
                  <td>${escHtml(z.nazov)}</td>
                  <td>${escHtml(z.zakaznik) || '—'}</td>
                  <td>${stavBadge(z.stav)}</td>
                  <td>${fmtDate(z.datum_do)}</td>
                  <td>${fmt(z.cena_celkom)} €</td>
                </tr>`).join('') : `<tr><td colspan="5" class="empty-state"><div class="empty-icon">📋</div>Žiadne zákazky</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (e) {
    area.innerHTML = `<p class="empty-state">Chyba načítania: ${escHtml(e.message)}</p>`;
  }
}
