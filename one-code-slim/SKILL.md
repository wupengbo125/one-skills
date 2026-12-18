---
name: one-code-slim
description: Audit and remove dead code, AI-generated slop, unused exports, legacy wrappers, and copy-pasted duplication without sacrificing readability or performance. Use when the user asks to clean up, slim down, deslop, deduplicate, remove bloat or garbage code, or simplify a diff or codebase ("精简代码", "清理垃圾代码", "删死代码", "代码瘦身", "去重精简", "去 AI 味"). Never use for code-golfing, aggressive compression that hurts readability, or speculative rewrites.
disable-model-invocation: true
---
# one-code-slim

Remove genuine dead weight, AI-generated slop, and copy-pasted duplication so code is smaller, faster, and clearer, while refusing any edit that trades readability or behavior for fewer lines.

## When to Use

- After finishing a feature or fix, to clean up AI slop and redundant code in the recent diff before shipping.
- When the user asks to clean up garbage code, remove dead exports, deduplicate repeated blocks, or slim down a module or repo.
- When the user asks whether a codebase can be shrunk by an aggressive factor (such as 5x or 10x) and wants honest engineering judgment before editing.

## Steps

1. Pick the right scope and measure first.

   - **Diff-first (default after coding)**: Focus on the current branch diff or recently touched files so unrelated working code stays untouched.
   - **Full-repo / module sweep (when explicitly requested or after major refactors)**: Count lines per file and scan for zero-caller exports, legacy wrappers, and repeated blocks.
   - If asked for an unrealistic 5x-10x reduction on a real codebase, state candidly what is actually removable without losing features or readability before editing.

2. Audit against two concrete checklists.

   **AI slop (diff & local cleanup)**

   - Obvious or noisy comments that merely narrate what the code already says.
   - Redundant defensive checks or `try/catch` blocks on trusted internal paths.
   - Type escapes (`any` or unsafe casts) added only to silence type errors instead of fixing the shape.
   - Deep conditional nesting that flattens cleanly with early returns.

   **Structural dead weight (module & repo cleanup)**

   - Exported functions, helpers, types, or compatibility wrappers with zero production callers (verify across scripts, HTML entrypoints, and parity tests before deleting).
   - Unused function parameters, dead branches, and legacy fallback paths.
   - Copy-pasted UI or config blocks (5+ nearly identical JSX elements or branches) that collapse cleanly into a plain data array plus `.map(...)` or a lookup table.

3. Filter every edit through three hard gates.
   Only keep a change if it passes all three:

   - **Zero behavior loss**: Every active feature, output, and contract stays identical.
   - **Clarity over brevity**: Explicit code beats compact code. Reject nested ternaries, dense one-liners, premature abstractions, or merging unrelated concerns just to lower line count.
   - **Equal or better performance**: Runtime work and bundle size stay the same or improve.

4. Subtract in one clean wave.
   Delete dead APIs outright instead of leaving compatibility shims, migrate callers in the same pass, and remove or update unit tests that only pinned deleted dead APIs while keeping all behavior tests intact.

5. Prove nothing broke.
   Run the real test suite and production build (for example `npm test && npm run build`, `pytest`, or `go test ./...`) and check `git diff --stat` to confirm net cleanup, zero errors, and green tests.

6. Report in plain language.
   Summarize what was removed or simplified, the exact line delta and test/build verification results, and why readability and performance were preserved or improved.

## Gotchas

- Never delete or compress boring, straightforward code just to hit a line-count target.
- Do not bundle new features or behavioral fixes into a cleanup pass; keep cleanup strictly behavior-preserving.
- Always check outside `src/` (build scripts, `index.html`, config files) before deleting an apparently unused export.
