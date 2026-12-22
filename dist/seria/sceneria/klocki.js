"use strict";
// Building blocks of the city: walls, shell holes, torn roofs, all on the pixel grid of the scene.
function landscapeKit(noise) {
  const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
  const mix = (a, b, f) => {
    const [p, q] = [hex(a), hex(b)];
    return (
      "#" +
      p
        .map((v, i) =>
          Math.round(v + (q[i] - v) * f)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  };
  // Colours of a row of houses: the further away, the closer to the sky.
  const TONES = [
    {
      dark: "#553850",
      face: "#6b475d",
      side: "#5d3e54",
      warm: "#90586a",
      trim: "#84556a",
      light: "#c97f70",
      glass: "#7d5268",
      lamp: "#ffb766",
    },
    {
      dark: "#443149",
      face: "#573c54",
      side: "#49334b",
      warm: "#7b4b5e",
      trim: "#71485d",
      light: "#b86f6a",
      glass: "#69455c",
      lamp: "#ffb766",
    },
    {
      dark: "#231e34",
      face: "#382c42",
      side: "#2d253a",
      warm: "#573746",
      trim: "#54394e",
      light: "#9a5d58",
      glass: "#443449",
      lamp: "#ffb762",
    },
  ];

  // A set bound to one canvas and to the position of the sun.
  function on(ctx, { box, poly }, sunX, depth, lamps, seed) {
    const r = noise(seed),
      tone = TONES[depth];
    const facing = (x) => (x < sunX ? 1 : -1);
    const px = (x, y, color) => box(x, y, 1, 1, color);
    function line(x0, y0, x1, y1, color) {
      const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, color);
    }
    function lamp(x, y, wide, tall, color = tone.lamp) {
      box(x, y, wide, tall, color);
      lamps.push({ x: Math.round(x), y: Math.round(y), n: Math.max(1, Math.round(wide)), layer: depth, tint: color });
    }
    // A block: the wall, its flank towards the sun and a lit edge of the roof.
    function body(x, roof, wide, base, { p = tone, flank = 0.2, lit = 1 } = {}) {
      const turn = facing(x + wide / 2),
        strip = Math.max(1, Math.round(wide * flank));
      box(x, roof, wide, base - roof, p.face);
      box(turn > 0 ? x + wide - strip : x, roof, strip, base - roof, p.warm);
      box(turn > 0 ? x : x + wide - 1, roof, 1, base - roof, p.dark);
      if (lit) {
        box(x, roof, wide, 1, p.light);
        box(turn > 0 ? x + wide - 1 : x, roof, 1, Math.min(base - roof, 26), mix(p.warm, p.light, 0.6));
      }
      return { turn, strip, from: turn > 0 ? x : x + strip, to: turn > 0 ? x + wide - strip : x + wide };
    }
    // A shell hole: whole slabs are missing, floors show inside, soot stays above.
    function hole(x, y, wide, tall, floor = 5, p = tone, cell = 4) {
      const columns = Math.max(2, Math.round(wide / cell)),
        rows = Math.max(1, Math.round(tall / floor)),
        inside = mix(p.dark, "#140f1e", 0.5),
        left = Math.round(x - (columns * cell) / 2),
        gone = (c, q) => c >= 0 && q >= 0 && c < columns && q < rows && cells[q][c];
      const cells = Array.from({ length: rows }, (_, q) =>
        Array.from({ length: columns }, (_, c) => {
          const dx = (c + 0.5) / columns - 0.5,
            dy = (q + 0.5) / rows - 0.5;
          return dx * dx * 3.4 + dy * dy * 2.6 + r() * 0.34 < 0.62;
        }),
      );
      for (let q = 0; q < rows; q++)
        for (let c = 0; c < columns; c++) {
          if (!cells[q][c]) continue;
          const cx = left + c * cell,
            cy = y + q * floor;
          box(cx, cy, cell, floor, inside);
          if (r() < 0.8) box(cx, cy + floor - 1, r() < 0.3 ? cell - 2 : cell, 1, p.trim); // floor
          if (!gone(c, q - 1)) {
            for (let i = 0; i < cell; i++) if (r() < 0.6) box(cx + i, cy - 1 - r() * 3, 1, 2, mix(p.face, inside, 0.6));
            if (r() < 0.5) box(cx + r() * cell, cy, 1, 2, p.side);
          }
          if (!gone(c - 1, q) && r() < 0.6) box(cx, cy + r() * floor, 1, 2, p.face);
          if (!gone(c + 1, q) && r() < 0.6) box(cx + cell - 1, cy + r() * floor, 1, 2, p.face);
          if (!gone(c, q + 1)) box(cx, cy + floor - 1, cell, 1, p.light);
        }
    }
    // A torn roof after a collapse.
    function broken(x, roof, wide, depthOf, p = tone) {
      let cut = depthOf;
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      const tops = [];
      for (let i = 0; i < wide; i++) {
        cut = Math.max(0, cut + (r() - 0.56) * 4);
        if (r() < 0.12) cut += 2;
        const c = Math.round(Math.min(depthOf * 1.4, cut) * (1 - i / wide / 1.4));
        ctx.fillRect(Math.round(x + i), roof - 1, 1, c + 1);
        tops.push(roof + c);
      }
      ctx.restore();
      tops.forEach((y, i) => {
        px(x + i, y, p.light);
        if (r() < 0.2) box(x + i, y - 2 - r() * 3, 1, 4, p.dark);
      });
    }
    // A lattice: two posts with braces between them.
    function lattice(x, y0, y1, wide, color, step = wide + 1) {
      box(x, y0, 1, y1 - y0, color);
      box(x + wide, y0, 1, y1 - y0, color);
      for (let y = y0, k = 0; y < y1 - 1; y += step, k++) {
        line(k % 2 ? x : x + wide, y, k % 2 ? x + wide : x, Math.min(y1 - 1, y + step), color);
      }
    }
    // A tower crane with a jib, a counterweight and a hook.
    function towerCrane(x, base, top, reach, back, color, turn = -1) {
      lattice(x, top, base, 3, color, 4);
      const y = top,
        rim = tone.light;
      const jib = (from, length, dir) => {
        for (let i = 0; i <= length; i++) {
          px(from + dir * i, y, color);
          px(from + dir * i, y - 3, i < length - 2 ? color : "#00000000");
          if (i % 3 === 0 && i < length - 1) (px(from + dir * i, y - 1, color), px(from + dir * (i + 1), y - 2, color));
        }
      };
      jib(turn > 0 ? x + 3 : x, reach, turn);
      jib(turn > 0 ? x : x + 3, back, -turn);
      box(x + (turn > 0 ? 3 : -3), y + 1, 4, 4, color); // cab
      px(x + (turn > 0 ? 5 : -3), y + 2, "#c98263");
      box(turn > 0 ? x - back : x + back - 1, y, 5, 6, color); // counterweight
      lattice(x, y - 11, y, 3, color, 4);
      line(x + 1, y - 11, x + 1 + turn * reach * 0.7, y - 3, color);
      line(x + 1, y - 11, x + 1 - turn * back * 0.85, y - 3, color);
      box(turn > 0 ? x + 3 : x - reach + 3, y - 3, reach - 4, 1, mix(color, rim, 0.45));
      return { tip: [x + turn * reach, y - 4], apex: [x + 1, y - 13], hook: [x + turn * reach * 0.62, y + 1] };
    }
    return { r, tone, px, line, lamp, body, hole, broken, lattice, towerCrane, facing, box, poly, ctx };
  }
  return { mix, hex, on };
}
