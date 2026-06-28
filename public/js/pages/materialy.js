/* Materiály page */
let materialy_all = [];

async function renderMaterialy() {
  const area = document.getElementById('contentArea');
  area.innerHTML = '';
  try {
    materialy_all = await API.get('/materialy');
    area.innerHTML = materialyBuildHtml(materialy_all);
  } catch (e) {
    area.innerHTML = `<p class="empty-state">Chyba: ${escHtml(e.message)}</p>`;
  }
}

function materialyBuildHtml(data) {
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">🏗️ Materiály</span>
        <div class="card-actions">
          <input class="search-input" id="searchMaterialy" placeholder="🔍 Hľadať…" oninput="materialyFilter()" />
          <button class="btn btn-primary btn-sm" onclick="materialForm()">➕ Nový materiál</button>
        </div>
      </div>
      <div class="table-wrap">
        <table id="materialyTable">
          <thead><tr>
            <th>#</th><th>Názov</th><th>Jednotka</th><th>Cena/jed.</th>
            <th>Sklad</th><th>Hodnota skladu</th><th>Dodávateľ</th><th></th>
          </tr></thead>
          <tbody>${materialyRows(data)}</tbody>
        </table>
      </div>
    </div>`;
}

function materialyRows(data) {
  return data.length ? data.map(m => `
    <tr>
      <td>${m.id}</td>
      <td>${escHtml(m.nazov)}</td>
      <td>${escHtml(m.jednotka)}</td>
      <td>${fmt(m.cena_za_jednotku)} €</td>
      <td>${fmt(m.sklad_mnozstvo)} ${escHtml(m.jednotka)}</td>
      <td>${fmt(m.sklad_mnozstvo * m.cena_za_jednotku)} €</td>
      <td>${escHtml(m.dodavatel) || '—'}</td>
      <td class="actions">
        <button class="btn btn-info btn-sm" onclick="materialForm(${m.id})">✏️</button>
        <button class="btn btn-danger btn-sm" onclick="materialDelete(${m.id},'${escHtml(m.nazov)}')">🗑️</button>
      </td>
    </tr>`).join('') : `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🏗️</div>Žiadne materiály</div></td></tr>`;
}

function materialyFilter() {
  const q = document.getElementById('searchMaterialy').value.toLowerCase();
  const filtered = materialy_all.filter(m =>
    `${m.nazov} ${m.popis || ''} ${m.dodavatel || ''}`.toLowerCase().includes(q)
  );
  document.getElementById('materialyTable').querySelector('tbody').innerHTML = materialyRows(filtered);
}

async function materialForm(id) {
  let m = { nazov: '', popis: '', jednotka: 'ks', cena_za_jednotku: 0, sklad_mnozstvo: 0, dodavatel: '', poznamka: '' };
  if (id) {
    try { m = await API.get('/materialy/' + id); } catch (e) { showToast('Chyba: ' + e.message, 'error'); return; }
  }
  openModal(id ? 'Upraviť materiál' : 'Nový materiál', `
    <form id="materialForm" onsubmit="materialSave(event,${id || ''})">
      <div class="form-grid">
        <div class="form-group span2"><label>Názov *</label><input name="nazov" value="${escHtml(m.nazov)}" required /></div>
        <div class="form-group">
          <label>Jednotka</label>
          <select name="jednotka">
            ${['ks','m²','m³','m','kg','l','bal'].map(u => `<option ${m.jednotka===u?'selected':''}>${u}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Cena za jednotku (€)</label><input name="cena_za_jednotku" type="number" value="${m.cena_za_jednotku}" min="0" step="0.01" /></div>
        <div class="form-group"><label>Množstvo na sklade</label><input name="sklad_mnozstvo" type="number" value="${m.sklad_mnozstvo}" min="0" step="0.001" /></div>
        <div class="form-group"><label>Dodávateľ</label><input name="dodavatel" value="${escHtml(m.dodavatel || '')}" /></div>
        <div class="form-group span2"><label>Popis</label><textarea name="popis">${escHtml(m.popis || '')}</textarea></div>
        <div class="form-group span2"><label>Poznámka</label><textarea name="poznamka">${escHtml(m.poznamka || '')}</textarea></div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Zrušiť</button>
        <button type="submit" class="btn btn-primary">Uložiť</button>
      </div>
    </form>`);
}

async function materialSave(e, id) {
  e.preventDefault();
  const f = e.target;
  const data = {
    nazov: f.nazov.value, popis: f.popis.value,
    jednotka: f.jednotka.value,
    cena_za_jednotku: parseFloat(f.cena_za_jednotku.value) || 0,
    sklad_mnozstvo: parseFloat(f.sklad_mnozstvo.value) || 0,
    dodavatel: f.dodavatel.value, poznamka: f.poznamka.value
  };
  try {
    if (id) await API.put('/materialy/' + id, data);
    else await API.post('/materialy', data);
    closeModal();
    showToast('Materiál uložený', 'success');
    await renderMaterialy();
  } catch (e) {
    showToast('Chyba: ' + e.message, 'error');
  }
}

async function materialDelete(id, name) {
  confirmDelete(name, async () => {
    try {
      await API.del('/materialy/' + id);
      showToast('Materiál vymazaný');
      await renderMaterialy();
    } catch (e) { showToast('Chyba: ' + e.message, 'error'); }
  });
}
