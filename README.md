# umi-icons-repro

Minimal reproduction for an `@umijs/plugins` × `@ant-design/icons` v6 module-resolution bug.

## The issue

`max setup` (and any command that loads the layout plugin) crashes with:

```
Cannot find module '.../node_modules/@ant-design/icons/lib/icons/package.js'
    at Object.<anonymous> (.../@umijs/plugins/dist/layout.js:43:36)
```

The crashing line in `@umijs/plugins/src/layout.ts`:

```ts
const antIconsPath = winPath(
  dirname(require.resolve('@ant-design/icons/package')),
);
```

Starting with `@ant-design/icons@6.1.1`, the package added an `exports` field whose catch-all `./*` rewrites every unknown subpath to `./lib/icons/*.js`:

```jsonc
"exports": {
  ".":              { ... },
  "./es/*":         { ... },
  "./lib/*":        { ... },
  "./package.json": "./package.json",
  "./*": {
    "types":   "./lib/icons/*.d.ts",
    "import":  "./es/icons/*.js",
    "require": "./lib/icons/*.js"
  }
}
```

So `@ant-design/icons/package` (no extension) gets mapped to the non-existent `./lib/icons/package.js` and Node throws `ERR_MODULE_NOT_FOUND`. Versions `<= 6.1.0` had no `exports` field, so classic Node resolution found `package.json` directly.

### Why hoisting matters

`@umijs/plugins@4.6.48` declares `@ant-design/icons: ^4.7.0` as a direct dependency. Under a default install, npm/yarn nest a v4 copy at `node_modules/@umijs/plugins/node_modules/@ant-design/icons`, `require.resolve` walks into that v4 copy (no `exports` field), and the bug stays hidden.

The bug only surfaces when something forces `@umijs/plugins` to resolve `@ant-design/icons` to v6 — which is the realistic case for any project using `antd@6.x`, since `antd@6` peer-depends on `@ant-design/icons ^6.1.1` and most projects pin a single version via `resolutions` (yarn) or `overrides` (npm) to avoid duplicates.

This repro forces v6 via both `overrides` and `resolutions` in `package.json`.

## Reproduce

```bash
npm install        # or: yarn install
npx max setup
```

Expected: `max setup` exits cleanly.
Actual: fatal error — `Cannot find module '.../@ant-design/icons/lib/icons/package.js'`.

Out-of-umi confirmation:

```bash
node -e "require.resolve('@ant-design/icons/package')"
# Error: Cannot find module .../@ant-design/icons/lib/icons/package.js

node -e "require.resolve('@ant-design/icons/package.json')"
# .../node_modules/@ant-design/icons/package.json   (works)
```

## Suggested fix

In `packages/plugins/src/layout.ts`, use the conventional `package.json` spelling — matching the `antd/package.json` resolve a few lines below in the same file:

```diff
- dirname(require.resolve('@ant-design/icons/package'))
+ dirname(require.resolve('@ant-design/icons/package.json'))
```

## Context

- `@umijs/max` / `@umijs/plugins` `4.6.48` (the buggy line is unchanged on `master`)
- `@ant-design/icons` `6.1.1`, `6.2.0`, `6.2.1` — all affected
- `antd` `6.3.7` (peer-depends on `@ant-design/icons ^6.1.1`)
- Node `v22.19.0` and `v24.13.0` — both reproduce
- npm `11.x` and yarn `1.22.x` — both reproduce
