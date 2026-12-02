# SyntaxPress — Resume Pointer

_Last updated: 2026-12-02_

## Context
SyntaxPress Next.js storefront + admin command center. See `CLAUDE.md` for full project context.
Part of the M4 consolidation (see memory `m4-consolidation-in-progress`) — this project was
just pulled into `PROJECTS_DIR`.

## Migration status
- **Stage 4 DONE (2026-12-02):** `make activate` done, live write-test passed — wrote
  `migration-test.txt` and read it back at the new path. Writes into the project work.
- **Stage 6 (delete original) PENDING** — batched at the end with the other projects by the
  operator. See the runbook's "Stage 6 delete log" table.

## Do first, next time we enter this project
- [ ] **Delete `migration-test.txt`** (left in place this session so the operator could confirm
      it shows up on their end).
- [ ] `git` note: `main` has NO upstream — push with `-u` (copy preserved the 1 local commit, HEAD `299997f`).

## Project work (not started — from CLAUDE.md "Next to Build")
- Run pages (`/admin/runs`, `/admin/runs/new`, `/admin/runs/[id]`)
- 5-step wizard UI (intake, assets, copy, stage, verify)
- Bulk import interface (spreadsheet + ZIP upload)
- Template management + export spec config pages
- Sharp-based image pipeline (TIFF → PNG/JPG)
- Gang sheet processor integration
