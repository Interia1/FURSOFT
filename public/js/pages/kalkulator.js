/* Kalkulátor – rýchla cenová kalkulácia */
function renderKalkulator() {
  const area = document.getElementById('contentArea');
  area.innerHTML = `
    <div class="card">
      <div class="card-header">
        <span class="card-title">🧮 Kalkulátor ceny zákazky</span>
      </div>
      <div class="modal-body">
        <p style="color:var(--text-muted);margin-bottom:16px;font-size:.92rem;">
          Pridajte položky a systém vypočíta cenu vrátane DPH a marže.
        </p>

        <table class="polozky-table" id="kalkTable">
          <thead><tr>
            <th>Popis</th><th>Množstvo</th><th>Jed.</th>
            <th>Nákl. cena/jed. (€)</th><th>Marža (%)</th>
            <th>Predaj. cena/jed.</th><th>Spolu</th><th></th>
          </tr></thead>
          <tbody id="kalkRows"></tbody>
        </table>
        <button class="btn btn-outline btn-sm" style="margin-top:8px;" onclick="kalkAddRow()">➕ Pridať položku</button>

        <div style="display:flex;gap:16px;margin-top:16px;align-items:center;flex-wrap:wrap;">
          <div class="form-group" style="min-width:140px;">
            <label>Globálna marža (%)</label>
            <input id="kalkGlobalMarza" type="number" value="30" min="0" max="1000" step="1" oninput="kalkRecalc()" style="width:100px"/>
          </div>
          <div class="form-group" style="min-width:140px;">
            <label>DPH (%)</label>
            <input id="kalkDph" type="number" value="20" min="0" max="100" step="1" oninput="kalkRecalc()" style="width:100px"/>
          </div>
          <button class="btn btn-primary btn-sm" onclick="kalkApplyGlobalMarza()">Použiť globálnu maržu</button>
        </div>

        <div id="kalkResult" class="kalk-result" style="margin-top:16px;max-width:400px;"></div>
      </div>
    </div>`;
  kalkAddRow();
}

let kalkRowCounter = 0;
function kalkAddRow() {
  const i = ++kalkRowCounter;
  const defaultMarza = parseInt(document.getElementById('kalkGlobalMarza')?.value || 30, 10) || 30;
  document.getElementById('kalkRows').insertAdjacentHTML('beforeend', `
    <tr id="kalkRow${i}">
      <td><input id="kalkPopis${i}" placeholder="Popis" style="width:100%" /></td>
      <td><input id="kalkMnozstvo${i}" type="number" value="1" min="0" step="0.01" style="width:65px" oninput="kalkRecalcRow(${i})" /></td>
      <td>
        <select id="kalkJednotka${i}">
          <option>ks</option><option>m²</option><option>m³</option><option>m</option>
          <option>hod</option><option>kg</option>
        </select>
      </td>
      <td><input id="kalkNakladCena${i}" type="number" value="0" min="0" step="0.01" style="width:90px" oninput="kalkRecalcRow(${i})" /></td>
      <td><input id="kalkMarza${i}" type="number" value="${defaultMarza}" min="0" step="0.1" style="width:65px" oninput="kalkRecalcRow(${i})" /></td>
      <td id="kalkPredajCena${i}">0,00 €</td>
      <td id="kalkSpolu${i}">0,00 €</td>
      <td><button class="btn btn-danger btn-sm" onclick="document.getElementById('kalkRow${i}').remove();kalkRecalc()">✕</button></td>
    </tr>`);
  kalkRecalc();
}

function kalkRecalcRow(i) {
  const m = parseFloat(document.getElementById(`kalkMnozstvo${i}`)?.value || 0);
  const naklad = parseFloat(document.getElementById(`kalkNakladCena${i}`)?.value || 0);
  const marza = parseFloat(document.getElementById(`kalkMarza${i}`)?.value || 0);
  const predaj = naklad * (1 + marza / 100);
  const spolu = predaj * m;
  const pc = document.getElementById(`kalkPredajCena${i}`);
  const sc = document.getElementById(`kalkSpolu${i}`);
  if (pc) pc.textContent = fmt(predaj) + ' €';
  if (sc) sc.textContent = fmt(spolu) + ' €';
  kalkRecalc();
}

function kalkApplyGlobalMarza() {
  const gm = parseFloat(document.getElementById('kalkGlobalMarza')?.value || 30);
  document.querySelectorAll('[id^="kalkMarza"]').forEach(el => {
    el.value = gm;
  });
  document.querySelectorAll('[id^="kalkRow"]').forEach(row => {
    const i = row.id.replace('kalkRow','');
    kalkRecalcRow(parseInt(i));
  });
}

function kalkRecalc() {
  let totalNaklad = 0, totalPredaj = 0;
  document.querySelectorAll('[id^="kalkRow"]').forEach(row => {
    const i = row.id.replace('kalkRow','');
    const m = parseFloat(document.getElementById(`kalkMnozstvo${i}`)?.value || 0);
    const naklad = parseFloat(document.getElementById(`kalkNakladCena${i}`)?.value || 0);
    const marza = parseFloat(document.getElementById(`kalkMarza${i}`)?.value || 0);
    totalNaklad += m * naklad;
    totalPredaj += m * naklad * (1 + marza / 100);
  });
  const dph = parseFloat(document.getElementById('kalkDph')?.value || 20);
  const sumaSDph = totalPredaj * (1 + dph / 100);
  const zisk = totalPredaj - totalNaklad;

  const el = document.getElementById('kalkResult');
  if (el) {
    el.innerHTML = `
      <div class="kalk-row"><span>Nákladová cena:</span><strong>${fmt(totalNaklad)} €</strong></div>
      <div class="kalk-row"><span>Predajná cena bez DPH:</span><strong>${fmt(totalPredaj)} €</strong></div>
      <div class="kalk-row"><span>DPH (${dph}%):</span><strong>${fmt(sumaSDph - totalPredaj)} €</strong></div>
      <div class="kalk-row total"><span>CELKOM s DPH:</span><strong>${fmt(sumaSDph)} €</strong></div>
      <div class="kalk-row" style="color:var(--success);margin-top:6px;"><span>Zisk:</span><strong>${fmt(zisk)} € (${totalNaklad > 0 ? fmt((zisk/totalNaklad)*100) : '0,00'} %)</strong></div>`;
  }
}
