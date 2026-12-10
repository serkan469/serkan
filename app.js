/* app.js — Kelime Kartları uygulama mantığı.
   Widget: terim listesinden Scriptable widget kodu hazırlar (iPhone'da widget'ı Scriptable gösterir).
   Duvar kâğıdı (isteğe bağlı): terim kartlı duvar kâğıdı üretir.
   Ayarlar ve terimler db.js ile iPhone içinde saklanır. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s).toLocaleLowerCase("tr");
  const slug = s => norm(s).replace(/[çğıöşü]/g, c => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" }[c])).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  const { W, H, THEMES, drawWallpaper } = window.Scenes;

  // ---------- durum ----------
  const builtIn = (window.TERMS || []).map(([cat, en, tr, ds]) => ({ id: (cat === "YBS" ? "y:" : "a:") + norm(en), cat, en, tr, ds, custom: false }));
  let custom = [];
  let prog = {};                      // id -> { hidden, made }
  let photoImg = null;                // seçili fotoğraf (ImageBitmap / Image)
  const S = { view: "widget", slot: 30, wg: 0, cat: "", idx: 0, theme: 0, seed: 7, style: "cartoon", pos: 0.52, scale: 1, desc: true, dim: 0.15, clock: true, usePhoto: false };

  const all = () => builtIn.concat(custom);
  const P = id => prog[id] || (prog[id] = { hidden: false, made: 0 });
  const saveP = id => DB.set("progress", id, P(id));
  let saveT; const saveS = () => { clearTimeout(saveT); saveT = setTimeout(() => DB.set("meta", "wall", S), 250); };
  const pool = () => all().filter(t => (!S.cat || t.cat === S.cat) && !P(t.id).hidden);
  const current = () => { const p = pool(); if (!p.length) return null; S.idx = ((S.idx % p.length) + p.length) % p.length; return p[S.idx]; };

  // ---------- önizleme ----------
  let raf = 0;
  function render() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const t = current();
      drawWallpaper($("pv"), opts(t, S.theme, S.seed, true));
      $("tname").innerHTML = t ? esc(t.en) + "<small>" + esc(t.tr) + " · " + (S.idx + 1) + "/" + pool().length + "</small>" : "Terim yok<small>Terimler sekmesinden aç ya da ekle</small>";
    });
  }
  function opts(term, theme, seed, preview) {
    return { term, themeIndex: theme, seed, photo: S.usePhoto ? photoImg : null, dim: S.dim, style: S.style, pos: S.pos, scale: S.scale, showDesc: S.desc, preview: preview && S.clock };
  }

  // tema küçük resimleri
  function buildThemes() {
    const box = $("themes"); box.innerHTML = "";
    const big = document.createElement("canvas");
    THEMES.forEach((th, k) => {
      const b = document.createElement("button");
      b.setAttribute("aria-label", th.name + " manzarası"); b.dataset.t = k;
      const c = document.createElement("canvas"); c.width = 118; c.height = 256;
      drawWallpaper(big, { themeIndex: k, seed: 3 + k });
      c.getContext("2d").drawImage(big, 0, 0, 118, 256);
      b.appendChild(c);
      b.onclick = () => { S.theme = k; S.usePhoto = false; S.seed = Math.floor(Math.random() * 1e6); syncControls(); render(); saveS(); };
      box.appendChild(b);
    });
  }

  function syncControls() {
    document.querySelectorAll("#cats button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === S.cat)));
    document.querySelectorAll("#styles button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.s === S.style)));
    document.querySelectorAll("#themes button").forEach(b => b.setAttribute("aria-pressed", String(!S.usePhoto && +b.dataset.t === S.theme)));
    $("pos").value = S.pos; $("scale").value = S.scale; $("desc").checked = S.desc; $("dim").value = S.dim; $("clock").checked = S.clock;
    $("photoDel").hidden = !photoImg; $("dimRow").hidden = !S.usePhoto;
  }

  // ---------- fotoğraf ----------
  async function loadImage(blob) {
    if (window.createImageBitmap) { try { return await createImageBitmap(blob); } catch (e) { /* aşağıdaki yola düş */ } }
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(blob); });
  }
  /** Fotoğrafı ekran boyutuna kırpar (hafıza dostu) ve JPEG olarak döndürür */
  async function fitPhoto(file) {
    const img = await loadImage(file);
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s;
    c.getContext("2d").drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    return new Promise(res => c.toBlob(res, "image/jpeg", 0.92));
  }
  $("photoIn").onchange = async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    busy("Fotoğraf hazırlanıyor…");
    try {
      const blob = await fitPhoto(f);
      photoImg = await loadImage(blob);
      S.usePhoto = true; S.style = S.style === "cartoon" ? "glass" : S.style;
      try { await DB.set("meta", "photo", blob); } catch (err) { toast("Fotoğraf bu oturumda kullanılabilir ama kaydedilemedi."); }
      syncControls(); render(); saveS();
    } catch (err) { toast("Bu fotoğraf açılamadı."); }
    busy(false); e.target.value = "";
  };
  $("photoDel").onclick = async () => { photoImg = null; S.usePhoto = false; await DB.del("meta", "photo"); syncControls(); render(); saveS(); };

  // ---------- üretim ve kaydetme ----------
  const toBlob = c => new Promise(res => c.toBlob(res, "image/jpeg", 0.93));
  async function makeFile(term, theme, seed) {
    const c = document.createElement("canvas");
    drawWallpaper(c, opts(term, theme, seed, false));
    const blob = await toBlob(c);
    c.width = c.height = 0;   // hafızayı bırak
    return new File([blob], "kelime-" + slug(term.en) + ".jpg", { type: "image/jpeg" });
  }

  let pending = [];   // kaydedilmeyi bekleyen dosyalar
  async function shareFiles(files) {
    if (navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files }); return "shared"; }
      catch (err) { if (err && err.name === "AbortError") return "cancelled"; }
    }
    return "fallback";
  }

  function openSheet(files, title) {
    pending = files;
    $("sheetTitle").textContent = title;
    const g = $("sheetGrid"); g.querySelectorAll("img").forEach(im => URL.revokeObjectURL(im.src)); g.innerHTML = "";
    const canShare = navigator.canShare && navigator.canShare({ files });
    const btn = document.createElement("button");
    btn.className = "main big"; btn.style.gridColumn = "1 / -1";
    btn.textContent = files.length > 1 ? "Hepsini Fotoğraflar'a kaydet (" + files.length + ")" : "Fotoğraflar'a kaydet";
    btn.hidden = !canShare;
    btn.onclick = async () => { const r = await shareFiles(pending); if (r === "shared") { toast("Kaydedildi. Kurulum sekmesindeki adımlarla kilit ekranına bağla."); closeSheet(); } };
    g.appendChild(btn);
    for (const f of files) { const im = document.createElement("img"); im.src = URL.createObjectURL(f); im.alt = f.name; g.appendChild(im); }
    $("sheet").hidden = false;
  }
  function closeSheet() { $("sheet").hidden = true; $("sheetGrid").querySelectorAll("img").forEach(im => URL.revokeObjectURL(im.src)); $("sheetGrid").innerHTML = ""; pending = []; }
  $("sheetClose").onclick = closeSheet;

  $("saveOne").onclick = async () => {
    const t = current(); if (!t) return;
    const file = await makeFile(t, S.theme, S.seed);
    P(t.id).made++; saveP(t.id);
    const r = await shareFiles([file]);           // iPhone: Paylaş → "Resmi Kaydet"
    if (r === "fallback") openSheet([file], "Duvar kâğıdın hazır");
    else if (r === "shared") toast("Kaydedildi.");
  };

  document.querySelectorAll("[data-batch]").forEach(b => b.onclick = async () => {
    const n = +b.dataset.batch;
    const list = pool();
    if (!list.length) { toast("Bu filtrede terim yok."); return; }
    // Az üretilenler önce; eşitlerde şu anki terimden başlayarak sırayla
    const order = list.map((t, k) => ({ t, k: (k - S.idx + list.length) % list.length })).sort((a, b) => P(a.t.id).made - P(b.t.id).made || a.k - b.k).slice(0, n);
    const files = [];
    busy("Duvar kâğıtları hazırlanıyor… 0/" + order.length);
    try {
      for (let k = 0; k < order.length; k++) {
        const t = order[k].t;
        files.push(await makeFile(t, (S.theme + k) % THEMES.length, S.seed + k * 7919));
        P(t.id).made++; saveP(t.id);
        $("busyMsg").textContent = "Duvar kâğıtları hazırlanıyor… " + (k + 1) + "/" + order.length;
        await new Promise(r => setTimeout(r, 0));
      }
    } finally { busy(false); }
    openSheet(files, files.length + " duvar kâğıdı hazır");
  });

  // ---------- terimler ----------
  let lf = "";
  function renderList() {
    const q = norm($("q").value.trim());
    const rows = all().filter(t => {
      const p = P(t.id);
      if (lf === "on" && p.hidden) return false;
      if (lf === "off" && !p.hidden) return false;
      return !q || norm(t.en + " " + t.tr + " " + (t.ds || "")).includes(q);
    });
    $("lcount").textContent = rows.length + " terim · gizlenen terimler duvar kâğıdına gelmez";
    $("items").innerHTML = rows.map(t => {
      const p = P(t.id);
      return '<div class="li' + (p.hidden ? " off" : "") + '"><div><b>' + esc(t.en) + '</b><i class="' + esc(t.cat) + '">' + esc(t.tr) + "</i><small>" + esc(t.ds) + "</small></div>" +
        '<div class="acts"><button class="' + (p.hidden ? "" : "on") + '" data-tog="' + esc(t.id) + '">' + (p.hidden ? "Gizli" : "Açık") + "</button>" +
        (t.custom ? '<button data-del="' + esc(t.id) + '">Sil</button>' : "") + "</div></div>";
    }).join("") || '<p class="empty">Eşleşen terim yok.</p>';
  }
  $("items").addEventListener("click", async e => {
    const tg = e.target.closest("[data-tog]"), d = e.target.closest("[data-del]");
    if (tg) { const p = P(tg.dataset.tog); p.hidden = !p.hidden; await saveP(tg.dataset.tog); renderList(); }
    if (d) {
      if (d.dataset.sure !== "1") { d.dataset.sure = "1"; d.textContent = "Emin misin?"; return; }
      const id = d.dataset.del;
      custom = custom.filter(t => t.id !== id);
      await DB.del("custom", id); await DB.del("progress", id); delete prog[id];
      renderList(); toast("Terim silindi.");
    }
  });
  $("q").oninput = renderList;
  document.querySelectorAll("#lf button").forEach(b => b.onclick = () => {
    lf = b.dataset.f; document.querySelectorAll("#lf button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); renderList();
  });
  $("addForm").addEventListener("submit", async e => {
    e.preventDefault();
    const t = { id: "c:" + Date.now().toString(36), cat: $("fCat").value, en: $("fEn").value.trim(), tr: $("fTr").value.trim(), ds: $("fDs").value.trim(), custom: true, created: Date.now() };
    if (!t.en || !t.tr) return;
    await DB.set("custom", t.id, t); custom.push(t);
    $("addForm").reset(); $("addMsg").textContent = "“" + t.en + "” eklendi."; renderList();
  });

  // ---------- widget ----------
  const visible = () => all().filter(t => !P(t.id).hidden);
  const chipText = c => c === "YBS" ? "YBS TERİMİ" : c === "AĞ" ? "AĞ TERİMİ" : "BENİM TERİMİM";
  function buildScript() {
    const rows = visible().map(t => JSON.stringify([t.cat, t.en, t.tr, t.ds || ""]));
    return window.WIDGET_TEMPLATE.split("__TERMS__").join("[\n  " + rows.join(",\n  ") + "\n]")
      .split("__SLOT__").join(String(S.slot || 30));
  }
  function renderWidget() {
    const v = visible();
    const now = new Date();
    $("wgTime").textContent = now.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    $("wgDate").textContent = now.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });
    $("wgSlot").value = String(S.slot || 30);
    $("wgCount").textContent = v.length + " terim widget'a girecek (gizlediğin terimler girmez).";
    if (!v.length) return;
    const t = v[((S.wg % v.length) + v.length) % v.length];
    const th = THEMES[S.wg % THEMES.length];
    $("wgRA").textContent = t.en + " · " + t.tr;
    $("wgRB").textContent = t.ds || "";
    $("wgMed").style.background = "linear-gradient(180deg," + th.sky[0] + "," + th.sky[1] + " 45%," + th.sky[2] + " 60%," + th.hills[0] + " 61%," + th.hills[1] + " 80%," + th.hills[2] + " 81%)";
    $("wgMed").style.setProperty("--ink", th.ink);
    $("wgChip").textContent = chipText(t.cat); $("wgChip").className = "wg-chip " + t.cat;
    $("wgEn").textContent = t.en; $("wgTr").textContent = t.tr; $("wgTr").className = t.cat;
    $("wgDs").textContent = t.ds || "";
  }
  async function copyText(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) {}
    const ta = document.createElement("textarea");
    ta.value = txt; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length);
    let ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
    ta.remove(); return ok;
  }
  $("wgNext").onclick = () => { S.wg++; renderWidget(); saveS(); };
  $("wgSlot").onchange = e => { S.slot = +e.target.value; saveS(); };
  $("wgCopy").onclick = async () => {
    const ok = await copyText(buildScript());
    toast(ok ? "Kopyalandı. Şimdi Scriptable'da + → Yapıştır." : "Kopyalanamadı; “Dosya olarak paylaş”ı dene.");
  };
  $("wgShare").onclick = async () => {
    const file = new File([buildScript()], "Kelime Kartları.js", { type: "text/plain" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  $("toHelp").onclick = () => setView("help");
  setInterval(() => { if (S.view === "widget") renderWidget(); }, 30000);

  // ---------- genel ----------
  function setView(v) {
    S.view = v; saveS();
    for (const s of ["widget", "wall", "terms", "help"]) $("v-" + s).hidden = s !== v;
    document.querySelectorAll("#tabs button").forEach(b => b.toggleAttribute("aria-current", b.dataset.v === v));
    if (v === "wall") render();
    if (v === "widget") renderWidget();
    if (v === "terms") renderList();
    window.scrollTo(0, 0);
  }
  function busy(msg) { $("busy").hidden = !msg; if (msg) $("busyMsg").textContent = msg; }
  let toastTimer;
  function toast(msg, action) {
    $("toastMsg").textContent = msg; $("toast").hidden = false;
    $("toastBtn").hidden = !action; $("toastBtn").onclick = action || null;
    clearTimeout(toastTimer);
    if (!action) toastTimer = setTimeout(() => { $("toast").hidden = true; }, 3200);
  }

  // kontroller
  document.querySelectorAll("#cats button").forEach(b => b.onclick = () => { S.cat = b.dataset.c; S.idx = 0; syncControls(); render(); saveS(); });
  document.querySelectorAll("#styles button").forEach(b => b.onclick = () => { S.style = b.dataset.s; syncControls(); render(); saveS(); });
  $("prev").onclick = () => { S.idx--; render(); saveS(); };
  $("next").onclick = () => { S.idx++; render(); saveS(); };
  $("rnd").onclick = () => { S.idx = Math.floor(Math.random() * Math.max(1, pool().length)); S.seed = Math.floor(Math.random() * 1e6); render(); saveS(); };
  [["pos", "pos"], ["scale", "scale"], ["dim", "dim"]].forEach(([id, k]) => $(id).oninput = e => { S[k] = +e.target.value; render(); saveS(); });
  $("desc").onchange = e => { S.desc = e.target.checked; render(); saveS(); };
  $("clock").onchange = e => { S.clock = e.target.checked; render(); saveS(); };
  document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => setView(b.dataset.v));
  const net = () => { $("net").hidden = navigator.onLine; };
  window.addEventListener("online", net); window.addEventListener("offline", net); net();

  // ---------- açılış ----------
  async function load() {
    try { await document.fonts.load('800 60px "Baloo"'); await document.fonts.load('500 30px "Baloo"'); } catch (e) {}
    prog = (await DB.all("progress")) || {};
    custom = Object.values((await DB.all("custom")) || {}).sort((a, b) => a.created - b.created);
    Object.assign(S, (await DB.get("meta", "wall")) || {});
    if (!S.v3) { S.view = "widget"; S.v3 = true; }   // sürüm 3: açılış sekmesi Widget
    const blob = await DB.get("meta", "photo").catch(() => null);
    if (blob instanceof Blob) { try { photoImg = await loadImage(blob); } catch (e) { photoImg = null; } }
    if (!photoImg) S.usePhoto = false;
    buildThemes(); syncControls(); setView(S.view || "widget");
  }
  load().then(() => DB.persist());

  // ---------- service worker (çevrimdışı çalışma) ----------
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js").then(reg => {
        const offerUpdate = w => toast("Yeni sürüm hazır.", () => { w.postMessage("skipWaiting"); });
        if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const w = reg.installing;
          w && w.addEventListener("statechange", () => {
            if (w.state === "installed") {
              if (navigator.serviceWorker.controller) offerUpdate(w);
              else toast("Uygulama artık internetsiz de çalışır.");
            }
          });
        });
      }).catch(err => console.warn("Service worker kaydedilemedi:", err));
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded) { reloaded = true; location.reload(); } });
    });
  }
})();
