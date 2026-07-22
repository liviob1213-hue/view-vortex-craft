import { useEffect, useRef } from "react";

/**
 * Hook que aplica animação de scroll reveal em um elemento.
 * Usa IntersectionObserver para detectar quando o elemento entra na viewport.
 *
 * @param options.threshold - % do elemento visível para disparar (0-1). Default: 0.15
 * @param options.delay - delay em ms antes da animação iniciar. Default: 0
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  options: { threshold?: number; delay?: number } = {},
) {
  const ref = useRef<T>(null);
  const { threshold = 0.15, delay = 0 } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Starts hidden
    el.classList.add("scroll-reveal");

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (delay > 0) {
            setTimeout(() => el.classList.add("scroll-reveal--visible"), delay);
          } else {
            el.classList.add("scroll-reveal--visible");
          }
          observer.unobserve(el);
        }
      },
      { threshold },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, delay]);

  return ref;
}
