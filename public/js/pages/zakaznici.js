/* Zákazníci page */
let zakaznici_all = [];

async function renderZakaznici() {
  const area = document.getElementById('contentArea');
  area.innerHTML = '';
  try {
    zakaznici_all = await API.get('/zakaznici');
    area.innerHTML = zakazniciBuildHtml(zakaznici_all);
  } catch (e) {
    area.innerHTML = `<p class="empty-state">Chyba: ${escHtml(e.message)}</p>`;
  }
}

function zakazniciBuildHtml(data) {
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">👥 Zákazníci</span>
        <div class="card-actions">
          <input class="search-input" id="searchZakaznici" placeholder="🔍 Hľadať…" oninput="zakazniciFilter()" />
          <button class="btn btn-primary btn-sm" onclick="zakaznikForm()">➕ Nový zákazník</button>
        </div>
      </div>
      <div class="table-wrap">
        <table id="zakazniciTable">
          <thead><tr>
            <th>#</th><th>Meno</th><th>Firma</th><th>Telefón</th>
            <th>E-mail</th><th>Zákazky</th><th></th>
          </tr></thead>
          <tbody>
            ${data.length ? data.map(z => `
              <tr>
                <td>${z.id}</td>
                <td>${escHtml(z.meno)} ${escHtml(z.priezvisko)}</td>
                <td>${escHtml(z.firma) || '—'}</td>
                <td>${escHtml(z.telefon) || '—'}</td>
                <td>${escHtml(z.email) || '—'}</td>
                <td>${z.pocet_zakaziek}</td>
                <td class="actions">
                  <button class="btn btn-info btn-sm" onclick="zakaznikForm(${z.id})">✏️</button>
                  <button class="btn btn-danger btn-sm" onclick="zakaznikDelete(${z.id},'${escHtml(z.meno)} ${escHtml(z.priezvisko)}')">🗑️</button>
                </td>
              </tr>`).join('') : `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">👥</div>Žiadni zákazníci</div></td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;
}

function zakazniciFilter() {
  const q = document.getElementById('searchZakaznici').value.toLowerCase();
  const filtered = zakaznici_all.filter(z =>
    `${z.meno} ${z.priezvisko} ${z.firma || ''} ${z.telefon || ''} ${z.email || ''}`.toLowerCase().includes(q)
  );
  document.getElementById('zakazniciTable').querySelector('tbody').innerHTML =
    filtered.length ? filtered.map(z => `
      <tr>
        <td>${z.id}</td>
        <td>${escHtml(z.meno)} ${escHtml(z.priezvisko)}</td>
        <td>${escHtml(z.firma) || '—'}</td>
        <td>${escHtml(z.telefon) || '—'}</td>
        <td>${escHtml(z.email) || '—'}</td>
        <td>${z.pocet_zakaziek}</td>
        <td class="actions">
          <button class="btn btn-info btn-sm" onclick="zakaznikForm(${z.id})">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="zakaznikDelete(${z.id},'${escHtml(z.meno)} ${escHtml(z.priezvisko)}')">🗑️</button>
        </td>
      </tr>`).join('') : `<tr><td colspan="7"><div class="empty-state">Nič sa nenašlo</div></td></tr>`;
}

async function zakaznikForm(id) {
  let z = { meno: '', priezvisko: '', firma: '', telefon: '', email: '', adresa: '', poznamka: '' };
  if (id) {
    try { z = await API.get('/zakaznici/' + id); } catch (e) { showToast('Chyba: ' + e.message, 'error'); return; }
  }
  openModal(id ? 'Upraviť zákazníka' : 'Nový zákazník', `
    <form id="zakaznikForm" onsubmit="zakaznikSave(event,${id || ''})">
      <div class="form-grid">
        <div class="form-group"><label>Meno *</label><input name="meno" value="${escHtml(z.meno)}" required /></div>
        <div class="form-group"><label>Priezvisko *</label><input name="priezvisko" value="${escHtml(z.priezvisko)}" required /></div>
        <div class="form-group span2"><label>Firma</label><input name="firma" value="${escHtml(z.firma || '')}" /></div>
        <div class="form-group"><label>Telefón</label><input name="telefon" value="${escHtml(z.telefon || '')}" /></div>
        <div class="form-group"><label>E-mail</label><input name="email" type="email" value="${escHtml(z.email || '')}" /></div>
        <div class="form-group span2"><label>Adresa</label><textarea name="adresa">${escHtml(z.adresa || '')}</textarea></div>
        <div class="form-group span2"><label>Poznámka</label><textarea name="poznamka">${escHtml(z.poznamka || '')}</textarea></div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Zrušiť</button>
        <button type="submit" class="btn btn-primary">Uložiť</button>
      </div>
    </form>`);
}

async function zakaznikSave(e, id) {
  e.preventDefault();
  const f = e.target;
  const data = {
    meno: f.meno.value, priezvisko: f.priezvisko.value,
    firma: f.firma.value, telefon: f.telefon.value,
    email: f.email.value, adresa: f.adresa.value, poznamka: f.poznamka.value
  };
  try {
    if (id) await API.put('/zakaznici/' + id, data);
    else await API.post('/zakaznici', data);
    closeModal();
    showToast('Zákazník uložený', 'success');
    await renderZakaznici();
  } catch (e) {
    showToast('Chyba: ' + e.message, 'error');
  }
}

async function zakaznikDelete(id, name) {
  confirmDelete(name, async () => {
    try {
      await API.del('/zakaznici/' + id);
      showToast('Zákazník vymazaný');
      await renderZakaznici();
    } catch (e) {
      showToast('Chyba: ' + e.message, 'error');
    }
  });
}
