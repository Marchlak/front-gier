"use strict";
// Small parts that turn around a joint: arms, legs, weapons, launchers.
const partArt = (() => {
  const { INK, BAYER, rgb, clamp, mix, blit } = pixelArt;
  const LIGHT = [0.52, -0.854];

  // ---- Sprites sampled in their own coordinates, at any angle ----
  // sample(u, v) gives null, a colour, or { ramp, tone, nu, nv, id }.
  function sprite(sample, [ua, va, ub, vb], angle) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const corners = [[ua, va], [ub, va], [ub, vb], [ua, vb]].map(([u, v]) => [u * c - v * s, u * s + v * c]);
    const x0 = Math.floor(Math.min(...corners.map((p) => p[0]))) - 2,
      y0 = Math.floor(Math.min(...corners.map((p) => p[1]))) - 2,
      W = Math.ceil(Math.max(...corners.map((p) => p[0]))) - x0 + 3,
      H = Math.ceil(Math.max(...corners.map((p) => p[1]))) - y0 + 3;
    const hits = new Array(W * H).fill(null);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const px = x + x0 + 0.5,
          py = y + y0 + 0.5;
        const u = px * c + py * s,
          v = -px * s + py * c;
        if (u >= ua - 0.5 && u <= ub + 0.5 && v >= va - 0.5 && v <= vb + 0.5) hits[y * W + x] = sample(u, v);
      }
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext("2d"),
      image = g.createImageData(W, H);
    const put = (i, color) => image.data.set([...rgb(color), 255], i * 4);
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x,
          hit = hits[i];
        if (!hit) {
          if (hits[i - 1] || hits[i + 1] || hits[i - W] || hits[i + W]) put(i, INK);
          continue;
        }
        if (typeof hit === "string") {
          put(i, hit);
          continue;
        }
        const up = hits[i - W],
          down = hits[i + W];
        let tone = hit.tone;
        if (hit.nu !== undefined) tone -= 1.75 * ((hit.nu * c - hit.nv * s) * LIGHT[0] + (hit.nu * s + hit.nv * c) * LIGHT[1]);
        if (!up || up.id !== hit.id) tone -= 0.9;
        else if (!hits[i + 1]) tone -= 0.5;
        if (!down) tone += 0.8;
        else if (down.id !== hit.id && typeof down !== "string") tone += 1.1;
        const band = Math.floor(tone);
        put(i, hit.ramp[clamp(band + (tone - band > 0.36 + 0.28 * BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0), 0, 5)]);
      }
    g.putImageData(image, 0, 0);
    return { canvas, x: x0, y: y0 };
  }
  // Every piece is painted once per angle and then reused.
  const STEP = Math.PI / 48;
  function piece(sample, bounds) {
    const kept = new Map();
    return (ctx, x, y, angle = 0) => {
      const k = Math.round(angle / STEP);
      if (!kept.has(k)) kept.set(k, sprite(sample, bounds, k * STEP));
      blit(ctx, kept.get(k), Math.round(x), Math.round(y));
    };
  }
  const inside = (pts, u, v) => {
    let odd = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i],
        [bx, by] = pts[j];
      if (ay > v !== by > v && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) odd = !odd;
    }
    return odd;
  };
  const rect = (u, v, du, dv) => [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]];
  // Layers listed from the bottom to the top.
  function layers(list) {
    let bounds = [1e9, 1e9, -1e9, -1e9];
    for (const { at } of list)
      for (const [u, v] of at) bounds = [Math.min(bounds[0], u), Math.min(bounds[1], v), Math.max(bounds[2], u), Math.max(bounds[3], v)];
    const top = [...list].reverse();
    return piece((u, v) => {
      for (const layer of top) {
        if (!inside(layer.at, u, v)) continue;
        if (typeof layer.ramp === "string") return layer.ramp;
        const extra = layer.detail?.(u, v);
        if (typeof extra === "string") return extra;
        return { id: layer, ramp: layer.pick?.(u, v) ?? layer.ramp, tone: (layer.tone ?? 2) + (extra ?? 0) + (v - bounds[1]) / (bounds[3] - bounds[1]) * (layer.fall ?? 0.8) };
      }
      return null;
    }, bounds);
  }
  // A bone with flesh and cloth: u runs along it, light wraps around it.
  function bone(long, r0, r1, look) {
    const id = {};
    const wide = Math.max(r0, r1) + 1;
    return piece((u, v) => {
      const f = clamp(u / long, 0, 1),
        r = mix(r0, r1, f) + (look.bulge ? look.bulge(f) : 0);
      const du = u - f * long,
        d = Math.hypot(du, v);
      if (d > r) return null;
      const found = look.paint(u, v / r, f);
      if (typeof found === "string") return found;
      const [ramp, add = 0] = found;
      return { id, ramp, tone: 2.35 + add + (look.dark ?? 0), nu: du / r, nv: v / r };
    }, [-wide, -wide, long + wide, wide]);
  }
  return { rect, layers, bone };
})();
