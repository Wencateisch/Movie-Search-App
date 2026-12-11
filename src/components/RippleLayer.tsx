import { useEffect } from 'react';
import { settingsStore } from '../lib/store';

/**
 * One global pointer listener gives every tappable surface a liquid ripple,
 * and keeps a specular highlight following the cursor across glass panels.
 * Using delegated events keeps the React tree free of per-button wrappers.
 */
export function RippleLayer() {
  useEffect(() => {
    let hoveredGlass: HTMLElement | null = null;
    let frame = 0;
    let lastEvent: PointerEvent | null = null;

    const paintSpecular = () => {
      frame = 0;
      const event = lastEvent;
      if (!event || !hoveredGlass) return;
      const rect = hoveredGlass.getBoundingClientRect();
      hoveredGlass.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      hoveredGlass.style.setProperty('--my', `${event.clientY - rect.top}px`);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-ripple]');
      if (!target || target.hasAttribute('disabled') || target.getAttribute('aria-disabled') === 'true') return;
      if (settingsStore.get().reduceMotion) return;

      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.1;
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      const core = document.createElement('span');
      core.className = 'ripple';
      core.style.setProperty('--x', `${x}px`);
      core.style.setProperty('--y', `${y}px`);
      core.style.setProperty('--size', `${size}px`);

      const wave = document.createElement('span');
      wave.className = 'ripple ripple--wave';
      wave.style.setProperty('--x', `${x}px`);
      wave.style.setProperty('--y', `${y}px`);
      wave.style.setProperty('--size', `${size}px`);

      target.appendChild(core);
      target.appendChild(wave);
      window.setTimeout(() => {
        core.remove();
        wave.remove();
      }, 1000);

      // A barely-there bloom makes the whole tap feel alive.
      if (target.dataset.bloom === 'true') {
        const bloom = document.createElement('span');
        bloom.className = 'tap-bloom';
        bloom.style.left = `${event.clientX}px`;
        bloom.style.top = `${event.clientY}px`;
        document.body.appendChild(bloom);
        window.setTimeout(() => bloom.remove(), 700);
      }
    };

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const glass = (event.target as HTMLElement | null)?.closest<HTMLElement>('.specular');
      hoveredGlass = glass ?? null;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !hoveredGlass) return;
      lastEvent = event;
      if (!frame) frame = requestAnimationFrame(paintSpecular);
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointermove', onPointerMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
