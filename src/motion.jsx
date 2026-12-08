import React, {useEffect, useRef} from 'react';

const pointerQuery = '(any-hover: hover) and (any-pointer: fine)';

export function canHover(event) {
  return event.pointerType === 'mouse' && window.matchMedia(pointerQuery).matches;
}

const iconDestinations = [
  {x: 0.13, y: 0.06},
  {x: 0.84, y: 0.08},
  {x: 0.24, y: 0.83},
];

export function HoverNotes({enabled, children, ...props}) {
  const illustration = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    const art = illustration.current;
    const anchors = [...art.querySelectorAll('.note-icon')];
    const notes = anchors.map(anchor => anchor.parentElement);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function measure() {
      const area = art.getBoundingClientRect();
      anchors.forEach((anchor, index) => {
        const bounds = anchor.getBoundingClientRect();
        const destination = iconDestinations[index];
        const rotation = new DOMMatrixReadOnly(getComputedStyle(anchor.parentElement).transform);
        const x = area.left + area.width * destination.x - (bounds.left + bounds.width / 2);
        const y = area.top + area.height * destination.y - (bounds.top + bounds.height / 2);
        // Translate in screen directions despite the rotation of the parent note.
        anchor.style.setProperty('--icon-x', `${x * rotation.a + y * rotation.b}px`);
        anchor.style.setProperty('--icon-y', `${y * rotation.a - x * rotation.b}px`);
      });
    }

    function enter(event) {
      if (!canHover(event) || reducedMotion.matches) return;
      art.dataset.iconsOut = '';
      measure();
    }

    function move(event) {
      if (event.pointerType !== 'mouse' || !art.hasAttribute('data-icons-out')) return;

      const rectangles = notes.map(note => note.getBoundingClientRect());
      notes.forEach((note, index) => {
        const {left, top, width, height} = rectangles[index];
        const x = Math.min(1, Math.max(0, (event.clientX - left) / width));
        const y = Math.min(1, Math.max(0, (event.clientY - top) / height));
        note.style.setProperty('--note-tilt-x', `${(0.5 - y) * 7}deg`);
        note.style.setProperty('--note-tilt-y', `${(x - 0.5) * 9}deg`);
        note.style.setProperty('--light-x', `${x * 100}%`);
        note.style.setProperty('--light-y', `${y * 100}%`);
      });
    }

    function leave() {
      delete art.dataset.iconsOut;
    }

    const observer = new ResizeObserver(measure);
    observer.observe(art);
    art.addEventListener('pointerenter', enter);
    art.addEventListener('pointermove', move);
    art.addEventListener('focus', measure);
    art.addEventListener('pointerleave', leave);
    return () => {
      observer.disconnect();
      leave();
      art.removeEventListener('pointerenter', enter);
      art.removeEventListener('pointermove', move);
      art.removeEventListener('focus', measure);
      art.removeEventListener('pointerleave', leave);
    };
  }, [enabled]);

  return <div ref={illustration} className={enabled ? 'note-art note-art--interactive' : 'note-art'}
    tabIndex={enabled ? 0 : undefined} {...props}>{children}</div>;
}
