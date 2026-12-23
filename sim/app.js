var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// src/sound.ts
var WORKLET = `
class Engine extends AudioWorkletProcessor {
  constructor() {
    super();
    this.s = { rpm: 0, map: 1, boost: 1, firing: false, starter: false };
    this.rpm = 0; this.map = 1; this.boost = 1;
    this.phase = 0;        // \u0434\u043E\u043B\u044F \u0440\u0430\u0431\u043E\u0447\u0435\u0433\u043E \u0446\u0438\u043A\u043B\u0430 (\u0434\u0432\u0430 \u043E\u0431\u043E\u0440\u043E\u0442\u0430), 0\u20261
    this.next = 0;         // \u043D\u043E\u043C\u0435\u0440 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0439 \u0432\u0441\u043F\u044B\u0448\u043A\u0438 \u0432 \u0446\u0438\u043A\u043B\u0435, 0\u20264
    this.env = 0; this.amp = 0;
    this.lp = 0; this.lp2 = 0; this.hi = 0; this.body = 0; this.att = 1; this.bp1 = 0; this.bp2 = 0; this.out = 0;
    this.turbo = 0; this.starterPh = 0;
    this.seed = 1;
    this.port.onmessage = (e) => (this.s = e.data);
  }
  noise() {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x3fffffff - 1;
  }
  process(_, outputs) {
    const out = outputs[0][0], fs = sampleRate, s = this.s;
    // \u0421\u0438\u043B\u0430 \u0432\u0441\u043F\u044B\u0448\u0435\u043A \u043F\u043E \u0446\u0438\u043B\u0438\u043D\u0434\u0440\u0430\u043C \u0432 \u043F\u043E\u0440\u044F\u0434\u043A\u0435 1-2-4-5-3: \u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0440\u0430\u0437\u0431\u0440\u043E\u0441 \u0434\u0430\u0451\u0442 \u043F\u0435\u0440\u0435\u043B\u0438\u0432.
    const cyl = [1.0, 0.9, 1.06, 0.95, 1.03];
    for (let i = 0; i < out.length; i++) {
      this.rpm += (s.rpm - this.rpm) * 0.0008;
      this.map += (s.map - this.map) * 0.0005;
      this.boost += (s.boost - this.boost) * 0.0002;
      const rpm = this.rpm;

      this.phase += rpm / 120 / fs;
      if (this.phase >= (this.next + 1) / 5 || this.phase >= 1) {
        if (s.firing && rpm > 60) {
          this.env = 1; this.att = 0;
          this.amp = cyl[this.next] * (0.25 + 0.75 * Math.min(this.map, 1.6)) * (0.97 + 0.06 * Math.random());
        }
        this.next++;
        if (this.phase >= 1) { this.phase -= 1; this.next = 0; }
      }
      // \u0418\u043C\u043F\u0443\u043B\u044C\u0441 \u0432\u044B\u0445\u043B\u043E\u043F\u0430: \u043C\u044F\u0433\u043A\u0438\u0439 \u0444\u0440\u043E\u043D\u0442 \u043E\u043A\u043E\u043B\u043E 3 \u043C\u0441, \u0437\u0430\u0442\u0435\u043C \u0434\u043E\u043B\u0433\u0438\u0439 \u0441\u043F\u0430\u0434 \u043F\u043E\u0447\u0442\u0438 \u0434\u043E
      // \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0433\u043E \u0442\u0430\u043A\u0442\u0430. \u0428\u0443\u043C\u0430 \u043C\u0430\u043B\u043E, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0443\u0434\u0430\u0440 \u0437\u0432\u0443\u0447\u0438\u0442 \u0433\u043B\u0443\u0445\u043E, \u0430 \u043D\u0435 \u0449\u0435\u043B\u0447\u043A\u043E\u043C.
      this.att = Math.min(this.att + 1 / (0.003 * fs), 1);
      const decay = Math.exp(-1 / (fs * Math.max(0.008, 2.6 / Math.max(rpm, 300))));
      this.env *= decay;
      let x = this.env * this.amp * (0.5 - 0.5 * Math.cos(Math.PI * this.att)) * (0.88 + 0.12 * this.noise());

      // \u0422\u0435\u043B\u043E \u0437\u0432\u0443\u043A\u0430: \u043E\u0441\u043D\u043E\u0432\u043D\u043E\u0439 \u0442\u043E\u043D \u0432\u0441\u043F\u044B\u0448\u0435\u043A \u0438 \u043F\u043E\u043B\u0443\u043F\u043E\u0440\u044F\u0434\u043E\u043A (\u0440\u0430\u0437 \u0437\u0430 \u0446\u0438\u043A\u043B), \u0433\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C
      // \u043F\u043B\u0430\u0432\u043D\u043E \u0441\u043B\u0435\u0434\u0443\u0435\u0442 \u0437\u0430 \u0441\u0438\u043B\u043E\u0439 \u0432\u0441\u043F\u044B\u0448\u0435\u043A.
      this.body += ((s.firing && rpm > 60 ? this.amp : 0) - this.body) * 0.0004;
      const tone = 0.22 * Math.sin(2 * Math.PI * 5 * this.phase) + 0.12 * Math.sin(2 * Math.PI * this.phase + 0.6)
        + 0.03 * Math.sin(2 * Math.PI * 10 * this.phase);

      // \u0421\u0442\u0430\u0440\u0442\u0435\u0440: \u0440\u043E\u0432\u043D\u044B\u0439 \u0432\u043E\u0439 \u0448\u0435\u0441\u0442\u0435\u0440\u0451\u043D \u0438 \u0442\u043E\u043B\u0447\u043A\u0438 \u043A\u043E\u043C\u043F\u0440\u0435\u0441\u0441\u0438\u0438 \u043D\u0430 \u043A\u0430\u0436\u0434\u043E\u043C \u0442\u0430\u043A\u0442\u0435.
      if (s.starter) {
        this.starterPh += (180 + rpm * 0.6) / fs;
        const comp = 0.6 + 0.4 * Math.sin(this.phase * 10 * Math.PI);
        x += 0.12 * comp * (Math.sin(2 * Math.PI * this.starterPh) > 0 ? 1 : -1) + 0.05 * this.noise();
      }

      // \u0413\u043B\u0443\u0448\u0438\u0442\u0435\u043B\u044C: \u0448\u0438\u0440\u043E\u043A\u0438\u0439 \u0440\u0435\u0437\u043E\u043D\u0430\u043D\u0441 \u043E\u043A\u043E\u043B\u043E 55 \u0413\u0446 \u0438 \u0434\u0432\u0443\u0445\u0437\u0432\u0435\u043D\u043D\u044B\u0439 \u043D\u0438\u0437\u043A\u043E\u0447\u0430\u0441\u0442\u043E\u0442\u043D\u044B\u0439
      // \u0444\u0438\u043B\u044C\u0442\u0440, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0447\u0443\u0442\u044C \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0441 \u043D\u0430\u0433\u0440\u0443\u0437\u043A\u043E\u0439.
      const f = 2 * Math.sin(Math.PI * 55 / fs), q = 1.6;
      this.bp2 += f * this.bp1;                       // \u043D\u0438\u0437\u043A\u0438\u0435 \u0447\u0430\u0441\u0442\u043E\u0442\u044B \u0440\u0435\u0437\u043E\u043D\u0430\u0442\u043E\u0440\u0430
      this.bp1 += f * (x - this.bp2 - this.bp1 / q);  // \u043F\u043E\u043B\u043E\u0441\u0430 \u043E\u043A\u043E\u043B\u043E 55 \u0413\u0446
      const load = Math.min(Math.max(this.map - 0.2, 0), 1.4);
      const cut = 140 + 180 * load;
      const k = 1 - Math.exp(-2 * Math.PI * cut / fs);
      this.lp += k * (x - this.lp);
      this.lp2 += k * (this.lp - this.lp2);
      // \u0417\u0432\u043E\u043D\u043A\u043E\u0441\u0442\u044C: \u0442\u043E, \u0447\u0442\u043E \u0441\u0440\u0435\u0437\u0430\u043B \u043D\u0438\u0437\u043A\u043E\u0447\u0430\u0441\u0442\u043E\u0442\u043D\u044B\u0439 \u0444\u0438\u043B\u044C\u0442\u0440, \u0441\u0433\u043B\u0430\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0434\u043E \u2248 2,5 \u043A\u0413\u0446
      // \u0438 \u043F\u043E\u0434\u043C\u0435\u0448\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0442\u0438\u0445\u043E, \u0447\u0442\u043E\u0431\u044B \u043F\u043E\u0434 \u0431\u0430\u0441\u043E\u043C \u0431\u044B\u043B \u0441\u043B\u044B\u0448\u0435\u043D \u0442\u0440\u0435\u0441\u043A \u0432\u044B\u0445\u043B\u043E\u043F\u0430.
      this.hi += (1 - Math.exp(-2 * Math.PI * 2500 / fs)) * (x - this.lp - this.hi);
      // \u041F\u043E\u0434 \u043D\u0430\u0433\u0440\u0443\u0437\u043A\u043E\u0439 \u0431\u0430\u0441 \u0440\u0430\u0441\u0442\u0451\u0442 \u0431\u044B\u0441\u0442\u0440\u0435\u0435, \u0447\u0435\u043C \u0432\u0435\u0440\u0445.
      let y = 0.7 * this.lp2 + (0.45 + 0.35 * load) * this.bp1 + this.body * tone * (1 + 0.8 * load)
        + this.hi * (0.18 + 0.12 * load) * Math.min(rpm / 2500, 1.2);

      // \u0422\u0443\u0440\u0431\u0438\u043D\u0430: \u0441\u0432\u0438\u0441\u0442 \u0440\u0430\u0441\u0442\u0451\u0442 \u0441 \u043D\u0430\u0434\u0434\u0443\u0432\u043E\u043C \u0438 \u0437\u0430\u0442\u0443\u0445\u0430\u0435\u0442 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u043D\u0438\u043C.
      const spool = Math.max(this.boost - 1.02, 0);
      if (spool > 0) {
        this.turbo += (3500 + spool * 9000) / fs;
        y += 0.03 * Math.min(spool * 3, 1) * Math.sin(2 * Math.PI * this.turbo);
      }
      this.out += (y - this.out) * 0.5;
      out[i] = Math.tanh(this.out * 1.3) * 0.85;
    }
    for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(out);
    return true;
  }
}
registerProcessor("mc-engine", Engine);
`;
var EngineSound = class {
  constructor() {
    __publicField(this, "ctx");
    __publicField(this, "node");
    __publicField(this, "on", false);
  }
  async toggle() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
      await this.ctx.audioWorklet.addModule(url);
      this.node = new AudioWorkletNode(this.ctx, "mc-engine", { outputChannelCount: [2] });
      this.node.connect(this.ctx.destination);
    }
    this.on = !this.on;
    await (this.on ? this.ctx.resume() : this.ctx.suspend());
  }
  update(s) {
    if (this.on) this.node?.port.postMessage(s);
  }
};

// src/charts.ts
var css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function legend(el, items, on, redraw) {
  el.innerHTML = "";
  items.forEach((it, k) => {
    const s = document.createElement("span");
    s.className = "lg" + (on[k] ? "" : " off");
    s.innerHTML = `<i style="background:${it.color}"></i>${it.name}`;
    s.onclick = () => {
      on[k] = !on[k];
      s.classList.toggle("off", !on[k]);
      redraw();
    };
    el.appendChild(s);
  });
}
var Trend = class {
  constructor(canvas, leg, series, len = 600) {
    this.canvas = canvas;
    this.series = series;
    this.len = len;
    __publicField(this, "data", []);
    __publicField(this, "on");
    this.on = series.map(() => true);
    legend(leg, series.map((s) => ({ name: `${s.name}, \u0434\u043E ${s.max} ${s.unit}`, color: s.color })), this.on, () => this.draw());
  }
  clear() {
    this.data.length = 0;
  }
  push(v) {
    this.data.push(v);
    if (this.data.length > this.len) this.data.shift();
  }
  draw() {
    const c = this.canvas, g = c.getContext("2d");
    g.clearRect(0, 0, c.width, c.height);
    this.series.forEach((s, k) => {
      if (!this.on[k]) return;
      g.strokeStyle = s.color;
      g.lineWidth = 2;
      g.beginPath();
      this.data.forEach((h, i) => {
        const x = i / this.len * c.width, y = c.height - 6 - Math.min(Math.max(h[k] / s.max, 0), 1) * (c.height - 12);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      });
      g.stroke();
    });
  }
};
var Scope = class {
  constructor(canvas, tabs, leg, info, tabsDef) {
    this.canvas = canvas;
    this.leg = leg;
    this.info = info;
    this.tabsDef = tabsDef;
    __publicField(this, "tab", 0);
    __publicField(this, "on");
    this.on = tabsDef.map((t) => t.lines.map(() => true));
    tabsDef.forEach((t, i) => {
      const b = document.createElement("button");
      b.textContent = t.title;
      b.onclick = () => this.select(i);
      tabs.appendChild(b);
    });
    this.select(0);
  }
  select(i) {
    this.tab = i;
    const t = this.tabsDef[i];
    this.canvas.parentElement.querySelectorAll(".seg button").forEach((b, j) => b.classList.toggle("on", i === j));
    legend(this.leg, t.lines, this.on[i], () => {
    });
  }
  /** buf — кольцевой буфер уровней, pos — место следующей записи, dt — шаг, с. */
  draw(fast, fastPos, slow, slowPos, rpm) {
    const t = this.tabsDef[this.tab];
    const [buf, pos, dt] = t.slow ? [slow, slowPos, 1e-3] : [fast, fastPos, 1e-5];
    const n = buf.length;
    const win = Math.min(Math.max(Math.round(t.window(rpm) / dt), 20), n - 1);
    let end = pos;
    if (t.trigger !== void 0) {
      const m = 1 << t.trigger;
      for (let k = 1; k < n - win - 2; k++) {
        const a = buf[(pos - k + n) % n], b = buf[(pos - k - 1 + n) % n];
        if (a & m && !(b & m)) {
          end = (pos - k + 1 + n) % n;
          break;
        }
      }
    }
    const c = this.canvas, g = c.getContext("2d"), W = c.width, H = c.height;
    g.clearRect(0, 0, W, H);
    const lines = t.lines.filter((_, k) => this.on[this.tab][k]);
    const rowH = H / Math.max(lines.length, 1);
    g.font = "14px system-ui";
    lines.forEach((ln, r) => {
      const m = 1 << ln.bit, top = r * rowH + 6, bot = (r + 1) * rowH - 10;
      g.strokeStyle = css("--line");
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, bot + 0.5);
      g.lineTo(W, bot + 0.5);
      g.stroke();
      g.fillStyle = ln.color;
      g.fillText(ln.name, 4, top + 12);
      g.strokeStyle = ln.color;
      g.lineWidth = 1.5;
      g.beginPath();
      let on = 0, prevY = -1;
      for (let x = 0; x < W; x++) {
        const a = Math.floor(x / W * win), b = Math.max(Math.floor((x + 1) / W * win), a + 1);
        let hi = false, lo = false;
        for (let k = a; k < b; k++) {
          const v = buf[(end - win + k + n) % n] & m;
          if (v) hi = true;
          else lo = true;
          if (hi && lo) break;
        }
        if (hi && !lo) on++;
        const yh = top + 18, yl = bot;
        if (hi && lo) {
          g.moveTo(x + 0.5, yh);
          g.lineTo(x + 0.5, yl);
          prevY = -1;
          continue;
        }
        const y = hi ? yh : yl;
        if (prevY < 0) g.moveTo(x + 0.5, y);
        else {
          g.lineTo(x + 0.5, prevY);
          g.lineTo(x + 0.5, y);
        }
        prevY = y;
      }
      g.stroke();
      if (t.slow) {
        g.fillStyle = css("--dim");
        g.fillText(`\u0432\u043A\u043B\u044E\u0447\u0451\u043D ${Math.round(on / W * 100)} % \u043E\u043A\u043D\u0430`, W - 130, top + 12);
      }
    });
    const ms = win * dt * 1e3;
    this.info.textContent = `\u041E\u043A\u043D\u043E ${ms >= 1e3 ? (ms / 1e3).toFixed(1).replace(".", ",") + " \u0441" : Math.round(ms) + " \u043C\u0441"}. ${t.note}`;
  }
};
var P_AXIS = 512;
var N_AXIS = 528;
var MAP1 = 0;
var MAP2 = 256;
var RPM_UNIT = 25.3;
function axisPos(axis, v) {
  const up = axis[axis.length - 1] > axis[0];
  for (let i = 0; i < axis.length - 1; i++) {
    const a = axis[i], b = axis[i + 1];
    if (up ? v < b : v > b) {
      if (up ? v <= a : v >= a) return [i, 0];
      return [i, (v - a) / (b - a)];
    }
  }
  return [axis.length - 2, 1];
}
var IgnMap = class {
  constructor(table, info) {
    this.table = table;
    this.info = info;
    __publicField(this, "cells", []);
    __publicField(this, "shown", -1);
  }
  /** Угол в ячейке: 60 − значение (допущение о положении события цилиндра, как в табло). */
  build(rom, base) {
    const p = Array.from(rom.subarray(P_AXIS, P_AXIS + 16)), n = Array.from(rom.subarray(N_AXIS, N_AXIS + 16));
    let vmin = 99, vmax = -99;
    for (let i = 0; i < 256; i++) {
      const a = 60 - rom[base + i];
      vmin = Math.min(vmin, a);
      vmax = Math.max(vmax, a);
    }
    let h = "<tr><th>\u0431\u0430\u0440 \\ \u043E\u0431/\u043C\u0438\u043D</th>" + n.map((v) => `<th>${Math.round(v * RPM_UNIT / 10) * 10}</th>`).join("") + "</tr>";
    for (let r = 0; r < 16; r++) {
      h += `<tr><th>${(p[r] / 128).toFixed(2).replace(".", ",")}</th>`;
      for (let col = 0; col < 16; col++) {
        const a = 60 - rom[base + r * 16 + col];
        const t = vmax > vmin ? (a - vmin) / (vmax - vmin) : 0;
        h += `<td style="background:hsl(${120 - 120 * t} 55% 30%)">${a}</td>`;
      }
      h += "</tr>";
    }
    this.table.innerHTML = h;
    this.cells = Array.from(this.table.querySelectorAll("td"));
  }
  update(rom, ram, applied, synced) {
    const warm = (ram[32848] & 32) !== 0, knockMap = (ram[32890] & 128) !== 0;
    const map = warm && !knockMap ? 1 : 2, base = map === 1 ? MAP1 : MAP2;
    if (map !== this.shown) {
      this.build(rom, base);
      this.shown = map;
    }
    const pAxis = Array.from(rom.subarray(P_AXIS, P_AXIS + 16)), nAxis = Array.from(rom.subarray(N_AXIS, N_AXIS + 16));
    const pr = ram[32793], rpmU = ram[32792];
    const [r, fr] = axisPos(pAxis, pr), [c, fc] = axisPos(nAxis, rpmU);
    const v = (rr, cc) => rom[base + rr * 16 + cc];
    const interp = (v(r, c) * (1 - fc) + v(r, c + 1) * fc) * (1 - fr) + (v(r + 1, c) * (1 - fc) + v(r + 1, c + 1) * fc) * fr;
    const near = [Math.round(r + fr), Math.round(c + fc)];
    this.cells.forEach((td, i) => {
      const rr = i >> 4, cc = i & 15;
      td.className = rr === near[0] && cc === near[1] ? "hit" : (rr === r || rr === r + 1) && (cc === c || cc === c + 1) ? "near" : "";
    });
    const name = map === 1 ? "\u043A\u0430\u0440\u0442\u0430 1 \u2014 \u043F\u0440\u043E\u0433\u0440\u0435\u0442\u044B\u0439 \u043C\u043E\u0442\u043E\u0440" : knockMap ? "\u043A\u0430\u0440\u0442\u0430 2 \u2014 \u0431\u043B\u043E\u043A \u043F\u0435\u0440\u0435\u0448\u0451\u043B \u043D\u0430 \u043D\u0435\u0451 \u0438\u0437-\u0437\u0430 \u0447\u0430\u0441\u0442\u043E\u0439 \u0434\u0435\u0442\u043E\u043D\u0430\u0446\u0438\u0438" : "\u043A\u0430\u0440\u0442\u0430 2 \u2014 \u043C\u043E\u0442\u043E\u0440 \u0435\u0449\u0451 \u043D\u0435 \u043F\u0440\u043E\u0433\u0440\u0435\u0442";
    this.info.innerHTML = `\u0420\u0430\u0431\u043E\u0442\u0430\u0435\u0442 <b>${name}</b>. \u0414\u0430\u0432\u043B\u0435\u043D\u0438\u0435 ${(pr / 128).toFixed(2).replace(".", ",")} \u0431\u0430\u0440, \u043E\u0431\u043E\u0440\u043E\u0442\u044B \u2248 ${Math.round(rpmU * RPM_UNIT)} \u043E\u0431/\u043C\u0438\u043D. \u041F\u043E \u043A\u0430\u0440\u0442\u0435 ${(60 - interp).toFixed(1).replace(".", ",")}\xB0, \u0431\u043B\u043E\u043A \u0432\u044B\u0441\u0442\u0430\u0432\u0438\u043B ${synced ? applied + "\xB0" : "\u2014 (\u043D\u0435\u0442 \u0441\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u0438)"} \u0441 \u043F\u043E\u043F\u0440\u0430\u0432\u043A\u0430\u043C\u0438.`;
  }
  reset() {
    this.shown = -1;
  }
};

// src/main.ts
var CODES = [
  "1111",
  "2111",
  "2112",
  "2113",
  "2113",
  "2222",
  "2222",
  "2221",
  "2142",
  "2144",
  "2141",
  "2143",
  "2123",
  "2121",
  "2121",
  "2322",
  "2322",
  "2312",
  "2312",
  "2342",
  "2214",
  "2224",
  "4444",
  ""
];
var $ = (id) => document.getElementById(id);
var fmt = (v, d = 1) => v.toFixed(d).replace(".", ",");
function gauge(svg, max, step, label, f, red) {
  const w = svg.viewBox.baseVal.width, r = w / 2 - 16, cx = w / 2, cy = r + 16, a0 = -225, a1 = 45;
  let s = "";
  for (let v = 0; v <= max + 1e-9; v += step) {
    const a = (a0 + (a1 - a0) * v / max) * Math.PI / 180;
    const c = Math.cos(a), n = Math.sin(a);
    s += `<line x1="${cx + c * r}" y1="${cy + n * r}" x2="${cx + c * (r - 10)}" y2="${cy + n * (r - 10)}" stroke="${red !== void 0 && v >= red ? "#e5484d" : "#8a919c"}" stroke-width="2"/>`;
    s += `<text x="${cx + c * (r - 24)}" y="${cy + n * (r - 24) + 4}" font-size="11" text-anchor="middle">${f(v)}</text>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#2c313a" stroke-width="2"/>`;
  s += `<text x="${cx}" y="${cy + r * 0.45}" font-size="11" text-anchor="middle" fill="#8a919c">${label}</text>`;
  s += `<text class="read" x="${cx}" y="${cy + r * 0.7}" font-size="15" text-anchor="middle" font-weight="600"></text>`;
  s += `<line class="needle" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r + 14}" stroke="#f0a020" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5" fill="#f0a020"/>`;
  svg.innerHTML = s;
  const needle = svg.querySelector(".needle"), read = svg.querySelector(".read");
  return (v, txt) => {
    needle.setAttribute("transform", `rotate(${a0 + 90 + (a1 - a0) * Math.max(0, Math.min(v, max)) / max} ${cx} ${cy})`);
    read.textContent = txt;
  };
}
function segment(id, initial, onPick) {
  const buttons = $(id).querySelectorAll("button");
  const pick = (i) => {
    buttons.forEach((b, j) => b.classList.toggle("on", i === j));
    onPick(i);
  };
  buttons.forEach((b, i) => b.onclick = () => pick(i));
  pick(initial);
  return pick;
}
async function main() {
  const [wasm, stock] = await Promise.all([
    WebAssembly.instantiateStreaming(fetch("mac14sim.wasm"), {}),
    fetch("../files/MAC-14.BIN").then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b))
  ]);
  let rom = stock, romLabel = "\u0437\u0430\u0432\u043E\u0434\u0441\u043A\u043E\u0439 MAC-14";
  const core = wasm.instance.exports;
  const SEASONS = [-20, 5, 30];
  const trend = new Trend($("chart"), $("chartLegend"), [
    { name: "\u041E\u0431\u043E\u0440\u043E\u0442\u044B", color: "#f0a020", max: 7e3, unit: "\u043E\u0431/\u043C\u0438\u043D" },
    { name: "\u0421\u043A\u0432\u0430\u0436\u043D\u043E\u0441\u0442\u044C N7", color: "#4c9be8", max: 100, unit: "%" },
    { name: "\u041B\u044F\u043C\u0431\u0434\u0430-\u0437\u043E\u043D\u0434", color: "#3cc47c", max: 1e3, unit: "\u043C\u0412" },
    { name: "\u041A\u043B\u0430\u043F\u0430\u043D \u043D\u0430\u0434\u0434\u0443\u0432\u0430 N75", color: "#c678dd", max: 100, unit: "%" },
    { name: "\u0414\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u0432\u043E \u0432\u043F\u0443\u0441\u043A\u0435", color: "#e5484d", max: 2, unit: "\u0431\u0430\u0440" }
  ]);
  const scope = new Scope($("scope"), $("scopeTabs"), $("scopeLegend"), $("scopeInfo"), [
    {
      title: "\u0421\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u044F",
      slow: false,
      trigger: 1,
      window: (r) => r > 100 ? 240 / r : 0.3,
      lines: [{ name: "G28 \u0432\u0435\u043D\u0435\u0446", bit: 0, color: "#f0a020" }, { name: "G4 \u043C\u0435\u0442\u043A\u0430", bit: 1, color: "#e5484d" }, { name: "G40 \u0425\u043E\u043B\u043B", bit: 2, color: "#4c9be8" }],
      note: "\u041E\u043A\u043D\u043E \u2014 \u0434\u0432\u0430 \u043E\u0431\u043E\u0440\u043E\u0442\u0430 \u043A\u043E\u043B\u0435\u043D\u0432\u0430\u043B\u0430. G28 \u043D\u0430\u0440\u0438\u0441\u043E\u0432\u0430\u043D \u043F\u043E \u043F\u043E\u043B\u0443\u0437\u0443\u0431\u044C\u044F\u043C: \u0437\u0443\u0431, \u0432\u043F\u0430\u0434\u0438\u043D\u0430. \u041C\u0435\u0442\u043A\u0430 G4 \u043F\u0440\u0438\u0445\u043E\u0434\u0438\u0442 \u0440\u0430\u0437 \u0437\u0430 \u043E\u0431\u043E\u0440\u043E\u0442, \u0425\u043E\u043B\u043B G40 \u043C\u0435\u043D\u044F\u0435\u0442 \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u0440\u0430\u0437 \u0437\u0430 \u043E\u0431\u043E\u0440\u043E\u0442 \u0440\u0430\u0441\u043F\u0440\u0435\u0434\u0432\u0430\u043B\u0430."
    },
    {
      title: "\u041F\u0443\u0441\u043A\u043E\u0432\u0430\u044F N17",
      slow: true,
      window: () => 10,
      lines: [{ name: "N17 \u043E\u0442\u043A\u0440\u044B\u0442\u0430", bit: 3, color: "#3cc47c" }],
      note: "\u0411\u043B\u043E\u043A \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u043F\u0443\u0441\u043A\u043E\u0432\u0443\u044E \u0444\u043E\u0440\u0441\u0443\u043D\u043A\u0443 \u043D\u0430 \u043F\u0443\u0441\u043A\u0435 \u0438 \u0441\u0440\u0430\u0437\u0443 \u043F\u043E\u0441\u043B\u0435 \u043D\u0435\u0433\u043E, \u043F\u043E\u043A\u0430 \u043C\u043E\u0442\u043E\u0440 \u0445\u043E\u043B\u043E\u0434\u043D\u044B\u0439."
    },
    {
      title: "N80 \u0438 N115",
      slow: true,
      window: () => 10,
      lines: [{ name: "N80 \u043F\u0440\u043E\u0434\u0443\u0432\u043A\u0430 \u0430\u0434\u0441\u043E\u0440\u0431\u0435\u0440\u0430", bit: 4, color: "#c678dd" }, { name: "N115 \u043E\u0442\u0441\u0435\u0447\u043D\u043E\u0439 \u043A\u043B\u0430\u043F\u0430\u043D \u0431\u0430\u043A\u0430", bit: 5, color: "#4c9be8" }],
      note: "N80 \u0431\u043B\u043E\u043A \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u043C\u0435\u0434\u043B\u0435\u043D\u043D\u044B\u043C \u0428\u0418\u041C \u0441 \u043F\u0435\u0440\u0438\u043E\u0434\u043E\u043C \u2248 0,16 \u0441, N115 \u043F\u0440\u043E\u0441\u0442\u043E \u0432\u043A\u043B\u044E\u0447\u0430\u0435\u0442 \u0438 \u0432\u044B\u043A\u043B\u044E\u0447\u0430\u0435\u0442."
    },
    {
      title: "N7 \u0428\u0418\u041C",
      slow: false,
      trigger: 6,
      window: () => 0.06,
      lines: [{ name: "N7 \u043E\u0442\u043A\u0440\u044B\u0442", bit: 6, color: "#4c9be8" }],
      note: "\u041F\u0435\u0440\u0438\u043E\u0434 N7 14,3 \u043C\u0441 (70 \u0413\u0446), \u0434\u043E\u043B\u044F \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u0432\u0432\u0435\u0440\u0445\u0443 \u2014 \u0441\u043A\u0432\u0430\u0436\u043D\u043E\u0441\u0442\u044C."
    },
    {
      title: "N75 \u0428\u0418\u041C",
      slow: false,
      trigger: 7,
      window: () => 0.3,
      lines: [{ name: "N75 \u043F\u043E\u0434 \u0442\u043E\u043A\u043E\u043C", bit: 7, color: "#c678dd" }],
      note: "\u041A\u043B\u0430\u043F\u0430\u043D \u043D\u0430\u0434\u0434\u0443\u0432\u0430 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0434 \u043D\u0430\u0433\u0440\u0443\u0437\u043A\u043E\u0439: \u043D\u0430 \u0445\u043E\u043B\u043E\u0441\u0442\u043E\u043C \u0445\u043E\u0434\u0443 \u043B\u0438\u043D\u0438\u044F \u043B\u0435\u0436\u0438\u0442 \u0432\u043D\u0438\u0437\u0443."
    }
  ]);
  const ign = new IgnMap($("ign"), $("ignInfo"));
  let last = performance.now(), simMs = 0, frac = 0;
  const acc = { from: -1, best: 0 };
  const ui = { key: 0, gear: 0, ambient: 5, diag: false, starterSince: 0 };
  const start = () => {
    new Uint8Array(core.memory.buffer, core.rom_buf(), 16384).set(rom);
    core.init(ui.ambient);
    document.querySelectorAll("select[data-fault]").forEach((s) => core.set_fault(+s.dataset.fault, +s.value));
    core.set_diag(ui.diag ? 1 : 0);
    trend.clear();
    ign.reset();
    simMs = 0;
    acc.from = -1;
  };
  const tach = gauge($("tach"), 7, 1, "\xD71000 \u043E\u0431/\u043C\u0438\u043D", (v) => String(v), 6.5);
  const boost = gauge($("boost"), 2, 0.5, "\u0431\u0430\u0440 \u0430\u0431\u0441.", (v) => fmt(v));
  const keyButtons = $("key").querySelectorAll("button");
  const setKey = (k) => {
    ui.key = k;
    ui.starterSince = performance.now();
    keyButtons.forEach((b, i) => b.classList.toggle("on", i === k));
  };
  keyButtons.forEach((b, i) => b.onclick = () => setKey(i));
  setKey(0);
  segment("gear", 0, (i) => ui.gear = i);
  segment("season", 1, (i) => {
    ui.ambient = SEASONS[i];
    if (simMs) start();
  });
  for (const id of ["pedal", "brake", "mix"]) {
    const el = $(id);
    el.oninput = () => $(id + "V").textContent = el.value + " %";
  }
  document.querySelectorAll("select[data-fault]").forEach((s) => s.onchange = () => core.set_fault(+s.dataset.fault, +s.value));
  $("diag").onclick = () => {
    ui.diag = !ui.diag;
    $("diag").classList.toggle("on", ui.diag);
    $("diag").style.borderColor = ui.diag ? "var(--acc)" : "";
    core.set_diag(ui.diag ? 1 : 0);
  };
  const sound = new EngineSound();
  $("sound").onclick = async () => {
    await sound.toggle();
    $("sound").classList.toggle("on", sound.on);
    $("sound").style.borderColor = sound.on ? "var(--acc)" : "";
  };
  $("reset").onclick = () => {
    setKey(0);
    start();
  };
  const useRom = (img, label, name) => {
    rom = img;
    romLabel = label;
    $("romName").textContent = name;
    $("romStock").hidden = img === stock;
    setKey(0);
    start();
  };
  $("romFile").onchange = async (ev) => {
    const input = ev.target, f = input.files?.[0];
    input.value = "";
    if (!f) return;
    const img = new Uint8Array(await f.arrayBuffer());
    const reset = img[16382] << 8 | img[16383];
    if (img.length !== 16384) return alert(`\u0424\u0430\u0439\u043B ${f.name} \u0432\u0435\u0441\u0438\u0442 ${img.length} \u0431\u0430\u0439\u0442, \u0430 \u043E\u0431\u0440\u0430\u0437 MAC-14 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 \u0440\u043E\u0432\u043D\u043E 16 384 \u0431\u0430\u0439\u0442\u0430.`);
    if (reset < 49152) return alert(`\u0412 \u0444\u0430\u0439\u043B\u0435 ${f.name} \u0430\u0434\u0440\u0435\u0441 \u0441\u0442\u0430\u0440\u0442\u0430 \u0443\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u0437\u0430 \u043F\u0440\u0435\u0434\u0435\u043B\u044B \u041F\u0417\u0423. \u041F\u043E\u0445\u043E\u0436\u0435, \u044D\u0442\u043E \u043D\u0435 \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0430 MAC-14.`);
    let diff = 0;
    for (let i = 0; i < img.length; i++) if (img[i] !== stock[i]) diff++;
    const note = diff ? `\u043E\u0442\u043B\u0438\u0447\u0430\u0435\u0442\u0441\u044F \u043E\u0442 \u0437\u0430\u0432\u043E\u0434\u0441\u043A\u043E\u0439 \u0432 ${diff} \u0431\u0430\u0439\u0442\u0430\u0445` : "\u0441\u043E\u0432\u043F\u0430\u0434\u0430\u0435\u0442 \u0441 \u0437\u0430\u0432\u043E\u0434\u0441\u043A\u043E\u0439";
    useRom(img, f.name, `${f.name} \xB7 ${note}`);
  };
  $("romStock").onclick = () => useRom(stock, "\u0437\u0430\u0432\u043E\u0434\u0441\u043A\u043E\u0439 MAC-14", "\u0417\u0430\u0432\u043E\u0434\u0441\u043A\u0430\u044F MAC-14");
  start();
  $("status").textContent = "\u041F\u0440\u043E\u0448\u0438\u0432\u043A\u0430 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0432 \u044D\u043C\u0443\u043B\u044F\u0442\u043E\u0440\u0435 \u043F\u0440\u043E\u0446\u0435\u0441\u0441\u043E\u0440\u0430";
  const frame = (now) => {
    const speed = +$("speed").value;
    frac += Math.max(0, Math.min(now - last, 50)) * speed;
    last = now;
    const ms = Math.floor(frac);
    frac -= ms;
    core.set_controls(
      ui.key,
      +$("pedal").value / 100,
      +$("brake").value / 100,
      ui.gear,
      ui.ambient,
      +$("mix").value / 100
    );
    const st = new Float64Array(core.memory.buffer, core.step(ms), 32);
    simMs += ms;
    const ram = new Uint8Array(core.memory.buffer, core.ram_ptr(), 65536);
    if (ui.key === 2 && (st[10] && st[0] > 400 || now - ui.starterSince > 1e4)) setKey(1);
    sound.update({ rpm: st[0], map: st[1], boost: st[2], firing: st[10] > 0 && st[17] > 0, starter: ui.key === 2 });
    const [rpm, map, , clt, , lamV, kmh, n7, n75, adv, , check] = st;
    tach(rpm / 1e3, String(Math.round(rpm)));
    boost(map, fmt(map, 2));
    $("check").classList.toggle("on", check > 0);
    $("charge").classList.toggle("on", ui.key > 0 && rpm < 300);
    $("oil").classList.toggle("on", ui.key > 0 && rpm < 300);
    $("t_rpm").textContent = String(Math.round(rpm));
    $("t_n7").textContent = fmt(n7 * 100);
    $("t_ign").textContent = st[17] ? fmt(adv) : "\u2014";
    $("t_n75").textContent = String(Math.round(n75 * 100));
    $("t_map").textContent = fmt(ram[32793] / 128, 2);
    $("t_clt").textContent = String(Math.round(clt));
    $("t_lam").textContent = String(Math.round(lamV * 1e3));
    $("t_kmh").textContent = String(Math.round(kmh));
    if (kmh < 0.5) acc.from = simMs;
    else if (acc.from >= 0 && kmh >= 100) {
      const t = (simMs - acc.from) / 1e3;
      acc.best = acc.best ? Math.min(acc.best, t) : t;
      acc.from = -2;
      $("t_acc").textContent = `${fmt(t)} (\u043B\u0443\u0447\u0448\u0438\u0439 ${fmt(acc.best)})`;
    } else if (acc.from >= 0) $("t_acc").textContent = fmt((simMs - acc.from) / 1e3) + " \u2026";
    $("t_ubat").textContent = fmt(st[18]);
    const codes = [];
    [st[13], st[14], st[15]].forEach((byte, i) => {
      for (let b = 0; b < 8; b++) if (byte & 128 >> b) {
        const c = CODES[i * 8 + b];
        if (c && !codes.includes(c)) codes.push(c);
      }
    });
    $("codes").textContent = codes.join(" \xB7 ") || "\u2014";
    if (ms > 0) trend.push([rpm, n7 * 100, lamV * 1e3, n75 * 100, map]);
    trend.draw();
    const mem = core.memory.buffer;
    scope.draw(
      new Uint8Array(mem, core.scope_ptr(), core.scope_len()),
      core.scope_pos(),
      new Uint8Array(mem, core.slow_ptr(), core.slow_len()),
      core.slow_pos(),
      rpm
    );
    ign.update(rom, ram, fmt(adv), st[17] > 0);
    $("status").textContent = `\u042D\u043C\u0443\u043B\u044F\u0442\u043E\u0440 \u043D\u0430 ${romLabel} \xB7 ${fmt(simMs / 1e3, 0)} \u0441`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
main().catch((e) => {
  $("status").textContent = "\u041E\u0448\u0438\u0431\u043A\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438: " + e;
  console.error(e);
});
