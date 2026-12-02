import { createRoot } from 'hono/jsx/dom/client';
import type { Root } from 'hono/jsx/dom/client';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';
import { barOf, cssRulesOf, mockLayout, must, wrapperOf } from './dom';

/**
 * `prefers-reduced-motion` is read once and cached, so each test loads a fresh
 * copy of the library after mocking matchMedia.
 */
const load = async (reducedMotion: boolean) => {
  vi.resetModules();
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: reducedMotion, media: query }))
  );
  const mod = await import('../src');
  const { STYLE_ID } = await import('../src/components/style');
  return { toast: mod.default, Toaster: mod.Toaster, STYLE_ID };
};

let container: HTMLElement;
let root: Root;

const flush = () => vi.advanceTimersByTimeAsync(40);

const bar = (text: string) => barOf(container, text);

/** The @keyframes body driving the bar's animation, read from the stylesheet. */
const keyframesOf = (el: HTMLElement, styleId: string) => {
  const rules = cssRulesOf(styleId);
  const classRule = must(
    rules.find((r) =>
      [...el.classList].some(
        (c) => r.startsWith(`.${c} `) || r.startsWith(`.${c}{`)
      )
    ),
    'a rule for one of the bar classes'
  );
  const name = must(
    /animation:\s*(?<name>css-\d+)/u.exec(classRule)?.groups?.name,
    'an animation name'
  );
  return must(
    rules.find((r) => r.startsWith(`@keyframes ${name}`)),
    `@keyframes ${name}`
  );
};

beforeEach(() => {
  vi.useFakeTimers();
  mockLayout(40);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await vi.runOnlyPendingTimersAsync();
  root.unmount();
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('animations', () => {
  it('slides in from the top and out to the top for top positions', async () => {
    const { toast, Toaster, STYLE_ID } = await load(false);
    root.render(<Toaster position="top-center" />);
    await flush();
    const id = toast('top', { duration: Infinity });
    await flush();

    expect(keyframesOf(bar('top'), STYLE_ID)).toContain(
      'translate3d(0,-200%,0)'
    );

    toast.dismiss(id);
    await flush();
    expect(keyframesOf(bar('top'), STYLE_ID)).toContain(
      'translate3d(0,-150%,-1px)'
    );
    toast.remove();
  });

  it('slides in from the bottom and out to the bottom for bottom positions', async () => {
    const { toast, Toaster, STYLE_ID } = await load(false);
    root.render(<Toaster position="bottom-center" />);
    await flush();
    const id = toast('bottom', { duration: Infinity });
    await flush();

    expect(keyframesOf(bar('bottom'), STYLE_ID)).toContain(
      'translate3d(0,200%,0)'
    );

    toast.dismiss(id);
    await flush();
    expect(keyframesOf(bar('bottom'), STYLE_ID)).toContain(
      'translate3d(0,150%,-1px)'
    );
    toast.remove();
  });

  it('only fades, and drops the position transition, with prefers-reduced-motion', async () => {
    const { toast, Toaster, STYLE_ID } = await load(true);
    root.render(<Toaster />);
    await flush();
    const id = toast('calm', { duration: Infinity });
    await flush();

    const wrapper = wrapperOf(container, 'calm');
    expect(wrapper.style.transition).toBe('');
    expect(keyframesOf(bar('calm'), STYLE_ID)).not.toContain('translate3d');
    expect(keyframesOf(bar('calm'), STYLE_ID)).toContain('opacity');

    toast.dismiss(id);
    await flush();
    expect(keyframesOf(bar('calm'), STYLE_ID)).not.toContain('translate3d');
    toast.remove();
  });

  it('keeps the position transition without prefers-reduced-motion', async () => {
    const { toast, Toaster } = await load(false);
    root.render(<Toaster />);
    await flush();
    toast('lively', { duration: Infinity });
    await flush();

    expect(wrapperOf(container, 'lively').style.transition).toContain('230ms');
    toast.remove();
  });
});
