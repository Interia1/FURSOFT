/* Cenník page */
let cennik_all = [];

async function renderCennik() {
  const area = document.getElementById('contentArea');
  area.innerHTML = '';
  try {
    cennik_all = await API.get('/cennik');
    area.innerHTML = cennikBuildHtml(cennik_all);
  } catch (e) {
    area.innerHTML = `<p class="empty-state">Chyba: ${escHtml(e.message)}</p>`;
  }
}

function cennikBuildHtml(data) {
  // Group by category
  const categories = [...new Set(data.map(c => c.kategoria))];
  let grouped = '';
  if (data.length) {
    categories.forEach(kat => {
      const items = data.filter(c => c.kategoria === kat);
      grouped += `
        <tr style="background:#f1f8f4;">
          <td colspan="5"><strong>${escHtml(kat)}</strong></td>
        </tr>
        ${items.map(c => `
          <tr>
            <td>${c.id}</td>
            <td>${escHtml(c.nazov)}${c.popis ? `<br><small style="color:var(--text-muted)">${escHtml(c.popis)}</small>` : ''}</td>
            <td>${escHtml(c.jednotka)}</td>
            <td>${fmt(c.cena)} €</td>
            <td class="actions">
              <button class="btn btn-info btn-sm" onclick="cennikForm(${c.id})">✏️</button>
              <button class="btn btn-danger btn-sm" onclick="cennikDelete(${c.id},'${escHtml(c.nazov)}')">🗑️</button>
            </td>
          </tr>`).join('')}`;
    });
  }

  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">💰 Cenník</span>
        <div class="card-actions">
          <input class="search-input" id="searchCennik" placeholder="🔍 Hľadať…" oninput="cennikFilter()" />
          <button class="btn btn-primary btn-sm" onclick="cennikForm()">➕ Nová položka</button>
        </div>
      </div>
      <div class="table-wrap">
        <table id="cennikTable">
          <thead><tr><th>#</th><th>Služba / Výrobok</th><th>Jednotka</th><th>Cena</th><th></th></tr></thead>
          <tbody>${data.length ? grouped : `<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">💰</div>Cenník je prázdny</div></td></tr>`}</tbody>
        </table>
      </div>
    </div>`;
}

function cennikFilter() {
  const q = document.getElementById('searchCennik').value.toLowerCase();
  const filtered = cennik_all.filter(c =>
    `${c.nazov} ${c.popis||''} ${c.kategoria}`.toLowerCase().includes(q)
  );
  // Re-render tbody
  const categories = [...new Set(filtered.map(c => c.kategoria))];
  let grouped = '';
  categories.forEach(kat => {
    const items = filtered.filter(c => c.kategoria === kat);
    grouped += `<tr style="background:#f1f8f4;"><td colspan="5"><strong>${escHtml(kat)}</strong></td></tr>` +
      items.map(c => `<tr>
        <td>${c.id}</td>
        <td>${escHtml(c.nazov)}</td>
        <td>${escHtml(c.jednotka)}</td>
        <td>${fmt(c.cena)} €</td>
        <td class="actions">
          <button class="btn btn-info btn-sm" onclick="cennikForm(${c.id})">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="cennikDelete(${c.id},'${escHtml(c.nazov)}')">🗑️</button>
        </td></tr>`).join('');
  });
  document.getElementById('cennikTable').querySelector('tbody').innerHTML = filtered.length ? grouped :
    `<tr><td colspan="5" class="empty-state">Nič sa nenašlo</td></tr>`;
}

async function cennikForm(id) {
  let c = { nazov: '', popis: '', jednotka: 'ks', cena: 0, kategoria: 'Ostatné' };
  if (id) {
    try { c = await API.get('/cennik/' + id); } catch (e) { showToast('Chyba: ' + e.message, 'error'); return; }
  }
  const existingKats = [...new Set(cennik_all.map(x => x.kategoria))];
  const katOptions = existingKats.map(k => `<option ${c.kategoria===k?'selected':''}>${escHtml(k)}</option>`).join('');

  openModal(id ? 'Upraviť položku cenníka' : 'Nová položka cenníka', `
    <form id="cennikForm" onsubmit="cennikSave(event,${id||''})">
      <div class="form-grid">
        <div class="form-group span2"><label>Názov *</label><input name="nazov" value="${escHtml(c.nazov)}" required /></div>
        <div class="form-group span2"><label>Popis</label><textarea name="popis">${escHtml(c.popis||'')}</textarea></div>
        <div class="form-group">
          <label>Jednotka</label>
          <select name="jednotka">
            ${['ks','m²','m³','m','hod','den','sada','bal'].map(u => `<option ${c.jednotka===u?'selected':''}>${u}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Cena (€)</label><input name="cena" type="number" value="${c.cena}" min="0" step="0.01" /></div>
        <div class="form-group span2">
          <label>Kategória</label>
          <input name="kategoria" list="katList" value="${escHtml(c.kategoria)}" />
          <datalist id="katList">${katOptions}</datalist>
        </div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Zrušiť</button>
        <button type="submit" class="btn btn-primary">Uložiť</button>
      </div>
    </form>`);
}

async function cennikSave(e, id) {
  e.preventDefault();
  const f = e.target;
  const data = {
    nazov: f.nazov.value, popis: f.popis.value,
    jednotka: f.jednotka.value, cena: parseFloat(f.cena.value)||0,
    kategoria: f.kategoria.value || 'Ostatné'
  };
  try {
    if (id) await API.put('/cennik/' + id, data);
    else await API.post('/cennik', data);
    closeModal();
    showToast('Položka uložená', 'success');
    await renderCennik();
  } catch (e) {
    showToast('Chyba: ' + e.message, 'error');
  }
}

async function cennikDelete(id, name) {
  confirmDelete(name, async () => {
    try {
      await API.del('/cennik/' + id);
      showToast('Položka vymazaná');
      await renderCennik();
    } catch (e) { showToast('Chyba: ' + e.message, 'error'); }
  });
}
