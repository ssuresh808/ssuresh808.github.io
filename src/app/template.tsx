'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** An element the stylesheet is still hiding: marked for the reveal animation and not yet shown. */
const PENDING = '[data-reveal]:not(.is-visible)';
/** How long an element may wait to scroll into view before it is shown anyway. */
const SAFETY_NET_MS = 2500;

/**
 * Wraps the pages and runs the reveal-on-scroll animation for their elements.
 *
 * Once JavaScript is running, the stylesheet hides every [data-reveal] element until it carries
 * `is-visible`, so an element this component never hears about stays invisible for good. Being
 * mounted is not enough to hear about all of them: a root template is not remounted when navigation
 * stays inside one top-level segment (from /projects/lifelens/ back to /projects/), and client
 * components mount new elements long after the first render (the project filter). So it watches
 * its subtree and starts the reveal for every such element whenever it appears.
 */
export default function Template({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.add('js');
    const root = ref.current;
    if (!root) return;

    const show = (el: Element) => el.classList.add('is-visible');
    const timers = new Set<number>();
    const onScroll: IntersectionObserver | null =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries, observer) => {
              for (const entry of entries) {
                if (entry.isIntersecting) {
                  show(entry.target);
                  observer.unobserve(entry.target);
                }
              }
            },
            { threshold: 0.08, rootMargin: '0px 0px -5% 0px' },
          )
        : null;

    /** Starts the reveal for every element still hidden in `scope`, the scope itself included. */
    const wire = (scope: Element) => {
      const targets = [...(scope.matches(PENDING) ? [scope] : []), ...scope.querySelectorAll(PENDING)];
      if (targets.length === 0) return;
      if (!onScroll) {
        targets.forEach(show);
        return;
      }
      targets.forEach((el) => onScroll.observe(el));
      // Safety net: whatever has not scrolled into view yet becomes visible anyway after a few seconds.
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        for (const el of targets) {
          show(el);
          onScroll.unobserve(el);
        }
      }, SAFETY_NET_MS);
      timers.add(timer);
    };

    wire(root);
    const onMount = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) wire(node);
        });
      }
    });
    onMount.observe(root, { childList: true, subtree: true });

    return () => {
      onMount.disconnect();
      onScroll?.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  return (
    <div ref={ref} className="page-enter">
      {children}
    </div>
  );
}
