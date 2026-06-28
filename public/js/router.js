/* SPA Hash Router */
const ROUTES = {
  '/'           : { title: 'Dashboard',  render: renderDashboard },
  '/zakaznici'  : { title: 'Zákazníci',  render: renderZakaznici },
  '/zakazky'    : { title: 'Zákazky',    render: renderZakazky },
  '/materialy'  : { title: 'Materiály',  render: renderMaterialy },
  '/faktury'    : { title: 'Faktúry',    render: renderFaktury },
  '/cennik'     : { title: 'Cenník',     render: renderCennik },
  '/kalkulator' : { title: 'Kalkulátor', render: renderKalkulator }
};

function navigate() {
  const hash = location.hash.replace('#', '') || '/';
  const route = ROUTES[hash] || ROUTES['/'];
  document.getElementById('pageTitle').textContent = route.title;

  document.querySelectorAll('.nav-link').forEach(a => {
    a.classList.toggle('active', a.dataset.page === hash.replace('/', '') || (hash === '/' && a.dataset.page === 'dashboard'));
  });

  document.getElementById('modalOverlay').classList.remove('open');
  route.render();
}

window.addEventListener('hashchange', navigate);
window.addEventListener('load', navigate);
