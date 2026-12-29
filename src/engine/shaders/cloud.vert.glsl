#version 300 es
layout(location = 0) in vec4 aPose;

uniform float uTime;
uniform float uMotion;
uniform vec2 uOffset;
uniform vec2 uScale;
uniform float uPointSize;

out float vTone;
out float vDepth;

void main() {
  vec3 pos = aPose.xyz;
  float tone = aPose.w;
  float id = float(gl_VertexID);

  // Micro-deriva individual: el halo respira más que los bordes nítidos.
  float breathe = mix(1.8, 0.35, tone) * uMotion;
  pos.x += sin(uTime * 0.8 + id * 0.17) * 0.009 * breathe;
  pos.y += cos(uTime * 0.65 + id * 0.23) * 0.009 * breathe;
  pos.z += sin(uTime * 0.5 + id * 0.31) * 0.009 * breathe;

  // Balanceo 3D lento del conjunto.
  float yaw = sin(uTime * 0.35) * 0.09 * uMotion;
  float pitch = cos(uTime * 0.27) * 0.035 * uMotion;
  float cy = cos(yaw);
  float sy = sin(yaw);
  float x1 = pos.x * cy + pos.z * sy;
  float z1 = -pos.x * sy + pos.z * cy;
  float cp = cos(pitch);
  float sp = sin(pitch);
  float y2 = pos.y * cp - z1 * sp;
  float z2 = pos.y * sp + z1 * cp;
  pos = vec3(x1, y2, z2);

  float depth = 2.6 / max(3.2 - pos.z, 0.6);
  vec2 projected = pos.xy * depth;
  gl_Position = vec4(projected * uScale + uOffset, 0.0, 1.0);
  gl_PointSize = clamp(uPointSize * depth * mix(0.72, 1.35, tone), 1.5, 9.0);
  vTone = tone;
  vDepth = clamp(0.55 + (depth - 0.68) / 0.34 * 0.45, 0.55, 1.0);
}
