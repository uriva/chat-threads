# General

This is a Deno project published to JSR. CI publishes on push to main. Do not attempt `deno publish` locally. Bump the version in `deno.json` before pushing if the previous version was already published.

Use `@uri/inject` (context injection) for any functions that may depend on environment, database, or LLMs so the library remains storage-agnostic and free of direct external network/API calls.

Run tests via `deno test`.
Run code quality checks via `deno task check`.
