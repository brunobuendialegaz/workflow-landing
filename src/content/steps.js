/**
 * Ordena los pasos según los ids del ciclo y falla al compilar si falta o sobra alguno.
 * @param {{ id: string, cycle?: { ids: readonly string[] } }} scene
 * @param {unknown} textData
 * @returns {{ id: string, title: string, body: string }[]}
 */
export function orderedSteps(scene, textData) {
  if (!scene.cycle) return [];
  const ids = scene.cycle.ids;
  const text = /** @type {{ steps?: readonly { id?: string, title?: string, body?: string }[] }} */ (textData ?? {});
  const steps = text.steps ?? [];
  const out = [];
  for (const id of ids) {
    const step = steps.find((candidate) => candidate.id === id);
    if (!step || !step.title?.trim() || !step.body?.trim()) {
      throw new Error(`Falta el paso "${id}" con title y body para "${scene.id}" en src/content/es.json.`);
    }
    out.push({ id, title: step.title, body: step.body });
  }
  if (steps.length !== out.length) {
    throw new Error(`Sobran pasos en "${scene.id}" en src/content/es.json; deben ser: ${ids.join(', ')}.`);
  }
  return out;
}
