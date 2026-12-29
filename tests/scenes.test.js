import { describe, expect, it } from 'vitest';
import { scenes, slots } from '../src/scenes/index.js';

describe('scenes', () => {
  it('respeta el orden de slots', () => {
    const expected = slots.filter((id) => scenes.some((scene) => scene.id === id));
    expect(scenes.map((scene) => scene.id)).toEqual(expected);
  });

  it('todos sus ids están en slots', () => {
    for (const scene of scenes) {
      expect(slots).toContain(scene.id);
    }
  });
});
