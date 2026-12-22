"use strict";
// GPU light for the pixel scene. The 2D canvas stays the only place where artwork is drawn;
// this pass adds point lights, bloom, sun shafts, shock waves and the camera on top of it.
// Returns null when the browser has no hardware WebGL2. The scene then shows the plain canvas.
function createLighting(source, glow, repaint) {
  const LIGHTS = 32,
    SHOCKS = 5,
    FIRES = 2;
  const canvas = document.createElement("canvas");
  canvas.id = "lighting";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const head = `#version 300 es
    precision highp float;
    precision highp int;
    out vec4 color;
    uniform vec2 size;
    float bayer(ivec2 p) {
      int x = p.x & 3, y = p.y & 3, m = x ^ y;
      return (float(((m & 1) << 3) | ((y & 1) << 2) | (m & 2) | ((y & 2) >> 1)) + .5) / 16.;
    }
    float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }`;

  const shaders = {
    // Runs on the artwork's own grid. Light falls off in dithered steps, like the rest of the drawing.
    lit: `
      uniform sampler2D scene, glow;
      uniform vec3 skyTone, groundTone;
      uniform vec4 lights[${LIGHTS}], tints[${LIGHTS}];
      uniform int count;
      uniform float roof;
      void main() {
        ivec2 p = ivec2(gl_FragCoord.xy);
        vec3 art = texelFetch(scene, p, 0).rgb, shine = texelFetch(glow, p, 0).rgb;
        float step4 = bayer(p);
        vec3 sum = vec3(0.);
        for (int i = 0; i < count; i++) {
          vec2 d = gl_FragCoord.xy - lights[i].xy;
          float f = max(0., 1. - dot(d, d) / (lights[i].z * lights[i].z));
          f *= f;
          if (tints[i].w < 50.) {
            float aim = dot(normalize(d + .001), vec2(cos(tints[i].w), sin(tints[i].w)));
            f *= smoothstep(.9, .985, aim);
          }
          f = floor(f * 14. + step4) / 14.;
          sum += tints[i].rgb * f * lights[i].w;
        }
        vec3 tone = mix(skyTone, groundTone, smoothstep(.42, .62, gl_FragCoord.y / size.y));
        // Below the bunker's ceiling there is no night and no light from outside, only its own lamps.
        if (gl_FragCoord.y > roof) { tone = vec3(1.); sum = vec3(0.); }
        // Lamps fill in the dark, and several of them together never burn out the picture.
        // A sky that is already bright has little room left, so a flare may drift past the sun.
        vec3 base = art * tone, more = art * sum + sum * .045;
        float have = lum(base), add = lum(more);
        float room = mix(.95, max(.78 - have, .02), smoothstep(.1, .36, have));
        more *= room * (1. - exp(-add / room)) / max(add, .0001);
        color = vec4(base + more + shine, 1.);
      }`,
    bright: `
      uniform sampler2D image, glow;
      void main() {
        vec2 uv = gl_FragCoord.xy / size;
        vec3 c = texture(image, uv).rgb;
        color = vec4(max(c - .84, 0.) * 1.5 + texture(glow, uv).rgb * .8, 1.);
      }`,
    copy: `
      uniform sampler2D image;
      void main() { color = texture(image, gl_FragCoord.xy / size); }`,
    blur: `
      uniform sampler2D image;
      uniform vec2 axis;
      void main() {
        vec2 uv = gl_FragCoord.xy / size, s = axis / size;
        vec3 c = texture(image, uv).rgb * .227;
        c += (texture(image, uv + s * 1.385).rgb + texture(image, uv - s * 1.385).rgb) * .3162;
        c += (texture(image, uv + s * 3.231).rgb + texture(image, uv - s * 3.231).rgb) * .0703;
        color = vec4(c, 1.);
      }`,
    // Light shafts: walk towards the sun and collect the sky that is not covered by anything.
    rays: `
      uniform sampler2D image;
      uniform vec3 sun;
      void main() {
        vec2 ratio = vec2(size.x / size.y, 1.), uv = gl_FragCoord.xy / size;
        vec2 stride = (sun.xy - uv) / 44.;
        uv += stride * bayer(ivec2(gl_FragCoord.xy));
        vec3 sum = vec3(0.);
        float fade = 1.;
        for (int i = 0; i < 44; i++) {
          vec3 c = min(texture(image, uv).rgb, 1.);
          vec2 d = (uv - sun.xy) * ratio;
          sum += c * smoothstep(.6, .92, lum(c)) * exp(-dot(d, d) * 26.) * fade;
          fade *= .966;
          uv += stride;
        }
        color = vec4(sum / 44. * sun.z, 1.);
      }`,
    final: `
      uniform sampler2D image, bloom0, bloom1, bloom2, rays;
      uniform vec4 shocks[${SHOCKS}];
      uniform vec2 fires[${FIRES}];
      uniform vec3 camera;
      uniform float scale, time, flash, exposure, bars, night, roof;
      vec3 pick(vec2 p) {
        // Crisp pixels at rest, smooth edges while the camera moves.
        vec2 cell = floor(p), c = fract(p) - .5;
        float flat_ = .5 - .5 / scale;
        vec2 f = (c - clamp(c, -flat_, flat_)) * scale + .5;
        return texture(image, (cell + f) / size).rgb;
      }
      void main() {
        vec2 screen = vec2(gl_FragCoord.x / scale, size.y - gl_FragCoord.y / scale);
        vec2 middle = size * vec2(.5, .52);
        vec2 p = (screen - middle) / camera.z + middle + camera.xy;
        float ring = 0.;
        for (int i = 0; i < ${SHOCKS}; i++) {
          vec4 s = shocks[i];
          if (s.w <= 0.) continue;
          vec2 d = p - s.xy;
          float r = length(d) + .001, band = (r - s.z) / (4. + s.z * .07), e = exp(-band * band) * s.w;
          e *= smoothstep(roof - 4., roof - 14., p.y); // bends the air, not the walls of the bunker
          p -= d / r * e;
          ring += e;
        }
        for (int i = 0; i < ${FIRES}; i++) {
          vec2 d = p - fires[i];
          float up = -d.y;
          if (up < 0. || up > 66.) continue;
          float m = smoothstep(10. + up * .3, 0., abs(d.x - up * up * .007));
          m *= smoothstep(66., 14., up) * smoothstep(0., 9., up);
          p.x += sin(up * .5 + time * 8. + float(i) * 2.) * 1.15 * m;
        }
        vec2 edge = (screen - middle) / size;
        vec2 split = edge * flash * 3.;
        vec3 c = split == vec2(0.) ? pick(p) : vec3(pick(p + split).r, pick(p).g, pick(p - split).b);
        vec2 uv = p / size;
        c += texture(bloom0, uv).rgb * .3 + texture(bloom1, uv).rgb * .42 + texture(bloom2, uv).rgb * .55;
        c += texture(rays, uv).rgb;
        c += c * ring * .11;
        c *= 1. + flash * .22;
        c *= 1. - dot(edge, edge) * mix(.34, .62, night);
        vec3 over = max(c - .84, 0.);
        c = min(c, vec3(.84)) + .16 * (1. - exp(-over / .16));
        c *= exposure;
        float shut = bars * size.y;
        if (screen.y < shut || screen.y > size.y - shut) c = vec3(0.);
        color = vec4(c + (bayer(ivec2(gl_FragCoord.xy)) - .5) / 255., 1.);
      }`,
  };

  let programs, frameArt, frameGlow, targets, w, h, scale, half;
  function compile(kind, text) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    return shader;
  }
  function program(fragment) {
    const id = gl.createProgram();
    gl.attachShader(
      id,
      compile(
        gl.VERTEX_SHADER,
        `#version 300 es
        void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`,
      ),
    );
    gl.attachShader(id, compile(gl.FRAGMENT_SHADER, head + fragment));
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
      if (gl.isContextLost()) return null;
      const log = gl.getAttachedShaders(id).map((shader) => gl.getShaderInfoLog(shader));
      throw new Error("Lighting: " + gl.getProgramInfoLog(id) + log.join("\n"));
    }
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(id, i).name.replace("[0]", "");
      uniforms[name] = gl.getUniformLocation(id, name);
    }
    return { id, uniforms };
  }
  function texture(filter) {
    const id = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, id);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    for (const kind of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, kind, filter);
    return id;
  }
  function target(width, height) {
    const id = texture(gl.LINEAR);
    if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, id, 0);
    return { id, buffer, width, height };
  }
  function setup() {
    half = Boolean(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    programs = Object.fromEntries(Object.entries(shaders).map(([name, text]) => [name, program(text)]));
    gl.bindVertexArray(gl.createVertexArray());
    frameArt = texture(gl.NEAREST);
    frameGlow = texture(gl.LINEAR);
    targets = null;
  }
  function resize(width, height, pixels) {
    [w, h, scale] = [width, height, pixels];
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    canvas.style.width = source.style.width;
    canvas.style.height = source.style.height;
    if (gl.isContextLost()) return;
    for (const { id, buffer } of Object.values(targets ?? {})) {
      gl.deleteTexture(id);
      gl.deleteFramebuffer(buffer);
    }
    const small = (n) => [Math.max(1, Math.ceil(w / n)), Math.max(1, Math.ceil(h / n))];
    targets = { lit: target(w, h), rays: target(...small(2)), raysTemp: target(...small(2)) };
    [2, 4, 8].forEach((n, i) => {
      targets["bloom" + i] = target(...small(n));
      targets["temp" + i] = target(...small(n));
    });
  }

  let active;
  function pass(name, to, images, values = {}) {
    active = programs[name];
    gl.useProgram(active.id);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.buffer : null);
    gl.viewport(0, 0, to ? to.width : canvas.width, to ? to.height : canvas.height);
    Object.entries(images).forEach(([key, id], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, id);
      gl.uniform1i(active.uniforms[key], unit);
    });
    gl.uniform2f(active.uniforms.size, to ? to.width : w, to ? to.height : h);
    for (const [key, value] of Object.entries(values)) {
      const at = active.uniforms[key];
      if (typeof value === "number") key === "count" ? gl.uniform1i(at, value) : gl.uniform1f(at, value);
      else if (key === "lights" || key === "tints" || key === "shocks") gl.uniform4fv(at, value);
      else if (key === "fires" || key === "axis") gl.uniform2fv(at, value);
      else gl.uniform3fv(at, value);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function soften(image, temp, spread) {
    pass("blur", temp, { image: image.id }, { axis: [spread, 0] });
    pass("blur", image, { image: temp.id }, { axis: [0, spread] });
  }
  function upload(id, unit, image) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }

  const lights = new Float32Array(LIGHTS * 4),
    tints = new Float32Array(LIGHTS * 4),
    shocks = new Float32Array(SHOCKS * 4),
    fires = new Float32Array(FIRES * 2);
  function render(state) {
    if (gl.isContextLost() || !targets) return;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    upload(frameArt, 0, source);
    upload(frameGlow, 1, glow);
    const count = Math.min(LIGHTS, state.lights.length);
    for (let i = 0; i < count; i++) {
      const { x, y, radius, power, tint, angle = 99 } = state.lights[i];
      lights.set([x, y, radius, power], i * 4);
      tints.set([...tint, angle], i * 4);
    }
    shocks.fill(0);
    state.shocks.slice(-SHOCKS).forEach((shock, i) => shocks.set(shock, i * 4));
    fires.fill(-999);
    state.fires.slice(0, FIRES).forEach((fire, i) => fires.set(fire, i * 2));

    const { lit, rays, raysTemp, bloom0, bloom1, bloom2, temp0, temp1, temp2 } = targets;
    const { skyTone, groundTone, roof } = state;
    pass("lit", lit, { scene: frameArt, glow: frameGlow }, { skyTone, groundTone, lights, tints, count, roof });
    pass("bright", bloom0, { image: lit.id, glow: frameGlow });
    soften(bloom0, temp0, 1);
    pass("copy", bloom1, { image: bloom0.id });
    soften(bloom1, temp1, 1.2);
    pass("copy", bloom2, { image: bloom1.id });
    soften(bloom2, temp2, 1.5);
    pass("rays", rays, { image: lit.id }, { sun: [state.sun[0] / w, state.sun[1] / h, state.sun[2]] });
    soften(rays, raysTemp, 1);
    const { camera, time, flash, exposure, bars, night } = state;
    pass(
      "final",
      null,
      { image: lit.id, bloom0: bloom0.id, bloom1: bloom1.id, bloom2: bloom2.id, rays: rays.id },
      { shocks, fires, camera, scale, time, flash, exposure, bars, night, roof },
    );
  }

  // Graphics drivers drop contexts after suspend. Show the plain canvas until this one is back.
  const api = { ready: true, resize, render };
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    api.ready = false;
    canvas.hidden = true;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    setup();
    resize(w, h, scale);
    api.ready = true;
    canvas.hidden = false;
    repaint();
  });
  try {
    setup();
  } catch (error) {
    console.error(error);
    return null;
  }
  source.after(canvas);
  return api;
}
