# SyntaxPress Staging Dashboard — Run System Addendum

## The Run Concept

A **Run** is a production batch — a formal container for one or more designs being processed through the prepress pipeline together. Every design enters the system through a run. The run defines the scope (which platforms to target), tracks aggregate progress, and provides a permanent record of the production process.

Once designs are published, they live independently on their platforms. The run is complete, but the designs and their listings persist. Runs are historical records of production, not ongoing publication state.

### Terminology

| Term | Definition |
|------|-----------|
| **Run** | A production batch. Has a name, target platforms, and contains one or more designs. |
| **Design** | A single creative asset — the permanent entity. Exists independently after production. |
| **Run Design** | A design's participation in a specific run. Tracks that design's progress through the 5-step wizard within this run. |
| **Platform Listing** | A design's presence on a specific marketplace. Belongs to the design, not the run. Persists after the run is complete. |

### Run lifecycle

```
planning → in_progress → completed → archived
```

- **Planning**: Run created, designs being added, platforms selected. No wizard work started yet.
- **In progress**: At least one design has entered the wizard (Step 1+). This is the active working state.
- **Completed**: All designs in the run have reached "published" or "skipped" on all target platforms. The run is done.
- **Archived**: Historical record. Can be reviewed but not modified.

---

## Updated Data Model

### `runs` table

```sql
CREATE TABLE runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  description     TEXT,
  status          TEXT NOT NULL DEFAULT 'planning'
                    CHECK (status IN ('planning', 'in_progress', 'completed', 'archived')),
  target_platforms platform[] NOT NULL DEFAULT '{}',
  design_count    INT NOT NULL DEFAULT 0,
  created_by      UUID NOT NULL REFERENCES auth.users(id),
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_runs_status ON runs(status);

ALTER TABLE runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "runs_select" ON runs FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));

CREATE POLICY "runs_insert" ON runs FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')
  ));

CREATE POLICY "runs_update" ON runs FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')
  ));

CREATE POLICY "runs_delete" ON runs FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM admin_users WHERE id = auth.uid() AND role = 'owner'
  ));

CREATE TRIGGER set_updated_at BEFORE UPDATE ON runs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

### `run_designs` join table

Tracks a design's progress within a specific run. This is where wizard state lives — which step the design is on, what its per-platform status is within this production cycle.

```sql
CREATE TABLE run_designs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id          UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  design_id       UUID NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  sort_order      INT NOT NULL DEFAULT 0,
  current_step    INT NOT NULL DEFAULT 1
                    CHECK (current_step BETWEEN 1 AND 5),
  step_status     JSONB NOT NULL DEFAULT '{
    "1": "pending",
    "2": "pending",
    "3": "pending",
    "4": "pending",
    "5": "pending"
  }',
  platform_status JSONB NOT NULL DEFAULT '{}',
  notes           TEXT,
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(run_id, design_id)
);

CREATE INDEX idx_run_designs_run ON run_designs(run_id);
CREATE INDEX idx_run_designs_design ON run_designs(design_id);

ALTER TABLE run_designs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "run_designs_select" ON run_designs FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid()));

CREATE POLICY "run_designs_insert" ON run_designs FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')
  ));

CREATE POLICY "run_designs_update" ON run_designs FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM admin_users WHERE id = auth.uid() AND role IN ('owner', 'editor')
  ));

CREATE POLICY "run_designs_delete" ON run_designs FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM admin_users WHERE id = auth.uid() AND role = 'owner'
  ));

CREATE TRIGGER set_updated_at BEFORE UPDATE ON run_designs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

### `platform_status` JSONB structure

The `platform_status` field on `run_designs` tracks per-platform progress for that design within the run:

```json
{
  "shopify": {
    "assets": "complete",
    "copy": "ready",
    "published": true,
    "published_at": "2026-06-01T14:30:00Z"
  },
  "etsy": {
    "assets": "complete",
    "copy": "ready",
    "published": true,
    "published_at": "2026-06-01T14:32:00Z"
  },
  "redbubble": {
    "assets": "complete",
    "copy": "ready",
    "published": false
  }
}
```

Only the platforms selected for the run appear here. If Society6 wasn't included in this run's `target_platforms`, it won't have an entry.

### Relationship diagram

```
runs
  │
  ├── target_platforms[]     (which platforms this run targets)
  │
  └── run_designs[]          (designs in this run + their progress)
        │
        ├── design_id ──────▸ designs (permanent entity)
        │                      │
        │                      ├── platform_listings[] (permanent — survives run completion)
        │                      └── design_exports[]    (permanent — reusable across runs)
        │
        ├── current_step       (where this design is in the wizard)
        ├── step_status{}      (completion state per step)
        └── platform_status{}  (per-platform progress within this run)
```

### Changes to existing `designs` table

Add a `current_step` column is NOT needed on the designs table — wizard state lives on `run_designs`. The design itself only tracks its permanent state:

```sql
-- No changes to the designs table structure.
-- The design.status field tracks its overall lifecycle:
--   draft     = just created, never been through a run
--   staged    = currently in an active run
--   published = successfully published on at least one platform
--   archived  = pulled from platforms / discontinued
```

---

## Updated User Flow

### 1. Runs list (`/admin/runs`)

The primary entry point. Shows all runs as cards:

```
┌──────────────────────────────────────────────────────────────┐
│  Runs                                          [+ New Run]   │
│  ────────────────────────────────────────────────────────────│
│                                                              │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Spring 2026 Drop                         IN PROGRESS   │ │
│  │  8 of 12 designs · Shopify, Etsy, Redbubble            │ │
│  │  ████████████░░░░░░░░ 67%                               │ │
│  │  Started Jun 1 · Last activity 2 hours ago              │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Father's Day Rush                          COMPLETED   │ │
│  │  6 of 6 designs · Shopify, Etsy, Redbubble, TeePublic  │ │
│  │  ████████████████████ 100%                              │ │
│  │  Completed May 28 · 6 designs published                 │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### 2. Create a run (`/admin/runs/new`)

Simple form:

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| Run name | Text | Yes | e.g. "Spring 2026 Drop", "Batch #3 — Craft Fair Prep" |
| Description | Textarea | No | Notes about this run's purpose, deadline, etc. |
| Target platforms | Checkbox group | Yes (at least 1) | Shopify, Etsy, Redbubble, TeePublic, Society6, Zazzle |
| Default template set | Dropdown | No | Pre-select listing templates for all designs in this run |

After creation, you land on the run dashboard.

### 3. Run dashboard (`/admin/runs/[id]`)

The command center for an active run. Three sections:

**Header bar (persistent across all run views):**

```
┌──────────────────────────────────────────────────────────────┐
│  ◀ Runs  ·  Spring 2026 Drop                                │
│  12 designs · Shopify, Etsy, Redbubble                       │
│  ████████░░░░░░░░░░░░ 4 of 12 complete                      │
│                                                              │
│  Platform breakdown:                                         │
│  Shopify ████████████ 100%   Etsy ████████░░░░ 67%           │
│  Redbubble ████░░░░░░ 33%                                    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Design list (the main content):**

Each design shows as a row with its wizard progress and per-platform status:

```
┌──────────────────────────────────────────────────────────────┐
│  #  │ Design                │ Step      │ Shopify│ Etsy│ RB  │
│─────│───────────────────────│───────────│────────│─────│─────│
│  1  │ Sarcasm Loading       │ ✓ Done    │   ✓   │  ✓  │  ✓  │
│  2  │ Bug Free Zone         │ ✓ Done    │   ✓   │  ✓  │  ✓  │
│  3  │ Works On My Machine   │ ✓ Done    │   ✓   │  ✓  │  ✓  │
│  4  │ I Void Warranties     │ ✓ Done    │   ✓   │  ✓  │  ◻  │
│  5  │ Semicolon Appreciation│ ④ Stage   │   ✓   │  ◑  │  ◻  │  ← active
│  6  │ Ctrl+Z My Decisions   │ ③ Copy    │   ◑   │  ◻  │  ◻  │
│  7  │ 404 Sleep Not Found   │ ① Intake  │   ◻   │  ◻  │  ◻  │
│  8  │ (not started)         │ —         │   —   │  —  │  —  │
│ ... │ ...                   │ ...       │  ...  │ ... │ ... │
└──────────────────────────────────────────────────────────────┘

[+ Add Design to Run]
```

Clicking a design opens the wizard at that design's current step, with the run header bar still visible at top showing "Design 5 of 12 — Spring 2026 Drop".

**Bulk actions:**

- **Add designs** — upload new TIFFs or select from existing design library
- **Reorder designs** — drag-and-drop to change processing order
- **Add/remove platforms mid-run** — if you decide to add TeePublic halfway through, existing designs get a new platform column to work through
- **Mark run complete** — available when all designs have reached Step 5 (or been skipped)

### 4. Wizard with run context

The wizard works exactly as designed in the original spec, but now has a run context header above the step bar:

```
┌──────────────────────────────────────────────────────────────┐
│  Spring 2026 Drop · Design 5 of 12                           │
│  ████████████░░░░░░░░ 33%                                    │
│  [◀ Prev design]  Semicolon Appreciation  [Next design ▸]    │
├──────────────────────────────────────────────────────────────┤
│  ① Intake → ② Assets → ③ Copy → ④ Stage → ⑤ Verify         │
│  (step bar as before)                                        │
├──────────────────────────────────────────────────────────────┤
│  (step content as before)                                    │
├──────────────────────────────────────────────────────────────┤
│  (platform status bar — only shows this run's platforms)     │
└──────────────────────────────────────────────────────────────┘
```

Key additions:
- **Run progress bar** — shows aggregate run completion
- **Design counter** — "Design 5 of 12"
- **Prev/Next design navigation** — jump between designs without going back to the run dashboard
- **Platform status bar only shows this run's target platforms** — if the run targets Shopify, Etsy, and Redbubble, that's all you see. No Society6 tab cluttering the Copy step.

### 5. Sequential workflow option

For consistency-first users, a "Start sequential processing" button on the run dashboard enters a focused mode:

- Opens Design #1 at Step 1
- After completing Step 5 for Design #1, automatically advances to Design #2 at Step 1
- The run header shows your progress through the full batch
- An "Exit sequential mode" button returns to the run dashboard at any time

This is the assembly line. Same process, every design, every time.

---

## Run Metadata & Analytics

### Stored run metadata

The run record stores aggregate metadata that's computed and cached:

```json
{
  "id": "run-uuid",
  "name": "Spring 2026 Drop",
  "description": "First batch — 12 designs across sarcastic humor and outdoor collections",
  "status": "in_progress",
  "target_platforms": ["shopify", "etsy", "redbubble"],
  "design_count": 12,
  "progress": {
    "total_designs": 12,
    "completed_designs": 4,
    "completion_percentage": 33,
    "by_platform": {
      "shopify": { "total": 12, "published": 8, "percentage": 67 },
      "etsy": { "total": 12, "published": 5, "percentage": 42 },
      "redbubble": { "total": 12, "published": 3, "percentage": 25 }
    },
    "by_step": {
      "1": 2,
      "2": 1,
      "3": 1,
      "4": 1,
      "5": 3,
      "complete": 4
    }
  },
  "timing": {
    "created_at": "2026-05-28T10:00:00Z",
    "started_at": "2026-05-28T10:15:00Z",
    "completed_at": null,
    "avg_time_per_design_minutes": 12.5,
    "estimated_completion": "2026-06-02T16:00:00Z"
  }
}
```

### Run history view

Completed runs become a historical record:

- When was this run created, started, and completed?
- How long did it take per design on average?
- Which platforms were targeted?
- Final status of every design (published on which platforms, with links)
- Any designs that were skipped and why

This is valuable for planning future runs — "Last batch took 3 days for 12 designs, so plan 5 days for the 20-design holiday batch."

---

## Navigation Structure Update

```
/admin
  ├── /dashboard              (overview — active runs, recent activity)
  ├── /runs                   (all runs list)
  │   ├── /runs/new           (create a run)
  │   └── /runs/[id]          (run dashboard)
  │       └── /runs/[id]/designs/[designId]  (wizard for a design within a run)
  ├── /designs                (all designs library — independent of runs)
  │   └── /designs/[id]       (design detail — permanent record, all listings)
  └── /settings
      ├── /settings/templates (listing copy templates)
      ├── /settings/exports   (platform export specs)
      └── /settings/platforms (platform connections & API config)
```

The `/admin/designs` page becomes a **library view** — the permanent catalog of all designs regardless of which run created them. You can browse, search, and view any design's listing status across platforms. But you don't create or process designs from this view — that always happens through a run.

---

## TypeScript Types

```typescript
// Run types
export type RunStatus = 'planning' | 'in_progress' | 'completed' | 'archived';

export interface Run {
  id: string;
  name: string;
  description: string | null;
  status: RunStatus;
  target_platforms: Platform[];
  design_count: number;
  created_by: string;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RunDesign {
  id: string;
  run_id: string;
  design_id: string;
  sort_order: number;
  current_step: 1 | 2 | 3 | 4 | 5;
  step_status: Record<string, 'pending' | 'in_progress' | 'complete'>;
  platform_status: Record<Platform, {
    assets: 'pending' | 'complete';
    copy: 'pending' | 'ready';
    published: boolean;
    published_at?: string;
    skipped?: boolean;
  }>;
  notes: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

// Computed progress (not stored — derived from run_designs)
export interface RunProgress {
  total_designs: number;
  completed_designs: number;
  completion_percentage: number;
  by_platform: Record<Platform, {
    total: number;
    published: number;
    percentage: number;
  }>;
  by_step: Record<string, number>;
}
```

---

## Migration Path

The existing `designs` table and `platform_listings` table stay exactly as they are. We add:

1. `runs` table (new)
2. `run_designs` join table (new)
3. `listing_templates` table (from original spec)
4. `export_specs` table (from original spec)

No existing tables are modified. The `designs.status` field continues to track the design's permanent lifecycle state. The `run_designs.current_step` and `run_designs.platform_status` fields track production progress within a specific run.

This means the system is fully backward-compatible — existing designs in the database (if any) are unaffected. They just won't be associated with a run until you create one and add them.
