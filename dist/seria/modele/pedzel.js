"use strict";
// Painter shared by all models. Everything lands on the scene's own pixel grid.
const pixelArt = (() => {
  const INK = "#12131f";
  const RAMPS = {
    // From the lit top edge down to the deepest shade.
    olive: ["#d8cd92", "#a8a46b", "#7e8156", "#5b6348", "#40493b", "#2b3231"],
    brown: ["#cf9f6d", "#99714f", "#735440", "#554037", "#3d3131", "#2a252b"],
    black: ["#8f8b88", "#5c5b5f", "#43444c", "#33353f", "#272935", "#1d1e2a"],
    sand: ["#ffe3ad", "#dcb47c", "#b88f61", "#906e51", "#6a5145", "#483b3b"],
    khaki: ["#e2cf9b", "#b8a272", "#94815b", "#71644b", "#504a3e", "#353533"],
    steel: ["#d6cdbf", "#99949a", "#6d6b78", "#4e4e5e", "#373847", "#252633"],
    rubber: ["#7d7078", "#544c59", "#3d3946", "#2d2a37", "#22212e", "#191a26"],
    dark: ["#5c5663", "#3d3a49", "#2c2b39", "#22222f", "#1a1b27", "#141520"],
    rust: ["#e08a55", "#a85a3c", "#7c4334", "#5a342f", "#40292b", "#2c2027"],
  };
  const SHAPES = {
    0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"], 2: ["111", "001", "111", "100", "111"],
    3: ["111", "001", "111", "001", "111"], 4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "111", "001", "111"],
    6: ["111", "100", "111", "101", "111"], 7: ["111", "001", "010", "010", "010"], 8: ["111", "101", "111", "101", "111"],
    9: ["111", "101", "111", "001", "111"], F: ["111", "100", "110", "100", "100"], G: ["111", "100", "101", "101", "111"],
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
  const parsed = new Map();
  const rgb = (color) => {
    if (!parsed.has(color)) parsed.set(color, [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16)));
    return parsed.get(color);
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const mix = (a, b, f) => a + (b - a) * f;
  function hash(x, y, seed = 0) {
    let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed + 11, 2147483647);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function blotch(x, y, seed) {
    const cx = Math.floor(x),
      cy = Math.floor(y),
      s = (n) => n * n * (3 - 2 * n),
      fx = s(x - cx),
      fy = s(y - cy);
    return mix(
      mix(hash(cx, cy, seed), hash(cx + 1, cy, seed), fx),
      mix(hash(cx, cy + 1, seed), hash(cx + 1, cy + 1, seed), fx),
      fy,
    );
  }
  // Camouflage picks a colour by position on the vehicle, so the pattern runs across all panels.
  const paint = {
    nato: (x, y) => {
      const n = blotch(x / 27 + 3, y / 17 + 9, 4) * 0.72 + blotch(x / 11, y / 8, 7) * 0.28;
      return n > 0.6 ? RAMPS.brown : n < 0.33 ? RAMPS.black : RAMPS.olive;
    },
    faded: (x, y) => {
      const n = blotch(x / 31 + 7, y / 13 + 2, 15) * 0.75 + blotch(x / 9, y / 7, 3) * 0.25;
      return n > 0.62 ? RAMPS.khaki : RAMPS.olive;
    },
    splinter: (x, y) => {
      const n = blotch((x + y * 0.7) / 25 + 1, (y - x * 0.25) / 15 + 5, 31);
      return n > 0.63 ? RAMPS.sand : n < 0.3 ? RAMPS.brown : RAMPS.olive;
    },
    desert: (x, y) => {
      const n = blotch(x / 29 + 4, y / 15 + 1, 23) * 0.8 + blotch(x / 10, y / 8, 9) * 0.2;
      return n > 0.64 ? RAMPS.khaki : RAMPS.sand;
    },
  };
  for (const [name, ramp] of Object.entries(RAMPS)) paint[name] = () => ramp;

  // A small pixel painter. Coordinates: x to the right, 0 is the ground, up is negative.
  function sheet(x0, y0, x1, y1) {
    const w = x1 - x0,
      h = y1 - y0,
      data = new Uint8ClampedArray(w * h * 4);
    const at = (x, y) => (x < x0 || y < y0 || x >= x1 || y >= y1 ? -1 : ((y - y0) * w + x - x0) * 4);
    function put(x, y, color, alpha = 1) {
      const i = at(Math.round(x), Math.round(y));
      if (i < 0) return;
      const c = rgb(color);
      if (alpha >= 1 || !data[i + 3]) {
        data.set([...c, 255], i);
        return;
      }
      for (let k = 0; k < 3; k++) data[i + k] = mix(data[i + k], c[k], alpha);
    }
    function tint(x, y, factor) {
      const i = at(Math.round(x), Math.round(y));
      if (i < 0 || !data[i + 3]) return;
      // Lifted tones drift towards the low sun, lowered ones towards the violet shade.
      const goal = factor > 1 ? [255, 214, 160] : [18, 18, 34],
        f = factor > 1 ? factor - 1 : 1 - factor;
      for (let k = 0; k < 3; k++) data[i + k] = mix(data[i + k], goal[k], f);
    }
    function inside(points) {
      const crossings = new Map();
      const row = (y) => {
        if (!crossings.has(y)) {
          const cuts = [];
          points.forEach(([ax, ay], j) => {
            const [bx, by] = points[(j + 1) % points.length];
            if (ay > y !== by > y) cuts.push(ax + ((bx - ax) * (y - ay)) / (by - ay));
          });
          crossings.set(y, cuts.sort((a, b) => a - b));
        }
        return crossings.get(y);
      };
      return (x, y) => {
        const cuts = row(y + 0.5);
        for (let j = 0; j + 1 < cuts.length; j += 2) if (x + 0.5 >= cuts[j] && x + 0.5 < cuts[j + 1]) return true;
        return false;
      };
    }
    // One solid piece: outline, lit upper edge, shaded lower edge and a banded gradient in between.
    function part(shape, material, options = {}) {
      const { ink = true, top = 1, foot = 3.4, right = 0.5, seed = 1, grain = 0.35, rim = true } = options;
      const points = shape.length === 4 && typeof shape[0] === "number"
        ? [[shape[0], shape[1]], [shape[0] + shape[2], shape[1]], [shape[0] + shape[2], shape[1] + shape[3]], [shape[0], shape[1] + shape[3]]]
        : shape;
      const isDisc = typeof shape.r === "number";
      const xs = isDisc ? [shape.x - shape.r, shape.x + shape.r] : points.map((p) => p[0]),
        ys = isDisc ? [shape.y - shape.r, shape.y + shape.r] : points.map((p) => p[1]);
      const xa = Math.floor(Math.min(...xs)) - 1,
        xb = Math.ceil(Math.max(...xs)) + 1,
        ya = Math.floor(Math.min(...ys)) - 1,
        yb = Math.ceil(Math.max(...ys)) + 1;
      const test = isDisc
        ? (x, y) => (x + 0.5 - shape.x) ** 2 + (y + 0.5 - shape.y) ** 2 <= shape.r * shape.r
        : inside(points);
      const W = xb - xa + 1,
        mask = new Uint8Array(W * (yb - ya + 1));
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) mask[(y - ya) * W + x - xa] = test(x, y) ? 1 : 0;
      const has = (x, y) => x >= xa && x <= xb && y >= ya && y <= yb && mask[(y - ya) * W + x - xa];
      const edge = (x, y) => has(x, y) && !(has(x - 1, y) && has(x + 1, y) && has(x, y - 1) && has(x, y + 1));
      const colour = paint[material];
      for (let y = ya; y <= yb; y++)
        for (let x = xa; x <= xb; x++) {
          if (!has(x, y)) continue;
          if (ink && edge(x, y)) {
            put(x, y, INK);
            continue;
          }
          const ramp = colour(x, y);
          let tone = mix(top, foot, (y - ya) / (yb - ya)) - right * ((x - xa) / (xb - xa) - 0.5);
          tone += (hash(x >> 1, y, seed) - 0.5) * grain;
          if (rim) {
            const outer = ink ? edge : (a, b) => !has(a, b);
            if (outer(x, y - 1)) tone = Math.min(tone - 1.4, 0.4);
            else if (outer(x + 1, y)) tone -= 0.9;
            else if (outer(x, y + 1)) tone += 1.1;
            else if (outer(x - 1, y)) tone += 0.7;
          }
          const band = Math.floor(tone),
            rest = tone - band;
          put(x, y, ramp[clamp(band + (rest > 0.36 + 0.28 * BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0), 0, 5)]);
        }
    }
    const rect = (x, y, dx, dy, color, alpha) => {
      for (let j = 0; j < dy; j++) for (let i = 0; i < dx; i++) put(x + i, y + j, color, alpha);
    };
    function line(ax, ay, bx, by, draw) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
      for (let i = 0; i <= n; i++) draw(Math.round(mix(ax, bx, i / n)), Math.round(mix(ay, by, i / n)), i);
    }
    const stroke = (ax, ay, bx, by, color, wide = 1) =>
      line(ax, ay, bx, by, (x, y) => rect(x, y, wide, wide, color));
    // A joint between plates: a dark groove with a lit lip next to it.
    function seam(ax, ay, bx, by, depth = 0.5) {
      const steep = Math.abs(by - ay) > Math.abs(bx - ax);
      line(ax, ay, bx, by, (x, y) => {
        tint(x, y, 1 - depth);
        tint(x + (steep ? 1 : 0), y + (steep ? 0 : 1), 1.16);
      });
    }
    function panel(x, y, dx, dy, depth = 0.45) {
      seam(x, y, x + dx, y, depth);
      seam(x, y, x, y + dy, depth);
      seam(x + dx, y, x + dx, y + dy, depth);
      seam(x, y + dy, x + dx, y + dy, depth);
    }
    function bolt(x, y) {
      tint(x, y, 1.42);
      tint(x, y + 1, 0.5);
    }
    const bolts = (x, y, count, dx, dy = 0) => {
      for (let i = 0; i < count; i++) bolt(x + i * dx, y + i * dy);
    };
    function louvre(x, y, dx, dy, step = 3) {
      rect(x, y, dx, dy, "#181925");
      for (let j = 1; j < dy; j += step) {
        rect(x + 1, y + j, dx - 2, 1, "#7d7a62");
        if (step > 2) rect(x + 1, y + j + 1, dx - 2, 1, "#3e4239");
      }
    }
    function glass(points, glint = 0.62) {
      part(points, "dark", { rim: false, grain: 0 });
      const test = inside(points),
        xs = points.map((p) => p[0]),
        ys = points.map((p) => p[1]);
      const [xa, xb, ya, yb] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      for (let y = Math.floor(ya); y < yb; y++)
        for (let x = Math.floor(xa); x < xb; x++) {
          if (!test(x, y) || !test(x - 1, y) || !test(x + 1, y) || !test(x, y - 1) || !test(x, y + 1)) continue;
          const f = (y - ya) / (yb - ya),
            across = (x - xa + (y - ya) * 0.7) / (xb - xa);
          put(x, y, f < 0.3 ? "#7fa3ab" : f < 0.62 ? "#4c6d7e" : "#33485e");
          if (Math.abs(across - glint) < 0.09) put(x, y, "#c9dccb");
          else if (Math.abs(across - glint - 0.17) < 0.035) put(x, y, "#8fb0b0");
          // The low sun sits in the corner that faces it.
          if (x > xb - 4 && f > 0.35) put(x, y, "#e7a071", 0.55);
        }
    }
    // Dust climbs up from the wheels, thickest at the bottom.
    function dust(from, to, strength = 0.75, color = "#8f6f62") {
      for (let y = Math.max(from, y0); y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const i = at(x, y);
          if (i < 0 || !data[i + 3] || data[i] + data[i + 1] < 62) continue;
          const f = clamp((y - from) / (to - from), 0, 1) * strength;
          if (f * (0.55 + blotch(x / 7, y / 5, 77) * 0.9) > BAYER[(y & 3) * 4 + (x & 3)]) put(x, y, color, 0.62);
        }
    }
    function wear(count, seed, [xa, ya, xb, yb]) {
      for (let i = 0; i < count; i++) {
        const x = Math.round(mix(xa, xb, hash(i, 1, seed))),
          y = Math.round(mix(ya, yb, hash(i, 2, seed)));
        const long = 1 + Math.floor(hash(i, 3, seed) * 3);
        for (let k = 0; k < long; k++) hash(i, 4, seed) > 0.45 ? tint(x + k, y, 1.22) : tint(x, y + k, 0.74);
      }
    }
    function number(text, x, y, color = "#efe3c4", size = 1, alpha = 0.85) {
      [...text].forEach((digit, i) =>
        SHAPES[digit].forEach((bits, j) =>
          [...bits].forEach((bit, k) => {
            if (bit === "1") rect(x + (i * 4 + k) * size, y + j * size, size, size, color, alpha);
          }),
        ),
      );
    }
    function art(rows, colors, x, y) {
      rows.forEach((row, j) => [...row].forEach((c, i) => colors[c] && put(x + i, y + j, colors[c])));
    }
    function bake() {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").putImageData(new ImageData(data, w, h), 0, 0);
      return { canvas, x: x0, y: y0 };
    }
    return { put, tint, part, rect, line, stroke, seam, panel, bolt, bolts, louvre, glass, dust, wear, number, art, bake };
  }

  const blit = (ctx, image, x, y) => ctx.drawImage(image.canvas, Math.round(x + image.x), Math.round(y + image.y));
  const loop = (n, m) => ((n % m) + m) % m;
  return { INK, RAMPS, SHAPES, BAYER, rgb, clamp, mix, hash, blotch, paint, sheet, blit, loop };
})();
