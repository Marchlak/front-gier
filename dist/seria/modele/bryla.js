"use strict";
// Solid models for everything that flies. A small software renderer turns them into pixel art:
// limited colour ramps, ordered dithering and an ink outline, at any attitude in the air.
const solidArt = (() => {
  const { INK, SHAPES, BAYER, rgb, clamp } = pixelArt;
  const norm = ([x, y, z]) => {
    const n = Math.hypot(x, y, z) || 1;
    return [x / n, y / n, z / n];
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

  // x: nose, y: up, z: towards the viewer when the machine flies to the right.
  function model() {
    const faces = [];
    let part = 0;
    function face(points, normals, material) {
      for (let i = 1; i + 1 < points.length; i++)
        faces.push({ p: [points[0], points[i], points[i + 1]], n: [normals[0], normals[i], normals[i + 1]], material, part });
    }
    // Skin stretched over a row of closed rings.
    function skin(rings, material, { smooth = true, caps = true, cap = material } = {}) {
      part++;
      const size = rings[0].length;
      const sums = rings.map((ring) => ring.map(() => [0, 0, 0])),
        flat = [];
      const middle = rings.map((ring) => [0, 1, 2].map((k) => ring.reduce((s, p) => s + p[k], 0) / size));
      for (let i = 0; i + 1 < rings.length; i++)
        for (let j = 0; j < size; j++) {
          const k = (j + 1) % size,
            q = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
          let n = norm(cross(minus(q[2], q[0]), minus(q[3], q[1])));
          const centre = [0, 1, 2].map((c) => (q[0][c] + q[1][c] + q[2][c] + q[3][c]) / 4 - (middle[i][c] + middle[i + 1][c]) / 2);
          if (n[0] * centre[0] + n[1] * centre[1] + n[2] * centre[2] < 0) n = n.map((v) => -v);
          flat.push([q, n, [[i, j], [i, k], [i + 1, k], [i + 1, j]]]);
          for (const [a, b] of [[i, j], [i, k], [i + 1, k], [i + 1, j]]) sums[a][b] = sums[a][b].map((v, c) => v + n[c]);
        }
      for (const [q, n, at] of flat) face(q, smooth ? at.map(([a, b]) => norm(sums[a][b])) : q.map(() => n), material);
      if (caps)
        for (const [ring, other] of [[rings[0], middle[1]], [rings.at(-1), middle.at(-2)]]) {
          const c = [0, 1, 2].map((k) => ring.reduce((s, p) => s + p[k], 0) / size),
            n = norm(minus(c, other));
          face(ring, ring.map(() => n), cap);
        }
    }
    // Fuselages and nacelles: [x, middle, up, down, half width, squareness].
    function body(stations, material, { z = 0, segs = 18, ...rest } = {}) {
      skin(
        stations.map(([x, y, up, down, wide, square = 2]) =>
          Array.from({ length: segs }, (_, j) => {
            const a = (j / segs) * Math.PI * 2,
              c = Math.cos(a),
              s = Math.sin(a),
              e = 2 / square;
            return [x, y + Math.sign(s) * Math.abs(s) ** e * (s > 0 ? up : down), z + Math.sign(c) * Math.abs(c) ** e * wide];
          }),
        ),
        material,
        rest,
      );
    }
    // Wings and fins: [x of the leading edge, y, z, chord, thickness].
    function wing(root, tip, material, upright = false) {
      const ring = ([x, y, z, chord, thick]) =>
        [[0, 0], [0.18, 0.42], [0.45, 0.5], [1, 0.08], [1, -0.08], [0.45, -0.5], [0.18, -0.42]].map(([back, off]) =>
          upright ? [x - back * chord, y, z + off * thick] : [x - back * chord, y + off * thick, z],
        );
      skin([ring(root), ring(tip)], material, { smooth: false });
    }
    const pair = (make) => [-1, 1].forEach(make);
    function block(x, y, z, dx, dy, dz, material) {
      const ring = (at) => [[at, y, z], [at, y + dy, z], [at, y + dy, z + dz], [at, y, z + dz]];
      skin([ring(x), ring(x + dx)], material, { smooth: false });
    }
    // A round bar between two points.
    function bar(a, b, r, material, r2 = r, segs = 8) {
      const d = norm(minus(b, a)),
        u = norm(cross(d, Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])),
        v = cross(d, u);
      const ring = (o, size) =>
        Array.from({ length: segs }, (_, j) => {
          const t = (j / segs) * Math.PI * 2;
          return [0, 1, 2].map((k) => o[k] + (u[k] * Math.cos(t) + v[k] * Math.sin(t)) * size);
        });
      skin([ring(a, r), ring(b, r2)], material);
    }
    return { faces, skin, body, wing, pair, block, bar };
  }

  // Model to view: roll around the nose, then pitch, then heading, then the viewer's own height.
  function attitude({ yaw = 0, pitch = 0, roll = 0, view = 0.2 }) {
    const [cr, sr, cp, sp, cy, sy, cv, sv] = [roll, pitch, yaw, view].flatMap((a) => [Math.cos(a), Math.sin(a)]);
    return ([x, y, z]) => {
      const y1 = y * cr - z * sr,
        z1 = y * sr + z * cr;
      const x2 = x * cp - y1 * sp,
        y2 = x * sp + y1 * cp;
      const x3 = x2 * cy - z1 * sy,
        z3 = x2 * sy + z1 * cy;
      return [x3, y2 * cv - z3 * sv, y2 * sv + z3 * cv];
    };
  }
  const SUN = norm([0.5, 0.74, 0.46]);

  function render(source, pose, size = 1) {
    const turn = attitude(pose);
    const points = new Map();
    const place = (p) => {
      if (!points.has(p)) {
        const [x, y, z] = turn(p);
        points.set(p, [x * size, -y * size, z * size]);
      }
      return points.get(p);
    };
    let [xa, ya, xb, yb] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const f of source.faces)
      for (const p of f.p) {
        const [x, y] = place(p);
        xa = Math.min(xa, x); xb = Math.max(xb, x); ya = Math.min(ya, y); yb = Math.max(yb, y);
      }
    const ox = Math.floor(xa) - 2,
      oy = Math.floor(ya) - 2,
      W = Math.ceil(xb) - ox + 3,
      H = Math.ceil(yb) - oy + 3;
    const depth = new Float32Array(W * H).fill(-1e9),
      owner = new Int32Array(W * H).fill(-1),
      where = new Float32Array(W * H * 6);
    source.faces.forEach((f, index) => {
      const [a, b, c] = f.p.map(place);
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area) < 1e-6) return;
      const n = f.n.map((v) => turn(v));
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - ox)),
        x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0]) - ox)),
        y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - oy)),
        y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1]) - oy));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = x + ox + 0.5,
            py = y + oy + 0.5;
          const u = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area,
            v = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area,
            t = 1 - u - v;
          if (u < -1e-4 || v < -1e-4 || t < -1e-4) continue;
          const i = y * W + x,
            d = u * a[2] + v * b[2] + t * c[2];
          if (d <= depth[i]) continue;
          depth[i] = d;
          owner[i] = index;
          for (let k = 0; k < 3; k++) {
            where[i * 6 + k] = u * f.p[0][k] + v * f.p[1][k] + t * f.p[2][k];
            where[i * 6 + 3 + k] = u * n[0][k] + v * n[1][k] + t * n[2][k];
          }
        }
    });
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext("2d"),
      image = g.createImageData(W, H),
      out = image.data;
    const put = (i, color) => {
      const c = rgb(color);
      out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255;
    };
    const step = [-1, 1, -W, W];
    const mark = { add: 0 };
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (owner[i] < 0) {
          if (size > 0.6 && step.some((s) => owner[i + s] >= 0)) put(i, INK);
          continue;
        }
        const f = source.faces[owner[i]];
        // Ink where a nearer part covers this one.
        if (size > 0.6 && step.some((s) => owner[i + s] >= 0 && source.faces[owner[i + s]].part !== f.part && depth[i + s] > depth[i] + 1.6)) {
          put(i, INK);
          continue;
        }
        const j = i * 6;
        let [nx, ny, nz] = norm([where[j + 3], where[j + 4], where[j + 5]]);
        if (nz < 0 && owner[i] >= 0) [nx, ny, nz] = [-nx, -ny, -nz];
        mark.add = 0;
        const paint = f.material(where[j], where[j + 1], where[j + 2], mark);
        if (typeof paint === "string") {
          put(i, paint);
          continue;
        }
        let tone = 3.5 - 3.1 * Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) - 0.35 * ny + mark.add;
        if (owner[i - W] < 0) tone -= 1.1;
        else if (owner[i + W] < 0) tone += 0.7;
        const band = Math.floor(tone),
          rest = tone - band;
        put(i, paint[clamp(band + (rest > 0.36 + 0.28 * BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0), 0, 5)]);
      }
    g.putImageData(image, 0, 0);
    const project = (p) => {
      const [x, y, z] = turn(p);
      return [x * size, -y * size, z * size];
    };
    return { canvas, x: ox, y: oy, W, H, depth, project, size };
  }

  // Where a point of the model lands on the screen, without painting the model.
  function locate(pose, size, point) {
    const [x, y] = attitude(pose)(point);
    return [x * size, -y * size];
  }

  // Spinning blades leave a streak behind each one. The disc respects what stands in front of it.
  function disc(ctx, view, centre, radius, axis, spin, { blades = 4, tint = "#1b1c2b", tip = null, strong = 0.62, haze = 0.12, trail = 0.9 } = {}) {
    const { project, depth, W, H, x: ox, y: oy } = view;
    const a = norm(axis),
      u3 = norm(cross(a, Math.abs(a[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])),
      v3 = cross(a, u3);
    const c = project(centre),
      u = minus(project(centre.map((n, k) => n + u3[k] * radius)), c),
      v = minus(project(centre.map((n, k) => n + v3[k] * radius)), c);
    let det = u[0] * v[1] - u[1] * v[0];
    const R = radius * view.size;
    // Nearly edge-on discs still need a pixel of thickness.
    if (Math.abs(det) < R * 1.1) {
      const long = Math.hypot(u[0], u[1]) > Math.hypot(v[0], v[1]) ? u : v;
      const n = Math.ceil(Math.hypot(long[0], long[1]));
      ctx.fillStyle = tint;
      ctx.globalAlpha = strong * 0.8;
      for (let k = -n; k <= n; k++) {
        const x = Math.round(c[0] + (long[0] * k) / n),
          y = Math.round(c[1] + (long[1] * k) / n);
        const i = (y - oy) * W + x - ox;
        if (x < ox || y < oy || x >= ox + W || y >= oy + H || depth[i] <= c[2] + (long[2] * k) / n) ctx.fillRect(x, y, 1, 1);
      }
      ctx.globalAlpha = 1;
      return;
    }
    const wide = Math.ceil(Math.hypot(u[0], v[0])),
      high = Math.ceil(Math.hypot(u[1], v[1]));
    const arc = (Math.PI * 2) / blades;
    for (let y = -high; y <= high; y++) {
      let run = 0,
        level = 0;
      const flush = (x) => {
        if (level) {
          ctx.globalAlpha = level > 9 ? 0.9 : level / 10;
          ctx.fillStyle = level > 9 ? tip : tint;
          ctx.fillRect(Math.round(c[0]) + run, Math.round(c[1]) + y, x - run, 1);
        }
      };
      for (let x = -wide; x <= wide + 1; x++) {
        const p = (x * v[1] - y * v[0]) / det,
          q = (y * u[0] - x * u[1]) / det,
          r = Math.hypot(p, q);
        let next = 0;
        if (r <= 1 && r > 0.05 && x <= wide) {
          const X = Math.round(c[0]) + x - ox,
            Y = Math.round(c[1]) + y - oy;
          const z = c[2] + p * u[2] + q * v[2];
          if (X < 0 || Y < 0 || X >= W || Y >= H || depth[Y * W + X] <= z) {
            const behind = ((((spin - Math.atan2(q, p)) % arc) + arc) % arc) / arc;
            const streak = behind < trail ? (1 - behind / trail) ** 2.2 : 0;
            next = Math.round(10 * (haze + strong * streak));
            if (tip && r > 0.93 && streak > 0.35) next = 10;
            next = Math.min(next, tip ? 10 : 9);
          }
        }
        if (next !== level) {
          flush(x);
          run = x;
          level = next;
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Lettering painted on the side of a hull.
  function stencil(text, x, y, size, px, py) {
    const col = Math.floor((px - x) / size),
      row = Math.floor((y - py) / size);
    if (row < 0 || row > 4 || col < 0) return false;
    return SHAPES[text[col >> 2]]?.[row]?.[col & 3] === "1";
  }
  return { model, render, locate, disc, stencil, norm };
})();
