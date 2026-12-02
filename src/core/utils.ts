export const genId = (() => {
  let count = 0;
  return () => {
    count += 1;
    return count.toString();
  };
})();

export const prefersReducedMotion = (() => {
  // Cache result
  let shouldReduceMotion: boolean | undefined;

  return () => {
    if (
      shouldReduceMotion === undefined &&
      typeof globalThis.matchMedia === 'function'
    ) {
      shouldReduceMotion = globalThis.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
    }
    return shouldReduceMotion === true;
  };
})();
