/* db.js — Kullanıcı verilerini iPhone içinde saklar (IndexedDB).
   IndexedDB açılamazsa (çok nadir) localStorage'a geçer; uygulama yine çalışır.

   Depolar (object store):
   - progress : terim id -> { status: "known" | "learn", fav, seen, right, wrong, updated }
   - custom   : kullanıcının eklediği terimler { id, cat, en, tr, ds, created }
   - meta     : ayarlar ve istatistikler (son kart, test skoru vb.)
*/
(function () {
  const DB_NAME = "kelime-macerasi";
  const DB_VERSION = 1;
  const STORES = ["progress", "custom", "meta"];
  let dbPromise = null;
  let useLocal = false;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) { reject(new Error("IndexedDB yok")); return; }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("IndexedDB engellendi"));
    }).catch(err => { console.warn("localStorage'a geçiliyor:", err); useLocal = true; return null; });
    return dbPromise;
  }

  // --- localStorage yedeği ---
  const lsKey = s => DB_NAME + ":" + s;
  const lsRead = s => { try { return JSON.parse(localStorage.getItem(lsKey(s)) || "{}"); } catch (e) { return {}; } };
  const lsWrite = (s, obj) => { try { localStorage.setItem(lsKey(s), JSON.stringify(obj)); } catch (e) { console.warn(e); } };

  function tx(store, mode, fn) {
    return open().then(db => {
      if (useLocal || !db) return null;
      return new Promise((resolve, reject) => {
        const t = db.transaction(store, mode);
        const st = t.objectStore(store);
        let result;
        Promise.resolve(fn(st)).then(r => { result = r; });
        t.oncomplete = () => resolve(result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      });
    });
  }
  const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  const DB = {
    async get(store, key) {
      await open();
      if (useLocal) return lsRead(store)[key];
      return tx(store, "readonly", st => reqP(st.get(key)));
    },
    async set(store, key, value) {
      await open();
      if (useLocal) { const o = lsRead(store); o[key] = value; lsWrite(store, o); return; }
      return tx(store, "readwrite", st => { st.put(value, key); });
    },
    async del(store, key) {
      await open();
      if (useLocal) { const o = lsRead(store); delete o[key]; lsWrite(store, o); return; }
      return tx(store, "readwrite", st => { st.delete(key); });
    },
    /** Bir deponun tamamını { anahtar: değer } nesnesi olarak döndürür. */
    async all(store) {
      await open();
      if (useLocal) return lsRead(store);
      return tx(store, "readonly", st => Promise.all([reqP(st.getAllKeys()), reqP(st.getAll())])
        .then(([keys, vals]) => Object.fromEntries(keys.map((k, i) => [k, vals[i]]))));
    },
    async clear(store) {
      await open();
      if (useLocal) { lsWrite(store, {}); return; }
      return tx(store, "readwrite", st => { st.clear(); });
    },
    async exportAll() {
      const out = { app: "kelime-macerasi", version: 1, date: new Date().toISOString() };
      for (const s of STORES) out[s] = await DB.all(s);
      return out;
    },
    async importAll(data) {
      if (!data || data.app !== "kelime-macerasi") throw new Error("Bu metin Kelime Macerası yedeği değil.");
      for (const s of STORES) {
        if (!data[s] || typeof data[s] !== "object") continue;
        await DB.clear(s);
        for (const [k, v] of Object.entries(data[s])) await DB.set(s, k, v);
      }
    },
    /** iOS'tan verilerin silinmemesini ister (destekleniyorsa). */
    async persist() {
      try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) {}
      return false;
    },
    get usingLocalStorage() { return useLocal; },
  };
  window.DB = DB;
})();
