import { describe, expect, it } from 'vitest';
import { siteLinks } from '../src/content/link.js';

const links = {
  portfolio: 'https://bruno-buendia-dev-portfolio.vercel.app/',
  github: 'https://github.com/brunobuendialegaz/workflow-landing',
};
const base = { page: { links }, ui: { github: 'Ver el código en GitHub' } };

describe('enlaces del sitio', () => {
  it('devuelve las dos direcciones válidas', () => {
    expect(siteLinks(base)).toEqual(links);
  });

  it('falla si page.links no es un objeto', () => {
    for (const page of [undefined, {}, { links: null }, { links: [] }, { links: 'https://ejemplo.com' }]) {
      expect(() => siteLinks({ ...base, page })).toThrow(/page\.links/);
    }
  });

  it('falla si falta alguna URL o no es una cadena no vacía', () => {
    for (const key of ['portfolio', 'github']) {
      for (const value of [undefined, 3, '', '   ']) {
        expect(() => siteLinks({ ...base, page: { links: { ...links, [key]: value } } })).toThrow(new RegExp(key));
      }
    }
  });

  it('falla con URL inválida, sin https o sin dominio', () => {
    for (const key of ['portfolio', 'github']) {
      for (const value of ['no-es-url', '/relativa', 'https://', 'http://ejemplo.com', 'mailto:a@b.c']) {
        expect(() => siteLinks({ ...base, page: { links: { ...links, [key]: value } } })).toThrow(new RegExp(key));
      }
    }
  });

  it('falla si ui.github falta o está vacío', () => {
    for (const ui of [undefined, {}, { github: '' }, { github: '   ' }, { github: 3 }]) {
      expect(() => siteLinks({ ...base, ui })).toThrow(/ui\.github/);
    }
  });
});
