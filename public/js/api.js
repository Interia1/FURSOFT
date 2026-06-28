/* API helper */
const API = {
  base: '/api',

  async _handleResponse(r) {
    if (r.ok) return r.json();
    let msg = `Chyba ${r.status}`;
    try {
      const body = await r.json();
      if (body && body.error) msg = body.error;
    } catch (_) { /* ignore parse errors */ }
    throw new Error(msg);
  },

  async get(path) {
    const r = await fetch(this.base + path);
    return this._handleResponse(r);
  },

  async post(path, data) {
    const r = await fetch(this.base + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return this._handleResponse(r);
  },

  async put(path, data) {
    const r = await fetch(this.base + path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return this._handleResponse(r);
  },

  async del(path) {
    const r = await fetch(this.base + path, { method: 'DELETE' });
    return this._handleResponse(r);
  }
};
