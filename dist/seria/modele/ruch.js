"use strict";
// Shared motion: speed profiles, smoke that stays where it was made, and small pixel effects.
const motionArt = (() => {
  const { clamp, mix, hash } = pixelArt;
  const smooth = (a, b, t) => {
    const f = clamp((t - a) / (b - a), 0, 1);
    return f * f * (3 - 2 * f);
  };
  // A drive described by its speed. Position is the area under the curve, scaled to cover the way.
  function course(speed, duration) {
    const n = 480,
      sums = new Float64Array(n + 1);
    for (let i = 1; i <= n; i++) sums[i] = sums[i - 1] + Math.max(0, speed(((i - 0.5) / n) * duration));
    const total = sums[n];
    const part = (t) => {
      const f = (t / duration) * n;
      if (f <= 0) return (f * (sums[1] - sums[0])) / total;
      if (f >= n) return 1 + ((f - n) * (sums[n] - sums[n - 1])) / total;
      const i = Math.floor(f);
      return mix(sums[i], sums[i + 1], f - i) / total;
    };
    return (t, from, to) => {
      const at = (s) => from + (to - from) * part(s);
      return { x: at(t), speed: (at(t + 0.05) - at(t - 0.05)) / 0.1, push: (at(t + 0.22) - 2 * at(t) + at(t - 0.22)) / 0.0484 };
    };
  }
  function blob(ctx, x, y, r) {
    for (let j = -Math.floor(r); j <= r; j++) {
      const span = Math.round(Math.sqrt(Math.max(0, r * r - j * j)));
      ctx.fillRect(Math.round(x) - span, Math.round(y) + j, span * 2 + 1, 1);
    }
  }
  // Puffs are born along the path, so the trail bends exactly as the machine flew.
  function trail(ctx, age, { life, every, at, size, tones, alpha, rise = 0, wind = 0, spread = 0, seed = 0, until = Infinity }) {
    const last = Math.floor(Math.min(age, until) / every),
      first = Math.max(0, Math.ceil((age - life) / every));
    ctx.save();
    for (let k = first; k <= last; k++) {
      const born = k * every,
        f = (age - born) / life,
        spot = at(born);
      if (!spot) continue;
      const a = alpha * (1 - f) ** 1.25 * (spot.power ?? 1);
      if (a < 0.02) continue;
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillStyle = tones[Math.min(tones.length - 1, Math.floor(f * tones.length + hash(k, 1, seed) * 0.6))];
      blob(
        ctx,
        spot.x + wind * (age - born) + (hash(k, 2, seed) - 0.5) * spread * f,
        spot.y - rise * (age - born) + (hash(k, 3, seed) - 0.5) * spread * f,
        size[0] + (size[1] - size[0]) * f ** 0.7,
      );
    }
    ctx.restore();
  }
  // A full explosion, used where a pass ends with a hit.
  function burst(ctx, x, y, age, size) {
    if (age < 0 || age > 2) return;
    ctx.save();
    for (let k = 0; k < 26; k++) {
      const a = -Math.PI * hash(k, 1, 70),
        f = age / (0.7 + 1.2 * hash(k, 2, 70));
      if (f >= 1) continue;
      const far = size * (1 - Math.exp(-age * 7)) * (0.3 + 1.1 * hash(k, 3, 70));
      const heat = Math.min(4, Math.floor(f * 5 + hash(k, 4, 70)));
      ctx.globalAlpha = heat < 2 ? 1 : 0.75 * (1 - f);
      ctx.fillStyle = ["#fff3c4", "#ffc05a", "#f0703a", "#7a4a4c", "#4b3f4c"][heat];
      blob(ctx, x + Math.cos(a) * far, y + Math.sin(a) * far - age * age * 14, size * (0.5 - 0.12 * f) * (0.6 + 0.6 * hash(k, 5, 70)));
    }
    ctx.restore();
  }
  return { smooth, course, blob, trail, burst };
})();
