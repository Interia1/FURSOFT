/* Zákazky page */
let zakazky_all = [];

const STAVY_ZAKAZKY = ['nova', 'prebieha', 'dokoncena', 'odovzdana', 'storno'];

async function renderZakazky() {
  const area = document.getElementById('contentArea');
  area.innerHTML = '';
  try {
    zakazky_all = await API.get('/zakazky');
    area.innerHTML = zakazkyBuildHtml(zakazky_all);
  } catch (e) {
    area.innerHTML = `<p class="empty-state">Chyba: ${escHtml(e.message)}</p>`;
  }
}

function zakazkyBuildHtml(data) {
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">📋 Zákazky</span>
        <div class="card-actions">
          <input class="search-input" id="searchZakazky" placeholder="🔍 Hľadať…" oninput="zakazkyFilter()" />
          <button class="btn btn-primary btn-sm" onclick="zakazkaForm()">➕ Nová zákazka</button>
        </div>
      </div>
      <div class="table-wrap">
        <table id="zakazkyTable">
          <thead><tr>
            <th>#</th><th>Názov</th><th>Zákazník</th><th>Stav</th>
            <th>Od</th><th>Do</th><th>Cena</th><th></th>
          </tr></thead>
          <tbody>${zakazkyRows(data)}</tbody>
        </table>
      </div>
    </div>`;
}

function zakazkyRows(data) {
  return data.length ? data.map(z => `
    <tr>
      <td>${z.id}</td>
      <td>${escHtml(z.nazov)}</td>
      <td>${escHtml(z.zakaznik_firma || z.zakaznik_meno) || '—'}</td>
      <td>${stavBadge(z.stav)}</td>
      <td>${fmtDate(z.datum_od)}</td>
      <td>${fmtDate(z.datum_do)}</td>
      <td>${fmt(z.cena_celkom)} €</td>
      <td class="actions">
        <button class="btn btn-info btn-sm" onclick="zakazkaForm(${z.id})">✏️</button>
        <button class="btn btn-danger btn-sm" onclick="zakazkaDelete(${z.id},'${escHtml(z.nazov)}')">🗑️</button>
      </td>
    </tr>`).join('') : `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">📋</div>Žiadne zákazky</div></td></tr>`;
}

function zakazkyFilter() {
  const q = document.getElementById('searchZakazky').value.toLowerCase();
  const filtered = zakazky_all.filter(z =>
    `${z.nazov} ${z.zakaznik_meno || ''} ${z.zakaznik_firma || ''} ${z.stav}`.toLowerCase().includes(q)
  );
  document.getElementById('zakazkyTable').querySelector('tbody').innerHTML = zakazkyRows(filtered);
}

async function zakazkaForm(id) {
  let z = { nazov: '', popis: '', datum_od: '', datum_do: '', stav: 'nova', poznamka: '', zakaznik_id: '', polozky: [] };
  let zakaznici = [];
  try {
    zakaznici = await API.get('/zakaznici');
    if (id) z = await API.get('/zakazky/' + id);
  } catch (e) { showToast('Chyba: ' + e.message, 'error'); return; }

  const zakaznikOptions = `<option value="">— bez zákazníka —</option>` +
    zakaznici.map(zn => `<option value="${zn.id}" ${z.zakaznik_id == zn.id ? 'selected' : ''}>${escHtml(zn.meno)} ${escHtml(zn.priezvisko)}${zn.firma ? ' – ' + escHtml(zn.firma) : ''}</option>`).join('');

  const stavOptions = STAVY_ZAKAZKY.map(s => `<option value="${s}" ${z.stav === s ? 'selected' : ''}>${stavLabel(s)}</option>`).join('');

  const polozkyRows = (z.polozky || []).map((p, i) => zakazkaPolozkaRow(i, p)).join('');

  openModal(id ? 'Upraviť zákazku' : 'Nová zákazka', `
    <form id="zakazkaForm" onsubmit="zakazkaSave(event,${id || ''})">
      <div class="form-grid">
        <div class="form-group span2"><label>Názov zákazky *</label><input name="nazov" value="${escHtml(z.nazov)}" required /></div>
        <div class="form-group"><label>Zákazník</label><select name="zakaznik_id">${zakaznikOptions}</select></div>
        <div class="form-group"><label>Stav</label><select name="stav">${stavOptions}</select></div>
        <div class="form-group"><label>Dátum od</label><input name="datum_od" type="date" value="${z.datum_od || ''}" /></div>
        <div class="form-group"><label>Dátum do</label><input name="datum_do" type="date" value="${z.datum_do || ''}" /></div>
        <div class="form-group span2"><label>Popis</label><textarea name="popis">${escHtml(z.popis || '')}</textarea></div>
      </div>

      <h3 style="margin:16px 0 8px;font-size:.95rem;">Položky zákazky</h3>
      <table class="polozky-table">
        <thead><tr><th>Popis</th><th>Množstvo</th><th>Jed.</th><th>Cena/jed.</th><th>Spolu</th><th></th></tr></thead>
        <tbody id="zakazkaPolozky">${polozkyRows}</tbody>
      </table>
      <button type="button" class="btn btn-outline btn-sm" onclick="addZakazkaPolozka()">➕ Pridať položku</button>

      <div class="form-group span2" style="margin-top:14px;"><label>Poznámka</label><textarea name="poznamka">${escHtml(z.poznamka || '')}</textarea></div>
      <div class="form-actions">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Zrušiť</button>
        <button type="submit" class="btn btn-primary">Uložiť</button>
      </div>
    </form>`);
}

function zakazkaPolozkaRow(i, p = {}) {
  return `<tr id="zakazkaPolozkaRow${i}">
    <td><input name="pp_popis_${i}" value="${escHtml(p.popis || '')}" placeholder="Popis" required style="width:100%" /></td>
    <td><input name="pp_mnozstvo_${i}" type="number" value="${p.mnozstvo || 1}" min="0" step="0.01" style="width:70px" oninput="recalcZakazkaRow(${i})" /></td>
    <td><select name="pp_jednotka_${i}"><option ${(p.jednotka||'ks')==='ks'?'selected':''}>ks</option><option ${p.jednotka==='m²'?'selected':''}>m²</option><option ${p.jednotka==='m³'?'selected':''}>m³</option><option ${p.jednotka==='m'?'selected':''}>m</option><option ${p.jednotka==='kg'?'selected':''}>kg</option></select></td>
    <td><input name="pp_cena_${i}" type="number" value="${p.cena_za_jednotku || 0}" min="0" step="0.01" style="width:90px" oninput="recalcZakazkaRow(${i})" /></td>
    <td id="zakazkaPolozkaSpolu${i}">${fmt((p.mnozstvo||1)*(p.cena_za_jednotku||0))} €</td>
    <td><button type="button" class="btn btn-danger btn-sm" onclick="document.getElementById('zakazkaPolozkaRow${i}').remove()">✕</button></td>
  </tr>`;
}

let zakazkaPolozkaCounter = 0;
function addZakazkaPolozka() {
  const tbody = document.getElementById('zakazkaPolozky');
  const i = Date.now();
  tbody.insertAdjacentHTML('beforeend', zakazkaPolozkaRow(i));
}

function recalcZakazkaRow(i) {
  const m = parseFloat(document.querySelector(`[name="pp_mnozstvo_${i}"]`)?.value || 0);
  const c = parseFloat(document.querySelector(`[name="pp_cena_${i}"]`)?.value || 0);
  const el = document.getElementById(`zakazkaPolozkaSpolu${i}`);
  if (el) el.textContent = fmt(m * c) + ' €';
}

async function zakazkaSave(e, id) {
  e.preventDefault();
  const f = e.target;
  const polozky = [];
  document.querySelectorAll('#zakazkaPolozky tr').forEach(row => {
    const i = row.id.replace('zakazkaPolozkaRow', '');
    const popis = f.querySelector(`[name="pp_popis_${i}"]`)?.value;
    if (!popis) return;
    polozky.push({
      popis,
      mnozstvo: parseFloat(f.querySelector(`[name="pp_mnozstvo_${i}"]`)?.value || 1),
      jednotka: f.querySelector(`[name="pp_jednotka_${i}"]`)?.value || 'ks',
      cena_za_jednotku: parseFloat(f.querySelector(`[name="pp_cena_${i}"]`)?.value || 0)
    });
  });
  const data = {
    nazov: f.nazov.value, popis: f.popis.value,
    zakaznik_id: f.zakaznik_id.value || null,
    stav: f.stav.value, datum_od: f.datum_od.value, datum_do: f.datum_do.value,
    poznamka: f.poznamka.value, polozky
  };
  try {
    if (id) await API.put('/zakazky/' + id, data);
    else await API.post('/zakazky', data);
    closeModal();
    showToast('Zákazka uložená', 'success');
    await renderZakazky();
  } catch (e) {
    showToast('Chyba: ' + e.message, 'error');
  }
}

async function zakazkaDelete(id, name) {
  confirmDelete(name, async () => {
    try {
      await API.del('/zakazky/' + id);
      showToast('Zákazka vymazaná');
      await renderZakazky();
    } catch (e) { showToast('Chyba: ' + e.message, 'error'); }
  });
}
