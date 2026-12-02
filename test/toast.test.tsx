import type { Child } from 'hono/jsx';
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
import toast, { resolveValue, ToastBar, Toaster, useToaster } from '../src';
import { STYLE_ID } from '../src/components/style';
import {
  barOf,
  cssRulesOf,
  mockLayout,
  query,
  queryAll,
  statusOf,
  wrapperOf,
} from './dom';

const TOAST_DURATION = 1000;
const REMOVE_DELAY = 1000;

let root: HTMLElement;
let domRoot: Root;

/** Let hono/jsx commit pending renders and effects, and advance the clock. */
const wait = (ms = 20) => vi.advanceTimersByTimeAsync(ms);

const mount = async (node: Child) => {
  domRoot.render(node);
  await wait();
};

const toaster = () => query(root, '[data-hht-toaster]');

/** Everything in a bar except its message, i.e. the icon. */
const iconCount = (text: string) => barOf(toaster(), text).children.length - 1;

const offsetOf = (text: string) => wrapperOf(toaster(), text).style.transform;

const HeadlessNotifications = () => {
  const { toasts, handlers } = useToaster();
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- hovering the list pauses the timers; nothing here is a control
    <ul onMouseEnter={handlers.startPause} onMouseLeave={handlers.endPause}>
      {toasts
        .filter((t) => t.visible)
        .map((t) => (
          <li key={t.id} {...t.ariaProps}>
            {resolveValue(t.message, t)}
          </li>
        ))}
    </ul>
  );
};

beforeEach(() => {
  vi.useFakeTimers();
  mockLayout(40);
  root = document.createElement('div');
  document.body.append(root);
  domRoot = createRoot(root);
});

afterEach(async () => {
  toast.remove();
  await wait();
  domRoot.unmount();
  root.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('<Toaster />', () => {
  it('renders nothing but the container until a toast is created', async () => {
    await mount(<Toaster />);
    expect(toaster().children).toHaveLength(0);
  });

  it('shows a toast with its message and aria props', async () => {
    await mount(<Toaster />);
    toast('Hello hono');
    await wait();

    const status = statusOf(toaster(), 'Hello hono');
    expect(status.getAttribute('role')).toBe('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
  });

  it('shows toasts created before the toaster was mounted', async () => {
    toast('Early bird');
    await mount(<Toaster />);
    expect(toaster().textContent).toContain('Early bird');
  });

  it('injects its rules into a dedicated <style> element', async () => {
    await mount(<Toaster />);
    toast.success('Styled');
    await wait();

    expect(cssRulesOf(STYLE_ID).length).toBeGreaterThan(0);
    // Layer order, so Tailwind v4 utilities can override the default bar
    expect(query(document.head, `style#${STYLE_ID}`).textContent).toContain(
      '@layer theme, base, components, utilities;'
    );
    expect(barOf(toaster(), 'Styled').className).toMatch(/css-\d+/u);
  });

  it('renders icons for success, error and loading, none for blank', async () => {
    await mount(<Toaster />);

    toast('blank');
    toast.success('success');
    toast.error('error');
    toast.loading('loading');
    toast('emoji', { icon: '🔥' });
    await wait();

    expect(iconCount('blank')).toBe(0);
    expect(iconCount('success')).toBe(1);
    expect(iconCount('error')).toBe(1);
    expect(iconCount('loading')).toBe(1);
    expect(toaster().textContent).toContain('🔥');
  });

  it('dismisses after the duration, then removes after the delay', async () => {
    await mount(<Toaster />);
    toast('Bye', { duration: TOAST_DURATION, removeDelay: REMOVE_DELAY });
    await wait();
    expect(toaster().textContent).toContain('Bye');

    await wait(TOAST_DURATION);
    // Dismissed: still in the DOM while the exit animation plays
    expect(toaster().textContent).toContain('Bye');

    await wait(REMOVE_DELAY + 50);
    expect(toaster().textContent).not.toContain('Bye');
  });

  it('pauses the timers while the pointer is over the toaster', async () => {
    await mount(<Toaster />);
    toast('Sticky', { duration: TOAST_DURATION, removeDelay: 1 });
    await wait();

    toaster().dispatchEvent(new MouseEvent('mouseenter'));
    await wait(TOAST_DURATION * 3);
    expect(toaster().textContent).toContain('Sticky');

    toaster().dispatchEvent(new MouseEvent('mouseleave'));
    await wait(TOAST_DURATION + 100);
    expect(toaster().textContent).not.toContain('Sticky');
  });

  it('updates a toast in place when the same id is reused', async () => {
    await mount(<Toaster />);
    const id = toast.loading('Saving...');
    await wait();
    toast.success('Saved!', { id });
    await wait();

    expect(queryAll(toaster(), '[role="status"]')).toHaveLength(1);
    expect(toaster().textContent).toContain('Saved!');
  });

  it('toast.remove() removes immediately', async () => {
    await mount(<Toaster />);
    const id = toast('one');
    toast('two');
    await wait();

    toast.remove(id);
    await wait();
    expect(toaster().textContent).toBe('two');

    toast.remove();
    await wait();
    expect(toaster().children).toHaveLength(0);
  });

  it('stacks toasts by offsetting them with their measured height', async () => {
    await mount(<Toaster gutter={10} />);
    toast('first');
    await wait();
    toast('second');
    await wait();

    // Newest toast sits on top, older one is pushed down by height + gutter
    expect(offsetOf('second')).toBe('translateY(0px)');
    expect(offsetOf('first')).toBe('translateY(50px)');
  });

  it('reverseOrder puts the newest toast at the end of the stack', async () => {
    await mount(<Toaster reverseOrder gutter={10} />);
    toast('first');
    await wait();
    toast('second');
    await wait();

    expect(offsetOf('first')).toBe('translateY(0px)');
    expect(offsetOf('second')).toBe('translateY(50px)');
  });

  it('stacks upwards from the bottom edge for bottom positions', async () => {
    await mount(<Toaster position="bottom-right" gutter={10} />);
    toast('first');
    await wait();
    toast('second');
    await wait();

    expect(offsetOf('second')).toBe('translateY(0px)');
    expect(offsetOf('first')).toBe('translateY(-50px)');
    expect(wrapperOf(toaster(), 'first').style.bottom).toBe('0px');
    expect(wrapperOf(toaster(), 'first').style.justifyContent).toBe('flex-end');
  });

  it('stacks each position separately when toasts override it', async () => {
    await mount(<Toaster />);
    toast('top one');
    toast('bottom one', { position: 'bottom-left' });
    await wait();

    expect(offsetOf('top one')).toBe('translateY(0px)');
    expect(wrapperOf(toaster(), 'top one').style.top).toBe('0px');
    expect(offsetOf('bottom one')).toBe('translateY(0px)');
    expect(wrapperOf(toaster(), 'bottom one').style.bottom).toBe('0px');
  });

  it('applies className, style and toastOptions defaults', async () => {
    await mount(
      <Toaster
        toastOptions={{
          className: 'from-defaults',
          success: { style: { background: 'green' } },
        }}
      />
    );
    toast.success('themed', { style: { color: 'white' } });
    toast('own class', { className: 'mine' });
    await wait();

    const themed = barOf(toaster(), 'themed');
    expect(themed.classList.contains('from-defaults')).toBe(true);
    expect(themed.style.background).toBe('green');
    expect(themed.style.color).toBe('white');
    expect(barOf(toaster(), 'own class').classList.contains('mine')).toBe(true);
  });

  it('keeps the same bar element when another toast changes', async () => {
    await mount(<Toaster />);
    toast('steady', { duration: Infinity });
    await wait();
    const before = barOf(toaster(), 'steady');
    const style = before.getAttribute('style');

    toast('newcomer');
    await wait();

    expect(barOf(toaster(), 'steady')).toBe(before);
    expect(before.getAttribute('style')).toBe(style);
  });

  it('renders custom toasts without the default bar', async () => {
    await mount(<Toaster />);
    toast.custom(<div id="custom">Custom JSX</div>);
    toast.custom((t) => <div id="fn">id:{t.id}</div>);
    await wait();

    expect(query(root, '#custom').textContent).toBe('Custom JSX');
    expect(query(root, '#fn').textContent).toMatch(/^id:\d+$/u);
    expect(queryAll(toaster(), '[role="status"]')).toHaveLength(0);
  });

  it('supports render-prop children and a customised <ToastBar />', async () => {
    await mount(
      <Toaster>
        {(t) => (
          <ToastBar toast={t}>
            {({ icon, message }) => (
              <>
                {icon}
                {message}
                <button
                  type="button"
                  onClick={() => {
                    toast.dismiss(t.id);
                  }}
                >
                  close
                </button>
              </>
            )}
          </ToastBar>
        )}
      </Toaster>
    );
    toast('closable', { duration: Infinity, removeDelay: 1 });
    await wait();

    query(toaster(), 'button').click();
    await wait(50);
    expect(toaster().textContent).not.toContain('closable');
  });

  it('keeps toasters with different ids separate', async () => {
    await mount(
      <>
        <Toaster />
        <Toaster toasterId="other" />
      </>
    );
    toast('default one');
    toast('other one', { toasterId: 'other' });
    await wait();

    const first = query(root, '[data-hht-toaster=""]');
    const second = query(root, '[data-hht-toaster="other"]');
    expect(first.textContent).toBe('default one');
    expect(second.textContent).toBe('other one');

    toast.dismissAll('other');
    await wait(REMOVE_DELAY + 50);
    expect(first.textContent).toBe('default one');
    expect(second.textContent).toBe('');
  });
});

describe('toast.promise()', () => {
  it('goes from loading to success', async () => {
    await mount(<Toaster />);
    const { promise, resolve } = Promise.withResolvers<string>();

    const returned = toast.promise(promise, {
      loading: 'Loading',
      success: (value) => `Got ${value}`,
      error: 'Failed',
    });
    await wait();
    expect(toaster().textContent).toContain('Loading');

    resolve('data');
    await wait();
    await expect(returned).resolves.toBe('data');
    expect(toaster().textContent).toContain('Got data');
    expect(queryAll(toaster(), '[role="status"]')).toHaveLength(1);
  });

  it('goes from loading to error, and hands the rejection back', async () => {
    await mount(<Toaster />);
    const { promise, reject } = Promise.withResolvers<string>();

    const returned = toast.promise(() => promise, {
      loading: 'Loading',
      success: 'Done',
      error: (error: Error) => `Failed: ${error.message}`,
    });
    reject(new Error('nope'));

    await expect(returned).rejects.toThrow('nope');
    await wait();
    expect(toaster().textContent).toContain('Failed: nope');
  });

  it('dismisses the loading toast when an outcome has no message', async () => {
    await mount(<Toaster />);
    const { promise, resolve } = Promise.withResolvers<string>();

    void toast.promise(promise, { loading: 'Loading' });
    await wait();
    expect(toaster().textContent).toContain('Loading');

    resolve('data');
    await wait(REMOVE_DELAY + 50);
    expect(toaster().children).toHaveLength(0);
  });
});

describe('useToaster() (headless)', () => {
  it('drives a fully custom UI', async () => {
    await mount(<HeadlessNotifications />);
    toast('headless', { duration: TOAST_DURATION });
    await wait();
    expect(query(root, 'li').textContent).toBe('headless');

    await wait(TOAST_DURATION);
    expect(queryAll(root, 'li')).toHaveLength(0);
  });
});
