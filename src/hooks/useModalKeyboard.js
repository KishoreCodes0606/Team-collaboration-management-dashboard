import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'input, textarea, select, button, [href], [tabindex]:not([tabindex="-1"])';

const getFocusables = (panel) => {
  if (!panel) return [];
  return [...panel.querySelectorAll(FOCUSABLE)].filter(
    (el) => !el.disabled && el.offsetParent !== null
  );
};

/**
 * Shared modal keyboard behavior:
 *  - Escape closes the modal (when `closeOnEscape`)
 *  - on open, focus moves into the panel (first focusable field, else panel)
 *  - Tab / Shift+Tab cycle inside the panel (focus trap)
 *
 * Return the ref and attach it to the modal's INNER panel element:
 *   const panelRef = useModalKeyboard({ isOpen, onClose });
 *   <div className="fixed inset-0 ..."><div ref={panelRef} ...>…</div></div>
 *
 * Call the hook unconditionally (before any early `return null`), since hooks
 * cannot run after conditional returns.
 */
export default function useModalKeyboard({ isOpen, onClose, closeOnEscape = true }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const first = getFocusables(panel)[0];
      (first || panel).focus();
    }, 50);

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && closeOnEscape) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusables = getFocusables(panelRef.current);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, closeOnEscape]);

  return panelRef;
}
