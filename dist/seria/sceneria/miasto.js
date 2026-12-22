"use strict";
// The street row: town houses, small factories, ruins and two houses on fire.
function createTown(noise) {
  const kit = landscapeKit(noise),
    { mix } = kit;
  let chimneys = [];
  const WALLS = [
    { face: "#41303f", side: "#352738", warm: "#6a424b", trim: "#634654", light: "#c07a64", dark: "#221b2d" },
    { face: "#4a2f3b", side: "#3c2634", warm: "#743f43", trim: "#6b414b", light: "#c9785a", dark: "#271a2a" },
    { face: "#4f3d47", side: "#41323f", warm: "#7f5752", trim: "#74555a", light: "#d6936d", dark: "#2a2030" },
    { face: "#363047", side: "#2c273c", warm: "#5a4354", trim: "#564861", light: "#b0726c", dark: "#1e1a2b" },
  ];
  const ROOFS = [
    { base: "#2a2234", line: "#372b3f", light: "#a5665a" },
    { base: "#4a2832", line: "#5d333a", light: "#d17a56" },
    { base: "#2f2b3d", line: "#3e384c", light: "#a3706b" },
  ];

  function row({ ctx, box, poly, blocks, windows, burnSites, bottom, w, h, sunX }) {
    const k = kit.on(ctx, { box, poly }, sunX, 2, windows, 6151),
      { r } = k;
    chimneys = [];
    const stackOn = (x, y, tall, wall, smoking) => {
      box(x, y - tall, 5, tall + 2, wall.face);
      box(x + 3, y - tall, 2, tall + 2, wall.warm);
      box(x - 1, y - tall, 7, 2, wall.trim);
      box(x - 1, y - tall, 7, 1, wall.light);
      for (let j = 4; j < tall; j += 3) box(x, y - tall + j, 4, 1, wall.side);
      box(x + 1, y - tall - 2, 1, 2, wall.dark);
      box(x + 3, y - tall - 2, 1, 2, wall.dark);
      if (smoking) chimneys.push({ x: x + 2, y: y - tall - 3, phase: x });
    };
    // A window: frame, sill, sometimes shutters, boards or a broken pane.
    function pane(x, y, tall, wall, state) {
      box(x - 1, y - 1, 5, tall + 2, wall.side);
      if (state < 0.13) {
        k.lamp(x, y, 3, tall);
        box(x + 1, y, 1, tall, "#b0703f");
      } else {
        box(x, y, 3, tall, wall.dark);
        if (state < 0.36)
          (box(x, y, 1, tall, wall.trim), box(x + 2, y, 1, 1, "#8a5f66")); // reflected sky
        else if (state < 0.46) (box(x, y + 1, 3, 1, "#7a5548"), box(x, y + 3, 3, 1, "#7a5548"));
        else if (state < 0.54) box(x - 1, y - 3, 5, 3, mix(wall.face, "#17121f", 0.6));
        else box(x + 1, y, 1, tall, wall.side);
      }
      box(x - 1, y + tall + 1, 5, 1, wall.trim);
      if (state > 0.86) (box(x - 2, y, 1, tall, wall.trim), box(x + 4, y, 1, tall, wall.trim));
    }
    function floors(x, wide, roof, wall, { step = 7, tall = 5, floor = 10, skip = () => false } = {}) {
      const columns = Math.floor((wide - 5) / step),
        first = x + Math.round((wide - columns * step) / 2) + 2;
      for (let y = roof + 4, n = 0; y + tall < bottom - 2 && n < 4; y += floor, n++) {
        box(x, y + tall + 3, wide, 1, wall.side);
        for (let c = 0; c < columns; c++) if (!skip(first + c * step, y)) pane(first + c * step, y, tall, wall, r());
        // A balcony with a railing.
        if (n === 0 && columns > 2 && r() < 0.6) {
          const bx = first + Math.floor(columns / 2) * step - 2;
          box(bx, y + tall + 1, 8, 1, wall.light);
          for (let i = 0; i < 8; i += 2) box(bx + i, y + tall - 2, 1, 3, wall.trim);
          box(bx, y + tall - 2, 8, 1, wall.trim);
          box(bx, y + tall + 2, 8, 1, wall.dark);
        }
      }
      return first;
    }
    const tiles = (x0, x1, y0, y1, roof, inset) => {
      const tall = y1 - y0;
      for (let j = 0; j <= tall; j++) {
        const cut = Math.round(inset * (1 - j / tall));
        box(x0 + cut, y0 + j, x1 - x0 - cut * 2, 1, j % 3 === 2 ? roof.line : roof.base);
        if (j % 3 === 2)
          for (let i = x0 + cut + ((j / 3) % 2 ? 1 : 3); i < x1 - cut; i += 4) box(i, y0 + j, 1, 1, roof.base);
        box(x1 - cut - 1, y0 + j, 1, 1, roof.light);
      }
      box(x0 + inset, y0, x1 - x0 - inset * 2, 1, roof.light);
    };
    const cornice = (x, wide, y, wall) => {
      box(x - 1, y - 1, wide + 2, 2, wall.trim);
      box(x - 1, y - 1, wide + 2, 1, wall.light);
      box(x, y + 1, wide, 1, wall.dark);
      for (let i = 1; i < wide; i += 3) box(x + i, y + 1, 1, 1, wall.trim);
    };
    const wallOf = (x, roof, wide, wall) => k.body(x, roof, wide, bottom, { p: wall, flank: 0.1, lit: 0 });

    const STYLES = [
      // A mansard roof with dormers.
      (x, wide, top, wall, roof) => {
        const y = top + 3;
        wallOf(x, y, wide, wall);
        tiles(x - 1, x + wide + 1, y - 11, y - 1, roof, 4);
        cornice(x, wide, y, wall);
        const n = Math.max(1, Math.floor((wide - 8) / 11));
        for (let i = 0; i < n; i++) {
          const cx = Math.round(x + (wide * (i + 0.5)) / n) - 2;
          box(cx - 1, y - 8, 6, 7, wall.face);
          poly(
            [
              [cx - 2, y - 8],
              [cx + 2, y - 11],
              [cx + 6, y - 8],
            ],
            roof.line,
          );
          k.line(cx + 2, y - 11, cx + 5, y - 9, roof.light);
          r() < 0.3 ? k.lamp(cx, y - 6, 3, 4) : box(cx, y - 6, 3, 4, wall.dark);
        }
        floors(x, wide, y, wall);
        stackOn(x + 4, y - 9, 8, WALLS[1], r() < 0.6);
      },
      // A tiled gable roof with chimneys.
      (x, wide, top, wall, roof) => {
        const y = top + 4;
        wallOf(x, y, wide, wall);
        tiles(x - 2, x + wide + 2, y - 9, y, roof, Math.min(11, wide / 3));
        floors(x, wide, y, wall);
        stackOn(x + wide - 13, y - 7, 9, WALLS[1], r() < 0.6);
        if (wide > 28) stackOn(x + 9, y - 7, 6, WALLS[1], false);
      },
      // An Art Nouveau house with a gable and a corner turret.
      (x, wide, top, wall, roof) => {
        const y = top;
        wallOf(x, y, wide, wall);
        cornice(x, wide, y, wall);
        const mid = x + Math.round(wide * 0.42);
        for (const [half, up] of [
          [9, 2],
          [7, 5],
          [4, 8],
          [2, 10],
        ])
          (box(mid - half, y - up, half * 2, up, wall.face), box(mid - half, y - up, half * 2, 1, wall.light));
        box(mid - 1, y - 6, 2, 3, wall.dark);
        const tx = x + wide - 9;
        box(tx, y - 8, 9, 12, wall.warm);
        box(tx, y - 8, 3, 12, wall.face);
        poly(
          [
            [tx - 1, y - 8],
            [tx + 4, y - 19],
            [tx + 10, y - 8],
          ],
          roof.base,
        );
        k.line(tx + 5, y - 18, tx + 9, y - 9, roof.light);
        box(tx + 4, y - 23, 1, 5, wall.dark);
        box(tx + 3, y - 5, 3, 4, wall.dark);
        floors(x, wide, y, wall);
      },
      // A small factory: saw-tooth roof and tall windows.
      (x, wide, top, wall) => {
        const y = top + 4;
        wallOf(x, y, wide, wall);
        for (let i = 0; i + 8 <= wide + 2; i += 9) {
          poly(
            [
              [x + i, y],
              [x + i + 6, y - 8],
              [x + i + 9, y],
            ],
            "#2b2132",
          );
          k.line(x + i, y - 1, x + i + 6, y - 8, wall.trim);
          for (let j = 1; j < 8; j++)
            box(x + i + 6 + Math.floor(j / 3), y - 8 + j, 2, 1, j % 3 ? "#dd9063" : wall.dark);
        }
        box(x, y, wide, 1, wall.light);
        for (let i = 3; i < wide - 5; i += 8) {
          const on = r() < 0.22;
          for (let j = 0; j < 3; j++)
            for (let c = 0; c < 2; c++)
              on
                ? k.lamp(x + i + c * 3, y + 4 + j * 4, 2, 3, "#ffa558")
                : box(x + i + c * 3, y + 4 + j * 4, 2, 3, r() < 0.25 ? "#7a5057" : wall.dark);
        }
        stackOn(x + wide - 10, y, 22, WALLS[1], true);
      },
      // A ruin: half of the wall is gone and papered rooms show.
      (x, wide, top, wall, roof) => {
        const y = top - 3,
          cut = Math.round(wide * 0.5);
        wallOf(x, y, wide, wall);
        floors(x, wide, y, wall);
        const papers = ["#7a4a4e", "#4f5160", "#7d5f4c", "#5d4058"];
        for (let n = 0, fy = y + 1; fy < bottom - 4; fy += 10, n++) {
          const from = x + cut + Math.round((r() - 0.5) * 6) - n * 3;
          box(from, fy, x + wide - from, 10, "#221a2a");
          box(from + 1, fy + 1, x + wide - from - 2, 7, mix(papers[(n + x) & 3], "#221a2a", 0.3));
          for (let i = 0; i < 6; i += 2) box(from + 2 + i * 2, fy + 1, 1, 7, mix(papers[(n + x) & 3], "#221a2a", 0.52));
          if (n === 1) (box(from + 4, fy + 4, 5, 4, "#2b2132"), box(from + 4, fy + 3, 5, 1, "#a5705a")); // furniture left upstairs
          box(from - 1, fy + 8, x + wide - from + 1, 2, wall.trim);
          box(from - 1, fy + 8, x + wide - from + 1, 1, wall.light);
          for (let i = 0; i < 4; i++) box(from - 1 - r() * 2, fy + i * 2, 2, 1, wall.face);
        }
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        for (let i = 0; i < wide; i++) {
          const f = i / wide,
            drop = Math.max(0, (f - 0.25) * 22 + Math.sin(i * 1.3) * 2 + (r() - 0.5) * 3);
          ctx.fillRect(x + i, y - 2, 1, Math.max(0, Math.round(drop)));
        }
        ctx.restore();
        for (let i = 2; i < wide; i += 5)
          if (r() < 0.6)
            k.line(
              x + i,
              y + Math.max(0, (i / wide - 0.25) * 22) + 1,
              x + i + 3 * (r() - 0.5),
              y + Math.max(0, (i / wide - 0.25) * 22) - 5 - r() * 4,
              "#2b2132",
            );
        k.line(x + 3, y - 1, x + 11, y - 9, roof.line);
        k.line(x + 11, y - 9, x + 17, y + 1, roof.line);
        stackOn(x + 1, y, 11, WALLS[1], false);
      },
      // A flat roof: parapet, water tank, aerials, washing.
      (x, wide, top, wall) => {
        const y = top + 1;
        wallOf(x, y, wide, wall);
        cornice(x, wide, y, wall);
        const tx = x + Math.round(wide * 0.2);
        for (const i of [0, 7]) box(tx + i, y - 6, 1, 6, wall.dark);
        box(tx - 1, y - 13, 10, 8, "#4f3440");
        box(tx + 6, y - 13, 3, 8, "#7d4a48");
        for (const j of [-11, -8]) box(tx - 1, y + j, 10, 1, "#33222f");
        poly(
          [
            [tx - 2, y - 13],
            [tx + 4, y - 17],
            [tx + 10, y - 13],
          ],
          "#33222f",
        );
        k.line(tx + 4, y - 17, tx + 9, y - 14, wall.light);
        const ax = x + wide - 6;
        box(ax, y - 14, 1, 14, wall.dark);
        for (const j of [-13, -10]) box(ax - 3, y + j, 7, 1, wall.dark);
        floors(x, wide, y, wall);
      },
    ];
    const order = [1, 0, 5, 2, 4, 1, 3, 0, 2, 5, 1, 4, 0, 3, 2, 1];
    for (const { x, width, roof, i, burn } of blocks) {
      const wide = width + 1,
        wall = WALLS[(i * 5 + 1) % 4],
        cover = ROOFS[(i * 7) % 3];
      if (!burn) {
        STYLES[order[i % order.length]](x, wide, roof, wall, cover);
        if (order[i % order.length] !== 4 && r() < 0.22)
          k.hole(x + wide * (0.3 + r() * 0.4), roof + 12, 10, 9, 5, wall);
        continue;
      }
      // A burning house. The scene draws the fire, here are the walls, soot and rafters.
      const fx = Math.round(x + width * 0.48),
        span = Math.round(width * 0.24);
      wallOf(x, roof, wide, WALLS[1]);
      floors(x, wide, roof + 9, WALLS[1]);
      box(fx - span - 2, roof + 1, span * 2 + 4, 10, "#2c1b27");
      for (let j = 0; j < 14; j++)
        box(
          fx - span + j * 0.4,
          roof + 11 + j,
          span * 2 - j * 0.8,
          1,
          `#1b1420${["b0", "90", "70", "50", "30"][Math.floor(j / 3)]}`,
        );
      for (let j = x; j < x + wide; j++) {
        const far = Math.abs(j - fx) - span;
        const up = far < 0 ? 0 : Math.floor(2 + 3 * r() + Math.min(8, far));
        if (up)
          (box(j, roof - up, 1, up + 1, WALLS[1].side), box(j, roof - up, 1, 1, far < 3 ? "#f09a58" : WALLS[1].light));
      }
      for (const [a, b] of [
        [-span, -span + 7],
        [span, span - 7],
      ])
        (k.line(fx + a, roof, fx + b, roof - 9, "#1d1520"), k.line(fx + a + 1, roof, fx + b + 1, roof - 9, "#7d3f38"));
      stackOn(x + wide - 7, roof, 16, WALLS[1], false);
      burnSites.push({ x: fx, y: roof, span, phase: i * 3.1, dx: 7, dy: 8 });
      for (let j = -1; j < 2; j++) {
        const xx = fx + j * 7 - 1;
        box(xx - 1, roof + 2, 5, 7, "#201622");
        box(xx, roof + 3, 3, 5, "#b05642");
        box(xx, roof + 6, 3, 2, "#ffc075");
      }
    }
    // A light mist at the foot of the houses sets them apart from the rubble.
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    for (let y = Math.round(h * 0.6); y < h * 0.68; y += 3) {
      ctx.fillStyle = "#8a5160";
      ctx.globalAlpha = 0.3 * Math.max(0, (y - h * 0.6) / (h * 0.08));
      ctx.fillRect(0, y, w, 3);
    }
    ctx.restore();
  }
  function live({ ctx, ball, t }) {
    for (const { x, y, phase } of chimneys)
      for (let j = 7; j >= 0; j--) {
        const f = (t * 0.09 + phase * 0.17 + j / 8) % 1;
        ctx.globalAlpha = 0.32 * Math.min(1, f * 6) * (1 - f);
        ball(x + f * f * 14 + Math.sin(f * 5 + j) * 1.4, y - f * 24, 1 + f * 4, f < 0.3 ? "#c9948a" : "#8f6a72");
      }
    ctx.globalAlpha = 1;
  }
  return { row, live };
}
