// Médias : fichiers dans IndexedDB.

export const DB = { db:null,
  open() { return this.db ||= new Promise((res, rej) => { const r = indexedDB.open('tapis-media', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('blobs'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('blobs', mode), q = fn(t.objectStore('blobs'));
    t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); }); },
  put(id, blob) { return this.tx('readwrite', s => s.put(blob, id)); },
  get(id) { return this.tx('readonly', s => s.get(id)); },
  del(id) { return this.tx('readwrite', s => s.delete(id)); },
};
