#version 300 es
precision highp float;

uniform highp int uKind;
uniform float uDpr;
uniform float uCover;

in float vMask;
in float vTone;
in vec2 vParam;
in float vSize;

out vec4 outColor;

float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0);
  return length(p - a - ab * h);
}

void main() {
  vec2 local = (gl_PointCoord - 0.5) * 2.0 * vSize; // px CSS, y hacia abajo
  float aa = 0.5 / uDpr;
  vec3 prem = vec3(0.0);
  float cov = 0.0;

  if (uKind == 0) { // dew
    float rh = vParam.x;
    float r = length(local);
    float aH = 0.25 * vTone * max(0.0, 1.0 - r / rh);
    float aC = vTone * (1.0 - smoothstep(1.2 - aa, 1.2 + aa, r));
    vec3 halo = vec3(150.0, 230.0, 255.0) / 255.0;
    vec3 core = vec3(220.0, 245.0, 255.0) / 255.0;
    prem = halo * aH + core * aC;
    cov = min(1.0, aH + aC);
  } else if (uKind == 1) { // dust
    float r = vParam.x;
    float a = vTone * (1.0 - smoothstep(r - aa, r + aa, length(local)));
    vec3 c = vec3(255.0, 214.0, 140.0) / 255.0;
    prem = c * a;
    cov = a;
  } else if (uKind == 2) { // seeds
    float r = vParam.x;
    float turn = vParam.y;
    vec2 p = local;
    float a0 = -1.5707963 + turn;
    // La diferencia de ángulos se envuelve a ±π: sin esto se pierden los pelos de la izquierda al girar.
    float diff = atan(p.y, p.x + 1e-5) - a0;
    diff -= 6.2831853 * floor(diff / 6.2831853 + 0.5);
    float ang = a0 + clamp(round(diff / 0.38), -4.0, 4.0) * 0.38;
    vec2 dir = vec2(cos(ang), sin(ang));
    float dHair = sdSeg(p, vec2(0.0), dir * r);
    float dTip = length(p - dir * r) - 0.8;
    vec2 stemEnd = vec2(-turn * 8.0, r * 0.9);
    float dStem = sdSeg(p, vec2(0.0), stemEnd);
    float dSeed = length(p - stemEnd) - 1.4;
    float hair = 0.55 * (1.0 - smoothstep(0.35 - aa, 0.35 + aa, dHair));
    float tip = 0.8 * (1.0 - smoothstep(-aa, aa, dTip));
    float stem = 0.55 * (1.0 - smoothstep(0.35 - aa, 0.35 + aa, dStem));
    float seed = 1.0 - smoothstep(-aa, aa, dSeed);
    float aW = max(hair, tip);
    float aB = max(stem, seed);
    vec3 white = vec3(1.0);
    vec3 beige = vec3(210.0, 190.0, 150.0) / 255.0;
    cov = aB + aW * (1.0 - aB);
    prem = beige * aB + white * aW * (1.0 - aB);
  } else if (uKind == 3) { // flare
    float r = vParam.x;
    float ci = vParam.y;
    vec2 p = local;
    // Lados planos arriba y abajo: las puntas quedan a r y caben en el punto.
    float hex = max(abs(p.y), abs(p.y) * 0.5 + abs(p.x) * 0.8660254) - r * 0.8660254;
    float a = 0.09 * (1.0 - smoothstep(-aa, aa, hex));
    vec3 c = ci < 0.5 ? vec3(255.0, 240.0, 190.0) / 255.0
      : ci < 1.5 ? vec3(150.0, 230.0, 255.0) / 255.0
      : vec3(180.0, 255.0, 200.0) / 255.0;
    prem = c * a;
    cov = a;
  } else if (uKind == 4) { // birds
    float s = vParam.x;
    float flap = vParam.y;
    vec2 p = local;
    vec2 q = vec2(abs(p.x), p.y);
    float cY = -flap * 0.4 - s * 0.2;
    vec2 prev = vec2(0.0);
    float best = 1e9;
    for (int i = 1; i <= 6; i++) {
      float f = float(i) / 6.0;
      vec2 cur = vec2((0.8 * f * (1.0 - f) + f * f) * s, 2.0 * f * (1.0 - f) * cY - f * f * flap);
      best = min(best, sdSeg(q, prev, cur));
      prev = cur;
    }
    float hw = s * 0.1;
    float a = 0.8 * (1.0 - smoothstep(hw - aa, hw + aa, best));
    vec3 c = vec3(30.0, 14.0, 40.0) / 255.0;
    prem = c * a;
    cov = a;
  } else { // fireflies
    float r = length(local);
    float aH = 0.45 * vTone * max(0.0, 1.0 - r / 11.0);
    float aC = (0.15 + 0.85 * vTone) * (1.0 - smoothstep(1.6 - aa, 1.6 + aa, r));
    vec3 halo = vec3(210.0, 255.0, 120.0) / 255.0;
    vec3 core = vec3(240.0, 255.0, 180.0) / 255.0;
    prem = halo * aH + core * aC;
    cov = min(1.0, aH + aC);
  }

  outColor = vec4(prem * vMask, cov * vMask * uCover);
}
