// Máquina pura del ciclo de una escena: sin DOM ni reloj.

/** @param {number} a @param {number} b @param {number} x @returns {number} */
function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Estado del ciclo en un instante: paso activo, ida/vuelta, cometa, anillo y brillo.
 * @param {number} time
 * @param {{ ids: readonly string[], stepDuration: number, restDuration: number }} config
 * @param {boolean} reduced
 * @returns {{ step: number, rest: boolean, phase: 'out' | 'back' | 'rest', travel: number, direction: 1 | -1, comet: number, ring: number, ringAngle: number, nodeGain: number }}
 */
export function cycleState(time, config, reduced) {
  if (reduced) {
    return {
      step: -1, rest: true, phase: 'rest', travel: 0, direction: 1,
      comet: 0, ring: 0, ringAngle: 0, nodeGain: 1,
    };
  }
  const count = config.ids.length;
  const stepDuration = config.stepDuration;
  const restDuration = config.restDuration;
  const activeTotal = count * stepDuration;
  const total = activeTotal + restDuration;
  const t = ((time % total) + total) % total;
  // Los tiempos de abajo están escritos para pasos de 3 s y reposo de 2 s.
  const k = stepDuration / 3;
  const r = restDuration / 2;

  if (t >= activeTotal) {
    const u = t - activeTotal;
    return {
      step: -1,
      rest: true,
      phase: 'rest',
      travel: 0,
      direction: 1,
      comet: 0,
      ring: 0,
      ringAngle: time * 0.6,
      nodeGain: smoothstep(0, 0.4 * r, u) * (1 - smoothstep(1.6 * r, 2 * r, u)),
    };
  }

  const step = Math.min(count - 1, Math.floor(t / stepDuration));
  const u = t - step * stepDuration;
  const out = u < 1.5 * k;
  const travel = out ? smoothstep(0, 0.75 * k, u) : 1 - smoothstep(2.25 * k, 3 * k, u);
  const comet = out
    ? smoothstep(0, 0.08 * k, u) * (1 - smoothstep(0.68 * k, 0.92 * k, u))
    : smoothstep(2.2 * k, 2.35 * k, u) * (1 - smoothstep(2.86 * k, 3 * k, u));

  return {
    step,
    rest: false,
    phase: out ? 'out' : 'back',
    travel,
    direction: out ? 1 : -1,
    comet,
    ring: smoothstep(0.65 * k, 0.95 * k, u) * (1 - smoothstep(2.1 * k, 2.35 * k, u)),
    ringAngle: time * 0.6,
    nodeGain: smoothstep(0.55 * k, 0.85 * k, u) * (1 - smoothstep(2.2 * k, 2.55 * k, u)),
  };
}
