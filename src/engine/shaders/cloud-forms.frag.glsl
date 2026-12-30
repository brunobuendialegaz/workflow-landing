#version 300 es
precision highp float;

uniform highp sampler2D uSdf;
uniform vec3 uSunCol;
uniform float uTime;
uniform float uHas;
uniform float uMerge;
uniform float uSolo;
uniform float uAct;
uniform float uActGain;
uniform float uReduced;
uniform vec4 uCorners;
uniform float uCoord;
uniform float uSa;
uniform float uSb;
uniform float uSk;
uniform float uNarrow;
uniform float uClipEdge;
uniform float uClipTop;
uniform float uBar;
uniform vec2 uExtent;

in vec2 vQ;
in vec2 vUv;
out vec4 outColor;

// Fuerza de la luz: borde de las nubes, resplandor pegado a ellas y rayos.
const float RIM = 0.48;
const float HALO = 0.18;
const float RAYS = 0.52;

//#include noise

// Distancia al trazo de la celda `id`, en el mismo espacio normalizado [-1, 1] del lienzo.
float S(float id, vec2 l) {
  vec2 c = clamp(l, -0.96, 0.96);
  vec2 uv = vec2((id + c.x * 0.5 + 0.5) / 4.0, 0.5 - c.y * 0.5);
  return texture(uSdf, uv).r + length(l - c);
}

float smin(float a, float b, float k) {
  float kk = max(k, 0.001);
  float e = clamp(0.5 + 0.5 * (b - a) / kk, 0.0, 1.0);
  return mix(b, a, e) - kk * e * (1.0 - e);
}

// Orden: 0 arriba-izquierda, 1 arriba-derecha, 2 abajo-derecha, 3 abajo-izquierda.
vec2 cornerAt(int i) {
  if (i == 0) return vec2(-0.66, 0.50);
  if (i == 1) return vec2(0.66, 0.50);
  if (i == 2) return vec2(0.66, -0.50);
  return vec2(-0.66, -0.50);
}

float cornerId(int i) {
  if (i == 0) return uCorners.x;
  if (i == 1) return uCorners.y;
  if (i == 2) return uCorners.z;
  return uCorners.w;
}

// Vaivén lento y distinto para cada nube.
vec2 bob(float phase) {
  return vec2(sin(uTime * 0.83 + phase), cos(uTime * 0.67 + phase * 1.7)) * 0.032;
}

// Forma del mediodía: cuatro nubes, unión, forma del paso y coordinador.
// `flow` deforma el contorno: se desplaza el punto consultado, así no adelgaza el logo.
// Cuanto más pequeña la nube, menos se desplaza, para que se siga reconociendo.
float noon(vec2 q, vec2 flow, out float act) {
  if (uReduced > 0.5) {
    act = 1.0;
    float hs = 0.38;
    float best = 10.0;
    for (int i = 0; i < 4; i++) {
      vec2 p = cornerAt(i);
      best = min(best, S(cornerId(i), (q - p) / hs) * hs - 0.02);
    }
    best = min(best, S(uCoord, q / hs) * hs - 0.02);
    return best;
  }
  act = 0.0;
  float uni = 10.0;
  float bestD = 10.0;
  float k = mix(0.015, 0.18, uMerge);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 corner = cornerAt(i);
    vec2 pos = mix(corner, corner * 0.08, uMerge) * uHas + bob(fi * 1.9) * (1.0 - 0.6 * uMerge);
    float hs = mix(0.44, 0.62, uMerge) * mix(0.25, 1.0, uHas);
    float di = S(cornerId(i), (q + flow * mix(0.08, 0.14, uMerge) - pos) / hs) * hs - 0.02;
    if (di < bestD) {
      bestD = di;
      act = abs(fi - uAct) < 0.5 ? uActGain : 0.0;
    }
    uni = smin(uni, di, k);
  }
  float d = uni;
  if (uSolo > 0.001) {
    vec2 o = vec2(0.28, 0.04) * uSolo * uHas + bob(0.6);
    float hh = mix(0.84, 0.78, uSolo) * mix(0.25, 1.0, uHas);
    vec2 ls = (q + flow * 0.075 - o) / hh;
    float da = S(uSa, ls);
    float db = S(uSb, ls);
    float shape = (mix(da, db, uSk) + sin(uSk * 3.14159265) * 0.022) * hh - 0.014;
    d = mix(d, shape, uSolo);
    vec2 cp = mix(vec2(-0.14, -0.10), vec2(-0.72, -0.44), uSolo) * uHas + bob(3.4) * 0.7;
    float hc = 0.40 * mix(0.60, 1.0, smoothstep(0.0, 0.4, uSolo)) * mix(0.25, 1.0, uHas);
    float dc = S(uCoord, (q + flow * 0.025 - cp) / hc) * hc - 0.02;
    float kJoin = 0.09 * (1.0 - smoothstep(0.25, 0.75, uSolo));
    d = smin(d, dc, kJoin);
  }
  return d;
}

void main() {
  float tc = uNarrow > 0.5 ? vUv.y : vUv.x;
  float textClip = 1.0 - smoothstep(uClipEdge - 0.015, uClipEdge, tc);
  float barClip = 1.0 - smoothstep(uBar, uBar + 0.015, vUv.y);
  float topClip = smoothstep(uClipTop, uClipTop + 0.015, vUv.y);
  float keep = 1.0 - max(max(textClip, barClip), topClip);

  // Lejos de las nubes no se consultan los mapas: basta la distancia al centro.
  float far = smoothstep(0.0, 0.25, max(abs(vQ.x) - 1.18, abs(vQ.y) - 1.02));
  float act = 0.0;
  float dBase = length(vQ) - 0.8;
  if (far < 1.0) {
    vec2 flow = vec2(
      n(vQ * 3.1 + vec2(uTime * 0.31, 1.3)),
      n(vQ * 3.1 + vec2(5.2, -uTime * 0.27))
    ) - 0.5;
    dBase = mix(noon(vQ, flow, act), dBase, far);
  }
  float rayW = uReduced > 0.5 ? 0.35 : uMerge * uMerge * uHas;
  vec2 edgeStart = vec2(1.08, 0.92);
  vec2 edge = clamp((abs(vQ) - edgeStart) / max(uExtent - edgeStart, vec2(1e-4)), 0.0, 1.0);
  float edgeFade = 1.0 - smoothstep(0.0, 1.0, max(edge.x, edge.y));
  float out1 = max(dBase, 0.0);

  float ray = 0.0;
  if (rayW > 0.001) {
    vec2 dir = normalize(vQ + 1e-4);
    float ry = n(dir * 4.5 + vec2(uTime * 0.11 + 0.37, 7.41)) * 0.62
      + n(dir * 12.0 - vec2(uTime * 0.16 + 0.29, 0.53)) * 0.38;
    float gloss = pow(smoothstep(0.34, 0.86, ry), 1.6) * exp(-out1 * 0.28)
      * smoothstep(0.0, 0.22, out1) * RAYS + exp(-out1 * 7.0) * HALO;
    // Cada rayo tiene su largo y se apaga en redondo, antes de llegar al borde del rectángulo.
    // Un ruido aparte decide el largo, para que no vaya unido al brillo.
    float reach = mix(1.3, 4.4, smoothstep(0.25, 0.75, n(dir * 7.0 + vec2(31.23, uTime * 0.05 + 3.47))));
    float len = 1.0 - smoothstep(reach * 0.3, reach, length(vQ));
    // Pasan por encima del texto y de la barra: solo las nubes se recortan.
    ray = gloss * rayW * len;
  }

  if (dBase > 0.15) {
    if (ray <= 0.0001) discard;
    outColor = vec4(uSunCol * ray, 0.0);
    return;
  }

  float nFade = 1.0 - smoothstep(0.06, 0.15, dBase);
  float wob = (fbm2(vQ * 3.6 + vec2(uTime * 0.34, 0.0)) - 0.5) * 0.11;
  float fine = (n(vQ * 11.0 - vec2(0.0, uTime * 0.46)) - 0.5) * 0.06;
  float dd = dBase + (wob + fine) * mix(1.0, 0.34, max(uSolo, uReduced)) * nFade;
  float dens = smoothstep(0.04, -0.05, dd);
  float tex = 0.0;
  float puff = 0.0;
  if (dens > 0.001) {
    tex = fbm2(vQ * 3.2 + vec2(uTime * 0.19, 3.0));
    puff = fbm2(vQ * 7.5 + wob * 2.0 - vec2(uTime * 0.22, uTime * 0.11));
  }

  // Fotograma fijo: casi la sombra plena, para que se vean los huecos de cada logo.
  float m = (uReduced > 0.5 ? 0.8 : uMerge) * uHas;
  vec3 lit = mix(
    vec3(0.62, 0.72, 0.9),
    vec3(1.0, 0.99, 0.97),
    clamp(0.62 + act * 0.4 + (puff - 0.42) * 2.0 + vQ.y * 0.3, 0.0, 1.0)
  );
  lit = mix(lit, lit * vec3(0.86, 0.9, 1.0), (1.0 - act) * 0.55);
  vec3 shade = mix(
    vec3(0.55, 0.68, 0.87),
    vec3(0.38, 0.52, 0.74),
    clamp(smoothstep(0.02, -0.3, dd) * 0.85 + (tex - 0.5) * 1.5 - vQ.y * 0.2, 0.0, 1.0)
  );
  vec3 body = mix(lit, shade, smoothstep(0.35, 1.0, m));
  float cover = dens * 0.96 * uHas * edgeFade;
  float border = exp(-sqrt(dd * dd + 0.00005) * 26.0) * 1.1 * (m * RIM + (1.0 - m) * (0.12 + 0.2 * act))
    * uHas * nFade * edgeFade;

  vec3 rgb = (body * cover + uSunCol * border) * keep + uSunCol * ray * (1.0 - dens);
  outColor = vec4(rgb, cover * keep);
}
