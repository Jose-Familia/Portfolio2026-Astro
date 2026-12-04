import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initializeCv } from '../src/scripts/cv';
import { readFileSync } from 'node:fs';

describe('Interactive CV', () => {
  let root: HTMLElement;
  const storage = { getItem: vi.fn(), setItem: vi.fn() };
  beforeEach(() => {
    vi.clearAllMocks();
    storage.getItem.mockReturnValue(null);
    document.documentElement.dataset.theme = 'light';
    document.body.innerHTML = `<cv-resume data-cv-theme="tech">
      ${['light', 'tech', 'dark'].map(theme => `<button data-theme-choice="${theme}"><span>${theme}</span></button>`).join('')}
      <a data-cv-download></a><p data-cv-status></p></cv-resume>`;
    root = document.querySelector('cv-resume')!;
  });
  it('restores the CV theme without modifying the portfolio theme', () => {
    storage.getItem.mockReturnValue('dark');
    initializeCv(root, storage);
    expect(root.dataset.cvTheme).toBe('dark');
    expect(root.querySelector('[data-theme-choice="dark"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('a')?.download).toBe('CV_Jose_Rene_Familia_Oscuro.pdf');
    expect(document.documentElement.dataset.theme).toBe('light');
  });
  it('updates the real PDF link, announces and persists a choice', () => {
    initializeCv(root, storage);
    root.querySelector<HTMLElement>('[data-theme-choice="light"] span')!.click();
    expect(root.querySelector('a')?.getAttribute('href')).toBe('/cv/CV_Jose_Rene_Familia_Claro.pdf');
    expect(storage.setItem).toHaveBeenCalledWith('jrf-cv-theme', 'light');
    expect(root.querySelector('[data-cv-status]')?.textContent).toContain('Claro');
  });
  it('supports arrow wraparound, Home and End with focus following selection', () => {
    initializeCv(root, storage);
    const buttons = [...root.querySelectorAll('button')];
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.activeElement).toBe(buttons[2]);
    expect(root.dataset.cvTheme).toBe('dark');
    buttons[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(document.activeElement).toBe(buttons[0]);
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(document.activeElement).toBe(buttons[2]);
  });
  it('works when storage is blocked and cleans up listeners on navigation', () => {
    storage.getItem.mockImplementation(() => { throw new Error('blocked'); });
    storage.setItem.mockImplementation(() => { throw new Error('blocked'); });
    const cleanup = initializeCv(root, storage);
    root.querySelector<HTMLButtonElement>('[data-theme-choice="light"]')!.click();
    expect(root.dataset.cvTheme).toBe('light');
    cleanup();
    root.querySelector<HTMLButtonElement>('[data-theme-choice="dark"]')!.click();
    expect(root.dataset.cvTheme).toBe('light');
  });
  it('falls back safely for unrecognized stored themes', () => {
    storage.getItem.mockReturnValue('invalid');
    initializeCv(root, storage);
    expect(root.dataset.cvTheme).toBe('tech');
    expect(root.querySelector('a')?.download).toBe('CV_Jose_Rene_Familia_Tech.pdf');
  });
  it('ships three actual PDF documents, with no inline binary payload', () => {
    for (const label of ['Claro', 'Tech', 'Oscuro']) {
      expect(readFileSync(`public/cv/CV_Jose_Rene_Familia_${label}.pdf`).subarray(0, 5).toString()).toBe('%PDF-');
    }
    const component = readFileSync('src/components/cv/CvResume.astro', 'utf8');
    expect(component).not.toContain('base64,');
  });
});
