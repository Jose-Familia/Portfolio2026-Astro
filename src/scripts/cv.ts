export const cvThemes = {
  light: { label: 'Claro', file: 'CV_Jose_Rene_Familia_Claro.pdf' },
  tech: { label: 'Tech', file: 'CV_Jose_Rene_Familia_Tech.pdf' },
  dark: { label: 'Oscuro', file: 'CV_Jose_Rene_Familia_Oscuro.pdf' },
} as const;

type CvTheme = keyof typeof cvThemes;
const isTheme = (value: unknown): value is CvTheme =>
  typeof value === 'string' && Object.hasOwn(cvThemes, value);

/** Each CV instance owns its listeners; Astro disconnects it when navigating away. */
export function initializeCv(root: HTMLElement, storage?: Pick<Storage, 'getItem' | 'setItem'>) {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-theme-choice]')];
  const download = root.querySelector<HTMLAnchorElement>('[data-cv-download]');
  const status = root.querySelector<HTMLElement>('[data-cv-status]');
  let saved: string | null = null;
  try {
    storage ??= window.localStorage;
    saved = storage.getItem('jrf-cv-theme');
  } catch { /* The default theme and download work without browser storage. */ }

  function select(theme: CvTheme, announce = true) {
    root.dataset.cvTheme = theme;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme)));
    if (download) {
      download.href = `/cv/${cvThemes[theme].file}`;
      download.download = cvThemes[theme].file;
      download.setAttribute('aria-label', `Descargar CV en PDF, tema ${cvThemes[theme].label}`);
    }
    if (status && announce) status.textContent = `Tema ${cvThemes[theme].label}. PDF preparado para descargar.`;
  }
  function activate(button: HTMLButtonElement) {
    const theme = button.dataset.themeChoice;
    if (!isTheme(theme)) return;
    select(theme);
    try { storage?.setItem('jrf-cv-theme', theme); } catch { /* Optional persistence. */ }
  }
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('[data-theme-choice]');
    if (button && root.contains(button)) activate(button);
  };
  const onKeydown = (event: KeyboardEvent) => {
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
    activate(buttons[next]);
  };
  select(isTheme(saved) ? saved : 'tech', false);
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKeydown);
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('keydown', onKeydown);
  };
}
