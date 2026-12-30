/**
 * Devuelve las direcciones de la marca y del código, y falla al compilar si no son https
 * o si falta la etiqueta de GitHub.
 * @param {unknown} textData
 * @returns {{ portfolio: string, github: string }}
 */
export function siteLinks(textData) {
  const data = /** @type {{ page?: { links?: unknown }, ui?: { github?: unknown } }} */ (textData ?? {});
  const links = data.page?.links;
  if (typeof links !== 'object' || links === null || Array.isArray(links)) {
    throw new Error('El "page.links" de src/content/es.json debe ser un objeto con portfolio y github.');
  }
  const { portfolio, github } = /** @type {{ portfolio?: unknown, github?: unknown }} */ (links);
  const label = data.ui?.github;
  if (typeof label !== 'string' || !label.trim()) {
    throw new Error('El "ui.github" de src/content/es.json debe ser un texto no vacío.');
  }
  return {
    portfolio: httpsUrl('page.links.portfolio', portfolio),
    github: httpsUrl('page.links.github', github),
  };
}

/**
 * @param {string} name
 * @param {unknown} value
 * @returns {string}
 */
function httpsUrl(name, value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`El "${name}" de src/content/es.json debe ser una dirección no vacía.`);
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`El "${name}" de src/content/es.json no es una URL válida: ${value}.`);
  }
  if (url.protocol !== 'https:' || !url.hostname) {
    throw new Error(`El "${name}" de src/content/es.json debe ser una URL https con dominio.`);
  }
  return value;
}
