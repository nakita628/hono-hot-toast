# hono-hot-toast

Smoking hot notifications for [Hono](https://hono.dev/).
A port of [react-hot-toast](https://github.com/timolins/react-hot-toast) built on
`hono/jsx` and the [`hono/css` helper](https://hono.dev/docs/helpers/css) — no React, no extra runtime dependencies.

- 🔥 Hot by default, same look and animations as react-hot-toast
- 🔩 Easily customizable (`style`, `className`, `toastOptions`, render props)
- ⏳ Promise API — `toast.promise()`
- 👻 Headless hook — `useToaster()`
- 🎨 Styles are injected with `hono/css`; no stylesheet to import, no `<Style />` to add

**[Storybook](https://nakita628.github.io/hono-hot-toast/)** — every toast type, position and customization, live.

## Installation

```sh
pnpm add hono-hot-toast hono
```

## Usage

Toasts are interactive, so `<Toaster />` has to run in the browser as a
[client component](https://hono.dev/docs/guides/jsx-dom).

```tsx
import { render } from 'hono/jsx/dom';
import toast, { Toaster } from 'hono-hot-toast';

const notify = () => toast('Here is your toast.');

const App = () => (
  <div>
    <button onClick={notify}>Make me a toast</button>
    <Toaster />
  </div>
);

render(<App />, document.getElementById('root')!);
```

Set `"jsxImportSource": "hono/jsx"` (or `"hono/jsx/dom"`) in your `tsconfig.json`.

## API

The API mirrors react-hot-toast.

```tsx
toast('Hello World');
toast.success('Successfully saved!');
toast.error("This didn't work.");
toast.loading('Waiting...');
toast.custom(<div>Any JSX</div>);

toast.promise(saveSettings(), {
  loading: 'Saving...',
  success: <b>Settings saved!</b>,
  error: <b>Could not save.</b>,
});

const id = toast.loading('Loading...');
toast.success('Done!', { id }); // update
toast.dismiss(id); // animate out, then remove
toast.remove(id); // remove immediately
```

### Options

```tsx
toast('Hello World', {
  duration: 4000,
  position: 'top-center',
  style: { background: '#333', color: '#fff' },
  className: '',
  icon: '👏',
  iconTheme: { primary: '#000', secondary: '#fff' },
  ariaProps: { role: 'status', 'aria-live': 'polite' },
  removeDelay: 1000,
  toasterId: 'default',
});
```

### `<Toaster />`

```tsx
<Toaster
  position="top-center"
  reverseOrder={false}
  gutter={8}
  containerClassName=""
  containerStyle={{}}
  toasterId="default"
  toastOptions={{
    duration: 5000,
    style: { background: '#363636', color: '#fff' },
    success: {
      duration: 3000,
      iconTheme: { primary: 'green', secondary: 'black' },
    },
  }}
/>
```

Customise the bar with render props:

```tsx
import toast, { ToastBar, Toaster } from 'hono-hot-toast';

<Toaster>
  {(t) => (
    <ToastBar toast={t}>
      {({ icon, message }) => (
        <>
          {icon}
          {message}
          {t.type !== 'loading' && (
            <button onClick={() => toast.dismiss(t.id)}>✕</button>
          )}
        </>
      )}
    </ToastBar>
  )}
</Toaster>;
```

### Headless

```tsx
import { resolveValue, useToaster } from 'hono-hot-toast/headless';

const Notifications = () => {
  const { toasts, handlers } = useToaster();
  return (
    <div onMouseEnter={handlers.startPause} onMouseLeave={handlers.endPause}>
      {toasts
        .filter((t) => t.visible)
        .map((t) => (
          <div key={t.id} {...t.ariaProps}>
            {resolveValue(t.message, t)}
          </div>
        ))}
    </div>
  );
};
```

## Tailwind CSS

Pass utilities as `className`; they override the default bar styles without `!important`.
Checked with Tailwind CSS v4; v3 utilities are plain unlayered classes, which override the defaults too.

```tsx
toast.success('Saved', {
  className: 'bg-slate-800 text-slate-50 rounded-none px-6 py-4',
})

<Toaster toastOptions={{ className: 'rounded-full border border-zinc-200 text-sm' }} />
```

For markup that is all yours, use `toast.custom()`:

```tsx
toast.custom((t) => (
  <div
    class={`rounded-xl bg-white p-4 shadow-lg transition ${t.visible ? 'opacity-100' : 'opacity-0'}`}
  >
    Hello Tailwind
  </div>
));
```

The default bar styles sit in the `components` cascade layer with zero specificity, and
hono-hot-toast declares the layer order `theme, base, components, utilities` (the one
Tailwind v4 uses). Utilities therefore win, and preflight does not reset the defaults.
Values set with the `style` option are inline and still beat classes.

## Differences from react-hot-toast

- Messages and icons are anything `hono/jsx` can render (`Child`) instead of React elements.
- `CheckmarkIcon`, `ErrorIcon` and `LoaderIcon` take `primary` / `secondary`, plus `class` and `style`.
- The container attribute is `data-hht-toaster` (was `data-rht-toaster`).
- Styles live in a `<style id="hono-hot-toast">` element that is created in `<head>` on first use.
  With a strict CSP, put `<style id="hono-hot-toast" nonce="...">` in your document and it will be reused.
- Styles rely on native CSS nesting, like the `hono/css` helper itself, and on cascade layers
  (the default bar styles are in `@layer components`; react-hot-toast leaves them unlayered).

## Development

```sh
pnpm install
pnpm check            # vp check: format (Oxfmt), lint (Oxlint) and type-check
pnpm fix              # vp check --fix
pnpm test             # vp test: Vitest + happy-dom
pnpm build            # vp pack: tsdown -> dist/
pnpm storybook        # http://localhost:6006
pnpm build-storybook
```

Tooling is [Vite+](https://viteplus.dev/); build, test, lint and format settings
all live in `vite.config.ts`.

Storybook uses `@storybook/html-vite`; each story renders its `hono/jsx` tree
with `hono/jsx/dom` (see `stories/mount.tsx`).

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/hono-hot-toast?tab=MIT-1-ov-file) for more information.
