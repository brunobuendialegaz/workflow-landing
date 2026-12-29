#version 300 es
layout(location = 0) in vec4 aPoseA;
layout(location = 1) in vec4 aPoseB;

uniform float uTime;
uniform float uMotion;
uniform float uForm;
uniform float uDpr;
uniform vec2 uOffset;
uniform vec2 uScale;
uniform float uPointSize;
uniform vec2 uParallax;
uniform vec2 uTouch;
uniform float uPush;
uniform float uMix;
uniform float uSpread;
uniform float uTurn;
uniform float uDir;
uniform float uSwirl;
uniform vec3 uGlow0;
uniform vec3 uGlow1;
uniform vec3 uGlow2;

out vec4 vColor;
out float vSoft;

float h(float n) { return fract(sin(n * 91.345) * 47453.5453); }

vec3 turn(vec3 p, float yaw, float pitch) {
  float x = p.x * cos(yaw) + p.z * sin(yaw);
  float z = -p.x * sin(yaw) + p.z * cos(yaw);
  return vec3(x, p.y * cos(pitch) - z * sin(pitch), p.y * sin(pitch) + z * cos(pitch));
}

void main() {
  float id = float(gl_VertexID);
  vec4 pose = mix(aPoseA, aPoseB, uMix);
  float tone = pose.w;
  vec3 p = pose.xyz;

  p += 0.009 * uMotion * mix(1.8, 0.35, tone) * vec3(
    sin(uTime * 0.8 + id * 0.17),
    cos(uTime * 0.65 + id * 0.23),
    sin(uTime * 0.5 + id * 0.31)
  );
  float yaw = sin(uTime * 0.45) * 0.3 * uMotion + uParallax.x * 0.35;
  float pitch = cos(uTime * 0.3) * 0.09 * uMotion - uParallax.y * 0.18;
  p = turn(p, yaw, pitch);
  p.y += sin(uTime * 0.9) * 0.035 * uMotion;

  float f = clamp(uForm * 1.7 - h(id) * 0.7, 0.0, 1.0);
  f = 1.0 - pow(1.0 - f, 3.0);
  vec3 far = vec3((h(id + 1.0) - 0.5) * 4.5, (h(id + 2.0) - 0.5) * 4.5, (h(id + 3.0) - 0.5) * 2.0);
  far = turn(far, (1.0 - f) * 3.0, 0.0);
  p = mix(far, p, f);

  float depth = 2.6 / max(3.2 - p.z, 0.6);
  vec2 ndc = p.xy * depth * uScale + uOffset;
  vec2 s = max(uScale, vec2(1e-4));
  vec2 d = (ndc - uTouch) / s;
  float dist = length(d);
  ndc += normalize(d + vec2(1e-4)) * exp(-dist * dist * 11.0) * 0.22 * uPush * uScale;

  float spread = clamp(uSpread * 1.35 - h(id + 5.0) * 0.35, 0.0, 1.0);
  spread = smoothstep(0.0, 1.0, spread) * uMotion;
  float r = pow(h(id + 11.0), 0.65);
  float ang = h(id + 12.0) * 6.2831853 + uDir * uTurn * uSwirl * (3.0 + 2.5 * (1.0 - r));
  vec2 swirl = vec2(cos(ang) * 1.15, sin(ang) * 1.1) * (0.12 + r * 0.9);
  ndc = mix(ndc, swirl, spread);

  float scanBase = (pose.y - (fract(uTime * 0.22) * 2.0 - 1.0)) * 7.0;
  float scan = exp(-scanBase * scanBase) * uMotion;

  float g = clamp(pose.x * 0.55 + pose.y * 0.6 + 0.5 + 0.18 * sin(uTime * 0.5), 0.0, 1.0);
  vec3 vivid = g < 0.5
    ? mix(uGlow0, uGlow1, g * 2.0)
    : mix(uGlow1, uGlow2, g * 2.0 - 1.0);
  vec3 c = mix(vivid, vec3(1.0, 0.97, 0.93), smoothstep(0.8, 1.0, tone) * 0.7);
  c += scan * 0.6;

  float alpha = mix(0.35, 0.95, tone) * clamp(0.55 + (depth - 0.68) / 0.34 * 0.45, 0.55, 1.0) * (1.0 + scan);
  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = uPointSize * uDpr * depth * mix(0.72, 1.35, tone) * (1.0 + scan * 0.8) * 1.15;
  vColor = vec4(c, min(alpha, 1.0));
  vSoft = 0.0;
}
