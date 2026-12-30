#version 300 es
precision highp float;

uniform highp int uKind;
uniform float uTime;
uniform float uDpr;
uniform float uWeight;
uniform vec2 uSize;
uniform float uAspect;
uniform vec2 uParallax;
uniform vec2 uTouch;
uniform float uPush;
uniform vec2 uSun;
uniform float uNarrow;
uniform float uEdge;
uniform float uBar;

out float vMask;
out float vTone;
out vec2 vParam;
out float vSize;

const float DEW_SPEED = 1.0;
const float DUST_SPEED = 1.0;
const float SEED_SPEED = 1.0;
const float FLARE_SPEED = 1.0;
const float BIRD_SPEED = 1.0;
// Más alto, las luciérnagas deambulan más deprisa.
const float FIREFLY_SPEED = 1.0;

float h(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float wrapFade(float q) { return smoothstep(0.0, 0.08, q) * (1.0 - smoothstep(0.92, 1.0, q)); }

// En una columna, la banda [lo, hi] se recoloca por encima del texto.
float bandV(float v, float lo, float hi) {
  if (uNarrow < 0.5) return v;
  // Con uEdge ≈ 1 (todo es texto) no hay hueco: se usa la pantalla entera, sin saltos.
  float floorV = uEdge * (1.0 - smoothstep(0.9, 0.99, uEdge));
  float topV = min(1.0, max(0.9, floorV + 0.02));
  float k = clamp((v - lo) / (hi - lo), 0.0, 1.0);
  return floorV + k * (topV - floorV);
}

void main() {
  float id = float(gl_VertexID);
  float t = uTime;
  float W = max(uSize.x, 1.0);
  float H = max(uSize.y, 1.0);
  vec2 px = vec2(0.0);
  vec2 param = vec2(0.0);
  float tone = 1.0;
  float fade = 1.0;
  float size = 8.0;
  float v = 0.0;

  if (uKind == 0) { // dew
    float speed = (6.0 + h(id) * 10.0) * DEW_SPEED;
    float q = fract((t * speed + h(id + 1.0) * H) / H);
    v = bandV(q, 0.0, 1.0);
    float x = clamp(h(id + 2.0) * W + sin(t * 0.5 + id) * 6.0, 0.0, W);
    px = vec2(x, clamp((1.0 - v) * H, 0.0, H));
    float rh = 4.0 + h(id + 3.0) * 5.0;
    param = vec2(rh, 0.0);
    tone = 0.5 + 0.5 * sin(t * 2.0 + id * 3.0);
    fade = wrapFade(q);
    size = rh + 1.5;
  } else if (uKind == 1) { // dust
    float speed = (3.0 + h(id + 4.0) * 8.0) * DUST_SPEED;
    float q = fract((h(id) * W + t * speed) / W);
    float base = 0.65 * (1.0 - h(id + 1.0));
    v = bandV(base, 0.0, 0.65);
    float y = clamp((1.0 - v) * H + sin(t * 0.6 + id) * 10.0, 0.0, H);
    px = vec2(q * W, y);
    float r = 0.6 + h(id + 2.0) * 1.6;
    param = vec2(r, 0.0);
    tone = 0.25 + 0.5 * abs(sin(t + id));
    fade = wrapFade(q);
    size = r + 1.0;
  } else if (uKind == 2) { // seeds
    float r = 5.0 + h(id + 3.0) * 8.0;
    float turn = sin(t * 0.5 + id) * 0.5;
    float speed = (14.0 + h(id + 1.0) * 22.0) * SEED_SPEED;
    float span = W * 1.2;
    float q = fract((h(id) * span + t * speed) / span);
    float base = 1.0 - h(id + 2.0);
    v = bandV(base, 0.0, 1.0);
    float y = clamp((1.0 - v) * H + sin(t * 0.8 + id) * 16.0, 0.0, H);
    px = vec2(q * span - W * 0.1, y);
    param = vec2(r, turn);
    fade = wrapFade(q);
    size = r + 3.0;
  } else if (uKind == 3) { // flare
    int i = gl_VertexID;
    float k = 0.35, r = 10.0, ci = 0.0;
    if (i == 1) { k = 0.7; r = 22.0; ci = 1.0; }
    else if (i == 2) { k = 1.05; r = 7.0; ci = 2.0; }
    else if (i == 3) { k = 1.4; r = 34.0; ci = 0.0; }
    else if (i == 4) { k = 1.75; r = 14.0; ci = 1.0; }
    float sx = (uSun.x * 0.5 + 0.5) * W;
    float sy = (0.5 - uSun.y * 0.5) * H;
    float dx = W * 0.42 - sx + sin(t * 0.2 * FLARE_SPEED) * 20.0;
    float dy = H * 0.75 - sy;
    px = vec2(sx + dx * k, sy + dy * k);
    param = vec2(r, ci);
    size = r + 1.5;
  } else if (uKind == 4) { // birds
    float s = 5.0 + h(id) * 10.0;
    float speed = (10.0 + s * 2.0) * BIRD_SPEED;
    float span = W * 1.2;
    float q = fract((t * speed + h(id + 1.0) * W * 1.3) / span);
    // En columnas bajan del morado oscuro para verse; en móvil suben, lejos del texto.
    v = mix(0.62, 0.72, uNarrow) + h(id + 2.0) * mix(0.26, 0.2, uNarrow);
    float y = (1.0 - v) * H + sin(t + id) * 5.0;
    float flap = sin(t * (4.0 + h(id + 3.0) * 2.0) + id) * s * 0.55;
    px = vec2(W * 1.1 - q * span, y);
    param = vec2(s, flap);
    fade = wrapFade(q);
    size = s * 1.15 + 1.5;
  } else { // fireflies
    float base = 0.5 * (1.0 - h(id + 1.0));
    v = bandV(base, 0.0, 0.5);
    float x = 30.0 + h(id) * max(W - 60.0, 0.0) + sin(t * 0.4 * FIREFLY_SPEED + id * 2.0) * 30.0;
    float y = (1.0 - v) * H + cos(t * 0.33 * FIREFLY_SPEED + id) * 24.0;
    px = vec2(x, clamp(y, 0.0, H));
    param = vec2(11.0, 0.0);
    tone = max(0.0, sin(t * (0.8 + h(id + 2.0)) + id * 4.0));
    size = 12.5;
  }

  // El sol (flare) no tiene parallax ni empuje.
  if (uKind != 3) {
    float par = 0.08 + h(id + 7.0) * 0.28;
    px.x += uParallax.x * par * W * 0.5;
    px.y -= uParallax.y * par * H * 0.5;
    vec2 touchPx = vec2((uTouch.x * 0.5 + 0.5) * W, (0.5 - uTouch.y * 0.5) * H);
    vec2 delta = px - touchPx;
    // Isótropo: ambos ejes en la misma unidad física (px / altura).
    vec2 dn = delta * (2.0 * uAspect / W);
    float push = exp(-dot(dn, dn) * 6.0) * 0.09 * H * uPush;
    px += normalize(delta + vec2(1e-4)) * push;
  }

  vec2 uv = vec2(px.x / W, 1.0 - px.y / H);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
  float textMask = mix(
    1.0 - smoothstep(uEdge, uEdge + 0.15, uv.x),
    1.0 - smoothstep(uEdge, uEdge + 0.1, uv.y),
    uNarrow
  );
  float barMask = 1.0 - smoothstep(uBar, uBar + 0.04, uv.y);
  float protect = max(textMask, barMask);
  vMask = uWeight * fade * (1.0 - 0.8 * protect);
  vTone = tone;
  vParam = param;
  vSize = size;
  gl_PointSize = max(size * 2.0, 1.0) * uDpr;
}
