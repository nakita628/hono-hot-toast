/**
 * Port of react-hot-toast's own test suite (test/toast.test.tsx and
 * test/store.test.tsx on `main`), one test per upstream test with the same
 * name, to check behavioural parity.
 *
 * Only the harness differs: hono/jsx/dom instead of React Testing Library,
 * and timers are advanced asynchronously because hono/jsx commits renders in
 * microtasks and runs effects in an animation frame.
 */
import { useEffect, useState } from 'hono/jsx';
import type { Child } from 'hono/jsx';
import { createRoot } from 'hono/jsx/dom/client';
import type { Root } from 'hono/jsx/dom/client';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vite-plus/test';
import toast, { resolveValue, Toaster, ToastIcon } from '../src';
import { defaultTimeouts, useStore } from '../src/core/store';
import { REMOVE_DELAY } from '../src/core/use-toaster';
import { must, query, queryAll } from './dom';

let container: HTMLElement;
let root: Root;

/** Time for hono/jsx to commit a render and run its effects. */
const FLUSH = 40;

const waitTime = (time: number) => vi.advanceTimersByTimeAsync(time + FLUSH);
const flush = () => vi.advanceTimersByTimeAsync(FLUSH);

const render = async (node: Child) => {
  root.render(node);
  await flush();
};

const ownText = (el: Element) =>
  [...el.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent)
    .join('');

/** Deepest element whose text matches, like Testing Library's queryByText. */
const queryByText = (matcher: string | RegExp): HTMLElement | null => {
  const matches = (text: string) =>
    typeof matcher === 'string' ? text.trim() === matcher : matcher.test(text);
  return queryAll(container, '*').find((el) => matches(ownText(el))) ?? null;
};

const getByText = (matcher: string | RegExp) =>
  must(queryByText(matcher), `an element with text ${matcher}`);

const getButton = (name: RegExp) =>
  must(
    queryAll(container, 'button').find((b) => name.test(b.textContent)),
    `a button named ${name}`
  );

const click = async (el: HTMLElement) => {
  el.click();
  await flush();
};

const MyComponent = () => {
  const [success, setSuccess] = useState(false);
  useEffect(() => {
    toast.success('Success toast');
    setSuccess(true);
  }, []);

  return success ? <div>MyComponent finished</div> : null;
};

const Subscriber = ({ name }: { name: string }) => {
  const { toasts } = useStore();
  return <div>{`${name}:${toasts.length}`}</div>;
};

beforeEach(() => {
  // Tests should run in serial for improved isolation
  // To prevent collision with global state, reset all toasts for each test
  toast.remove();
  vi.useFakeTimers();
  // Same mock as upstream's test/setup.ts
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 300,
    height: 120,
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
    toJSON: () => '{}',
  });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await vi.runOnlyPendingTimersAsync();
  root.unmount();
  container.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const TOAST_DURATION = 1000;

test('close notification', async () => {
  await render(
    <>
      <button
        type="button"
        onClick={() => {
          toast.success((t) => (
            <div>
              Example
              <button
                aria-hidden={!t.visible}
                type="button"
                onClick={() => {
                  toast.dismiss(t.id);
                }}
                title="close"
              >
                Close
              </button>
            </div>
          ));
        }}
      >
        Notify!
      </button>
      <Toaster />
    </>
  );

  await click(getButton(/Notify/iu));

  expect(queryByText(/example/iu)).not.toBeNull();

  await click(getButton(/close/iu));

  await waitTime(REMOVE_DELAY);

  expect(queryByText(/example/iu)).toBeNull();
});

test('promise toast', async () => {
  const WAIT_DELAY = 1000;

  await render(
    <>
      <button
        type="button"
        onClick={() => {
          const sleep = new Promise((resolve) => {
            setTimeout(resolve, WAIT_DELAY);
          });

          void toast.promise(sleep, {
            loading: 'Loading...',
            success: 'Success!',
            error: 'Error!',
          });
        }}
      >
        Notify!
      </button>
      <Toaster />
    </>
  );

  await click(getButton(/Notify/iu));

  expect(queryByText(/loading/iu)).not.toBeNull();

  await waitTime(WAIT_DELAY);

  expect(queryByText(/success/iu)).not.toBeNull();
  expect(queryByText(/loading/iu)).toBeNull();
});

test('promise toast error', async () => {
  const WAIT_DELAY = 1000;

  await render(
    <>
      <button
        type="button"
        onClick={() => {
          const sleep = new Promise((_resolve, reject) => {
            setTimeout(reject, WAIT_DELAY);
          });

          toast
            .promise(sleep, {
              loading: 'Loading...',
              success: 'Success!',
              error: 'Error!',
            })
            .catch(() => {
              // The error toast reports the rejection
            });
        }}
      >
        Notify!
      </button>
      <Toaster />
    </>
  );

  await click(getButton(/Notify/iu));

  expect(queryByText(/loading/iu)).not.toBeNull();

  await waitTime(WAIT_DELAY);

  expect(queryByText(/error/iu)).not.toBeNull();
});

test('error toast with custom duration', async () => {
  await render(
    <>
      <button
        type="button"
        onClick={() => {
          toast.error('An error happened', {
            duration: TOAST_DURATION,
          });
        }}
      >
        Notify!
      </button>
      <Toaster position="bottom-right" />
    </>
  );

  await click(getButton(/Notify/iu));

  expect(queryByText(/error/iu)).not.toBeNull();

  await waitTime(TOAST_DURATION);

  await waitTime(REMOVE_DELAY);

  expect(queryByText(/error/iu)).toBeNull();
});

test('different toasts types with dismiss', async () => {
  await render(<Toaster />);

  toast.success('Success!');
  toast.error('Error!');
  toast('Emoji Icon', {
    icon: '✅',
  });
  toast('Custom Icon', {
    icon: <span>ICON</span>,
  });
  const loadingToastId = toast.loading('Loading!');
  await flush();

  expect(queryByText(/error/iu)).not.toBeNull();
  expect(queryByText(/success/iu)).not.toBeNull();
  expect(queryByText(/loading/iu)).not.toBeNull();
  expect(queryByText('✅')).not.toBeNull();
  expect(queryByText('ICON')).not.toBeNull();

  await waitTime(defaultTimeouts.success);

  await waitTime(REMOVE_DELAY);

  expect(queryByText(/success/iu)).toBeNull();
  expect(queryByText(/error/iu)).not.toBeNull();

  await waitTime(defaultTimeouts.error);

  await waitTime(REMOVE_DELAY);

  expect(queryByText(/error/iu)).toBeNull();

  toast.dismiss(loadingToastId);

  await waitTime(REMOVE_DELAY);

  expect(queryByText(/loading/iu)).toBeNull();
});

test('custom toaster renderer', async () => {
  await render(
    <Toaster>
      {(t) => (
        <div className="custom-toast">
          <ToastIcon toast={t} />
          {resolveValue(t.message, t)}
        </div>
      )}
    </Toaster>
  );

  toast.success('Success!');
  await flush();

  expect(getByText(/success/iu).classList.contains('custom-toast')).toBe(true);

  toast(<b>Bold</b>);
  await flush();

  expect(queryByText(/bold/iu)).not.toBeNull();

  toast.custom('Custom');
  await flush();

  expect(getByText(/custom/iu).classList.contains('custom-toast')).toBe(false);
});

test('pause toast', async () => {
  await render(
    <Toaster>
      {(t) => (
        <div className="custom-toast">
          <ToastIcon toast={t} />
          {resolveValue(t.message, t)}
        </div>
      )}
    </Toaster>
  );

  toast.success('Hover me!', {
    duration: 1000,
  });

  await waitTime(500);

  const toastElement = getByText(/hover me/iu);
  // mouseenter does not bubble: a pointer entering the toast enters the
  // toaster container too, which is where the listeners live
  const toaster = must(
    toastElement.closest<HTMLElement>('[data-hht-toaster]'),
    'the toaster around the toast'
  );

  expect(toastElement.isConnected).toBe(true);

  toaster.dispatchEvent(new MouseEvent('mouseenter'));

  await waitTime(10_000);

  expect(toastElement.isConnected).toBe(true);

  toaster.dispatchEvent(new MouseEvent('mouseleave'));

  await waitTime(1000);
  await waitTime(1000);

  expect(toastElement.isConnected).toBe(false);
});

test('"toast" can be called from useEffect hook', async () => {
  await render(
    <>
      <MyComponent />
      <Toaster />
    </>
  );
  await flush();

  expect(queryByText(/MyComponent finished/iu)).not.toBeNull();
  expect(queryByText(/Success toast/iu)).not.toBeNull();
});

describe('Multi-Toaster behavior', () => {
  test('renders toasts in correct containers and dismisses them individually', async () => {
    await render(
      <>
        <Toaster position="top-left" containerClassName="default-toaster" />
        <Toaster
          position="top-right"
          toasterId="second-toaster"
          containerClassName="second-toaster"
        />
        <Toaster
          position="bottom-center"
          toasterId="third-toaster"
          containerClassName="third-toaster"
        />
      </>
    );

    // Show three toasts in three different toasters
    toast.success('Default toaster message');
    toast.error('Second toaster message', {
      toasterId: 'second-toaster',
      id: 'second-toast',
    });
    toast.loading('Third toaster message', { toasterId: 'third-toaster' });
    await flush();

    const defaultContainer = query(document, '.default-toaster');
    const secondContainer = query(document, '.second-toaster');
    const thirdContainer = query(document, '.third-toaster');

    // Ensure each toast is present and in the correct container
    expect(
      defaultContainer.contains(getByText('Default toaster message'))
    ).toBe(true);
    expect(secondContainer.contains(getByText('Second toaster message'))).toBe(
      true
    );
    expect(thirdContainer.contains(getByText('Third toaster message'))).toBe(
      true
    );

    // Dismiss only the toast in the second toaster
    toast.dismiss('second-toast');

    await waitTime(REMOVE_DELAY);

    expect(queryByText('Second toaster message')).toBeNull();
    expect(queryByText('Default toaster message')).not.toBeNull();
    expect(queryByText('Third toaster message')).not.toBeNull();

    // Dismiss all toasts
    toast.dismissAll();

    await waitTime(REMOVE_DELAY);

    expect(queryByText('Default toaster message')).toBeNull();
    expect(queryByText('Second toaster message')).toBeNull();
    expect(queryByText('Third toaster message')).toBeNull();
  });

  test('updates a toast in a specific toaster without affecting others', async () => {
    await render(
      <>
        <Toaster containerClassName="default-toaster" />
        <Toaster
          toasterId="updatable-toaster"
          containerClassName="updatable-toaster"
        />
      </>
    );

    // Create a loading toast in the second toaster
    const toastId = toast.loading('Please wait...', {
      toasterId: 'updatable-toaster',
    });
    await flush();

    const secondContainer = query(document, '.updatable-toaster');
    expect(secondContainer.contains(getByText('Please wait...'))).toBe(true);

    // Now update that toast to success
    // Note that we are not providing a toasterId here
    toast.success('Data saved!', {
      id: toastId,
    });
    await flush();

    // Confirm the updated text
    expect(queryByText('Please wait...')).toBeNull();
    expect(secondContainer.contains(getByText('Data saved!'))).toBe(true);
  });

  test('dismisses all toasts from a specific toaster and leaves others intact', async () => {
    await render(
      <>
        <Toaster containerClassName="default-toaster" />
        <Toaster toasterId="other-toaster" containerClassName="other-toaster" />
      </>
    );

    // Create one toast in each toaster
    toast.success('Default toaster toast');
    toast.success('Other toaster toast', { toasterId: 'other-toaster' });
    await flush();

    // Ensure both appear
    expect(queryByText('Default toaster toast')).not.toBeNull();
    expect(queryByText('Other toaster toast')).not.toBeNull();

    // Dismiss only the second toaster's toasts
    toast.dismissAll('other-toaster');
    await waitTime(REMOVE_DELAY);

    // The other toaster's toast should be gone, default remains
    expect(queryByText('Other toaster toast')).toBeNull();
    expect(queryByText('Default toaster toast')).not.toBeNull();
  });

  test('dismisses all toasts across all toasters with dismissAll', async () => {
    await render(
      <>
        <Toaster containerClassName="default-toaster" />
        <Toaster toasterId="other-toaster" containerClassName="other-toaster" />
      </>
    );

    // Create one toast in each toaster
    toast.success('Default toaster toast');
    toast.error('Other toaster toast', { toasterId: 'other-toaster' });
    await flush();

    // Dismiss every toast in all toasters
    toast.dismissAll();
    await waitTime(REMOVE_DELAY);

    // Both should be removed
    expect(queryByText('Default toaster toast')).toBeNull();
    expect(queryByText('Other toaster toast')).toBeNull();
  });

  test('removes toasts immediately when calling toast.remove()', async () => {
    await render(
      <>
        <Toaster toasterId="instant-remove-toaster" />
        <Toaster toasterId="another-toaster" />
      </>
    );

    toast.success('Removable toast #1', {
      toasterId: 'instant-remove-toaster',
    });
    toast.error('Removable toast #2', { toasterId: 'another-toaster' });
    await flush();

    expect(queryByText('Removable toast #1')).not.toBeNull();
    expect(queryByText('Removable toast #2')).not.toBeNull();

    toast.removeAll('instant-remove-toaster');
    await flush();

    expect(queryByText('Removable toast #1')).toBeNull();
    expect(queryByText('Removable toast #2')).not.toBeNull();
  });
});

describe('store (upstream test/store.test.tsx)', () => {
  // Regression test for https://github.com/timolins/react-hot-toast/issues/428
  test('keeps a subscriber active when another subscriber with the same toasterId unmounts', async () => {
    await render(
      <>
        <Subscriber name="A" />
        <Subscriber name="B" />
      </>
    );

    toast('first');
    await flush();
    expect(queryByText('A:1')).not.toBeNull();
    expect(queryByText('B:1')).not.toBeNull();

    await render(<Subscriber name="A" />);

    toast('second');
    await flush();
    expect(queryByText('A:2')).not.toBeNull();
  });
});
