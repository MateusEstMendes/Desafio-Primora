import { useEffect } from 'react';

/**
 * Sincroniza o recuo real do teclado virtual no iOS Safari e navegadores móveis
 * via `window.visualViewport` para a variável CSS `--kb-inset`.
 */
export function useVirtualKeyboardInset() {
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    let rafId = 0;

    const syncKeyboardInset = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
        document.documentElement.style.setProperty('--kb-inset', `${inset}px`);
      });
    };

    vv.addEventListener('resize', syncKeyboardInset);
    vv.addEventListener('scroll', syncKeyboardInset);
    syncKeyboardInset();

    return () => {
      cancelAnimationFrame(rafId);
      vv.removeEventListener('resize', syncKeyboardInset);
      vv.removeEventListener('scroll', syncKeyboardInset);
    };
  }, []);
}
