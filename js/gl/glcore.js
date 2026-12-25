/* Hollow Pines - WebGL2 core: context, shaders, meshes, shadow map.
 * Written by hand: no outside library. If WebGL2 is missing, HP.gl.ok stays false
 * and the game uses the Classic 2D drawing. */
var HP = (window.HP = window.HP || {});

HP.gl = (function () {
  var G = { ok: false, gl: null, canvas: null, progs: {}, shadow: null };

  /* ---------- Shaders ----------
   * One vertex has: position (3), normal (3), color (3), material (1).
   * Materials: 0 normal, 1 ground (code noise), 5 glow (not darkened),
   * 6 leaves, 7 water, 8 roof/wall (can be cut away near the player), 9 character. */
  var LIGHT_GLSL = [
    'uniform vec3 uCam;',
    'uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uAmb; uniform vec3 uSky;',
    'uniform vec3 uFogCol; uniform float uFogDens;',
    'uniform vec3 uSpotPos; uniform vec3 uSpotDir; uniform vec3 uSpotCol; uniform vec2 uSpotCos; uniform float uSpotRange;',
    'uniform vec4 uPL[8]; uniform vec3 uPLC[8]; uniform int uPLN;',
    'uniform highp sampler2DShadow uShadowMap; uniform mat4 uShadowVP; uniform float uShadowOn;',
    'uniform float uTime;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
    '  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }',
    'float shadowAt(vec3 wp, vec3 n){',
    '  if (uShadowOn < 0.5) return 1.0;',
    '  vec4 sp = uShadowVP * vec4(wp + n * 2.0, 1.0); vec3 s = sp.xyz / sp.w * 0.5 + 0.5;',
    '  if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0;',
    '  float b = 0.0018, o = 1.0 / 2048.0, r = 0.0;',
    '  r += texture(uShadowMap, vec3(s.xy + vec2(-o,-o), s.z - b)); r += texture(uShadowMap, vec3(s.xy + vec2(o,-o), s.z - b));',
    '  r += texture(uShadowMap, vec3(s.xy + vec2(-o,o), s.z - b)); r += texture(uShadowMap, vec3(s.xy + vec2(o,o), s.z - b));',
    '  return r * 0.25; }',
    /* soft "cartoon" light: wrap the light around the shape a little */
    'vec3 lightAt(vec3 wp, vec3 n, vec3 base, float mat){',
    '  float wrap = mat > 8.5 ? 0.45 : 0.25;',
    '  float nd = max((dot(n, uSunDir) + wrap) / (1.0 + wrap), 0.0);',
    '  float sh = shadowAt(wp, n);',
    '  float sky = 0.6 + 0.4 * n.y;',
    '  vec3 c = base * (uAmb * sky + uSunCol * nd * sh);',
    '  vec3 tl = uSpotPos - wp; float d = length(tl); vec3 l = tl / max(d, 0.001);',
    '  float cone = smoothstep(uSpotCos.x, uSpotCos.y, dot(-l, uSpotDir));',
    '  float sx = clamp(d / uSpotRange, 0.0, 1.0); float fall = (1.0 - sx * sx); fall *= fall;',
    '  float sd = max(dot(n, l), 0.0) * 0.8 + 0.2;',
    '  c += base * uSpotCol * cone * fall * sd;',
    '  for (int i = 0; i < 8; i++) { if (i >= uPLN) break;',
    '    vec3 pl = uPL[i].xyz - wp; float pd = length(pl);',
    '    float pf = clamp(1.0 - pd / uPL[i].w, 0.0, 1.0); pf *= pf;',
    '    c += base * uPLC[i] * pf * (max(dot(n, pl / max(pd, 0.001)), 0.0) * 0.7 + 0.3); }',
    /* a thin cold rim so dark shapes still read at night */
    '  float rim = pow(1.0 - max(dot(n, normalize(uCam - wp)), 0.0), 3.0);',
    '  c += uSky * rim * (mat > 8.5 ? 0.6 : 0.15);',
    '  return c; }',
    'vec3 applyFog(vec3 c, vec3 wp){ float d = length(uCam - wp); float f = 1.0 - exp(-pow(d * uFogDens, 1.6)); return mix(c, uFogCol, clamp(f, 0.0, 1.0)); }'
  ].join('\n');

  var VS_MAIN = [
    '#version 300 es',
    'layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol; layout(location=3) in float aMat;',
    'uniform mat4 uVP; uniform mat4 uModel; uniform float uTime;',
    'out vec3 vWP; out vec3 vN; out vec3 vCol; out float vMat;',
    'void main(){',
    '  vec4 wp = uModel * vec4(aPos, 1.0);',
    '  if (aMat > 5.5 && aMat < 6.5) { float h = max(wp.y - 30.0, 0.0); wp.x += sin(uTime * 0.9 + wp.x * 0.011 + wp.z * 0.007) * h * 0.012; }',
    '  vWP = wp.xyz; vN = normalize(mat3(uModel) * aNor); vCol = aCol; vMat = aMat;',
    '  gl_Position = uVP * wp; }'
  ].join('\n');

  var FS_MAIN = [
    '#version 300 es',
    'precision highp float;',
    LIGHT_GLSL,
    'uniform vec4 uTint; uniform vec3 uCutP; uniform float uCutR; uniform vec2 uRes;',
    'in vec3 vWP; in vec3 vN; in vec3 vCol; in float vMat;',
    'out vec4 o;',
    'void main(){',
    '  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;',
    '  vec3 base = vCol * uTint.rgb;',
    /* see-through circle: walls, roofs and leaves between the camera and the player */
    '  if (uCutR > 0.0 && vMat > 5.5 && vMat < 8.5 && vMat != 7.0) {',
    '    vec2 sp = gl_FragCoord.xy / uRes; float ar = uRes.x / uRes.y;',
    '    float dd = length((sp - uCutP.xy) * vec2(ar, 1.0));',
    '    float cr = vMat < 6.5 ? uCutR * 1.9 : uCutR;',
    '    if (dd < cr && length(uCam - vWP) < uCutP.z) {',
    '      float k = dd / cr; float th = hash(floor(gl_FragCoord.xy));',
    '      if (th > k * k) discard; } }',
    '  if (vMat > 0.5 && vMat < 1.5) {',
    '    float nz = vnoise(vWP.xz * 0.06) * 0.5 + vnoise(vWP.xz * 0.23) * 0.3 + vnoise(vWP.xz * 0.9) * 0.2;',
    '    base *= 0.75 + nz * 0.5; }',
    '  if (vMat > 6.5 && vMat < 7.5) {',
    '    float w = vnoise(vWP.xz * 0.03 + vec2(uTime * 0.2, uTime * 0.13)) + vnoise(vWP.xz * 0.08 - vec2(uTime * 0.15, 0.0));',
    '    n = normalize(vec3((w - 1.0) * 0.25, 1.0, (vnoise(vWP.zx * 0.05 + uTime * 0.1) - 0.5) * 0.25));',
    '    base *= 0.8 + w * 0.15; }',
    '  vec3 c;',
    '  if (vMat > 4.5 && vMat < 5.5) c = base;',
    '  else c = lightAt(vWP, n, base, vMat);',
    '  if (vMat > 6.5 && vMat < 7.5) { vec3 r = reflect(normalize(vWP - uCam), n); c += uSky * pow(max(r.y, 0.0), 6.0) * 0.5; }',
    '  if (vMat < 4.5 || vMat > 5.5) c = 1.0 - exp(-c * 1.15);',   /* soft "tone mapping": bright spots do not burn out */
    '  c = applyFog(c, vWP);',
    '  o = vec4(c, uTint.a); }'
  ].join('\n');

  var VS_DEPTH = [
    '#version 300 es',
    'layout(location=0) in vec3 aPos;',
    'uniform mat4 uVP; uniform mat4 uModel;',
    'void main(){ gl_Position = uVP * uModel * vec4(aPos, 1.0); }'
  ].join('\n');
  var FS_DEPTH = ['#version 300 es', 'precision mediump float;', 'out vec4 o;', 'void main(){ o = vec4(1.0); }'].join('\n');

  /* Text signs: a textured quad, lit by the same light. */
  var VS_TEX = [
    '#version 300 es',
    'layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aUV;',
    'uniform mat4 uVP; uniform mat4 uModel;',
    'out vec3 vWP; out vec3 vN; out vec2 vUV;',
    'void main(){ vec4 wp = uModel * vec4(aPos, 1.0); vWP = wp.xyz; vN = normalize(mat3(uModel) * aNor); vUV = aUV; gl_Position = uVP * wp; }'
  ].join('\n');
  var FS_TEX = [
    '#version 300 es',
    'precision highp float;',
    LIGHT_GLSL,
    'uniform sampler2D uTex; uniform float uAlpha;',
    'in vec3 vWP; in vec3 vN; in vec2 vUV; out vec4 o;',
    'void main(){ vec4 t = texture(uTex, vUV); if (t.a < 0.05) discard;',
    '  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;',
    '  o = vec4(applyFog(1.0 - exp(-lightAt(vWP, n, t.rgb, 0.0) * 1.15), vWP), t.a * uAlpha); }'
  ].join('\n');

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, '');
      u[name] = gl.getUniformLocation(p, info.name);
    }
    return { p: p, u: u };
  }

  G.init = function (canvas) {
    G.canvas = canvas;
    try {
      var gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
      if (!gl) return false;
      G.gl = gl;
      G.progs.main = program(gl, VS_MAIN, FS_MAIN);
      G.progs.depth = program(gl, VS_DEPTH, FS_DEPTH);
      G.progs.tex = program(gl, VS_TEX, FS_TEX);
      G.makeShadow(2048);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      G.ok = true;
    } catch (e) {
      console.warn('3D not available, using Classic 2D:', e.message);
      G.ok = false;
    }
    return G.ok;
  };

  /* A depth texture that the moon "sees": things in it cast shadows. */
  G.makeShadow = function (size) {
    var gl = G.gl;
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    var fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    G.shadow = { tex: tex, fb: fb, size: size };
  };

  /* Upload one mesh: interleaved floats, 10 per vertex. */
  G.mesh = function (data, bounds) {
    var gl = G.gl, vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    var st = 40;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, st, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, st, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, st, 36);
    gl.bindVertexArray(null);
    return { vao: vao, buf: buf, count: data.length / 10, bounds: bounds || null };
  };
  /* A textured quad mesh: 8 floats per vertex (pos, normal, uv). */
  G.texMesh = function (data) {
    var gl = G.gl, vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
    gl.bindVertexArray(null);
    return { vao: vao, buf: buf, count: data.length / 8 };
  };
  G.texture = function (canvas) {
    var gl = G.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  };
  G.draw = function (m) {
    var gl = G.gl;
    gl.bindVertexArray(m.vao);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  };
  return G;
})();
