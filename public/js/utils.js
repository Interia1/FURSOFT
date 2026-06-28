/* Utility functions */

function fmt(num) {
  return Number(num || 0).toLocaleString('sk-SK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d) {
  if (!d) return '—';
  return d.split('T')[0];
}

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast ' + type;
  t.style.display = 'block';
  setTimeout(() => { t.style.display = 'none'; }, 3000);
}

function openModal(title, html) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal(e) {
  if (e && e.target !== document.getElementById('modalOverlay')) return;
  document.getElementById('modalOverlay').classList.remove('open');
}

function toggleSidebar() {
  document.querySelector('.sidebar').classList.toggle('open');
}

function stavBadge(stav) {
  return `<span class="badge badge-${stav}">${stavLabel(stav)}</span>`;
}

function stavLabel(stav) {
  const m = {
    nova: 'Nová', prebieha: 'Prebieha', dokoncena: 'Dokončená',
    odovzdana: 'Odovzdaná', storno: 'Storno',
    vystavena: 'Vystavená', zaplatena: 'Zaplatená', po_splatnosti: 'Po splatnosti'
  };
  return m[stav] || stav;
}

function escHtml(s) {
  if (!s) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function confirmDelete(name, onConfirm) {
  if (confirm(`Naozaj chcete vymazať "${name}"?`)) onConfirm();
}
