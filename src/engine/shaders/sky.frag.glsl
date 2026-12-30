#version 300 es
precision highp float;

uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uBottom;
uniform vec3 uAccent;
uniform vec3 uSunCol;
uniform vec2 uSun;
uniform float uAspect;
uniform float uTime;
uniform float uSunPower;
uniform float uClouds;
uniform vec3 uCloudForm; // escala x, escala y, inclinación
uniform vec2 uCloudEdge; // cobertura, suavidad
uniform float uCloudWhite;
uniform float uDrift;
uniform float uNarrow;
uniform float uEdge;
uniform float uBar;
uniform float uMaxLum;
uniform float uSunCover;
uniform float uSunBoost;

in vec2 vUv;
out vec4 outColor;

float h(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float n(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(h(i), h(i + vec2(1.0, 0.0)), f.x),
    mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm4(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * n(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return s;
}

vec3 toLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

float luminance(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

void main() {
  vec2 uv = vUv;
  float asp = uAspect;
  vec2 p = vec2(uv.x * asp, uv.y);

  // Degradado de tres paradas.
  vec3 color = mix(uMid, uTop, smoothstep(0.45, 1.0, uv.y));
  color = mix(uBottom, color, smoothstep(-0.05, 0.55, uv.y));

  vec2 toSun = p - vec2(uSun.x * asp, uSun.y);
  float d = length(toSun);

  float whiteCloud = 0.0; // cuánta nube blanca hay en este píxel

  // Nubes: se saltan si no hay; ni bajo v = 0.12 ni en la esquina de la marca.
  if (uClouds > 0.001 && uv.y > 0.12) {
    float quiet = mix(
      mix(0.25, 1.0, smoothstep(0.22, 0.55, uv.x)),
      mix(0.2, 1.0, smoothstep(0.28, 0.5, uv.y)),
      uNarrow
    );
    float corner = smoothstep(0.62, 0.82, uv.x) * smoothstep(0.68, 0.88, uv.y);
    quiet *= 1.0 - corner;
    if (quiet > 0.001) {
      vec2 cp = vec2(p.x * uCloudForm.x - uDrift, (uv.y - p.x * uCloudForm.z) * uCloudForm.y);
      // La deformación avanza sola: las nubes cambian de forma mientras pasan.
      float warp = 0.45 * n(cp * 2.0 + vec2(uTime * 0.07, -uTime * 0.05));
      float body = smoothstep(uCloudEdge.x - uCloudEdge.y, uCloudEdge.x + uCloudEdge.y, fbm4(cp + warp));
      float cl = body * uClouds * quiet * smoothstep(0.12, 0.4, uv.y);
      // Las blancas se deshacen antes de llegar al texto: oscurecidas se veían grises.
      float away = mix(
        smoothstep(uEdge, uEdge + 0.3, uv.x),
        smoothstep(uEdge, uEdge + 0.16, uv.y),
        uNarrow
      );
      cl *= mix(1.0, away, uCloudWhite);
      if (cl > 0.001) {
        vec3 tint = mix(vec3(0.86, 0.9, 1.0), uAccent, exp(-d * 1.7));
        vec3 cloud = mix(tint, vec3(0.98, 0.99, 1.0), 0.9 * uCloudWhite) * (1.0 - mix(0.16, 0.03, uCloudWhite) * body);
        float cover = min(1.0, cl * 0.95);
        color = mix(color, cloud, cover);
        whiteCloud = cover * uCloudWhite;
      }
    }
  }

  // Máscara del texto y de la barra; dentro, se limita el brillo sin tocar el tono.
  float textMask = mix(
    1.0 - smoothstep(uEdge, uEdge + 0.42, uv.x),
    1.0 - smoothstep(uEdge, uEdge + 0.24, uv.y),
    uNarrow
  );
  float barMask = 1.0 - smoothstep(uBar, uBar + 0.14, uv.y);
  float mask = max(textMask, barMask);
  // Una nube blanca ya no llega al texto, así que ahí fuera no se oscurece.
  float dim = mix(mask, barMask, smoothstep(0.0, 0.3, whiteCloud));
  if (dim > 0.001) {
    vec3 lin = toLinear(clamp(color, 0.0, 1.0));
    float lum = luminance(lin);
    if (lum > uMaxLum) {
      vec3 limited = toSrgb(lin * (uMaxLum / max(lum, 1e-5)));
      color = mix(color, limited, dim);
    }
  }

  // Sol: disco, halo y rayos; dentro de la máscara, resplandor suave al 50 %.
  float outMask = 1.0 - mask;
  if (uSunPower > 0.001) {
    float cover = 1.0 - 0.85 * uSunCover;
    float disc = clamp(exp(-d * d * 260.0) * uSunPower * 1.8, 0.0, 0.96) * cover;
    float soft = clamp(exp(-d * d * 260.0) * uSunPower * 0.9, 0.0, 0.48) * cover;
    color = mix(color, uSunCol * vec3(1.08, 1.04, 0.92), mix(disc, soft, mask));
    if (outMask > 0.001) {
      float an = d > 1e-4 ? atan(toSun.y, toSun.x) : 0.0;
      float rays = pow(0.5 + 0.5 * sin(an * 11.0 + uTime * 0.12) * sin(an * 7.0 - uTime * 0.09), 3.0) * uSunPower;
      rays *= 1.0 - uSunCover;
      float halo = uSunPower * (exp(-d * 5.0) * 0.3 + rays * exp(-d * 2.6) * 0.14);
      color += uSunCol * halo * outMask;
    }
  }
  if (outMask > 0.001) color += uSunCol * uSunBoost * exp(-d * 4.5) * 0.45 * outMask;

  // Viñeta y dithering fijo (sin tiempo).
  float vignette = smoothstep(0.35, 0.95, length(uv - 0.5) * 1.25);
  color *= 1.0 - vignette * 0.10;
  color += (h(gl_FragCoord.xy) - 0.5) / 255.0;

  outColor = vec4(color, 1.0);
}
