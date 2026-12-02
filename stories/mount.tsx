import { Style } from 'hono/css';
import type { Child } from 'hono/jsx';
import { createRoot } from 'hono/jsx/dom/client';
import type { Root } from 'hono/jsx/dom/client';
import toast from '../src';

let current: Root | undefined;

/**
 * Storybook's HTML renderer expects a DOM node, so render the hono/jsx tree
 * into a fresh element with hono/jsx/dom and hand that element back.
 */
export const mount = (node: Child): HTMLElement => {
  // Only one story is on screen at a time: drop the previous tree and toasts
  current?.unmount();
  toast.remove();

  const el = document.createElement('div');
  el.style.fontFamily = 'system-ui, sans-serif';
  current = createRoot(el);
  current.render(
    <>
      {/* <Style /> is for the stories' own hono/css classes; the toaster
          itself needs no setup */}
      <Style />
      {node}
    </>
  );
  return el;
};
