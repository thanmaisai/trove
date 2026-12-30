---
name: trove-ui
description: Use when changing anything people see in Trove, such as components, pages, CSS, motion, dialogs, forms, filters, icons, or text on the site.
---

# Trove UI

Google's Material 3, flat and calm, with one blue accent. Reuse what is there before you add something.

## 1. Ask Modern Web Guidance first

Do this before you write HTML, CSS or browser code. Search one capability at a time, without framework or product names:

```bash
npx -y modern-web-guidance@latest search "light dismiss dialog"
npx -y modern-web-guidance@latest retrieve "<id>"
```

- Use what is Baseline Widely available without a fallback. For anything newer, add the fallback that the guide names.
- Prefer the platform to a package: `<dialog>`, `popover`, container queries, `light-dark()`.
- In Claude Code, the skill `modern-web-guidance:modern-web-guidance` does the same.

For Next.js code, read the guide in `node_modules/next/dist/docs/` as well.

## 2. Take the existing piece

| Need | Use |
| --- | --- |
| Dialog that blocks the page | `ui/modal.tsx`: `Modal`, and `closeModal` to close it with its motion |
| Details or a long form | `ui/sheet.tsx`: side panel when wide, bottom sheet when narrow |
| Text field, radio group | `ui/form-fields.tsx`: `Field`, `Choice` |
| Filter or choice | `ui/chip.tsx`, `ui/chip-menu.tsx` |
| Nothing found, or loading failed | `ui/empty-state.tsx`: `EmptyState`, `LoadError` |
| Icon | `ui/icon.tsx`. Add missing ones from Material Symbols Rounded |
| Short message | `useSnackbar()` |
| List of entries | `browse/tool-results.tsx`, with its loading, empty and error states |
| Line with an icon in the details | `tool/fact.tsx` |

Paths start at `src/components`.

## 3. Style it

- Colors are the variables in `src/styles/tokens.css`. Never write a color for one theme only.
- Type: `.headline-large`, `.title-medium`, `.body-large` and so on, from `controls.css`.
- Buttons: `.btn` with `.btn-filled`, `.btn-tonal`, `.btn-outlined` or `.btn-text`. One filled button per view.
- Add `.state` to everything that can be pressed. It brings the hover layer and the ripple.
- Tailwind is for one-off spacing and layout. A look that repeats becomes a class in the matching file of `src/styles`.
- Rules for phones go into `phone.css`, which has to stay after the files it changes.
- Corners: 4 for text fields, 8 for chips, 12 for cards, 16 for panels, 28 for dialogs, sheets and search.

## 4. Make it work for everybody

- Motion goes inside `@media (prefers-reduced-motion: no-preference)`. Animate only `translate`, `scale`, `rotate` and
  `opacity`. Endless motion needs the pause button of `motion-stage.tsx`.
- Real elements: `<button>` for actions, `<Link>` for places. An icon alone needs an `aria-label`.
- When what had the focus goes away, move the focus on purpose, as `suggest-form.tsx` does after sending.
- Field errors show after leaving the field or on send, never while typing. Keep the send button enabled until it sends.
- Do not disable zoom, and keep text fields at 16px or more, or iPhones zoom in.

## 5. Look at it

Open the page at 1280px and 375px, in light and dark, and check the console. The layout changes at 600px (bar at the
bottom) and 960px (panel at the side).

## Decided already

- Details stay in the side panel. No pages for single entries.
- Counts of entries show on the About page only.
- The bar on phones holds five items. Manage is in the account menu there.
- A favorite is the developer's pick. Saved is the visitor's own list.
