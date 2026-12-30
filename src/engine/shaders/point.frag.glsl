#version 300 es
precision highp float;

in vec4 vColor;
out vec4 outColor;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float dotShape = exp(-d * d * 3.5);
  outColor = vec4(vColor.rgb, vColor.a * dotShape);
}
