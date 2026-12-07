# Contributing to BorderLess

1. Create a feature branch from `main` (`feat/module-XX-name` or `fix/...`).
2. Use Conventional Commits (`feat(fx): ...`, `fix(ui): ...`, `docs: ...`).
3. Keep all secrets out of tracked files (`process.env` server-side only, never `NEXT_PUBLIC_` for private keys).
4. Ensure `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, and `npm run build` pass before opening a PR.
