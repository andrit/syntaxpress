# User Flow — SyntaxPress

**Phase 0 artifact. Last reviewed: 2026-06-10**

Derived from `design/task-flow.md`. Narrates each Must-be workflow from the human's perspective — emotional state, real-world detours, abandonment risks, and edge cases that system-level mapping misses.

---

## Personas

### Persona A: Gift Buyer (primary storefront persona)

**Profile:** Browsing for a gift — a mug, shirt, or print for someone with a specific hobby or interest. Arrived via Pinterest or Etsy. Has not heard of SyntaxPress before this visit.

**Motivation:** Find something that feels thoughtful and specific to the recipient — not generic. Wants to check out in under 5 minutes if the product looks right.

**Fear:** Sizing will be wrong and returns are a hassle. Print quality looks different in person. Shipping takes 3 weeks. Spent time on the site and then couldn't find what they needed.

**Behavior pattern:** Scans product images first, reads title second, barely reads the description. Will leave if the image doesn't immediately communicate the saying and the product quality.

---

### Persona B: Direct Buyer (secondary storefront persona)

**Profile:** Found a specific product via a Pinterest pin or Google image search. Has a clear purchase intent already. Just needs to confirm it's the right size/color and check out.

**Motivation:** Get the thing they already decided they want. Fast.

**Fear:** Product is out of stock in their size. Checkout is clunky. Doesn't want to create an account.

**Behavior pattern:** Goes directly to product page, selects variant, adds to cart. May abandon if checkout requires account creation.

---

### Persona C: Admin / Owner (Andrew — the only admin user)

**Profile:** Solo operator who built the system. Processes designs in batches — typically 10–30 designs per run. Knows the workflow but is context-switching between Illustrator, the admin dashboard, and multiple marketplace upload interfaces.

**Motivation:** Process a batch of designs as fast and accurately as possible. Get platform packages ready for upload in a single session without errors that require redoing work.

**Fear:** Exporting the wrong image size for a platform and only discovering it after uploading. Copy going out with unfilled `{{placeholders}}`. Image processing silently failing and generating a corrupted PNG. Uploading a source file that looks fine but produces a poor-quality export because the resolution was too low.

**Source file reality:** TIFF is the preferred source format for maximum print quality, but not all POD platforms accept TIFF as a direct upload (Printify and Printful require PNG or JPG). The pipeline always exports platform-specific PNGs regardless of source format — but the admin must sometimes work from a PNG or JPG master when TIFF isn't available. The pipeline accepts TIFF, PNG, and JPG as source inputs.

**Behavior pattern:** Works in batches. Tends to rush through familiar steps. Will miss warnings that are visually subtle. Needs hard gates on destructive states, not just warnings.

---

## Flows

---

### UF-01 + UF-02: Browse products and evaluate a product detail page

**Persona:** Gift Buyer (A)

**Starting point:** I clicked a Pinterest pin that showed a mug with a clever typography saying. I'm not sure if this is an Etsy shop or a standalone site. I'm already interested but not committed.

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Lands on product page or collection page from external link | 🤔 "Is this a legit store? Is this Shopify?" Scanning for trust signals — price, imagery, checkout button |
| 2 | Looks at product images | 👀 "Does it look like the photo? Can I see the typography clearly?" Primary decision driver |
| 3 | Reads the product title | 😐 "OK, that's the saying. Is there a variant for [size/color] I want?" |
| 4 | Glances at price | 😊 or 😬 depending on price — POD buyers are price-sensitive above $30 for impulse items |
| 5 | Tries to select a variant (size/color) | 😕 "Which size should I get? Is there a size guide?" — sizing anxiety is real for apparel |
| 6 | Looks for shipping info | 🤔 "When will this arrive? Does it ship from the US?" — critical for gift timing |
| 7 | Looks for return/quality info | 😐 "What if the print quality is bad? Can I return it?" — often the last check before add to cart |
| 8 | Clicks "Add to Cart" | → UF-03 |

**Real-world detour A:** User arrives at the collection page (not a specific product). Scans the grid. If the thumbnails don't show the typography clearly, they leave without clicking anything. Product card images must show the actual saying at readable size — not just a lifestyle photo of a t-shirt.

**Real-world detour B:** User opens 3–4 product tabs to compare. Comes back to the "best one" and adds to cart. The system must not lose cart state between these tabs.

**Real-world detour C:** User wants to see a size guide before committing. If there's no sizing info on the page, ~30% of apparel buyers leave rather than guess.

**Edge cases surfaced:**
- ⚠️ Variant OOS mid-browse: user selects a size, it shows "Out of stock," switches to another. If all sizes are OOS, the page must be clearly marked before they invest time reading the description.
- ⚠️ Product has only one color option (most SyntaxPress products are single-design): showing a color selector with one option is confusing. Should only show variant selectors that have more than one choice.
- ⚠️ The typography-studio aesthetic is a differentiator but it must not sacrifice legibility on mobile. At 375px, the product title and saying text must be readable without pinching.

**Abandonment risks:**
- 🚪 No size guide → apparel buyer leaves rather than guess
- 🚪 Thumbnail doesn't show the saying clearly → gift buyer can't evaluate the product from the grid
- 🚪 No shipping estimate on product page → time-sensitive gift buyer leaves
- 🚪 All OOS variants not marked upfront → user wastes time on a product they can't buy

---

### UF-03: Add to cart

**Persona:** Gift Buyer (A) or Direct Buyer (B)

**Starting point:** I've decided I want this. I just need to select my size and add it.

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Selects size variant | 😐 "Medium should be fine. I hope the chart is accurate." |
| 2 | Clicks "Add to Cart" | 😊 Expects immediate visual confirmation the item was added |
| 3 | Sees cart update (count in header, or drawer opens) | 😊 if fast and clear; 😕 if there's a delay or no feedback |
| 4 | Decides: keep shopping or go to checkout | 🤔 "Should I look for anything else while I'm here?" |

**Real-world detour A:** User clicks "Add to Cart" and nothing obviously happens (slow API response, subtle animation). They click it again. Now there are 2 in the cart. They don't notice until checkout.

**Real-world detour B:** User adds item, closes the tab, comes back the next day. Is the cart still there? (Yes — localStorage persists cartId. But only if they're on the same device/browser.)

**Real-world detour C:** User is on mobile. The "Add to Cart" button is below the fold. They scroll past it looking for it, don't find it easily, and leave.

**Edge cases surfaced:**
- ⚠️ Double-add: if the button doesn't visually disable during the API call, users click twice. Need to disable/show spinner from click to response.
- ⚠️ Variant not selected: clicking "Add to Cart" without selecting size must show a clear inline error — not a page-level error or a silent fail.
- ⚠️ Cart lost across devices: user adds on phone, tries to complete on desktop. Cart won't carry over (localStorage is device-specific). This is expected behavior but should be communicated somewhere — otherwise the user thinks the cart is broken.

**Abandonment risks:**
- 🚪 No visual confirmation after "Add to Cart" → user assumes it didn't work, tries again, or leaves
- 🚪 "Add to Cart" button not visible on mobile without scrolling
- 🚪 Cart contents not persistent across devices (Shopify cart IS persistent if the user has a Shopify account — worth investigating whether guest cart persistence is configurable)

---

### UF-04: Checkout and place order

**Persona:** Gift Buyer (A) or Direct Buyer (B)

**Starting point:** I've got what I want in the cart. I just want to pay and be done.

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Clicks "Checkout" | 😐 Expects to go to checkout immediately |
| 2 | Redirected to Shopify-hosted checkout | 😊 Familiar Shopify UI — trust signal |
| 3 | Enters shipping address | 😐 Routine. Annoyed if autocomplete doesn't work. |
| 4 | Sees shipping rate + estimated delivery date | 😊 "Two weeks? That's fine." or 😬 "Three weeks? That's after the birthday." |
| 5 | Enters payment info | 😐 Routine. Slightly anxious about security on an unfamiliar site. |
| 6 | Places order | 😊 "Done." Expects confirmation email quickly. |

**Real-world detour A:** User is on mobile and has Shop Pay or Apple Pay. They complete checkout in 10 seconds without entering anything. Best-case scenario — Shopify handles this automatically.

**Real-world detour B:** User's card is declined. Shopify shows a generic error. User tries another card. This is fully Shopify-handled but worth noting: SyntaxPress has no visibility into why an order failed.

**Real-world detour C:** User reaches shipping step, sees the estimated delivery is after the date they need (holiday, birthday). They abandon. No recovery path exists in our system — this is a Printful fulfillment constraint.

**Edge cases surfaced:**
- ⚠️ Shipping time is a Printful constraint (typically 5–7 business days production + 2–5 days shipping = 7–12 days total). This must be communicated on the product page, not discovered at checkout. Finding it at checkout step 4 is too late for gift buyers.
- ⚠️ Guest checkout: Shopify allows guest checkout by default. Forcing account creation will cause significant abandonment. Confirm Shopify settings allow guest checkout.

**Abandonment risks:**
- 🚪 Shipping estimate is too long — discovered at checkout, not on product page
- 🚪 Account creation required for checkout (must be disabled in Shopify settings)
- 🚪 Payment failed with no clear error message — user doesn't know if order went through

---

### UF-07: Admin login

**Persona:** Admin / Owner (C)

**Starting point:** I need to process a batch of designs. I navigate to `/admin`.

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Navigates to `/admin` | Expects to land on the dashboard if already logged in |
| 2 | Gets redirected to `/admin/login` | 😐 "Session expired. Fine." |
| 3 | Enters email + password | 😐 Routine |
| 4 | Lands on `/admin/dashboard` | 😊 Sees current run status immediately |

**Real-world detour:** Session expires mid-session (admin leaves for lunch, comes back). Mid-form work is lost. Admin is annoyed — not because of login, but because data wasn't auto-saved before the session expired.

**Edge cases surfaced:**
- ⚠️ Supabase session expiry during the 5-step wizard: if the session expires while the admin is filling out the Copy step, submitting the form should catch the 401 and redirect to login — but the in-progress copy must not be lost.
- ⚠️ `/admin/not-configured` page: only appears if Supabase env vars are missing. On Vercel, this should never happen in production. On a local dev setup, this is the first thing a new dev sees. The not-configured page should give clear setup instructions, not a dead end.

**Abandonment risks:**
- 🚪 Session expires mid-wizard with no auto-save → admin loses work and has to redo the Copy step

---

### UF-08: Create a new design run

**Persona:** Admin / Owner (C)

**Starting point:** I have a batch of new designs ready — 15 typography pieces for the "camping" niche. I want to create a run to process them.

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Navigates to `/admin/runs`, clicks "New Run" | 😊 "Simple." |
| 2 | Enters run name (e.g. "Camping Batch June 2026") | 😐 "Should I use a date? A theme? Doesn't matter as long as I can find it." |
| 3 | Optionally enters notes | 😐 Usually skips this. |
| 4 | Submits. Sees empty run page. | 😊 "Good. Now I need to add designs." |
| 5 | Looks for "Add Design" or "Import" button | 🤔 "Do I add one at a time, or bulk import? Where is the import button?" |

**Real-world detour:** Admin creates the run and then immediately wants to bulk import 15 designs. If the import entry point is not visible directly from the run page, the admin will spend time hunting for it. Import and single-add must both be accessible from the same run page.

**Edge cases surfaced:**
- ⚠️ Duplicate run name: admin makes runs by theme/date and may accidentally reuse a name. The error message must be helpful: "A run named 'Camping Batch June 2026' already exists — view it here?" not just a generic validation error.
- ⚠️ Run created in the wrong order: admin wants the runs list sorted by creation date descending (newest at top). If not, they'll lose their run among old ones.

**Abandonment risks:**
- 🚪 Import entry point not visible from the run page → admin creates run but doesn't know how to populate it

---

### UF-09: Process a design through the 5-step wizard

**Persona:** Admin / Owner (C) — the most critical admin flow

**Starting point:** I'm inside a run. I have a TIFF source file ready. I need to get this design through all 5 steps and generate platform exports.

#### Step 1 — Intake

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Opens design entry in run, lands on Intake step | 😐 "Fill in the metadata." |
| 2 | Enters title (the typography saying, e.g. "Gone Camping, Back Never") | 😊 Easy — they know their own design |
| 3 | Enters niche/theme, tags, description | 😐 Slightly tedious — same fields for every design. "Can I copy from last time?" |
| 4 | Clicks "Save & Continue" | 😊 Advances to Assets |

**Real-world detour:** Admin is entering the 10th design in a batch. The niche is the same ("camping") for all 10. They want to copy the niche/tags from the previous design. If there's no "copy from last" option, they're typing the same values 10 times.

**Edge case:** Admin has 30 designs to process. Entering metadata one-by-one is painful. This is the exact problem bulk import (TF-12) solves — but if the admin is adding individual designs, there should still be a "same as last design" shortcut for repeated fields.

#### Step 2 — Assets

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Lands on Assets step. Sees upload zone. | 😐 "Upload the TIFF." |
| 2 | Drags TIFF file onto upload zone | 😐 Expects progress indicator |
| 3 | File uploads. Sees "Processing images…" indicator | 😐 "How long will this take? Should I wait here?" |
| 4 | Admin doesn't wait — clicks forward to Copy step | 😊 "Good, I can fill in the copy while images process." |

**Real-world detour:** Admin uploads a low-res JPG (e.g. grabbed the web preview instead of the print master). The system accepts it (JPG is a valid source format) but should immediately warn if the dimensions fall below the minimum needed for the highest-spec platform. Admin needs to know before processing completes, not after.

**Real-world detour B:** Admin realizes they uploaded the wrong file after advancing to Copy. They need to go back to Assets and re-upload. Wizard must allow backward navigation without losing copy work already done.

**Edge case:** Source file is technically valid (correct format) but undersized for some platforms (e.g. 2000×2400 PNG instead of 4500×5400 minimum). Sharp will upscale but output quality will be poor. Must generate a visible quality warning at the Verify step — and ideally flag it at upload time so the admin can swap the file before processing runs.

**Edge case:** Admin is working from a PNG master because their tool (e.g. Canva, Photoshop export) doesn't output TIFF. This is a valid workflow — PNG at sufficient resolution (4500×5400+) is acceptable for all platforms. The system must not assume TIFF and must not require it.

#### Step 3 — Copy

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Lands on Copy step. Sees template selector. | 😐 "Pick the template." |
| 2 | Selects a template (e.g. "Camping Niche — Short Copy") | 😊 Template auto-fills with design metadata |
| 3 | Reads generated copy for each platform | 🤔 "Does this sound right? Is the niche phrase correct?" |
| 4 | Edits a few lines per platform | 😐 "Fine-tuning the Etsy description." |
| 5 | Checks for `{{unfilled}}` placeholders | 😬 "Did the template miss anything?" Needs a visual indicator if any are present |
| 6 | Clicks "Save & Continue" | 😊 Advances to Stage |

**Real-world detour:** Admin fills out copy, advances to Stage, then realizes the Etsy copy was for the wrong niche template. They go back to Copy. Their edits must be preserved — going back must not reset the form.

**Edge case:** Admin selects a template that doesn't exist for a specific platform (e.g. no "TeePublic" variant of the camping template). System should either show blank copy with a clear "no template for this platform — write manually" message, or auto-select the closest template. Showing nothing with no explanation is confusing.

**Edge case:** `{{placeholders}}` in copy that couldn't be filled (e.g. template references `{{designer_note}}` but the field wasn't set in Intake). Must be visually flagged inline — a bright highlight or badge — not just left as raw `{{text}}` that the admin might miss.

#### Step 4 — Stage

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Lands on Stage. If images still processing: sees locked state. | 😐 "Still processing? How much longer?" Needs a progress estimate, not just a spinner |
| 2 | Images done. Step unlocks. | 😊 "Finally. Let's go." |
| 3 | Selects platforms for this design | 😐 "All of them, as usual." Wants a "select all" checkbox |
| 4 | Clicks "Generate Exports" | 😐 Expects to see download links appear |
| 5 | Downloads per-platform ZIPs | 😊 "Good. These are ready to upload." |
| 6 | Optionally clicks "Publish to Shopify" | 🤔 "Is the Shopify variant mapping set up for this product type?" Mild anxiety |

**Real-world detour:** Admin downloads the Redbubble ZIP, opens it, and the image dimensions are wrong. They come back to Stage, re-generate. There must be a clear "re-generate" option — not a "you already downloaded this" lock.

**Real-world detour B:** Admin does the Shopify publish, gets a success confirmation, but then can't find the product in Shopify admin. The confirmation link must go directly to the Shopify product URL — not just say "published successfully."

**Edge case:** "Select all" for platforms is needed for efficiency. Admin selecting 5 platforms one by one for every design in a 20-design batch adds significant friction.

**Edge case:** Shopify publish fails mid-request (partial product created). Admin retries. Gets a "product already exists" error. They need to know: was the first attempt partial or complete? The confirmation must distinguish between "created fresh" and "already existed, linked to existing."

#### Step 5 — Verify

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Lands on Verify. Sees summary: images, copy, export status per platform. | 😐 "Final check." |
| 2 | Spot-checks one or two images | 😐 "Looks right." |
| 3 | Spots a quality warning flag | 😬 "Low resolution warning on Society6? I need to check that." |
| 4 | Decides to accept or go back to fix | 😐 Judgment call |
| 5 | Clicks "Mark Complete" | 😊 "Done. Next design." |

**Real-world detour:** Admin marks a design complete and immediately starts the next one. An hour later they realize the Etsy copy for design #3 had an unfilled placeholder. They need to be able to reopen a "complete" design in the run and edit just the copy step without resetting the other steps.

**Abandonment risks (wizard-level):**
- 🚪 No auto-save between steps → session expires, work lost → admin stops using the wizard
- 🚪 Processing spinner with no time estimate → admin waits indefinitely rather than working on something else
- 🚪 No "select all" for platforms → tedious per-design manual selection → admin skips some platforms to save time
- 🚪 Unfilled `{{placeholders}}` not visually obvious → bad copy goes out, admin loses trust in template engine
- 🚪 Quality warning not prominent enough → undersized image gets uploaded to Society6, rejected by platform

---

### UF-12: Bulk import designs from spreadsheet + ZIP

**Persona:** Admin / Owner (C)

**Starting point:** I have a batch of 20 designs. I've filled out the spreadsheet template with all metadata and zipped up the TIFFs. I want to import all 20 at once.

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Navigates to import page within the run | 😐 "Upload two files and go." |
| 2 | Uploads `.xlsx` and `.zip` | 😐 Expects immediate validation feedback |
| 3 | Sees "Validating..." then validation results | 🤔 "Any errors?" Scans the result summary |
| 4a | No errors → sees "20 designs ready to import. Confirm?" | 😊 "Perfect. Let's go." |
| 4b | Errors on 3 rows → sees row-level error list | 😬 "Three failures. What did I get wrong?" Needs specific error per row, not just "row 7 failed" |
| 5 | Confirms import | 😐 "Processing..." |
| 6 | Sees import summary: 17 created, 3 failed with reasons | 😐 "17 is fine. I'll fix the 3 manually." |

**Real-world detour:** Admin uploaded the ZIP but forgot to include 2 TIFF files. The import creates the Design records for those rows but marks them as "missing asset." Admin needs to be able to come back and attach the missing TIFF to an existing Design record — not re-import the whole batch.

**Real-world detour B:** Admin runs the same import twice by accident (uploaded same spreadsheet again). The second import should detect the duplicate design titles and either skip or warn — not create 20 duplicate designs.

**Edge cases surfaced:**
- ⚠️ Large ZIP (100MB+): upload progress must be visible. A large file upload with no progress indicator looks frozen.
- ⚠️ Spreadsheet column order: admin might reorder columns in Excel. The importer should match by column header name, not by column position.
- ⚠️ Duplicate filenames in ZIP: if two TIFFs have the same filename, the importer must flag the collision rather than silently use whichever it processed last.

**Abandonment risks:**
- 🚪 Validation errors not specific enough → admin can't fix them without guessing → gives up and adds designs manually
- 🚪 Upload with no progress indicator for large ZIPs → admin thinks it froze → refreshes page, loses upload
- 🚪 Re-import creates duplicates silently → admin discovers duplicate designs later, has to clean up → loses trust in import

---

### UF-14: Direct publish design to Shopify

**Persona:** Admin / Owner (C)

**Starting point:** I've finished the 5-step wizard for a design. The Shopify publish button is available in the Stage step. I want to push this directly to the storefront.

| Step | What the user does | What the user thinks/feels |
|------|--------------------|---------------------------|
| 1 | Clicks "Publish to Shopify" in Stage step | 😐 "This should push it live." |
| 2 | Sees a brief confirmation: "This will create a live product on your Shopify store. Continue?" | 😐 "Yeah, that's what I want." |
| 3 | Waits for API call | 😐 Expects it to be fast (< 5 seconds) |
| 4a | Success: sees "Published — [View on Shopify]" with direct link | 😊 "Done. I'll verify it in Shopify." |
| 4b | Failure: Shopify API error | 😬 "What went wrong? Do I need to try again? Was it partially created?" |

**Real-world detour:** Admin publishes, clicks the Shopify link, sees the product is in draft mode (not active). They assumed "published" meant live to customers. The confirmation must clarify the product's status: "Published as active — customers can buy it now" vs. "Published as draft — activate in Shopify admin."

**Edge cases surfaced:**
- ⚠️ Variant mapping for Printful: if the Printful product template's variant IDs aren't correctly mapped, the product goes live but orders will fail at fulfillment. Publish should display the Printful variant mapping status before confirming.
- ⚠️ Product already exists in Shopify (via TF-06 manual sync): the duplicate-check at step 2 in TF-14 must be user-visible: "A Shopify product may already exist for this design. [View existing] or [Create new anyway]."

**Abandonment risks:**
- 🚪 Partial publish failure with no clear recovery path → admin unsure whether to retry → publishes twice → duplicate storefront products

---

## Policies Surfaced

These "whenever X → Y" rules are inputs to `design/event-storm.md`:

1. **Whenever source file is uploaded → immediately check dimensions against the highest platform minimum (Society6: 10800×10800 sets the ceiling); warn inline if below threshold before processing begins**

2. **Whenever customer tries to add an OOS variant → block immediately with "Out of stock" and suggest in-stock alternatives if available**

2. **Whenever "Add to Cart" is clicked and a variant is not selected → show inline error at the variant selector; do not call Shopify API**

3. **Whenever TIFF upload completes → immediately set `asset_status = 'processing'`; show processing indicator; allow Copy step but gate Stage step**

4. **Whenever Stage step is opened and `asset_status ≠ 'processed'` → block step with "Images still processing" + estimated wait, not a generic spinner**

5. **Whenever Sharp output resolution falls below platform minimum threshold → set quality flag on that platform asset; display warning at Verify step**

6. **Whenever copy is saved with unfilled `{{placeholders}}` → flag inline at Copy step; warn again at Verify; do not hard-block (admin may intentionally leave some for manual fill)**

7. **Whenever admin navigates away from wizard mid-step → auto-save current step's form state; restore on return**

8. **Whenever Shopify publish succeeds → trigger ISR revalidation for affected collection pages; store Shopify product ID on Design record**

9. **Whenever bulk import detects a design title that already exists in the run → warn per row; do not auto-skip; admin decides**

10. **Whenever a design is marked complete and copy has unfilled `{{placeholders}}` → show warning on the run dashboard for that design (persistent, not just at verify time)**

11. **Whenever shipping time estimate would place delivery after 10 business days → surface this on the product page, not only at checkout**

---

## Storefront: First-Time vs. Return Visitor Variations

**First-time visitor (cold):**
- No brand recognition. Needs trust signals immediately: clear product imagery, visible pricing, recognizable checkout (Shopify-hosted = familiar).
- Will evaluate the About page if the product feels right but the brand feels unknown.
- Shipping time is a make-or-break factor — must be surfaced on product page.

**Return visitor (warm):**
- May remember a product they didn't buy last time. Will want to find it again quickly — collection navigation and search (if added) matter more here.
- More likely to explore multiple products per session. Cart persistence across sessions (via Shopify cartId in localStorage) is important.
- May have received a package before — print quality is no longer a fear. Price sensitivity remains.
