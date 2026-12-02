import * as honoCss from 'hono/css';

/** `id` of the `<style>` element that holds every hono-hot-toast rule. */
export const STYLE_ID = 'hono-hot-toast';

// A dedicated css context keeps the toaster self-contained: it works whether
// or not the app renders hono/css's own `<Style />`.
const context = honoCss.createCssContext({ id: STYLE_ID });

export const css: typeof honoCss.css = context.css;
export const cx: typeof honoCss.cx = context.cx;
export const keyframes: typeof honoCss.keyframes = context.keyframes;
export const Style: typeof honoCss.Style = context.Style;

/**
 * Cascade layer order, the same as Tailwind CSS v4 declares. The default toast
 * bar styles live in `components`; stating the order here keeps that layer
 * between `base` and `utilities` whichever stylesheet the browser sees first.
 */
export const LAYER_ORDER = '@layer theme, base, components, utilities;';

/**
 * In the browser, hono/css inserts rules into `style#hono-hot-toast`.
 * Create it in `<head>` so it outlives any re-render of the app root.
 * An existing element (e.g. one carrying a CSP nonce) is reused.
 */
export const ensureStyle = () => {
  if (typeof document === 'undefined') {
    return;
  }
  const existing = document.head.querySelector<HTMLStyleElement>(
    `style#${STYLE_ID}`
  );
  if (existing === null) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = LAYER_ORDER;
    document.head.prepend(style);
  } else if (
    // A pre-placed element (e.g. with a CSP nonce) that has no rules yet
    existing.sheet?.cssRules.length === 0 &&
    !existing.textContent.includes(LAYER_ORDER)
  ) {
    existing.textContent = LAYER_ORDER + existing.textContent;
  }
};

ensureStyle();
