/* scenes.js — Duvar kâğıdı çizimi (canvas). İnternet gerekmez.
   drawWallpaper(canvas, opts) bir iPhone duvar kâğıdı çizer:
   - arka plan: çizgi film manzarası (6 tema) ya da kullanıcının fotoğrafı
   - üstünde tek bir terim kartı (3 stil) */
(function () {
  const W = 1179, H = 2556;           // iPhone 15 ekranı (piksel)
  const FONT = '"Baloo", ui-rounded, system-ui, sans-serif';

  const THEMES = [
    { name: "Gündüz", sky: ["#46aaff", "#8cd2ff", "#e1f6ff"], far: "#96bee6", snow: "#ffffff", hills: ["#8cdc6e", "#60c454", "#3ca548"], tree: ["#ff78aa", "#6ed26e", "#ffc846"], path: "#fae2a0", sun: "#ffdc50", ink: "#28325a", night: false },
    { name: "Şeker", sky: ["#ff87c3", "#ffb9dc", "#ffecf4"], far: "#f0aadc", snow: "#fffaff", hills: ["#ffc4e2", "#8ce4cc", "#ff8cbe"], tree: ["#fff078", "#8cd2ff", "#ffffff"], path: "#fff8dc", sun: "#fffacd", ink: "#5a285a", night: false },
    { name: "Gün batımı", sky: ["#7850be", "#ff7878", "#ffd282"], far: "#be6eaa", snow: "#ffdcc8", hills: ["#d66eaa", "#a048a0", "#643080"], tree: ["#ffaa3c", "#ff6e78", "#78dca0"], path: "#ffc896", sun: "#ffec96", ink: "#3c1e50", night: false },
    { name: "Gece", sky: ["#0c0e32", "#28226e", "#5a46a0"], far: "#3c4082", snow: "#c8d2ff", hills: ["#326478", "#225060", "#183a4a"], tree: ["#78e6c8", "#b48cff", "#ffa0d2"], path: "#5a7896", sun: "#faf5d2", ink: "#0a0c28", night: true },
    { name: "Buz", sky: ["#6ebefa", "#aadeff", "#eefaff"], far: "#bedcfa", snow: "#ffffff", hills: ["#e8f6ff", "#bee4ff", "#8cc6f0"], tree: ["#78c8ff", "#ffffff", "#aa96ff"], path: "#ffffff", sun: "#fff0aa", ink: "#284678", night: false },
    { name: "Çöl", sky: ["#ffa05a", "#ffcd78", "#fff0c8"], far: "#eba078", snow: "#ffebd2", hills: ["#ffc464", "#f09248", "#c86240"], tree: ["#6ec86e", "#ff6e6e", "#ffe678"], path: "#ffe6aa", sun: "#ff6e3c", ink: "#50281e", night: false },
  ];

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

  // ---------- manzara ----------
  function scene(ctx, th, seed) {
    const r = rng(seed), ink = th.ink, LW = 10;
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const leftSun = r() < 0.5;
    const sx = W * (leftSun ? 0.16 + r() * 0.1 : 0.74 + r() * 0.1), sy = H * (0.27 + r() * 0.04);

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.sky[0]); g.addColorStop(0.55, th.sky[1]); g.addColorStop(1, th.sky[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.75);
    glow.addColorStop(0, th.sun + "88"); glow.addColorStop(1, th.sun + "00");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

    const circle = (x, y, rad, fill, lw = LW) => { ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.stroke(); };
    const poly = (pts, fill, stroke = true) => { ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = LW; ctx.strokeStyle = ink; ctx.stroke(); } };

    // yıldızlar / parıltılar
    for (let k = 0; k < (th.night ? 160 : 14); k++) {
      const x = r() * W, y = r() * H * 0.6;
      if (th.night && r() < 0.8) { ctx.fillStyle = "#fffae1"; ctx.beginPath(); ctx.arc(x, y, 2 + r() * 3, 0, 7); ctx.fill(); }
      else { const s = 10 + r() * 14, q = s * 0.22; ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + q, y - q); ctx.lineTo(x + s, y); ctx.lineTo(x + q, y + q); ctx.lineTo(x, y + s); ctx.lineTo(x - q, y + q); ctx.lineTo(x - s, y); ctx.lineTo(x - q, y - q); ctx.closePath(); ctx.fill(); }
    }
    // güneş / ay
    const sr = 120;
    if (th.night) {
      ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.arc(sx + sr * 0.55, sy - sr * 0.22, sr * 0.95, 0, 7, true); ctx.closePath();
      ctx.fillStyle = th.sun; ctx.fill("evenodd"); ctx.lineWidth = LW; ctx.strokeStyle = ink; ctx.stroke(); ctx.restore();
    } else {
      circle(sx, sy, sr, th.sun);
      ctx.fillStyle = mix(th.sun, "#ffffff", 0.55); ctx.beginPath(); ctx.arc(sx - sr * 0.36, sy - sr * 0.36, sr * 0.26, 0, 7); ctx.fill();
    }
    // yüzen ada
    const ix = W * (leftSun ? 0.72 + r() * 0.12 : 0.16 + r() * 0.12), iy = H * (0.235 + r() * 0.015), iw = 115 + r() * 25;
    poly([[ix - iw, iy], [ix - iw * 0.55, iy + iw * 0.55], [ix - iw * 0.1, iy + iw * 1.05], [ix + iw * 0.35, iy + iw * 0.6], [ix + iw, iy]], mix(th.hills[2], ink, 0.35));
    ctx.beginPath(); ctx.roundRect(ix - iw, iy - 34, iw * 2, 48, 24); ctx.fillStyle = th.hills[1]; ctx.fill(); ctx.lineWidth = LW; ctx.strokeStyle = ink; ctx.stroke();
    lolly(ix - iw * 0.3, iy - 26, 0.75, th.tree[Math.floor(r() * 3)]);
    pine(ix + iw * 0.45, iy - 26, 0.5, mix(th.hills[2], "#003c1e", 0.2));
    // bulutlar
    for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++) {
      const cx = W * (0.08 + r() * 0.84), cy = H * (r() < 0.5 ? 0.07 + r() * 0.13 : 0.56 + r() * 0.04), s = 60 + r() * 40;
      const parts = [[-1.1, .25, .62], [-.45, -.15, .85], [.45, -.05, .75], [1.1, .3, .55], [0, .35, .7]];
      ctx.fillStyle = ink; parts.forEach(([px, py, pr]) => { ctx.beginPath(); ctx.arc(cx + px * s, cy + py * s, pr * s + LW, 0, 7); ctx.fill(); });
      ctx.fillStyle = th.night ? "#d7d7fa" : "#ffffff"; parts.forEach(([px, py, pr]) => { ctx.beginPath(); ctx.arc(cx + px * s, cy + py * s, pr * s, 0, 7); ctx.fill(); });
    }
    // karlı dağlar
    for (let x = -100; x < W + 100;) {
      const w = 260 + r() * 160, h = 300 + r() * 220, base = H * 0.68, px = x + w / 2, py = base - h;
      poly([[x, base + 40], [px, py], [x + w, base + 40]], th.far);
      const c = 0.28; poly([[px, py], [px - w / 2 * c, py + h * c], [px - w * 0.06, py + h * c * 0.75], [px + w * 0.04, py + h * c * 1.05], [px + w / 2 * c, py + h * c]], th.snow, false);
      x += w * (0.55 + r() * 0.25);
    }
    // tepeler
    [0.72, 0.79, 0.87].forEach((b, li) => {
      const amp = 40 + r() * 50, fr = 1.1 + r() * 1.1, ph = r() * 6.28, col = th.hills[li];
      const yAt = x => H * b + Math.sin(x / W * Math.PI * fr + ph) * amp;
      ctx.beginPath(); ctx.moveTo(-40, yAt(-40)); for (let x = -40; x <= W + 40; x += 12) ctx.lineTo(x, yAt(x));
      ctx.lineTo(W + 40, H + 10); ctx.lineTo(-40, H + 10); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-40, yAt(-40)); for (let x = -40; x <= W + 40; x += 12) ctx.lineTo(x, yAt(x)); ctx.lineWidth = LW; ctx.strokeStyle = ink; ctx.stroke();
      if (li === 2) { // patika
        const p0 = W * (0.35 + r() * 0.3), yt = yAt(p0) + 8, L = [], R = [];
        for (let k = 0; k <= 40; k++) { const t = k / 40, y = yt + (H - yt) * t, cx = p0 + Math.sin(t * 3.2 + ph) * 160 * t, hw = 14 + 220 * t * t; L.push([cx - hw, y]); R.push([cx + hw, y]); }
        ctx.beginPath(); L.concat(R.reverse()).forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = th.path; ctx.fill();
        [L, R.reverse()].forEach(side => { ctx.beginPath(); side.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.lineWidth = LW; ctx.strokeStyle = ink; ctx.stroke(); });
      }
      for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++) {
        const tx = W * (0.05 + r() * 0.9); if (li === 2 && Math.abs(tx - W / 2) < W * 0.22) continue;
        const ty = yAt(tx) + 12, sc = 0.55 + 0.28 * li;
        if (r() < 0.4) pine(tx, ty, sc * 0.9, mix(col, "#145a32", 0.45)); else lolly(tx, ty, sc, th.tree[Math.floor(r() * 3)]);
      }
      if (li === 2) for (let k = 0; k < 26; k++) {
        const fx = r() * W, fy = H * (b + 0.03) + r() * (H * (0.985 - b - 0.03)), fr2 = 8 + r() * 5;
        circle(fx, fy, fr2, [...th.tree, "#ffffff"][Math.floor(r() * 4)], 4);
        ctx.fillStyle = "#ffdc5a"; ctx.beginPath(); ctx.arc(fx, fy, fr2 * 0.35, 0, 7); ctx.fill();
      }
    });

    function lolly(tx, ty, sc, col) {
      const th2 = 120 * sc, tr = 60 * sc;
      ctx.fillStyle = ink; ctx.fillRect(tx - 9 * sc - LW, ty - th2, 18 * sc + 2 * LW, th2 + 4);
      ctx.fillStyle = "#966446"; ctx.fillRect(tx - 9 * sc, ty - th2, 18 * sc, th2);
      circle(tx, ty - th2 - tr * 0.7, tr, col);
      ctx.fillStyle = mix(col, "#ffffff", 0.5); ctx.beginPath(); ctx.arc(tx - tr * 0.35, ty - th2 - tr * 1.05, tr * 0.2, 0, 7); ctx.fill();
    }
    function pine(tx, ty, sc, col) {
      ctx.fillStyle = ink; ctx.fillRect(tx - 8 * sc - LW, ty - 40 * sc, 16 * sc + 2 * LW, 40 * sc + 4);
      ctx.fillStyle = "#825a3c"; ctx.fillRect(tx - 8 * sc, ty - 40 * sc, 16 * sc, 40 * sc);
      for (let k = 0; k < 3; k++) { const b = ty - 30 * sc - k * 55 * sc, w = (70 - k * 14) * sc; poly([[tx - w, b], [tx, b - 95 * sc], [tx + w, b]], col); }
    }
  }

  // ---------- fotoğraf arka planı (ekranı dolduracak şekilde kırp) ----------
  function photo(ctx, img, dim) {
    const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    if (dim) { ctx.fillStyle = `rgba(0,0,0,${dim})`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- metin kaydırma ----------
  function wrap(ctx, text, maxW) {
    const words = String(text || "").split(/\s+/).filter(Boolean), lines = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
    if (cur) lines.push(cur);
    return lines;
  }

  // ---------- kart ----------
  // style: "cartoon" | "glass" | "plain"; pos: kart merkezinin dikey konumu (0-1); scale: 0.7-1.3
  function card(ctx, term, o) {
    const s = o.scale || 1, style = o.style || "cartoon", ink = o.ink || "#2b2642";
    const cw = Math.min(W - 80, 780 * s), pad = 40 * s;
    const fEn = `800 ${Math.round(62 * s)}px ${FONT}`, fTr = `700 ${Math.round(41 * s)}px ${FONT}`, fDs = `500 ${Math.round(32 * s)}px ${FONT}`;
    const inner = cw - 2 * pad;
    ctx.font = fEn; const enL = wrap(ctx, term.en, inner);
    ctx.font = fTr; const trL = wrap(ctx, term.tr, inner);
    ctx.font = fDs; const dsL = o.showDesc !== false ? wrap(ctx, term.ds, inner) : [];
    const lh = [72 * s, 50 * s, 42 * s];
    const chipH = style === "plain" ? 0 : 18 * s;
    const ch = pad + chipH + enL.length * lh[0] + trL.length * lh[1] + (dsL.length ? 14 * s + dsL.length * lh[2] : 0) + pad - 4 * s;
    const x0 = (W - cw) / 2, y0 = Math.max(60, Math.min(H - ch - 60, H * (o.pos ?? 0.5) - ch / 2));
    const r = 46 * s;
    const isY = term.cat === "YBS", isB = term.cat === "BEN";
    const accent = isY ? "#2282d7" : isB ? "#7a4ddb" : "#e24680";
    const chipCol = isY ? "#ff64a5" : isB ? "#9b6bff" : "#50a0ff";
    let cEn, cTr, cDs;

    if (style === "cartoon") {
      ctx.fillStyle = ink + "cc"; ctx.beginPath(); ctx.roundRect(x0 + 12 * s, y0 + 12 * s, cw, ch, r); ctx.fill();
      ctx.fillStyle = "rgba(255,252,238,.95)"; ctx.beginPath(); ctx.roundRect(x0, y0, cw, ch, r); ctx.fill();
      ctx.lineWidth = 10 * s; ctx.strokeStyle = ink; ctx.stroke();
      cEn = ink; cTr = accent; cDs = mix(ink, "#969696", 0.45);
    } else if (style === "glass") {
      ctx.fillStyle = "rgba(20,18,40,.55)"; ctx.beginPath(); ctx.roundRect(x0, y0, cw, ch, r); ctx.fill();
      ctx.lineWidth = 3 * s; ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.stroke();
      cEn = "#ffffff"; cTr = isY ? "#8fd0ff" : isB ? "#c9b2ff" : "#ffb3d1"; cDs = "rgba(255,255,255,.85)";
    } else {
      cEn = "#ffffff"; cTr = "#ffffff"; cDs = "rgba(255,255,255,.9)";
      ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 18 * s; ctx.shadowOffsetY = 3 * s;
    }
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    if (style !== "plain") {
      const label = isY ? "YBS TERİMİ" : isB ? "BENİM TERİMİM" : "AĞ TERİMİ";
      ctx.font = `700 ${Math.round(27 * s)}px ${FONT}`;
      const tw = ctx.measureText(label).width + 44 * s, chH = 54 * s, cx0 = W / 2 - tw / 2, cy0 = y0 - 27 * s;
      ctx.beginPath(); ctx.roundRect(cx0, cy0, tw, chH, chH / 2); ctx.fillStyle = chipCol; ctx.fill();
      ctx.lineWidth = 7 * s; ctx.strokeStyle = style === "cartoon" ? ink : "rgba(255,255,255,.6)"; ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.textBaseline = "middle"; ctx.fillText(label, W / 2, cy0 + chH / 2 + 2 * s); ctx.textBaseline = "top";
    }
    let y = y0 + pad + chipH;
    ctx.font = fEn; ctx.fillStyle = cEn; enL.forEach(l => { ctx.fillText(l, W / 2, y); y += lh[0]; });
    ctx.font = fTr; ctx.fillStyle = cTr; trL.forEach(l => { ctx.fillText(l, W / 2, y); y += lh[1]; });
    if (dsL.length) { y += 14 * s; ctx.font = fDs; ctx.fillStyle = cDs; dsL.forEach(l => { ctx.fillText(l, W / 2, y); y += lh[2]; }); }
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  }

  // ---------- kilit ekranı saat önizlemesi (sadece ekranda, kaydedilen resme girmez) ----------
  function clockPreview(ctx) {
    const d = new Date();
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 12;
    ctx.font = `600 62px ui-rounded, system-ui, sans-serif`;
    ctx.fillText(d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" }), W / 2, 300);
    ctx.font = `700 300px ui-rounded, system-ui, sans-serif`;
    ctx.fillText(d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }), W / 2, 600);
    ctx.fillStyle = "rgba(255,255,255,.25)";
    [[230, 2330], [W - 230, 2330]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 75, 0, 7); ctx.fill(); });
    ctx.restore();
  }

  /** Bir duvar kâğıdı çizer. opts: { term, themeIndex, seed, photo (HTMLImageElement|ImageBitmap|null), dim, style, pos, scale, showDesc, preview } */
  function drawWallpaper(canvas, opts) {
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");
    const th = THEMES[(opts.themeIndex || 0) % THEMES.length];
    if (opts.photo) photo(ctx, opts.photo, opts.dim || 0); else scene(ctx, th, opts.seed || 1);
    if (opts.term) card(ctx, opts.term, { ...opts, ink: opts.photo ? "#2b2642" : th.ink });
    if (opts.preview) clockPreview(ctx);
  }

  window.Scenes = { W, H, THEMES, drawWallpaper };
})();
