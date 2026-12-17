/*
 * Two Blue Ticks: concept-board frame renderer.
 * A design document, not application code: it draws illustrated storyboard frames as inline SVG so the three
 * art directions can be compared side by side. Do not import it into the app.
 *
 * Each board calls TBT.render(theme) after defining a theme object (palette, fonts, material style).
 */
(function () {
  "use strict";

  /* ---------- colour helpers ---------- */
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => {
    const A = rgb(a), B = rgb(b);
    return hex(A.map((v, i) => v + (B[i] - v) * t));
  };
  const lighten = (c, t) => mix(c, "#ffffff", t);
  const darken = (c, t) => mix(c, "#000000", t);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  /* Real AES-256-CBC output of "Reached home safe?" made with Web Crypto (Node 22) for these boards. */
  const SAMPLE = {
    iv: "ns10lk2XyLzVCDtzrRmDIQ==",
    ct: "89d6sI+y/EyYc1Gwblqt54GLoLwh3OuTocBv96VvuTQ=",
    mac: "f9x1LNp2eZcyxjOC",
  };
  const MESSAGE = "Reached home safe?";

  /* ---------- drawing context ---------- */
  function Ctx(theme, id, light) {
    this.t = theme;
    this.id = id;
    this.n = 0;
    this.defs = [];
    this.grads = {};
    this.light = light;
  }
  Ctx.prototype.uid = function (p) {
    return `${this.id}-${p}${this.n++}`;
  };
  /** Material fill: flat card (paper), soft matte gradient (clay), or glossy gradient (plastic). */
  Ctx.prototype.fill = function (c, gloss) {
    const s = this.t.style;
    if (s === "paper" && !gloss) return c;
    const key = c + (gloss ? "g" : "");
    if (this.grads[key]) return `url(#${this.grads[key]})`;
    const id = this.uid("g");
    const glossy = gloss || s === "gloss";
    const top = glossy ? lighten(c, 0.32) : lighten(c, 0.1);
    const bot = glossy ? darken(c, 0.12) : darken(c, 0.05);
    this.defs.push(
      `<linearGradient id="${id}" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="0.55" stop-color="${c}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`,
    );
    this.grads[key] = id;
    return `url(#${id})`;
  };
  Ctx.prototype.edge = function (c) {
    return this.t.style === "paper" ? `stroke="${darken(c, 0.16)}" stroke-width="1.2"` : "";
  };
  Ctx.prototype.blur = function (b) {
    const id = this.uid("f");
    this.defs.push(`<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${b}"/></filter>`);
    return id;
  };
  /** Cast shadow of a shape (shape markup must carry no fill). Paper casts a crisp, short offset shadow. */
  Ctx.prototype.shadow = function (shape, scale, op) {
    const { dx, dy, tint } = this.light;
    if (this.t.style === "paper") {
      return `<g transform="translate(${dx * 0.22 * scale},${dy * 0.22 * scale})" opacity="${op * 0.75}" fill="${tint}">${shape}</g>`;
    }
    const f = this.blur(14 * scale);
    return `<g transform="translate(${dx * scale},${dy * scale})" opacity="${op}" fill="${tint}" filter="url(#${f})">${shape}</g>`;
  };
  /** Specular highlight for glossy plastic. */
  Ctx.prototype.spec = function (x, y, w, h, r) {
    if (this.t.style !== "gloss") return "";
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" opacity="0.45"/>`;
  };

  /* ---------- glyphs (original designs) ---------- */
  /** Ticks: chunky, round-capped, side by side with a clear gap. Clock: ring with one hand. */
  function tickGlyph(t, state, x, y, size) {
    const k = size / 18;
    const grey = t.tickGrey;
    const g = (c, inner) =>
      `<g transform="translate(${x},${y}) scale(${k})" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
    if (state === "clock") return g(grey, `<circle cx="9" cy="9" r="7"/><path d="M9 5v4.2l2.8 1.7"/>`);
    if (state === "sent") return g(t.ink, `<path d="M3 9.6l3.3 3.3L13 5.4"/>`);
    const c = state === "read" ? t.blue : t.ink;
    return g(c, `<path d="M1 9.6l3 3L10.2 5.6"/><path d="M9 9.6l3 3L18.2 5.6"/>`);
  }
  const TICK_WORD = { none: "Not sent yet", clock: "Sending", sent: "Sent", delivered: "Delivered", read: "Read" };

  function whoIcon(kind, x, y, c) {
    const g = (inner) =>
      `<g transform="translate(${x},${y})" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
    if (kind === "you") return g(`<path d="M1 8s2.8-5 7-5 7 5 7 5-2.8 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2.2"/>`);
    if (kind === "nobody") return g(`<rect x="2.5" y="7" width="11" height="8" rx="2"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/>`);
    return g(`<circle cx="5.5" cy="5" r="2.4"/><circle cx="11.5" cy="5" r="2.4"/><path d="M1 14c.6-3 2.3-4.4 4.5-4.4S9.4 11 10 14M8.6 10.2c.8-.4 1.8-.6 2.9-.6 2.2 0 3.9 1.4 4.5 4.4"/>`);
  }
  const WHO = {
    you: { label: "You", fill: "amber", ink: "amberInk" },
    nobody: { label: "Nobody in between", fill: "violet", ink: "violetInk" },
    both: { label: "You and your friend", fill: "amber", ink: "amberInk" },
  };

  /* ---------- text helpers ---------- */
  function wrap(text, maxChars) {
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (const w of words) {
      if ((line + " " + w).trim().length > maxChars) {
        lines.push(line.trim());
        line = w;
      } else line += " " + w;
    }
    if (line.trim()) lines.push(line.trim());
    return lines;
  }
  function textBlock(lines, x, y, lh, attrs) {
    return `<text x="${x}" y="${y}" ${attrs}>${lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join("")}</text>`;
  }

  /* ---------- 3D-ish objects ---------- */
  Ctx.prototype.slip = function (cx, cy, w, h, rot, text, opts = {}) {
    const t = this.t;
    const fs = opts.fs || h * 0.36;
    let s = `<g transform="translate(${cx},${cy}) rotate(${rot})">`;
    s += this.shadow(`<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h * 0.12}"/>`, 0.55, 0.32);
    s += `<rect x="${-w / 2}" y="${-h / 2 + 4}" width="${w}" height="${h}" rx="${h * 0.12}" fill="${darken(t.amber, 0.2)}"/>`;
    s += `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h * 0.12}" fill="${this.fill(t.amber, t.style === "gloss")}" ${this.edge(t.amber)}/>`;
    if (t.style === "paper") s += `<path d="M${-w / 2 + w * 0.62} ${-h / 2}v${h}" stroke="${darken(t.amber, 0.12)}" stroke-width="1" opacity="0.6"/>`;
    s += `<text x="0" y="${fs * 0.36}" text-anchor="middle" font-family="${t.fonts.slip}" font-weight="${t.slipWeight}" font-size="${fs}" fill="${t.amberInk}">${esc(text)}</text>`;
    s += this.spec(-w / 2 + 8, -h / 2 + 5, w - 16, h * 0.18, 4);
    return s + "</g>";
  };

  /**
   * The capsule: a pill in two halves with a heavy latch band (the vault). `open` 0 = sealed, 1 = halves far apart.
   * `inner` is drawn in the gap (the slip). Axis is horizontal before rotation.
   */
  Ctx.prototype.capsule = function (cx, cy, len, dia, rot, open, inner) {
    const t = this.t;
    const r = dia / 2;
    const half = len / 2;
    const gap = open * len * 0.55;
    const v = t.violet;
    const band = darken(v, 0.28);
    let s = `<g transform="translate(${cx},${cy}) rotate(${rot})">`;
    s += this.shadow(`<rect x="${-half - gap / 2}" y="${-r}" width="${len + gap}" height="${dia}" rx="${r}"/>`, 0.9, 0.34);
    if (inner) s += inner;
    const halfShape = (dir) => {
      // dir -1 = left half, +1 = right half. Each half is a rounded cap plus a straight section ending at the seam.
      const seam = dir * (gap / 2);
      const end = dir * (half + gap / 2);
      const x0 = Math.min(seam, end), w = Math.abs(end - seam);
      const id = this.uid("h");
      this.defs.push(
        `<clipPath id="${id}"><rect x="${dir < 0 ? x0 : x0}" y="${-r - 2}" width="${w + 1}" height="${dia + 4}"/></clipPath>`,
      );
      const body = `<rect x="${dir < 0 ? end : seam - (len - w)}" y="${-r}" width="${len}" height="${dia}" rx="${r}"`;
      let h = `<g clip-path="url(#${id})">`;
      h += `${body} fill="${darken(v, 0.22)}" transform="translate(0,${t.style === "paper" ? 4 : 7})"/>`;
      h += `${body} fill="${this.fill(v, true)}" ${this.edge(v)}/>`;
      h += `</g>`;
      // latch band at the seam
      const bx = dir < 0 ? seam - dia * 0.16 : seam;
      h += `<rect x="${bx}" y="${-r - 3}" width="${dia * 0.16}" height="${dia + 6}" rx="${dia * 0.05}" fill="${this.fill(band)}"/>`;
      for (let i = -2; i <= 2; i++) {
        h += `<rect x="${bx + dia * 0.05}" y="${i * dia * 0.17 - 2}" width="${dia * 0.06}" height="4" rx="2" fill="${lighten(band, 0.25)}"/>`;
      }
      return h;
    };
    s += halfShape(-1) + halfShape(1);
    // highlight: plastic is crisp, clay is soft
    s += `<rect x="${-half - gap / 2 + r * 0.6}" y="${-r * 0.78}" width="${(len + gap) * 0.32}" height="${r * 0.22}" rx="${r * 0.11}" fill="#fff" opacity="${t.style === "gloss" ? 0.5 : 0.22}"/>`;
    if (open === 0) {
      // embossed lock on the sealed capsule
      s += `<g transform="translate(${half * 0.5},${-r * 0.32}) scale(${dia / 70})" fill="none" stroke="${lighten(v, 0.45)}" stroke-width="2.4" stroke-linecap="round"><rect x="-8" y="-2" width="16" height="13" rx="3"/><path d="M-4.5 -2v-3.5a4.5 4.5 0 0 1 9 0V-2"/></g>`;
    }
    return s + "</g>";
  };

  Ctx.prototype.phone = function (o) {
    const t = this.t;
    const { cx, cy, w, h, rot } = o;
    const r = w * (t.style === "gloss" ? 0.17 : 0.13);
    const thick = t.style === "paper" ? 5 : 11;
    let s = `<g transform="translate(${cx},${cy}) rotate(${rot})">`;
    s += this.shadow(`<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}"/>`, 1.2, 0.3);
    s += `<rect x="${-w / 2}" y="${-h / 2 + thick}" width="${w}" height="${h}" rx="${r}" fill="${darken(o.caseCol, 0.2)}"/>`;
    s += `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}" fill="${this.fill(o.caseCol)}" ${this.edge(o.caseCol)}/>`;
    const inset = w * 0.05;
    const sw = w - 2 * inset, sh = h - 2 * inset;
    const cid = this.uid("c");
    this.defs.push(`<clipPath id="${cid}"><rect width="${sw}" height="${sh}" rx="${r - inset}"/></clipPath>`);
    s += `<g transform="translate(${-w / 2 + inset},${-h / 2 + inset})"><g clip-path="url(#${cid})">`;
    s += `<rect width="${sw}" height="${sh}" fill="${o.cutaway ? lighten(o.caseCol, 0.35) : t.screen}"/>`;
    s += o.screen ? o.screen(sw, sh) : "";
    s += `</g></g>`;
    s += this.spec(-w / 2 + r * 0.6, -h / 2 + 3, w * 0.5, 5, 2.5);
    return s + "</g>";
  };

  /** Original chat screen, designed at 300 px wide and scaled. No brand colours, no wallpaper. */
  Ctx.prototype.chat = function (sw, sh, o) {
    const t = this.t;
    const k = sw / 300;
    const H = sh / k;
    let s = `<g transform="scale(${k})">`;
    s += `<rect width="300" height="${H}" fill="${t.screen}"/>`;
    s += `<rect width="300" height="70" fill="${t.screenHeader}"/>`;
    s += `<circle cx="34" cy="42" r="17" fill="${t.clay}"/><text x="34" y="48" text-anchor="middle" font-family="${t.fonts.text}" font-size="16" font-weight="700" fill="${t.ink}">F</text>`;
    s += `<text x="62" y="39" font-family="${t.fonts.text}" font-size="15" font-weight="700" fill="${t.ink}">${esc(o.name || "Your friend")}</text>`;
    s += `<text x="62" y="57" font-family="${t.fonts.text}" font-size="12" fill="${t.inkSoft}">${esc(o.sub || "online")}</text>`;
    // the other person's earlier message: neutral, never amber (amber belongs to the journey's message only)
    s += `<rect x="14" y="94" width="${o.otherW || 176}" height="40" rx="14" fill="${t.bubbleOther}"/>`;
    s += `<text x="28" y="119" font-family="${t.fonts.text}" font-size="14" fill="${t.ink}">${esc(o.other || "Leaving the station now")}</text>`;
    if (o.bubble) {
      const bw = Math.min(250, o.text.length * 7.9 + 64);
      const x = 300 - 14 - bw;
      const fill = o.bubble === "amber" ? t.amber : t.violet;
      const ink = o.bubble === "amber" ? t.amberInk : t.violetInk;
      s += `<rect x="${x}" y="150" width="${bw}" height="42" rx="14" fill="${fill}"/>`;
      s += `<text x="${x + 14}" y="176" font-family="${t.fonts.text}" font-size="14.5" font-weight="600" fill="${ink}">${esc(o.text)}</text>`;
      if (o.tick && o.tick !== "none") {
        const tt = { ...t, ink: ink, tickGrey: ink };
        s += tickGlyph(tt, o.tick, 300 - 14 - 30, 163, 16);
      }
    }
    // composer
    s += `<rect y="${H - 66}" width="300" height="66" fill="${t.screenHeader}"/>`;
    s += `<rect x="12" y="${H - 54}" width="230" height="42" rx="21" fill="${t.screen}" stroke="${o.typing ? t.amberDeep : t.line}" stroke-width="${o.typing ? 2 : 1}"/>`;
    if (o.typing) s += `<text x="28" y="${H - 27}" font-family="${t.fonts.text}" font-size="14.5" fill="${t.ink}">${esc(o.typing)}<tspan fill="${t.amberDeep}">|</tspan></text>`;
    s += `<circle cx="270" cy="${H - 33}" r="21" fill="${t.ink}"/>`;
    s += `<path d="M262 ${H - 33}h15m-6-6.5l6.5 6.5-6.5 6.5" fill="none" stroke="${t.screen}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    return s + "</g>";
  };

  /** Graphite key: keys are infrastructure, so they stay neutral (never amber, violet or blue). */
  Ctx.prototype.key = function (x, y, rot, size, tone) {
    const c = tone || this.t.graphite;
    const k = size / 60;
    let s = `<g transform="translate(${x},${y}) rotate(${rot}) scale(${k})">`;
    s += this.shadow(`<circle cx="0" cy="0" r="16"/><rect x="10" y="-5" width="48" height="10" rx="3"/>`, 0.4, 0.28);
    s += `<circle cx="0" cy="0" r="16" fill="${this.fill(c)}" ${this.edge(c)}/><circle cx="0" cy="0" r="6" fill="${this.t.bg2}"/>`;
    s += `<rect x="10" y="-5" width="48" height="10" rx="3" fill="${this.fill(c)}" ${this.edge(c)}/>`;
    s += `<rect x="40" y="3" width="6" height="10" rx="2" fill="${c}"/><rect x="50" y="3" width="6" height="14" rx="2" fill="${c}"/>`;
    return s + "</g>";
  };

  /* ---------- isometric set pieces ---------- */
  function iso(ox, oy, k) {
    return (X, Y, Z) => [ox + (X - Y) * 0.866 * k, oy + (X + Y) * 0.5 * k - Z * k];
  }
  Ctx.prototype.isoBox = function (P, x, y, z, w, d, h, col, op = 1) {
    const pts = (...a) => a.map((q) => P(...q).map((n) => n.toFixed(1)).join(",")).join(" ");
    const e = this.edge(col);
    let s = `<g opacity="${op}">`;
    s += `<polygon points="${pts([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h])}" fill="${darken(col, 0.1)}" ${e}/>`;
    s += `<polygon points="${pts([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h])}" fill="${darken(col, 0.035)}" ${e}/>`;
    s += `<polygon points="${pts([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h])}" fill="${lighten(col, 0.18)}" ${e}/>`;
    return s + "</g>";
  };

  /* ---------- interface layer (HTML in the app; drawn here for composition) ---------- */
  Ctx.prototype.ui = function (L, st) {
    const t = this.t;
    let s = "";
    const card = (x, y, w, h, r) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${t.glass}" fill-opacity="0.88" stroke="${t.line}"/>`;
    const btn = (x, y, w, h, label, fs) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="none" stroke="${t.ink}" stroke-width="1.5"/><text x="${x + w / 2}" y="${y + h / 2 + fs * 0.36}" text-anchor="middle" font-family="${t.fonts.text}" font-size="${fs}" font-weight="600" fill="${t.ink}">${label}</text>`;

    const who = WHO[st.who];
    const route = (p) => p;

    if (!L.mobile) {
      // top bar
      s += `<text x="64" y="66" font-family="${t.fonts.display}" font-size="22" font-weight="${t.displayWeight}" fill="${t.ink}" letter-spacing="${t.displayTracking}">Two Blue Ticks</text>`;
      s += `<text x="${L.w - 64}" y="64" text-anchor="end" font-family="${t.fonts.text}" font-size="14" fill="${t.inkSoft}">Skip to the end</text>`;
      s += `<text x="${L.w - 200}" y="64" text-anchor="end" font-family="${t.fonts.text}" font-size="14" fill="${t.inkSoft}">Sound off</text>`;
      // status card ("who can read it?" + ticks), top centre
      const cw = 520, cx = (L.w - cw) / 2, cy = 34;
      s += card(cx, cy, cw, 70, 18);
      s += `<text x="${cx + 22}" y="${cy + 26}" font-family="${t.fonts.text}" font-size="13" fill="${t.inkSoft}">Who can read it?</text>`;
      const chipW = who.label.length * 8.6 + 46;
      s += `<rect x="${cx + 18}" y="${cy + 34}" width="${chipW}" height="28" rx="14" fill="${t[who.fill]}"/>`;
      s += whoIcon(st.who, cx + 28, cy + 40, t[who.ink]);
      s += `<text x="${cx + 52}" y="${cy + 53}" font-family="${t.fonts.text}" font-size="15" font-weight="700" fill="${t[who.ink]}">${who.label}</text>`;
      s += `<path d="M${cx + 330} ${cy + 14}v42" stroke="${t.line}"/>`;
      s += `<text x="${cx + 352}" y="${cy + 26}" font-family="${t.fonts.text}" font-size="13" fill="${t.inkSoft}">Ticks</text>`;
      if (st.tick !== "none") s += tickGlyph(t, st.tick, cx + 352, cy + 38, 22);
      s += `<text x="${cx + (st.tick === "none" ? 352 : 384)}" y="${cy + 54}" font-family="${t.fonts.text}" font-size="15" font-weight="700" fill="${t.ink}">${TICK_WORD[st.tick]}</text>`;

      // route map, right edge
      const rx = L.w - 58, y0 = 250, y1 = 650;
      s += `<path d="M${rx} ${y0}V${y1}" stroke="${t.line}" stroke-width="3" stroke-linecap="round"/>`;
      const stops = ["Your phone", "Server", "Your friend's phone"];
      stops.forEach((name, i) => {
        const y = y0 + ((y1 - y0) * i) / 2;
        s += `<circle cx="${rx}" cy="${y}" r="7" fill="${t.glass}" stroke="${t.inkSoft}" stroke-width="2"/>`;
        s += `<text x="${rx - 18}" y="${y + 5}" text-anchor="end" font-family="${t.fonts.text}" font-size="13" fill="${t.inkSoft}">${name}</text>`;
      });
      const my = y0 + (y1 - y0) * route(st.route);
      s += marker(t, st, rx, my, 1);
      if (st.receipt != null) s += receiptMarker(t, st.receipt, rx, y0 + (y1 - y0) * st.receipt, 1);

      // caption, lower left
      const head = wrap(st.head, t.headChars || 26);
      const body = wrap(st.body, 44);
      const by = L.h - 120 - (head.length - 1) * 46 - body.length * 27 - (st.composer ? 130 : 0);
      s += textBlock(head, 64, by, 46, `font-family="${t.fonts.display}" font-size="40" font-weight="${t.displayWeight}" fill="${t.ink}" letter-spacing="${t.displayTracking}"`);
      const by2 = by + (head.length - 1) * 46 + 38;
      s += textBlock(body, 64, by2, 27, `font-family="${t.fonts.text}" font-size="18" fill="${t.inkSoft}"`);
      let yb = by2 + (body.length - 1) * 27 + 26;
      if (st.composer) {
        s += composer(t, 64, yb, 440, false);
        yb += 130;
      }
      if (!st.composer) s += btn(64, yb, 132, 44, "Go deeper", 15);
    } else {
      // route strip
      const x0 = 34, x1 = L.w - 34, y = 30;
      s += `<path d="M${x0} ${y}H${x1}" stroke="${t.line}" stroke-width="3" stroke-linecap="round"/>`;
      ["You", "Server", "Friend"].forEach((name, i) => {
        const x = x0 + ((x1 - x0) * i) / 2;
        s += `<circle cx="${x}" cy="${y}" r="5.5" fill="${t.glass}" stroke="${t.inkSoft}" stroke-width="2"/>`;
        s += `<text x="${x}" y="${y + 24}" text-anchor="middle" font-family="${t.fonts.text}" font-size="11.5" fill="${t.inkSoft}">${name}</text>`;
      });
      s += marker(t, st, x0 + (x1 - x0) * st.route, y, 0.8, true);
      if (st.receipt != null) s += receiptMarker(t, st.receipt, x0 + (x1 - x0) * st.receipt, y, 0.8);

      // status card
      const cy = 70, cw = L.w - 32;
      s += card(16, cy, cw, 58, 16);
      s += `<text x="30" y="${cy + 22}" font-family="${t.fonts.text}" font-size="11.5" fill="${t.inkSoft}">Who can read it?</text>`;
      const chipW = who.label.length * 7.6 + 40;
      s += `<rect x="26" y="${cy + 28}" width="${chipW}" height="24" rx="12" fill="${t[who.fill]}"/>`;
      s += whoIcon(st.who, 33, cy + 32, t[who.ink]);
      s += `<text x="54" y="${cy + 45}" font-family="${t.fonts.text}" font-size="13" font-weight="700" fill="${t[who.ink]}">${who.label}</text>`;
      if (st.tick !== "none") s += tickGlyph(t, st.tick, L.w - 128, cy + 20, 20);
      s += `<text x="${L.w - 32}" y="${cy + 36}" text-anchor="end" font-family="${t.fonts.text}" font-size="13" font-weight="700" fill="${t.ink}">${TICK_WORD[st.tick]}</text>`;

      // bottom sheet caption
      const head = wrap(st.head, t.headCharsMobile || 22);
      const body = wrap(st.body, 36);
      const sheetH = 64 + head.length * 32 + body.length * 23 + (st.composer ? 150 : 62);
      const sy = L.h - sheetH;
      s += `<path d="M0 ${sy + 26}a26 26 0 0 1 26 -26H${L.w - 26}a26 26 0 0 1 26 26V${L.h}H0z" fill="${t.glass}" fill-opacity="0.94" stroke="${t.line}"/>`;
      s += `<rect x="${L.w / 2 - 20}" y="${sy + 10}" width="40" height="4" rx="2" fill="${t.line}"/>`;
      s += textBlock(head, 22, sy + 52, 32, `font-family="${t.fonts.display}" font-size="27" font-weight="${t.displayWeight}" fill="${t.ink}" letter-spacing="${t.displayTracking}"`);
      const b2 = sy + 52 + (head.length - 1) * 32 + 32;
      s += textBlock(body, 22, b2, 23, `font-family="${t.fonts.text}" font-size="16" fill="${t.inkSoft}"`);
      const yb = b2 + (body.length - 1) * 23 + 22;
      if (st.composer) s += composer(t, 22, yb, L.w - 44, true);
      else s += btn(22, yb, 124, 44, "Go deeper", 15) + `<text x="${L.w - 22}" y="${yb + 27}" text-anchor="end" font-family="${t.fonts.text}" font-size="14" fill="${t.inkSoft}">Skip</text>`;
    }
    return s;
  };

  function marker(t, st, x, y, k, horizontal) {
    // The message on the route map: a slip (rectangle, amber) while readable, a capsule (pill, violet) while locked.
    if (st.carrier === "slip") {
      return `<g transform="translate(${x},${y}) scale(${k})"><rect x="-13" y="-9" width="26" height="18" rx="3" fill="${t.amber}" stroke="${t.amberInk}" stroke-width="1.5"/><path d="M-7 -2h14M-7 3h9" stroke="${t.amberInk}" stroke-width="1.6" stroke-linecap="round"/></g>`;
    }
    const rot = horizontal ? 0 : 90;
    return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${k})"><rect x="-17" y="-9" width="34" height="18" rx="9" fill="${t.violet}" stroke="${t.violetInk}" stroke-width="1.5"/><path d="M0 -9v18" stroke="${t.violetInk}" stroke-width="2"/></g>`;
  }
  function receiptMarker(t, p, x, y, k) {
    // Receipts: blue rings travelling back.
    return `<g transform="translate(${x},${y}) scale(${k})"><circle r="11" fill="none" stroke="${t.blue}" stroke-width="3"/><circle r="4" fill="${t.blue}"/></g>`;
  }

  function composer(t, x, y, w, mobile) {
    let s = "";
    const h = 52;
    s += `<rect x="${x}" y="${y}" width="${w - 112}" height="${h}" rx="14" fill="${t.screen}" stroke="${t.amberDeep}" stroke-width="2"/>`;
    s += `<text x="${x + 16}" y="${y + 32}" font-family="${t.fonts.text}" font-size="17" fill="${t.ink}">${MESSAGE}</text>`;
    s += `<text x="${x + w - 128}" y="${y + 32}" text-anchor="end" font-family="${t.fonts.text}" font-size="13" fill="${t.inkSoft}">18/80</text>`;
    s += `<rect x="${x + w - 100}" y="${y}" width="100" height="${h}" rx="14" fill="${t.ink}"/>`;
    s += `<text x="${x + w - 50}" y="${y + 32}" text-anchor="middle" font-family="${t.fonts.text}" font-size="17" font-weight="700" fill="${t.screen}">Send</text>`;
    s += `<g transform="translate(${x},${y + h + 16})">${whoIcon("nobody", 0, 0, t.inkSoft)}</g>`;
    s += `<text x="${x + 24}" y="${y + h + 29}" font-family="${t.fonts.text}" font-size="${mobile ? 13 : 14}" fill="${t.inkSoft}">Your message stays in this browser tab.</text>`;
    s += `<text x="${x + 24}" y="${y + h + 49}" font-family="${t.fonts.text}" font-size="${mobile ? 13 : 14}" fill="${t.inkSoft}">It is never sent, saved or logged.</text>`;
    return s;
  }

  /* ---------- background ---------- */
  Ctx.prototype.backdrop = function (L, sky) {
    const id = this.uid("sky");
    this.defs.push(
      `<linearGradient id="${id}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>`,
    );
    let s = `<rect width="${L.w}" height="${L.h}" fill="url(#${id})"/>`;
    // window light falling across the table: the daylight cue
    const wl = this.uid("wl");
    this.defs.push(
      `<linearGradient id="${wl}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>`,
    );
    const W = L.w, H = L.h;
    s += `<polygon points="${W * 0.08},0 ${W * 0.55},0 ${W * 0.95},${H} ${W * 0.35},${H}" fill="url(#${wl})"/>`;
    if (this.t.style === "paper") {
      for (let i = 1; i < 6; i++) s += `<path d="M0 ${(H * i) / 6}H${W}" stroke="${darken(sky[1], 0.04)}" stroke-width="1" opacity="0.5"/>`;
    }
    return s;
  };

  /* ---------- scenes ---------- */
  const SCENES = {
    0: {
      title: "0. Type",
      head: "Send a message. Then follow it.",
      body: "Type anything, press Send, and ride along from your phone to a friend's and back.",
      st: { who: "you", tick: "none", route: 0, carrier: "slip", composer: true },
      light: 0,
      draw(c, L) {
        const t = c.t;
        let s = "";
        const m = L.mobile;
        // a small clay cup on the table for scale (tabletop, not void)
        const cup = m ? [320, 190, 34] : [1140, 250, 62];
        s += c.shadow(`<circle cx="${cup[0]}" cy="${cup[1]}" r="${cup[2]}"/>`, 0.7, 0.3);
        s += `<circle cx="${cup[0]}" cy="${cup[1]}" r="${cup[2]}" fill="${c.fill(t.clay)}" ${c.edge(t.clay)}/><circle cx="${cup[0]}" cy="${cup[1]}" r="${cup[2] * 0.74}" fill="${darken(t.clay, 0.12)}"/>`;
        const p = m ? { cx: 195, cy: 330, w: 196, h: 404, rot: -7 } : { cx: 820, cy: 470, w: 270, h: 556, rot: -9 };
        s += c.phone({
          ...p,
          caseCol: t.set1,
          screen: (sw, sh) => c.chat(sw, sh, { typing: MESSAGE }),
        });
        // the draft, printed on the slip as you type: the main character is on screen from the first frame
        s += c.slip(p.cx + (m ? 8 : 14), p.cy + (m ? 60 : 90), m ? 190 : 300, m ? 50 : 78, p.rot + 3, MESSAGE, { fs: m ? 17 : 27 });
        return s;
      },
    },
    3: {
      title: "3. Lock",
      head: "Locked before it leaves your phone.",
      body: "A brand-new key seals your words. Below is your message, really scrambled.",
      st: { who: "nobody", tick: "clock", route: 0.02, carrier: "capsule" },
      light: 0.3,
      draw(c, L) {
        const t = c.t;
        const m = L.mobile;
        let s = "";
        // inside the phone: frosted wall and pale components, open to daylight
        const P = iso(m ? 30 : 700, m ? 640 : 800, m ? 0.55 : 0.9);
        s += c.isoBox(P, 0, -180, 0, 260, 120, 34, t.set2);
        s += c.isoBox(P, 300, -260, 0, 140, 140, 22, t.clay);
        s += c.isoBox(P, 40, -360, 0, 90, 90, 48, t.set2);
        s += c.isoBox(P, 520, -150, 0, 180, 90, 18, t.set2);
        const wall = m ? [12, 150, L.w - 24, 360] : [530, 140, 750, 600];
        s += `<rect x="${wall[0]}" y="${wall[1]}" width="${wall[2]}" height="${wall[3]}" rx="${m ? 36 : 64}" fill="#ffffff" fill-opacity="0.18" stroke="#ffffff" stroke-opacity="0.8" stroke-width="3"/>`;

        const cx = m ? 195 : 880, cy = m ? 330 : 400;
        const len = m ? 270 : 440, dia = m ? 104 : 160;
        const slipW = m ? 220 : 380, slipH = m ? 58 : 92;
        // slip half-scrambled: the left of it is already violet ciphertext, the right still amber
        const inner =
          c.slip(0, 0, slipW, slipH, 0, MESSAGE, { fs: m ? 20 : 32 }) +
          `<rect x="${-slipW / 2}" y="${-slipH / 2}" width="${slipW * 0.46}" height="${slipH}" rx="${slipH * 0.12}" fill="${t.violet}"/>` +
          `<text x="${-slipW / 2 + 10}" y="${(m ? 20 : 30) * 0.36}" font-family="${t.fonts.mono}" font-size="${m ? 15 : 24}" fill="${t.violetInk}">89d6sI+y/</text>`;
        s += c.capsule(cx, cy, len, dia, -4, 0.5, inner);
        // the fresh message key entering the latch
        s += c.key(cx + (m ? -10 : -20), cy - dia * 0.95, 80, m ? 48 : 74);

        // ciphertext ribbon (rendered in canvas in the app; label is HTML)
        const ry = m ? 448 : 600, rx0 = m ? 22 : 560;
        const rw = m ? L.w - 44 : 640;
        s += `<rect x="${rx0}" y="${ry}" width="${rw}" height="${m ? 40 : 48}" rx="10" fill="${t.violet}"/>`;
        s += `<text x="${rx0 + 14}" y="${ry + (m ? 26 : 31)}" font-family="${t.fonts.mono}" font-size="${(m ? 12.5 : 17) * (t.monoScale || 1)}" fill="${t.violetInk}">${esc(m ? SAMPLE.ct.slice(0, 32) + "…" : SAMPLE.ct)}</text>`;
        s += `<text x="${rx0}" y="${ry + (m ? 60 : 74)}" font-family="${t.fonts.text}" font-size="${m ? 11.5 : 13}" fill="${t.inkSoft}">Educational simulation. Not WhatsApp's actual implementation.</text>`;
        return s;
      },
    },
    5: {
      title: "5. Server: one tick",
      head: "The server can't read it.",
      body: "It reads the delivery label, not the words inside. One tick: the server has your message.",
      st: { who: "nobody", tick: "sent", route: 0.5, carrier: "capsule" },
      light: 0.5,
      draw(c, L) {
        const t = c.t;
        const m = L.mobile;
        const k = m ? 0.42 : 0.78;
        const P = iso(m ? 175 : 700, m ? 190 : 150, k);
        let s = "";
        // floor slab and translucent back walls (no roof: daylight gets in)
        s += c.isoBox(P, -40, -40, -30, 1060, 760, 30, t.set2);
        const wallPts = (a) => a.map((q) => P(...q).join(",")).join(" ");
        s += `<polygon points="${wallPts([[-40, -40, 0], [1020, -40, 0], [1020, -40, 260], [-40, -40, 260]])}" fill="#ffffff" fill-opacity="0.3" stroke="#ffffff" stroke-opacity="0.85" stroke-width="2"/>`;
        s += `<polygon points="${wallPts([[-40, -40, 0], [-40, 720, 0], [-40, 720, 260], [-40, -40, 260]])}" fill="#ffffff" fill-opacity="0.22" stroke="#ffffff" stroke-opacity="0.85" stroke-width="2"/>`;
        // racks (illustrative)
        const boxes = [];
        for (let i = 0; i < 9; i++) boxes.push([40 + i * 104, 30, 0, 70, 90, 170, t.set1]);
        for (let i = 0; i < 9; i++) boxes.push([40 + i * 104, 170, 0, 70, 90, 140, t.set1]);
        // conveyor
        boxes.push([-40, 400, 0, 1060, 90, 26, t.clay]);
        // scanner arch
        boxes.push([470, 360, 0, 40, 30, 230, t.set1]);
        boxes.push([470, 500, 0, 40, 30, 230, t.set1]);
        boxes.push([470, 360, 230, 40, 170, 34, t.set1]);
        boxes.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
        for (const b of boxes) s += c.isoBox(P, ...b);
        // capsule on the belt, under the arch, with its delivery label
        const [cx, cy] = P(520, 445, 26 + 60);
        const len = m ? 120 : 230, dia = m ? 48 : 88;
        s += c.capsule(cx, cy, len, dia, 28, 0, "");
        const tagX = cx + (m ? 30 : 60), tagY = cy + (m ? 30 : 56);
        s += `<path d="M${cx + len * 0.25} ${cy + 10}L${tagX} ${tagY}" stroke="${t.inkSoft}" stroke-width="1.5"/>`;
        s += `<g transform="translate(${tagX},${tagY}) rotate(-6)"><rect width="${m ? 120 : 200}" height="${m ? 36 : 56}" rx="8" fill="${t.set1}" stroke="${t.line}"/>`;
        s += `<text x="${m ? 10 : 16}" y="${m ? 15 : 23}" font-family="${t.fonts.text}" font-size="${m ? 10 : 13}" fill="${t.inkSoft}">Delivery label</text>`;
        s += `<text x="${m ? 10 : 16}" y="${m ? 29 : 44}" font-family="${t.fonts.text}" font-size="${m ? 12 : 17}" font-weight="700" fill="${t.ink}">To: your friend's phone</text></g>`;
        // scanner readout on the arch: tries to read, gets gibberish
        const [sx, sy] = P(470, 430, 290);
        const pw = m ? 168 : 300, ph = m ? 66 : 100;
        s += `<g transform="translate(${sx - pw / 2},${sy - ph - 10})">`;
        s += c.shadow(`<rect width="${pw}" height="${ph}" rx="12"/>`, 0.5, 0.25);
        s += `<rect width="${pw}" height="${ph}" rx="12" fill="${t.screen}" stroke="${t.line}"/>`;
        s += `<text x="${m ? 10 : 16}" y="${m ? 18 : 27}" font-family="${t.fonts.text}" font-size="${m ? 11 : 15}" fill="${t.inkSoft}">Server tries to read it:</text>`;
        s += `<rect x="${m ? 10 : 16}" y="${m ? 26 : 40}" width="${pw - (m ? 20 : 32)}" height="${m ? 30 : 44}" rx="6" fill="${t.violet}"/>`;
        s += `<text x="${m ? 18 : 28}" y="${m ? 46 : 69}" font-family="${t.fonts.mono}" font-size="${(m ? 12 : 18) * (t.monoScale || 1)}" fill="${t.violetInk}">${esc(SAMPLE.ct.slice(0, m ? 16 : 22))}</text>`;
        s += `</g>`;
        // illustration notice
        const nx = m ? 16 : L.w - 64, ny = m ? 148 : L.h - 52;
        s += `<text x="${nx}" y="${ny}" text-anchor="${m ? "start" : "end"}" font-family="${t.fonts.text}" font-size="${m ? 11.5 : 13}" fill="${t.inkSoft}">Illustration. WhatsApp's real server design is not public.</text>`;
        return s;
      },
    },
    8: {
      title: "8. Unlock",
      head: "Only your friend's phone can open it.",
      body: "Its private key never left that phone. It checks the seal, opens the capsule, and your words return.",
      st: { who: "both", tick: "delivered", route: 1, carrier: "slip" },
      light: 0.8,
      draw(c, L) {
        const t = c.t;
        const m = L.mobile;
        let s = "";
        const p = m ? { cx: 195, cy: 380, w: 230, h: 470, rot: 6 } : { cx: 790, cy: 470, w: 300, h: 620, rot: 8 };
        // friend's phone: pale clay case, cutaway (screen glass removed so we see in)
        s += c.phone({ ...p, caseCol: t.clay, cutaway: true });
        const cx = p.cx + (m ? 0 : 10), cy = p.cy - (m ? 10 : 20);
        const len = m ? 190 : 300, dia = m ? 78 : 120;
        s += c.capsule(cx, cy + (m ? 70 : 120), len, dia, 8, 0.85, "");
        // the slip rises out between the halves, readable again
        s += c.slip(cx, cy - (m ? 34 : 50), m ? 250 : 420, m ? 66 : 106, -3, MESSAGE, { fs: m ? 22 : 36 });
        s += c.key(cx + (m ? 98 : 150), cy + (m ? 128 : 210), -30, m ? 52 : 80);
        return s;
      },
    },
  };

  /* ---------- frame ---------- */
  function frame(theme, sceneId, mobile) {
    const sc = SCENES[sceneId];
    const L = mobile ? { w: 390, h: 844, mobile: true } : { w: 1440, h: 900, mobile: false };
    const lt = sc.light;
    const sky = [mix(theme.morning[0], theme.afternoon[0], lt), mix(theme.morning[1], theme.afternoon[1], lt)];
    const light = {
      dx: 18 + 34 * lt,
      dy: 26 + 10 * lt,
      tint: mix(theme.shadowMorning, theme.shadowAfternoon, lt),
    };
    const c = new Ctx(theme, `${theme.key}-${sceneId}-${mobile ? "m" : "d"}`, light);
    const body = c.backdrop(L, sky) + sc.draw(c, L) + c.ui(L, { ...sc.st, head: sc.head, body: sc.body });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.w} ${L.h}" role="img" aria-label="${esc(sc.title)}, ${mobile ? "390 px mobile" : "1440 px desktop"} frame"><defs>${c.defs.join("")}</defs>${body}</svg>`;
  }

  /* ---------- material swatches ---------- */
  function materials(theme) {
    const c = new Ctx(theme, `${theme.key}-mat`, { dx: 20, dy: 26, tint: theme.shadowMorning });
    let s = c.backdrop({ w: 900, h: 260 }, theme.morning);
    const P = iso(120, 150, 0.62);
    s += c.isoBox(P, 0, 0, 0, 120, 120, 90, theme.set1);
    s += c.isoBox(P, 170, -60, 0, 100, 100, 50, theme.set2);
    s += c.isoBox(P, 60, 150, 0, 90, 90, 40, theme.clay);
    s += c.slip(470, 110, 230, 60, -6, MESSAGE, { fs: 21 });
    s += c.capsule(530, 196, 200, 74, 4, 0, "");
    s += c.key(760, 150, -24, 74);
    s += `<circle cx="830" cy="70" r="20" fill="none" stroke="${theme.blue}" stroke-width="5"/><circle cx="830" cy="70" r="7" fill="${theme.blue}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 260" role="img" aria-label="Material study"><defs>${c.defs.join("")}</defs>${s}</svg>`;
  }

  function lightRamp(theme) {
    const stops = [0, 0.2, 0.4, 0.6, 0.8, 1];
    const w = 900 / stops.length;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 70" role="img" aria-label="Light from morning at scene 0 to golden afternoon at scene 10">${stops
      .map(
        (t, i) =>
          `<rect x="${i * w}" width="${w}" height="70" fill="${mix(theme.morning[0], theme.afternoon[0], t)}"/><rect x="${i * w}" y="44" width="${w}" height="26" fill="${mix(theme.shadowMorning, theme.shadowAfternoon, t)}" opacity="0.35"/><text x="${i * w + 10}" y="24" font-family="${theme.fonts.text}" font-size="13" fill="${theme.inkSoft}">Scene ${i * 2}</text>`,
      )
      .join("")}</svg>`;
  }

  window.TBT = {
    render(theme) {
      document.querySelectorAll("[data-frame]").forEach((el) => {
        const [id, kind] = el.dataset.frame.split(":");
        el.innerHTML = frame(theme, Number(id), kind === "m");
      });
      const mat = document.querySelector("[data-materials]");
      if (mat) mat.innerHTML = materials(theme);
      const ramp = document.querySelector("[data-ramp]");
      if (ramp) ramp.innerHTML = lightRamp(theme);
      document.querySelectorAll("[data-tick]").forEach((el) => {
        const s = el.dataset.tick;
        el.innerHTML = `<svg viewBox="0 0 22 22" width="44" height="44" aria-label="${TICK_WORD[s]}">${tickGlyph(theme, s, 1, 2, 20)}</svg>`;
      });
      document.querySelectorAll("[data-sample]").forEach((el) => (el.textContent = SAMPLE[el.dataset.sample]));
    },
  };
})();
