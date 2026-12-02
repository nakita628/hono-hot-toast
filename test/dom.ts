import { vi } from 'vite-plus/test';

/** The value, or a failed test naming what was missing. */
export const must = <T>(value: T | null | undefined, what: string): T => {
  if (value === null || value === undefined) {
    throw new Error(`Expected ${what}`);
  }
  return value;
};

export const query = (root: ParentNode, selector: string) =>
  must(root.querySelector<HTMLElement>(selector), `an element for ${selector}`);

export const queryAll = (root: ParentNode, selector: string) => [
  ...root.querySelectorAll<HTMLElement>(selector),
];

/** The message element (`role="status"`) of the toast showing `text`. */
export const statusOf = (root: ParentNode, text: string) =>
  must(
    queryAll(root, '[role="status"]').find((el) => el.textContent === text),
    `a toast saying "${text}"`
  );

/** The toast bar around that message. */
export const barOf = (root: ParentNode, text: string) =>
  must(statusOf(root, text).parentElement, `a bar around "${text}"`);

/** The positioned wrapper around that bar. */
export const wrapperOf = (root: ParentNode, text: string) =>
  must(barOf(root, text).parentElement, `a wrapper around "${text}"`);

/** happy-dom has no layout: give every element a size so toasts get positioned. */
export const mockLayout = (height: number) =>
  vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 300, height));

/** The rules hono/css has inserted into a `<style>` element, as text. */
export const cssRulesOf = (styleId: string) => {
  const style = document.head.querySelector<HTMLStyleElement>(
    `style#${styleId}`
  );
  return [
    ...must(style?.sheet, `a stylesheet in style#${styleId}`).cssRules,
  ].map((rule) => rule.cssText);
};
