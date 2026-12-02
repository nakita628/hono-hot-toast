<!--
Title: `type(scope): summary` — imperative mood, no trailing period. Write it for the
person reading the release notes, not for the diff.

  type   feat | fix | perf | refactor | docs | test | build | ci | chore
  scope  toast | toaster | toast-bar | icons | headless | styles | storybook | docs | ci

  fix(toaster): keep the offset of a dismissed toast
  feat(toast): add `toast.info()`
-->

## Why

<!-- The bug, the missing capability or the request behind this change. Link the issue: `Closes #123`. -->

## What

<!-- What changed, as someone calling `toast()` or rendering `<Toaster />` sees it. One to three sentences. -->

## Where

<!-- Scope: the toast API, the Toaster, the ToastBar, the icons, the headless hook, the styles, Storybook. Name what is deliberately left out. -->

## Who

<!-- Who notices: every user, users of one option or of the headless API, contributors only. Breaking for anyone? -->

## When

<!-- Release impact: `none` | `next release` | `version bumped to x.y.z`. -->

## How

<!--
The approach in a sentence, then the evidence. For a visual change, a screenshot of the
story. Tick only what you ran; paste the output of anything that failed.
-->

- [ ] `pnpm check`
- [ ] `pnpm test`
- [ ] `pnpm build`
- [ ] `pnpm build-storybook`, when a story or a component changed
