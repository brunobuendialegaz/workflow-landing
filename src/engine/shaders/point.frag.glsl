#version 300 es
precision highp float;

in vec4 vColor;
in float vSoft;
out vec4 outColor;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float dotShape = exp(-d * d * 3.5);
  float ring = (1.0 - smoothstep(0.55, 1.0, d)) * (0.55 + 0.45 * smoothstep(0.4, 0.85, d));
  float mask = mix(dotShape, ring, vSoft);
  outColor = vec4(vColor.rgb, vColor.a * mask);
}
