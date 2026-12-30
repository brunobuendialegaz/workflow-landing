/**
 * Devuelve el enlace de una escena y falla al compilar si falta algún dato o no es seguro.
 * @param {string} sceneId
 * @param {unknown} textData
 * @returns {{ label: string, href: string } | null}
 */
export function sceneLink(sceneId, textData) {
  const text = /** @type {{ link?: unknown }} */ (textData ?? {});
  if (text.link === undefined) return null;
  const link = text.link;
  if (typeof link !== 'object' || link === null || Array.isArray(link)) {
    throw new Error(`El "link" de "${sceneId}" en src/content/es.json debe ser un objeto con label y href.`);
  }
  const { label, href } = /** @type {{ label?: unknown, href?: unknown }} */ (link);
  if (typeof label !== 'string' || !label.trim()) {
    throw new Error(`El "link.label" de "${sceneId}" en src/content/es.json debe ser un texto no vacío.`);
  }
  if (typeof href !== 'string' || !href.trim()) {
    throw new Error(`El "link.href" de "${sceneId}" en src/content/es.json debe ser una dirección no vacía.`);
  }
  let url;
  try {
    url = new URL(href);
  } catch {
    throw new Error(`El "link.href" de "${sceneId}" no es una URL válida: ${href}.`);
  }
  if (url.protocol !== 'https:' || !url.hostname) {
    throw new Error(`El "link.href" de "${sceneId}" debe ser una URL https con dominio.`);
  }
  return { label, href };
}
