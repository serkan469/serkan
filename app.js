/* app.js — Kelime Macerası uygulama mantığı.
   Sekmeler: Kartlar, Test, Liste, Ekle. Tüm veriler db.js ile iPhone içinde saklanır. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s).toLocaleLowerCase("tr");
  const label = c => c === "YBS" ? "YBS TERİMİ" : c === "BEN" ? "BENİM TERİMİM" : "AĞ TERİMİ";

  // ---------- durum ----------
  const builtIn = (window.TERMS || []).map(([cat, en, tr, ds]) => ({ id: (cat === "YBS" ? "y:" : "a:") + norm(en), cat, en, tr, ds, custom: false }));
  let custom = [];          // kullanıcının eklediği terimler
  let progress = {};        // id -> { status, fav, seen, right, wrong }
  let meta = { idx: 0, cat: "", view: "cards", onlyLearn: false, right: 0, total: 0 };
  let cat = "";
  let pool = [];
  let i = 0;

  const all = () => builtIn.concat(custom);
  const P = id => progress[id] || (progress[id] = { status: "", fav: false, seen: 0, right: 0, wrong: 0 });
  const saveP = id => DB.set("progress", id, { ...P(id), updated: Date.now() });
  const saveMeta = () => DB.set("meta", "state", meta);

  function filtered() {
    let list = all();
    if (cat) list = list.filter(t => t.cat === cat);
    return list;
  }

  // ---------- kartlar ----------
  function buildPool() {
    pool = filtered();
    if (meta.onlyLearn) pool = pool.filter(t => P(t.id).status !== "known");
    if (i >= pool.length) i = 0;
  }

  function showCard() {
    buildPool();
    const has = pool.length > 0;
    $("fc").hidden = !has;
    $("cardsEmpty").hidden = has;
    document.querySelectorAll("#v-cards .row").forEach(r => r.hidden = !has);
    if (!has) { $("cardsEmpty").textContent = meta.onlyLearn ? "Bu filtrede öğreneceğin terim kalmadı. Tebrikler!" : "Bu filtrede terim yok. Ekle sekmesinden terim ekleyebilirsin."; return; }
    i = (i + pool.length) % pool.length;
    const t = pool[i], p = P(t.id);
    $("chip").textContent = label(t.cat); $("chip").className = "chip " + t.cat;
    $("tr").className = "tr " + t.cat;
    $("en").textContent = t.en; $("tr").textContent = t.tr; $("ds").textContent = t.ds || "";
    $("n").textContent = (i + 1) + " / " + pool.length;
    $("star").textContent = p.fav ? "★" : "☆";
    $("star").setAttribute("aria-label", p.fav ? "Favorilerden çıkar" : "Favorilere ekle");
    $("fc").classList.add("hid");
    meta.idx = i; saveMeta();
  }

  async function markCard(status) {
    if (!pool.length) return;
    const t = pool[i], p = P(t.id);
    p.status = status; p.seen++;
    await saveP(t.id);
    updateSub();
    if (meta.onlyLearn && status === "known") { buildPool(); } else { i++; }
    showCard();
  }

  // ---------- test ----------
  let qAns = null, qDone = false;
  function newQuestion() {
    const list = filtered();
    $("qstats").textContent = "Skor: " + meta.right + " / " + meta.total;
    $("opts").innerHTML = ""; $("qnext").hidden = true; qDone = false;
    if (list.length < 2) { $("qen").textContent = "Test için en az 2 terim gerekli."; $("qchip").textContent = ""; return; }
    // öğrenilecekleri biraz daha sık sor
    const weighted = list.flatMap(t => P(t.id).status === "known" ? [t] : [t, t, t]);
    qAns = weighted[Math.floor(Math.random() * weighted.length)];
    $("qchip").textContent = label(qAns.cat); $("qchip").className = "chip " + qAns.cat;
    $("qen").textContent = qAns.en;
    const others = all().filter(t => t.tr !== qAns.tr && (t.cat === qAns.cat || list.length < 4));
    const opts = [qAns];
    while (opts.length < 4 && others.length) opts.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
    opts.sort(() => Math.random() - 0.5);
    for (const o of opts) {
      const b = document.createElement("button");
      b.className = "opt"; b.textContent = o.tr;
      b.onclick = async () => {
        if (qDone) return; qDone = true;
        const p = P(qAns.id); meta.total++;
        if (o === qAns) { meta.right++; p.right++; b.classList.add("ok"); if (p.right >= 2 && !p.wrong) p.status = "known"; }
        else {
          p.wrong++; p.status = "learn"; b.classList.add("no");
          [...$("opts").children].forEach(x => { if (x.textContent === qAns.tr) x.classList.add("ok"); });
        }
        await saveP(qAns.id); saveMeta(); updateSub();
        $("qstats").textContent = "Skor: " + meta.right + " / " + meta.total;
        $("qnext").hidden = false;
      };
      $("opts").appendChild(b);
    }
  }

  // ---------- liste ----------
  let lf = "";
  function renderList() {
    const q = norm($("q").value.trim());
    const rows = filtered().filter(t => {
      const p = P(t.id);
      if (lf === "learn" && p.status === "known") return false;
      if (lf === "known" && p.status !== "known") return false;
      if (lf === "fav" && !p.fav) return false;
      return !q || norm(t.en + " " + t.tr + " " + (t.ds || "")).includes(q);
    });
    $("lcount").textContent = rows.length + " terim";
    $("items").innerHTML = rows.map(t => {
      const p = P(t.id);
      const mark = p.status === "known" ? '<span class="mark known">biliyorum</span>' : p.status === "learn" ? '<span class="mark learn">tekrar</span>' : "";
      return '<div class="li"><div><b>' + esc(t.en) + " " + mark + '</b><i class="' + esc(t.cat) + '">' + esc(t.tr) + "</i><small>" + esc(t.ds) + "</small></div>" +
        '<div class="acts"><button data-fav="' + esc(t.id) + '" aria-label="Favori">' + (p.fav ? "★" : "☆") + "</button>" +
        (t.custom ? '<button data-del="' + esc(t.id) + '">Sil</button>' : "") + "</div></div>";
    }).join("") || '<p class="empty">Eşleşen terim yok.</p>';
  }
  $("items").addEventListener("click", async e => {
    const f = e.target.closest("[data-fav]"), d = e.target.closest("[data-del]");
    if (f) { const p = P(f.dataset.fav); p.fav = !p.fav; await saveP(f.dataset.fav); renderList(); }
    if (d) {
      const id = d.dataset.del;
      if (d.dataset.sure !== "1") { d.dataset.sure = "1"; d.textContent = "Emin misin?"; return; }
      custom = custom.filter(t => t.id !== id);
      await DB.del("custom", id); await DB.del("progress", id); delete progress[id];
      updateSub(); renderList(); toast("Terim silindi.");
    }
  });

  // ---------- ekle ----------
  $("addForm").addEventListener("submit", async e => {
    e.preventDefault();
    const t = { id: "c:" + Date.now().toString(36), cat: $("fCat").value, en: $("fEn").value.trim(), tr: $("fTr").value.trim(), ds: $("fDs").value.trim(), custom: true, created: Date.now() };
    if (!t.en || !t.tr) return;
    await DB.set("custom", t.id, t);
    custom.push(t);
    $("addForm").reset();
    $("addMsg").textContent = "“" + t.en + "” kaydedildi. İnternet olmasa da kalıcıdır.";
    updateSub();
  });

  // ---------- yedek ----------
  $("exportBtn").onclick = async () => {
    const text = JSON.stringify(await DB.exportAll());
    $("backup").hidden = false; $("backup").value = text; $("importGo").hidden = true;
    try { await navigator.clipboard.writeText(text); $("bkMsg").textContent = "Yedek kopyalandı. Notlar'a yapıştırıp saklayabilirsin."; }
    catch (err) { $("backup").select(); $("bkMsg").textContent = "Metni seçtim, “Kopyala”ya dokun."; }
  };
  $("importBtn").onclick = () => { $("backup").hidden = false; $("backup").value = ""; $("importGo").hidden = false; $("backup").focus(); $("bkMsg").textContent = "Yedek metnini kutuya yapıştır."; };
  $("importGo").onclick = async () => {
    try {
      await DB.importAll(JSON.parse($("backup").value));
      await load(); $("bkMsg").textContent = "Yedek yüklendi."; $("importGo").hidden = true;
    } catch (err) { $("bkMsg").textContent = "Yüklenemedi: " + err.message; }
  };
  $("resetBtn").onclick = async () => {
    const b = $("resetBtn");
    if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Emin misin? Tekrar dokun"; setTimeout(() => { b.dataset.sure = ""; b.textContent = "İlerlemeyi sıfırla"; }, 4000); return; }
    await DB.clear("progress"); progress = {}; meta.right = 0; meta.total = 0; await saveMeta();
    b.dataset.sure = ""; b.textContent = "İlerlemeyi sıfırla";
    updateSub(); showCard(); toast("İlerleme sıfırlandı. Eklediğin terimler duruyor.");
  };

  // ---------- genel ----------
  function updateSub() {
    const list = filtered();
    const known = list.filter(t => P(t.id).status === "known").length;
    $("sub").textContent = list.length + " terim · " + known + " biliyorum · " + (list.length - known) + " öğrenilecek";
  }

  function setView(v) {
    meta.view = v; saveMeta();
    for (const s of ["cards", "quiz", "list", "add"]) $("v-" + s).hidden = s !== v;
    document.querySelectorAll("#tabs button").forEach(b => b.toggleAttribute("aria-current", b.dataset.v === v));
    if (v === "cards") showCard();
    if (v === "quiz") newQuestion();
    if (v === "list") renderList();
    window.scrollTo(0, 0);
  }

  function setCat(c) {
    cat = c; meta.cat = c; i = 0; saveMeta();
    document.querySelectorAll("#cats button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === c)));
    updateSub(); setView(meta.view);
  }

  let toastTimer;
  function toast(msg, action) {
    $("toastMsg").textContent = msg; $("toast").hidden = false;
    $("toastBtn").hidden = !action; $("toastBtn").onclick = action || null;
    clearTimeout(toastTimer);
    if (!action) toastTimer = setTimeout(() => { $("toast").hidden = true; }, 2800);
  }

  // olaylar
  $("fc").addEventListener("click", e => { if (!e.target.closest("#star")) $("fc").classList.toggle("hid"); });
  $("fc").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("fc").classList.toggle("hid"); } });
  $("star").onclick = async () => { const t = pool[i]; if (!t) return; const p = P(t.id); p.fav = !p.fav; await saveP(t.id); showCard(); $("fc").classList.remove("hid"); };
  $("next").onclick = () => { i++; showCard(); };
  $("prev").onclick = () => { i--; showCard(); };
  $("rnd").onclick = () => { i = Math.floor(Math.random() * pool.length); showCard(); };
  $("know").onclick = () => markCard("known");
  $("again").onclick = () => markCard("learn");
  $("onlyLearn").onchange = e => { meta.onlyLearn = e.target.checked; i = 0; saveMeta(); showCard(); };
  $("qnext").onclick = newQuestion;
  $("q").oninput = renderList;
  document.querySelectorAll("#cats button").forEach(b => b.onclick = () => setCat(b.dataset.c));
  document.querySelectorAll("#lf button").forEach(b => b.onclick = () => {
    lf = b.dataset.f;
    document.querySelectorAll("#lf button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    renderList();
  });
  document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => setView(b.dataset.v));

  // çevrimiçi / çevrimdışı göstergesi
  const net = () => { $("net").hidden = navigator.onLine; };
  window.addEventListener("online", net); window.addEventListener("offline", net); net();

  // ---------- açılış ----------
  async function load() {
    progress = (await DB.all("progress")) || {};
    custom = Object.values((await DB.all("custom")) || {}).sort((a, b) => a.created - b.created);
    meta = Object.assign(meta, (await DB.get("meta", "state")) || {});
    cat = meta.cat || ""; i = meta.idx || 0;
    $("onlyLearn").checked = !!meta.onlyLearn;
    document.querySelectorAll("#cats button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === cat)));
    updateSub();
    setView(meta.view || "cards");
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
