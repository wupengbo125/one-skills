---
name: one-code-slim
description: Audit and remove dead code, unused exports, legacy wrappers, and copy-pasted duplication without sacrificing readability or performance. Use when the user asks to clean up, slim down, deduplicate, remove bloat or garbage code, or simplify a codebase ("精简代码", "清理垃圾代码", "删死代码", "代码瘦身", "去重精简"). Never use for code-golfing, aggressive compression that hurts readability, or speculative rewrites.
disable-model-invocation: true
---
# one-code-slim

Remove genuine dead weight and duplication from a codebase so it is smaller, faster, and easier to read, while refusing changes that shrink line count at the expense of clarity or behavior.

## When to Use

- The user asks to clean up garbage code, remove dead code, deduplicate repeated blocks, or slim down a repo.
- After a feature removal or refactor leaves behind orphaned helpers, unused exports, or compatibility shells.
- The user asks whether a codebase can be shrunk by an aggressive factor (such as 5x or 10x) and wants honest engineering judgment before editing.

## Steps

1. Measure before touching anything.
   Count lines per file and scan for symbols with zero production callers (exported functions, types, constants, and legacy wrappers only referenced by themselves or dead tests). Also scan for large repeated UI/config blocks (such as copy-pasted buttons, menu items, or form rows) and unused parameters or branches.

2. Give an honest ceiling first when asked for an unrealistic reduction.
   If the user asks for a 5x-10x reduction on a real codebase, explain candidly why squeezing real features into a fraction of the lines would either delete functionality or create unreadable code-golf. State the realistic safe cleanup scope based on actual measurements.

3. Filter every candidate change against three gates.
   Only keep a deletion or simplification if it passes all three:

   - Zero behavior loss: every active feature and contract stays identical.
   - Equal or better readability: a new reader traces fewer layers, fewer branches, or fewer copy-pasted blocks. Never introduce indirection, clever one-liners, or premature abstractions just to lower line count.
   - Equal or better performance: runtime work and bundle size stay the same or improve.

4. Subtract in one clean wave.

   - Delete zero-caller production functions, dead legacy wrappers, and dead branches outright instead of leaving compatibility shims.
   - Migrate callers and remove unused function parameters in the same pass.
   - Collapse obvious copy-pasted blocks (5+ nearly identical JSX elements or switch arms) into a plain data array plus `.map(...)` or a simple lookup table.
   - Update or remove unit tests that only tested the deleted dead APIs, while keeping all behavior tests intact.

5. Prove nothing broke.
   Run the repository's real test suite and production build (for example `npm test && npm run build`, `pytest`, or `go test ./...`) and check `git diff --stat` to confirm net line reduction, zero type/build errors, and passing tests.

6. Report in plain language.
   Summarize what was actually deleted or consolidated, the exact line delta and test/build verification results, and explicitly confirm why readability and performance were preserved or improved.

## Gotchas

- Never delete code just to hit a line-count target. If boring, straightforward code is already clear and used, leave it alone.
- Never delete an export without checking the whole repo (including build scripts, HTML entrypoints, and test parity checks) to be sure it truly has no active consumer.
- Do not bundle new features or behavioral changes into a cleanup pass. Keep cleanup strictly behavior-preserving so any regression is immediately obvious.
