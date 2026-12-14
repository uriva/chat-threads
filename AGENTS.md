# General

This is a Deno project published to JSR. CI publishes on push to main. Do not attempt `deno publish` locally. Bump the version in `deno.json` before pushing if the previous version was already published.

Use `@uri/inject` (context injection) for any functions that may depend on environment, database, or LLMs so the library remains storage-agnostic and free of direct external network/API calls.

Run tests via `deno test`.
Run code quality checks via `deno task check`.

## Continuous Simplification

- **Actively simplify as you go:** Every time you touch a file or fix a bug,
  look for opportunities to delete dead code, collapse duplicated logic into
  shared helpers, flatten nesting, and shrink local complexity rather than
  stacking new layers on top of old ones.
- **Fix the root mechanism, not symptoms:** Prefer removing an unnecessary
  abstraction, branch, or special case over adding another defensive patch or
  flag.
- **Net-simpler diffs:** Leave every module you touch cleaner, smaller, and
  easier to read than you found it, without changing unrelated behavior.
