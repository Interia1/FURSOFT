/* Faktúry page */
let faktury_all = [];
const STAVY_FAKTURA = ['vystavena', 'zaplatena', 'po_splatnosti', 'storno'];

async function renderFaktury() {
  const area = document.getElementById('contentArea');
  area.innerHTML = '';
  try {
    faktury_all = await API.get('/faktury');
    area.innerHTML = fakturyBuildHtml(faktury_all);
  } catch (e) {
    area.innerHTML = `<p class="empty-state">Chyba: ${escHtml(e.message)}</p>`;
  }
}

function fakturyBuildHtml(data) {
  return `
    <div class="card">
      <div class="card-header">
        <span class="card-title">🧾 Faktúry</span>
        <div class="card-actions">
          <input class="search-input" id="searchFaktury" placeholder="🔍 Hľadať…" oninput="fakturyFilter()" />
          <button class="btn btn-primary btn-sm" onclick="fakturaForm()">➕ Nová faktúra</button>
        </div>
      </div>
      <div class="table-wrap">
        <table id="fakturyTable">
          <thead><tr>
            <th>Číslo</th><th>Zákazník</th><th>Zákazka</th><th>Stav</th>
            <th>Vystavená</th><th>Splatnosť</th><th>Suma bez DPH</th><th>Suma s DPH</th><th></th>
          </tr></thead>
          <tbody>${fakturyRows(data)}</tbody>
        </table>
      </div>
    </div>`;
}

function fakturyRows(data) {
  return data.length ? data.map(f => `
    <tr>
      <td><strong>${escHtml(f.cislo_faktury)}</strong></td>
      <td>${escHtml(f.zakaznik_firma || f.zakaznik_meno) || '—'}</td>
      <td>${escHtml(f.zakazka_nazov) || '—'}</td>
      <td>${stavBadge(f.stav)}</td>
      <td>${fmtDate(f.datum_vystavenia)}</td>
      <td>${fmtDate(f.datum_splatnosti)}</td>
      <td>${fmt(f.suma_bez_dph)} €</td>
      <td>${fmt(f.suma_celkom)} €</td>
      <td class="actions">
        <button class="btn btn-success btn-sm" onclick="fakturaDetail(${f.id})">🔍</button>
        <button class="btn btn-info btn-sm" onclick="fakturaForm(${f.id})">✏️</button>
        <button class="btn btn-danger btn-sm" onclick="fakturaDelete(${f.id},'${escHtml(f.cislo_faktury)}')">🗑️</button>
      </td>
    </tr>`).join('') : `<tr><td colspan="9"><div class="empty-state"><div class="empty-icon">🧾</div>Žiadne faktúry</div></td></tr>`;
}

function fakturyFilter() {
  const q = document.getElementById('searchFaktury').value.toLowerCase();
  const filtered = faktury_all.filter(f =>
    `${f.cislo_faktury} ${f.zakaznik_meno||''} ${f.zakaznik_firma||''} ${f.zakazka_nazov||''} ${f.stav}`.toLowerCase().includes(q)
  );
  document.getElementById('fakturyTable').querySelector('tbody').innerHTML = fakturyRows(filtered);
}

async function fakturaDetail(id) {
  try {
    const f = await API.get('/faktury/' + id);
    const rows = (f.polozky || []).map(p => `
      <tr>
        <td>${escHtml(p.popis)}</td>
        <td>${fmt(p.mnozstvo)} ${escHtml(p.jednotka)}</td>
        <td>${fmt(p.cena_za_jednotku)} €</td>
        <td>${fmt(p.celkova_cena)} €</td>
      </tr>`).join('');
    openModal(`Faktúra ${escHtml(f.cislo_faktury)}`, `
      <div style="font-size:.92rem;">
        <div class="form-grid" style="margin-bottom:16px;">
          <div><strong>Zákazník:</strong><br>${escHtml(f.zakaznik_firma || f.zakaznik_meno) || '—'}</div>
          <div><strong>Adresa:</strong><br>${escHtml(f.zakaznik_adresa) || '—'}</div>
          <div><strong>Tel.:</strong> ${escHtml(f.zakaznik_telefon) || '—'}</div>
          <div><strong>E-mail:</strong> ${escHtml(f.zakaznik_email) || '—'}</div>
          <div><strong>Zákazka:</strong> ${escHtml(f.zakazka_nazov) || '—'}</div>
          <div><strong>Stav:</strong> ${stavBadge(f.stav)}</div>
          <div><strong>Vystavená:</strong> ${fmtDate(f.datum_vystavenia)}</div>
          <div><strong>Splatnosť:</strong> ${fmtDate(f.datum_splatnosti)}</div>
        </div>
        <table class="polozky-table" style="margin-bottom:12px;">
          <thead><tr><th>Popis</th><th>Množstvo</th><th>Cena/jed.</th><th>Spolu</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="4">Žiadne položky</td></tr>'}</tbody>
        </table>
        <div class="kalk-result">
          <div class="kalk-row"><span>Suma bez DPH:</span><strong>${fmt(f.suma_bez_dph)} €</strong></div>
          <div class="kalk-row"><span>DPH (${f.dph_sadzba}%):</span><strong>${fmt(f.suma_celkom - f.suma_bez_dph)} €</strong></div>
          <div class="kalk-row total"><span>CELKOM:</span><strong>${fmt(f.suma_celkom)} €</strong></div>
        </div>
        ${f.poznamka ? `<p style="margin-top:10px;"><strong>Poznámka:</strong> ${escHtml(f.poznamka)}</p>` : ''}
      </div>
      <div class="form-actions">
        <button class="btn btn-outline" onclick="closeModal()">Zatvoriť</button>
        <button class="btn btn-primary" onclick="window.print()">🖨️ Tlačiť</button>
      </div>`);
  } catch (e) {
    showToast('Chyba: ' + e.message, 'error');
  }
}

async function fakturaForm(id) {
  let f = { stav: 'vystavena', dph_sadzba: 20, suma_bez_dph: 0, polozky: [], datum_splatnosti: '' };
  let zakaznici = [], zakazky = [];
  try {
    [zakaznici, zakazky] = await Promise.all([API.get('/zakaznici'), API.get('/zakazky')]);
    if (id) f = await API.get('/faktury/' + id);
  } catch (e) { showToast('Chyba: ' + e.message, 'error'); return; }

  const zakaznikOpts = `<option value="">— bez zákazníka —</option>` +
    zakaznici.map(z => `<option value="${z.id}" ${f.zakaznik_id==z.id?'selected':''}>${escHtml(z.meno)} ${escHtml(z.priezvisko)}${z.firma?' – '+escHtml(z.firma):''}</option>`).join('');
  const zakazkaOpts = `<option value="">— bez zákazky —</option>` +
    zakazky.map(z => `<option value="${z.id}" ${f.zakazka_id==z.id?'selected':''}>${escHtml(z.nazov)}</option>`).join('');
  const stavOpts = STAVY_FAKTURA.map(s => `<option value="${s}" ${f.stav===s?'selected':''}>${stavLabel(s)}</option>`).join('');
  const polozkyRows = (f.polozky||[]).map((p,i) => fakturaPolozkaRow(i, p)).join('');

  openModal(id ? 'Upraviť faktúru' : 'Nová faktúra', `
    <form id="fakturaForm" onsubmit="fakturaSave(event,${id||''})">
      <div class="form-grid">
        <div class="form-group"><label>Zákazník</label><select name="zakaznik_id">${zakaznikOpts}</select></div>
        <div class="form-group"><label>Zákazka</label><select name="zakazka_id">${zakazkaOpts}</select></div>
        <div class="form-group"><label>Stav</label><select name="stav">${stavOpts}</select></div>
        <div class="form-group"><label>DPH sadzba (%)</label><input name="dph_sadzba" type="number" value="${f.dph_sadzba}" min="0" max="100" step="1" /></div>
        <div class="form-group"><label>Dátum splatnosti *</label><input name="datum_splatnosti" type="date" value="${f.datum_splatnosti||''}" required /></div>
        <div class="form-group"><label>Suma bez DPH (€)</label><input name="suma_bez_dph" type="number" value="${f.suma_bez_dph||0}" min="0" step="0.01" oninput="recalcFaktura()" /></div>
      </div>

      <h3 style="margin:16px 0 8px;font-size:.95rem;">Položky faktúry</h3>
      <table class="polozky-table">
        <thead><tr><th>Popis</th><th>Množstvo</th><th>Jed.</th><th>Cena/jed.</th><th>Spolu</th><th></th></tr></thead>
        <tbody id="fakturaPolozky">${polozkyRows}</tbody>
      </table>
      <button type="button" class="btn btn-outline btn-sm" onclick="addFakturaPolozka()">➕ Pridať položku</button>

      <div id="fakturaCalc" class="kalk-result" style="margin-top:12px;"></div>
      <div class="form-group span2" style="margin-top:14px;"><label>Poznámka</label><textarea name="poznamka">${escHtml(f.poznamka||'')}</textarea></div>
      <div class="form-actions">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Zrušiť</button>
        <button type="submit" class="btn btn-primary">Uložiť</button>
      </div>
    </form>`);
  recalcFaktura();
}

function fakturaPolozkaRow(i, p = {}) {
  return `<tr id="fakturaPolozkaRow${i}">
    <td><input name="fp_popis_${i}" value="${escHtml(p.popis||'')}" placeholder="Popis" style="width:100%" /></td>
    <td><input name="fp_mnozstvo_${i}" type="number" value="${p.mnozstvo||1}" min="0" step="0.01" style="width:70px" oninput="recalcFakturaRow(${i})" /></td>
    <td><select name="fp_jednotka_${i}"><option>ks</option><option ${p.jednotka==='m²'?'selected':''}>m²</option><option ${p.jednotka==='hod'?'selected':''}>hod</option><option ${p.jednotka==='m'?'selected':''}>m</option></select></td>
    <td><input name="fp_cena_${i}" type="number" value="${p.cena_za_jednotku||0}" min="0" step="0.01" style="width:90px" oninput="recalcFakturaRow(${i});recalcFaktura()" /></td>
    <td id="fakturaPolozkaSpolu${i}">${fmt((p.mnozstvo||1)*(p.cena_za_jednotku||0))} €</td>
    <td><button type="button" class="btn btn-danger btn-sm" onclick="document.getElementById('fakturaPolozkaRow${i}').remove();recalcFaktura()">✕</button></td>
  </tr>`;
}

function addFakturaPolozka() {
  const tbody = document.getElementById('fakturaPolozky');
  const i = Date.now();
  tbody.insertAdjacentHTML('beforeend', fakturaPolozkaRow(i));
}

function recalcFakturaRow(i) {
  const m = parseFloat(document.querySelector(`[name="fp_mnozstvo_${i}"]`)?.value || 0);
  const c = parseFloat(document.querySelector(`[name="fp_cena_${i}"]`)?.value || 0);
  const el = document.getElementById(`fakturaPolozkaSpolu${i}`);
  if (el) el.textContent = fmt(m * c) + ' €';
}

function recalcFaktura() {
  let sumaPolozky = 0;
  document.querySelectorAll('#fakturaPolozky tr').forEach(row => {
    const i = row.id.replace('fakturaPolozkaRow','');
    const m = parseFloat(document.querySelector(`[name="fp_mnozstvo_${i}"]`)?.value||0);
    const c = parseFloat(document.querySelector(`[name="fp_cena_${i}"]`)?.value||0);
    sumaPolozky += m * c;
  });

  const manualSuma = parseFloat(document.querySelector('[name="suma_bez_dph"]')?.value||0);
  const suma = sumaPolozky > 0 ? sumaPolozky : manualSuma;
  const dph = parseFloat(document.querySelector('[name="dph_sadzba"]')?.value||20);
  const sumaSDph = Math.round(suma * (1 + dph / 100) * 100) / 100;
  const calc = document.getElementById('fakturaCalc');
  if (calc) {
    calc.innerHTML = `
      <div class="kalk-row"><span>Suma bez DPH:</span><strong>${fmt(suma)} €</strong></div>
      <div class="kalk-row"><span>DPH (${dph}%):</span><strong>${fmt(sumaSDph - suma)} €</strong></div>
      <div class="kalk-row total"><span>CELKOM:</span><strong>${fmt(sumaSDph)} €</strong></div>`;
  }
}

async function fakturaSave(e, id) {
  e.preventDefault();
  const f = e.target;
  const polozky = [];
  let sumaPolozky = 0;
  document.querySelectorAll('#fakturaPolozky tr').forEach(row => {
    const i = row.id.replace('fakturaPolozkaRow','');
    const popis = f.querySelector(`[name="fp_popis_${i}"]`)?.value;
    if (!popis) return;
    const m = parseFloat(f.querySelector(`[name="fp_mnozstvo_${i}"]`)?.value||1);
    const c = parseFloat(f.querySelector(`[name="fp_cena_${i}"]`)?.value||0);
    sumaPolozky += m * c;
    polozky.push({ popis, mnozstvo: m, jednotka: f.querySelector(`[name="fp_jednotka_${i}"]`)?.value||'ks', cena_za_jednotku: c });
  });
  const suma = sumaPolozky > 0 ? sumaPolozky : parseFloat(f.suma_bez_dph.value)||0;
  const data = {
    zakaznik_id: f.zakaznik_id.value || null,
    zakazka_id: f.zakazka_id.value || null,
    stav: f.stav.value, dph_sadzba: parseFloat(f.dph_sadzba.value)||20,
    datum_splatnosti: f.datum_splatnosti.value,
    suma_bez_dph: suma, poznamka: f.poznamka.value, polozky
  };
  try {
    if (id) await API.put('/faktury/' + id, data);
    else await API.post('/faktury', data);
    closeModal();
    showToast('Faktúra uložená', 'success');
    await renderFaktury();
  } catch (e) {
    showToast('Chyba: ' + e.message, 'error');
  }
}

async function fakturaDelete(id, name) {
  confirmDelete(name, async () => {
    try {
      await API.del('/faktury/' + id);
      showToast('Faktúra vymazaná');
      await renderFaktury();
    } catch (e) { showToast('Chyba: ' + e.message, 'error'); }
  });
}
