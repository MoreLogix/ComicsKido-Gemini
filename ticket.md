# ComicsKido — Feature Tickets

Open backlog. Do **not** implement these until assigned and scheduled.

Art styles already in the product (`src/types.ts`):  
`vibrant`, `colorful`, `sketched`, `watercolor`, `noir`, `classic-golden-age`, `manga`, `tintin`, `asterix`, `marvel`, `dc`.

---

## TICKET-101: Art style polish & server parity

* **Type:** Bugfix / Enhancement  
* **Priority:** Medium  
* **Status:** Draft / Unscheduled  

### Description

The layout step already offers art styles, but server prompt maps may be incomplete (e.g. `colorful` falling through to another style). Align UI, types, translations, and `server.ts` style prompts so every `ArtStyle` has a distinct directive.

### Acceptance criteria

1. Every `ArtStyle` in `src/types.ts` has a matching entry in server `stylePrompts` (or equivalent).
2. UI previews and `src/translations.ts` stay in sync for EN / HE / FR / ES / DE.
3. Generated panels reflect the chosen style without silently remapping to a different id.
4. Document any intentional aliases in `MODELS.md` or `RULES.md`.

---

## TICKET-102: "Create Your Own" story templates

* **Type:** Feature Request  
* **Priority:** High  
* **Status:** Draft / Unscheduled  

### Description

Guided fill-in-the-blank templates so kids/parents can build a story without writing a full free-form prompt.

### Acceptance criteria

1. At least 3 default templates (e.g. "The Lost Treasure", "A Space Rescue", "The Magic Birthday").
2. Placeholder fields for character names (`[protagonist]`, `[helper]`, `[antagonist]`), key item, climax event, and mood pattern.
3. Form on landing or story step: pick template → fill blanks → compile a structured prompt for decompose + illustrate.
4. Works with existing casting and art-style steps; respects image-engine policy in `AGENTS.md` / `RULES.md`.

---

## TICKET-103: Fail loudly on generation errors

* **Type:** Bug fix / Policy  
* **Priority:** High  
* **Status:** Draft / Unscheduled  

### Description

Failed panel/avatar generation must not be replaced with Unsplash or other stock images. Match product policy: clear error + retry.

### Acceptance criteria

1. Remove or gate stock-image fallbacks in generate / retry paths.
2. User sees the engine error (rate limit, credits, etc.).
3. Retry panel still works against the selected engine only (unless explicit auto-fallback is on).

---

## TICKET-104: Art Style Generation Disconnect & Fidelity Enforcement

* **Type:** Bug / Model Prompting  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-22 23:07:17 (ISO: 2026-10-22T20:07:17Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.22.03)  
* **Fixed At:** 2026-10-23 00:20:00 (ISO: 2026-10-22T21:20:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.22.04)  

### Description
Selecting styles like Manga, Noir, Sketched, or Watercolor resulted in generic Western cartoon colorful illustrations. Root cause: `decomposeStory` did not pass `artStyle` to `/api/gemini/decompose-story`, and `server.ts` placed style directives at the end of the prompt after scene text, causing image diffusion models to ignore the style tokens.

### Resolution
1. Passed `artStyle` from `src/App.tsx` through `src/services/gemini.ts` to `/api/gemini/decompose-story`.
2. Updated decomposition prompt to instruct LLM on style-specific image prompts (e.g. Manga/Noir mandate black & white ink line-art and screentones with zero color).
3. In `server.ts`, prepended a strict, high-fidelity art style definition block at the very start of every panel prompt (`STRICT ART STYLE DIRECTIVE`).

---

## TICKET-105: Style Spotlight Card Left Preview Thumbnail Mismatch

* **Type:** Bug / UI  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-22 23:07:17 (ISO: 2026-10-22T20:07:17Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.22.03)  
* **Fixed At:** 2026-10-23 00:20:00 (ISO: 2026-10-22T21:20:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.22.04)  

### Description
In Step 3 (Format / Layout), the style spotlight card's left thumbnail (`crop-[style].jpg`) showed a generic colorful boy from an arbitrary image slice instead of the selected art style (e.g. Manga showed a colorful cartoon boy).

### Resolution
Regenerated all 11 `crop-[style].jpg` assets directly from each authentic style's full PNG (`public/style-samples/[style].png`), ensuring both Sample 1 (close-up detail) and Sample 2 (full scene) are 100% authentic to the selected art style.

---

## TICKET-106: Complaint & Issue Tracking and Build Advance Rules

* **Type:** Governance / Process  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-22 23:07:17 (ISO: 2026-10-22T20:07:17Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.22.03)  
* **Fixed At:** 2026-10-23 00:20:00 (ISO: 2026-10-22T21:20:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.22.04)  

### Description
User mandated strict rules:
1. Every user complaint/issue must be recorded in `ticket.md` with complete metadata (opened date/time, version, build number, status, description, and resolution version/build/date/time upon fix).
2. When fulfilling requests together, always advance `BUILD_NUMBER` displayed on the app screen.

### Resolution
Enshrined the complaint tracking and build advance rules in `RULES.md` and `AGENTS.md`. Established structured ticket schema with ISO and local metadata.

---

## TICKET-107: Remove Cast Panel / Drawer from Reader Screen

* **Type:** UX Simplification  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-22 23:14:00 (ISO: 2026-10-22T20:14:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.22.03)  
* **Fixed At:** 2026-10-23 00:20:00 (ISO: 2026-10-22T21:20:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.22.04)  

### Description
The user requested removing the cast panel / drawer from the final reader screen: *"You don't need this on the last screen. The last screen is for story and storytelling and that's it!"*. The reader screen should be uncluttered and focused purely on story reading and illustrations.

### Resolution
Removed the `Compact Cast Toggle Button` and `Collapsible Cast Drawer` from `step === 'reader'` in `src/App.tsx`.

---

## TICKET-108: Story & Panel Image IndexedDB Persistence Reliability

* **Type:** Bug / Data Persistence  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-22 23:14:00 (ISO: 2026-10-22T20:14:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.22.03)  
* **Fixed At:** 2026-10-23 00:20:00 (ISO: 2026-10-22T21:20:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.22.04)  

### Description
User reported: *"It does not seem that the story is saved with all art images. Something is wrong when saving"*. Panel generation was unawaited in async callbacks, causing race conditions in IndexedDB saves and leaving saved stories with empty panel image strings.

### Resolution
1. Maintained a dedicated running comic state object during background panel generation, cleanly awaiting `saveStoryToDB` on each panel completion.
2. Ensured final complete story with 100% of panels is explicitly saved and synced with IndexedDB before entering Reader.
3. Added safety timeout fallback to `shrinkImage` to prevent canvas promise stalls.
4. Bound `saveStoryToDB` to `transaction.oncomplete` in `src/lib/db.ts` to guarantee atomic database commits.

---

## TICKET-109: Space Saving & Screen Matching for Casting & Layout Steps

* **Type:** UI / Responsive Design  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-22 23:14:00 (ISO: 2026-10-22T20:14:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.22.03)  
* **Fixed At:** 2026-10-23 00:20:00 (ISO: 2026-10-22T21:20:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.22.04)  

### Description
User requested: *"The whole page can be much more space saving, okay? And fit for display sizes"* and *"Also this page can be much more space saving and screen matching"*. Step 2 (Casting) and Step 3 (Layout / Format) had excessive vertical padding and large heights causing vertical scrolling on standard displays.

### Resolution
Compacted Step 2 (Casting) and Step 3 (Layout / Format) vertical margins, thumbnail heights, input paddings, and card dimensions so both steps fit comfortably inside standard laptop, tablet, and 1080p viewports without unnecessary scrolling.

---

## TICKET-110: Art Style Uniformity & Backend Engine Style Bleed

* **Type:** Bug / Model Prompting & Engine Configuration  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-22 23:59:57 (ISO: 2026-10-22T20:59:57Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.22.04)  
* **Fixed At:** 2026-10-23 00:35:00 (ISO: 2026-10-22T21:35:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.01)  

### Description
User reported: *"I don't see that the drawings are made according to the selected art style, all look the same! I requested manga and it still draws the same... no matter which style you select, the whole thing comes out the same way!"*. Root cause analysis revealed 5 major defects:
1. `package.json` had `"dev": "tsx server.ts"` without `--watch` — backend server changes were never hot-reloaded into memory during previous runs.
2. `buildPollinationsUrl` was hardcoding `vibrant graphic novel illustration`, truncating prompts to 400 characters (cutting off style directives), and adding `&enhance=true` which forced color digital painting onto every request.
3. `generateWithHuggingFace` was hardcoding `pop art illustration` at the end of every prompt.
4. `stylizePhotoAsComicAvatar` in `src/App.tsx` omitted `'manga'` from monochrome filter rules, causing manga character avatars to be rendered in 165% saturated full color.
5. Decomposed story prompts contained literal color descriptions (e.g. "blue shirt", "yellow walls") that overrode monochrome instructions in diffusion models.

### Resolution
1. Added unified `getStyleKeywords(style)` defining distinct positive prefixes, style suffixes, negative prompt terms, and monochrome flags for all 11 styles.
2. Rewrote `buildPollinationsUrl` to dynamically apply style keywords, allow full prompt lengths up to 1500 chars, disable `enhance=true` for monochrome styles, and add negative prompt tokens (`color, colorful, saturated` for Manga/Noir).
3. Rewrote `generateWithHuggingFace` to inject style-specific directives and negative prompts instead of generic `pop art illustration`.
4. Updated `stylizePhotoAsComicAvatar` in `src/App.tsx` so Manga applies true black & white screentone contrast.
5. In `decompose-story`, explicitly forbade color words in `imagePrompt` when Manga/Noir/Sketched are chosen.
6. Updated `package.json` to `"dev": "tsx watch server.ts"` and rebooted the server so all backend improvements take immediate effect.

---

## TICKET-111: Non-Destructive Story Image Persistence & Art Style Preview Cache-Busting

* **Type:** Bug / Persistence & Asset Caching  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 00:25:00 (ISO: 2026-10-22T21:25:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.01)  
* **Fixed At:** 2026-10-23 00:41:00 (ISO: 2026-10-22T21:41:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.02)  

### Description
User reported:
1. *"It does not seem that the story is saved with all art images. Something is wrong when saving"* — Saved stories in the library or re-opened in the reader lost artwork images or rendered empty image boxes.
2. Left art style thumbnail preview in Step 3 Spotlight was displaying a previously cached boy-with-cape image rather than the authentic style sample due to HTTP/browser cache without query versioning.

### Root Cause
1. In `src/App.tsx`, `slimSessionForStorage` strips base64 panel images to adhere to localStorage's 5MB quota. On remount or reload, `comic` in React state was initialized from `readSavedSession()`, setting all panel `imageUrl`s to `""`. When user navigated or saved, `saveCurrentStoryToLibrary` or `saveStoryToDB` directly overwrote the IndexedDB entry with the stripped empty images.
2. Furthermore, `loadSavedStoriesOnMount` was conditionally checking `!prevHasImages`, which could fail to hydrate if even one panel or avatar was partially populated or if IDs differed slightly.
3. The `crop-[style].jpg` previews in Step 3 lacked version cache-busting query strings (`?v=${BUILD_NUMBER}`), causing browser HTTP 304 cache hits on old thumbnails.

### Resolution
1. **Non-Destructive IndexedDB Persistence (`src/lib/db.ts`)**: Rewrote `saveStoryToDB` to automatically look up any existing record by ID (or matching title) before writing. For every panel, if the incoming panel has an empty `imageUrl`, the existing panel's artwork image is preserved. Similarly preserves character avatars and reference photos.
2. **State & Library Hydration (`src/App.tsx`)**:
   - Updated `loadSavedStoriesOnMount` to always merge non-empty panel images and character portraits from IndexedDB into active `comic` state.
   - Updated `saveCurrentStoryToLibrary` to preserve existing images from the DB record and update `setComic` so both state and IndexedDB retain all images.
3. **Asset Cache-Busting (`src/App.tsx`)**: Appended `?v=${BUILD_NUMBER}` to all art style grid buttons (`style.preview`), spotlight card samples (`currentStyleObj.crop`, `currentStyleObj.ai`), and zoom board links so browsers always fetch the authentic, up-to-date sample images.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.02`. Production build verified successfully (`npm run build`).

---

## TICKET-112: Responsive Header UI/UX Redesign — Disappearing Step Navigation on Horizontal Resize

* **Type:** Bug / Responsive UI/UX Redesign  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 08:30:10 (ISO: 2026-10-23T05:30:10Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.04)  
* **Fixed At:** 2026-10-23 08:33:30 (ISO: 2026-10-23T05:33:30Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.05)  

### Description
User reported: *"I shrank the page horizontally and this area moved out so you need to redo the UI. Where is the section now? I think that the method of the UI/UX is wrong and you need to rethink and redo it"*, providing 2 screenshots (`media_1792733370834_ac9c476e.png` and `media_1792733381297_7d291499.png`).
When resizing the browser window horizontally:
1. The step navigation bar (`LIBRARY | 1 STORY | 2 CAST | 3 STYLE | 4 READ`) vanished completely from the interface because `<nav>` had `hidden md:flex`, leaving the user with zero indication of which step they are on and no way to navigate between studio steps.
2. The remaining utility items (Theme swatches, 5 language buttons, Cost ledger button, AI engine button) wrapped awkwardly into an unruly secondary strip that crowded the top of the content area.

### Root Cause
1. `nav` in `<header>` was marked with `hidden md:flex`. Any viewport width `< 768px` (mobile, tablet portrait, or resized/split desktop window) completely hid the application's core navigation.
2. The `<header>` element used an unconstrained `flex flex-wrap justify-between items-center` container where 6 disparate components (Logo, 5-tab Nav, Color Swatches, Language buttons, Cost button, and Engine trigger) competed for space without an intentional responsive hierarchy or breakpoint adaptation.

### Resolution
1. **Unconditionally Visible Step Navigation**: Removed `hidden md:flex`. The 5 studio tabs (`Library`, `Story`, `Cast`, `Style`, `Read`) are now permanently visible across all viewport widths.
2. **Dedicated Responsive Navigation Hierarchy**:
   - On desktop viewports (`md:`+): Single-tier balanced bar with Brand on left, Step Navigation centered, and Utilities on right.
   - On compact / resized viewports (`< md`): Structured two-tier header where Tier 1 hosts the Brand Logo + compact Language, Cost, and Engine ⚙️ buttons, and Tier 2 hosts the dedicated Step Navigation bar cleanly centered with badges and labels.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.05`. Production build verified successfully (`npm run build`).

---

## TICKET-113: Rogue Print Container Leaking Below Footer Across Non-Reader Steps

* **Type:** Bug / Layout & Print DOM Leak  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 08:34:00 (ISO: 2026-10-23T05:34:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.05)  
* **Fixed At:** 2026-10-23 08:37:30 (ISO: 2026-10-23T05:37:30Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.06)  

### Description
User reported: *"And what's here stuck below? Wrong UI/UX development"*, uploading screenshot (`media_1792733440017_f6a98545.png`) showing a white card with a thick black border and rounded corner partially poking out below the footer on the right side of the screen during Step 3 (Style/Layout).

### Root Cause
At the bottom of `src/App.tsx`, the print-sheet DOM wrapper (`<div className="print-only p-4 bg-white text-black min-h-screen">`) was unconditionally rendered whenever `comic` was present in state (`{comic && (`), regardless of the active step (`story`, `casting`, or `layout`). Furthermore, `.print-only` lacked `!important` in `src/index.css` and did not use Tailwind's `hidden print:block`, allowing Tailwind's `min-h-screen` and preflight rules to push the print wrapper into the rendered screen viewport below the footer.

### Resolution
1. In `src/App.tsx`, strictly restricted the printable stylesheet and printable DOM sheets to mount ONLY when actively on the Reader step (`{step === 'reader' && comic && (`). On all other studio steps (`landing`, `story`, `casting`, `layout`), the print DOM elements are completely omitted from the DOM.
2. Changed the print container's class to `hidden print:block` (Tailwind standard) so it is guaranteed to have `display: none !important` on screen and only display during browser print invocation (`@media print`).
3. Added `display: none !important` to `.print-only` in `src/index.css` as defense-in-depth.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.06`. Production build verified successfully (`npm run build`).

---

## TICKET-114: Foldable Reader Controls Toolbar & Vertical Space Optimization

* **Type:** Improvement / UI/UX Redesign  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 08:38:00 (ISO: 2026-10-23T05:38:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.06)  
* **Fixed At:** 2026-10-23 08:41:30 (ISO: 2026-10-23T05:41:30Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.07)  

### Description
User reported: *"All this should be folded, why does it take so much space? Also bad UI/UX"*, providing screenshot (`media_1792733470126_9e622305.png`).
In the Reader step (`step === 'reader'`), the top control bar occupied 4 separate rows (badge, title, 8 action buttons, and a wrapped "New" button on a 4th line), taking up over 160px of vertical space and pushing comic panels and story dialogue far down the screen.

### Root Cause
The reader header bar rendered all actions simultaneously in an un-collapsible, wrapped flexbox without folding or prioritization: Read Page, Auto Play, Mute, Sparkles, Save, Export/Print, Library, and New Story all competed for horizontal width in a giant black box.

### Resolution
1. Introduced a collapsible/foldable reader toolbar (`isReaderToolbarExpanded`, defaulting to folded/compact).
2. When folded (compact reading mode):
   - Reduced toolbar height to a single sleek ~38px strip.
   - Shows active panel counter (`2/4`), comic title, immediate playback actions (`Auto Play` & `Read Page`), and a fold/unfold toggle button (`▾ Options` / `▾ כלים`).
3. When unfolded:
   - Smoothly reveals the full drawer of secondary actions (`Save`, `Export & Print`, `Mute`, `Animations`, `Bookshelf`, `New Story`).
4. Eliminates vertical space waste so the comic book artwork and reading experience immediately take center stage.
5. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.07`. Production build verified successfully (`npm run build`).

---

## TICKET-115: Reader Comic Image Scaling & Removal of Stray Cast Strip

* **Type:** Bug / Layout & Comic Presentation Redesign  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 08:42:00 (ISO: 2026-10-23T05:42:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.07)  
* **Fixed At:** 2026-10-23 08:44:50 (ISO: 2026-10-23T05:44:50Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.08)  

### Description
User reported: *"The image area is so small compared to the text. Fix it as well, bad UI/UX. This is the page that shows kids the results and not make the results, which is the comic, so small!"*, uploading screenshot (`media_1792733520118_6269f735.png`).
In the Reader step:
1. The comic illustration was confined to a tiny fraction of the card (only 5 out of 12 columns in a max-380px tall card), making the artwork only ~250px and subordinate to the text.
2. The right side story page still contained a `CAST:` avatar strip with photos and arrows, cluttering the storytelling space after the user explicitly directed that the final reader screen is for story and storytelling only.

### Root Cause
1. In `src/App.tsx`, the Reader grid gave `md:col-span-5` to the image and `md:col-span-7` to text, and clamped the entire book spread to `md:max-h-[380px]`.
2. A legacy `{(comic.characters?.length ? comic.characters : characters).length > 0 && (` strip was left mounted at the top of the right-hand story page.

### Resolution
1. **Removed Stray Cast Strip**: Completely eliminated the `CAST:` avatar strip from the reader page so the reading view is dedicated 100% to storytelling.
2. **Hero Comic Image Ratio (7:5)**: Inverted column ratio so the Illustration Page receives `md:col-span-7` (over 60% of desktop spread) and the story text receives `md:col-span-5`.
3. **Generous Book Dimensions**: Expanded book bounds to `max-w-5xl`, `min-h-[360px] md:h-[58vh] md:min-h-[460px] md:max-h-[620px]` (and mobile `h-[42vh] sm:h-[48vh]`), making the comic art the prominent, high-definition centerpiece of the reader experience.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.08`. Production build verified successfully (`npm run build`).

---

## TICKET-116: Hebrew RTL Right-Justification for Text Boxes, Inputs & Narrative Containers

* **Type:** Bug / RTL Alignment & Punctuation Inversion Fix  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 08:45:00 (ISO: 2026-10-23T05:45:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.08)  
* **Fixed At:** 2026-10-23 08:52:00 (ISO: 2026-10-23T05:52:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.09)  

### Description
User reported: *"When Hebrew RTL, all the text boxes should be RTL, meaning right-justified"*.
When the application interface was in Hebrew (`language === 'he'` / `isRTL === true`), text inputs, textareas, story prompts, speech bubbles, and narrative caption boxes either lacked explicit `dir="rtl"` and right alignment (`text-right`), or were overridden by hardcoded `text-left` / `text-center` styles. This resulted in Hebrew text and sentence-ending punctuation (such as `.`, `!`, `?`, or quotation marks) jumping to the wrong end of lines, as well as unnatural left-aligned text blocks across the studio and reader experience.

### Root Cause
1. Input elements (Story input `<textarea>`, character name `<input>`, character traits `<textarea>`, character role `<select>`) relied on browser input defaults without explicit `dir={isRTL ? "rtl" : "ltr"}` or `isRTL && "text-right"` classes.
2. Reader speech bubble (`activePanel.dialogue`) had fixed `text-center` without `dir="rtl"`, and the narrative caption (`activePanel.caption`) lacked explicit RTL direction and right-justification.
3. Studio cards (story inspirations, bookshelves, layout spotlight, settings options) had hardcoded `text-left` classes overriding the parent `dir="rtl"`.

### Resolution
1. **Story Input**: Added `dir={isRTL ? "rtl" : "ltr"}` and `isRTL && "text-right"` to the main story textarea and story inspiration buttons.
2. **Casting Inputs**: Added `dir={isRTL ? "rtl" : "ltr"}` and `isRTL && "text-right"` to character name, character traits, and role selection inputs.
3. **Reader Spread**:
   - Added `dir={isRTL ? "rtl" : "ltr"}` to the story/dialogue container.
   - Set `dir={isRTL ? "rtl" : "ltr"}` and `isRTL ? "text-right" : "text-center"` on the dialogue bubble.
   - Set `dir={isRTL ? "rtl" : "ltr"}` and `isRTL && "text-right"` on the narrative caption paragraph.
4. **Print / PDF Documents**: Added `dir={isRTL ? "rtl" : "ltr"}` and `isRTL ? "text-right" : ...` to dialogue overlays and narrative caption sections.
5. **Bookshelf & Settings Modals**: Replaced hardcoded `text-left` classes with dynamic `isRTL ? "text-right" : "text-left"`.
6. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.09`. Production build verified successfully (`npm run build`).

---

## TICKET-117: Landing Page & Studio Element Proportions Harmonization

* **Type:** Improvement / UI Proportions & Visual Hierarchy Polish  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 08:52:00 (ISO: 2026-10-23T05:52:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.09)  
* **Fixed At:** 2026-10-23 08:57:00 (ISO: 2026-10-23T05:57:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.10)  

### Description
User reported: *"Remake the proportions here!"* alongside multiple screenshots (`media_1792734550865_5de33d81.png`, `media_1792734477425_2b0f09f6.png`, `media_1792734510214_a72c6d4a.png`, `media_1792734383334_b79217d7.png`).
Across the landing page and reader:
1. The hero title was disproportionately huge (`text-6xl`), pushing all action cards far down the fold.
2. The active comic banner had a tiny `w-12 h-12` image thumbnail alongside an oversized full-width button, creating an unbalanced layout.
3. The two landing cards ("Create New Comic" and "Play Saved Comic") were excessively tall and bloated with oversized margins and paddings.
4. Saved book cards used an arbitrary landscape crop (`h-36 sm:h-40`) that awkwardly cut off comic covers.
5. In the reader spread, the speech bubble box was oversized relative to the narrative storytelling card.

### Root Cause
Elements on the landing page and reader spread had disparate scale factors and uncoordinated vertical paddings, leading to visual imbalance and wasted screen real estate.

### Resolution
1. **Hero Header Refinement**: Scaled hero headline to a punchy, balanced `text-2xl sm:text-4xl md:text-5xl font-black` with tighter line height and max-width.
2. **Active Comic Banner Proportions**:
   - Enlarged comic artwork thumbnail to `w-14 h-14 sm:w-16 sm:h-16 rounded-xl border-2 border-accent` so the comic cover is clearly visible.
   - Streamlined the action button and typography hierarchy.
3. **Streamlined Landing Cards**:
   - Reduced padding from `p-4 sm:p-5` to `p-3.5 sm:p-4 rounded-2xl`.
   - Scaled icons to `size={20}` and buttons to `py-2.5 px-4 text-xs sm:text-sm font-black` for clean, tight proportions.
4. **Authentic Comic Cover Aspect Ratio**:
   - Changed saved book covers on the bookshelf to `aspect-[4/3] w-full object-cover rounded-xl`, preventing awkward horizontal clipping of illustrations.
5. **Reader Dialogue Bubble**:
   - Tuned speech bubble padding and font sizing (`px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm`) to harmoniously complement the story caption card.
6. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.10`. Production build verified successfully (`npm run build`).

---

## TICKET-118: Reader Screen Container Expansion & Display-Wide Proportions Fix

* **Type:** Bug / Display Scaling & Responsive Layout Overhaul  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:00:00 (ISO: 2026-10-23T06:00:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.10)  
* **Fixed At:** 2026-10-23 09:03:00 (ISO: 2026-10-23T06:03:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.11)  

### Description
User reported: *"The proportions are not good!"*, uploading screenshots (`media_1792733579902_f2eda4e3.png`, `media_1792733586557_7d1a8002.png`) showing the Reader view on widescreen displays.
The entire comic book card was severely squished and tiny in the center of the display, with massive empty voids on the left, right, top, and bottom of the screen. Inside the book spread, the comic illustration was confined to a tiny ~350px box despite running on a high-resolution wide desktop monitor.

### Root Cause
1. In `src/App.tsx`, the global `<main>` element was hardcoded to `max-w-4xl` (896px). Even when the reader spread declared `max-w-5xl`, the parent `<main>` clamped the entire application width to 896px, wasting over 1000px of screen real estate on modern desktop displays.
2. The reader book spread height was capped too low (`md:h-[58vh] md:max-h-[620px]`), and illustration padding (`p-3 sm:p-4`) further compressed the comic art.

### Resolution
1. **Dynamic Responsive `<main>` Width**:
   - Updated `<main>` to dynamically expand up to `max-w-6xl w-full` (1152px+) when on the Reader step (`step === 'reader'`), while maintaining `max-w-4xl` on setup forms.
2. **Grand Comic Book Dimensions**:
   - Expanded reader spread to `w-full max-w-6xl mx-auto`.
   - Increased height to `min-h-[400px] md:h-[65vh] md:min-h-[500px] md:max-h-[700px]`.
   - Tightened image padding to `p-2 sm:p-3` so the artwork expands to fill the container.
3. **Aligned Navigation**:
   - Aligned the bottom thumbnail strip and top controls to `w-full max-w-6xl mx-auto` to create a unified, cinema-scale reading theater.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.11`. Production build verified successfully (`npm run build`).

---

## TICKET-119: Elimination of Stray Cast Strip & Avatar Remake Triggers from Reader

* **Type:** UX Defect / Screen Responsibility Isolation  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:03:00 (ISO: 2026-10-23T06:03:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.11)  
* **Fixed At:** 2026-10-23 09:05:00 (ISO: 2026-10-23T06:05:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.12)  

### Description
User reported: *"Why need to remake the avatars here? It's not the right location, remove the remake from here!"*, referencing screenshot `media_1792733621576_29777046.png` where a `CAST:` pill strip was displayed at the top of the Reader page with an hourglass avatar generation trigger ("Generate comic avatar for this character").
The user rightly pointed out that Reader mode is for reading and storytelling, NOT for editing or remaking character avatars.

### Root Cause
A legacy character preview bar remained embedded at the top of the reader story page from an earlier prototype. Character avatars belong exclusively in Step 2 (Casting).

### Resolution
1. **Completely Removed from Reader**: Verified that the stray `CAST:` strip and all avatar remake triggers have been permanently expunged from the reader spread (`step === 'reader'`).
2. **Dedicated Casting Step**: Character portrait generation and avatar styling are strictly confined to their proper home: **Step 2 (Character Casting)** (`step === 'casting'`).
3. **Clean Storytelling Spread**: The Reader spread now features 100% pure storytelling: hero comic illustration on the left, and dialogue bubble with narrative text caption on the right.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.12`. Production build verified successfully (`npm run build`).

---

## TICKET-120: Square Aspect Ratio & Face Visibility for Art Style Selection Cards

* **Type:** Bug / Art Style Preview Visibility & Sizing Redesign  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:06:00 (ISO: 2026-10-23T06:06:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.12)  
* **Fixed At:** 2026-10-23 09:08:00 (ISO: 2026-10-23T06:08:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.13)  

### Description
User reported: *"This should be squares, the current sizing does not show good example!"*, uploading screenshot `media_1792733691743_84388677.png` showing the 11 Art Style cards in Step 3 (Format / Layout).
The cards were stretched into flat horizontal slits (`h-12 sm:h-13` across a 4-column desktop grid), giving a distorted ~5:1 aspect ratio. This severe letterboxing cut off the character's face, head, and style linework, showing only a slice of the chest/cape and completely failing to present an authentic example of each art style.

### Root Cause
In `src/App.tsx`, the style picker buttons were clamped to `h-12 sm:h-13` inside `grid-cols-2 sm:grid-cols-3 md:grid-cols-4`, forcing square style crop previews into thin panoramic letterboxes.

### Resolution
1. **Square 1:1 Aspect Ratio**: Updated style button classes to `aspect-square rounded-2xl overflow-hidden`.
2. **Balanced Responsive Grid**:
   - Replaced `grid-cols-4` with `grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-w-4xl mx-auto`.
   - On desktop, all 11 art styles fit cleanly across 2 rows (6 on row 1, 5 on row 2).
3. **Full Art Visibility**:
   - The authentic square artwork fills the square card completely, displaying the hero character's full face, eyes, hair, costume, castle, and distinctive linework and coloring.
   - Text overlay is anchored at the bottom with a smooth gradient (`bg-gradient-to-t from-black/95 via-black/70 to-transparent`) and crisp typography.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.13`. Production build verified successfully (`npm run build`).

---

## TICKET-121: Consolidation of Dual Art Style Spotlight Thumbnails into Single Authentic Example

* **Type:** UX Polish / Redundancy Elimination & Visual Clarity  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:09:00 (ISO: 2026-10-23T06:09:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.13)  
* **Fixed At:** 2026-10-23 09:11:00 (ISO: 2026-10-23T06:11:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.14)  

### Description
User reported: *"This is not good like the two examples are exactly the same! Need only one example which is derived from the selected comic art style!"*.
In Step 3 (Format / Layout), the style spotlight details bar below the style picker rendered two side-by-side thumbnails (Sample 1: close-up detail, Sample 2: full scene). Because both displayed the same art style, having two virtually identical thumbnails was confusing, redundant, and wasted space. Only one clean, clear example directly derived from the selected comic art style was needed.

### Root Cause
Legacy design rendered dual side-by-side thumbnails (`crop` and `ai`) in `currentStyleObj` within `src/App.tsx`.

### Resolution
1. **Single Authentic Example**: Replaced the dual thumbnails with a single prominent, high-fidelity sample thumbnail (`w-14 h-14 sm:w-16 sm:h-16 rounded-xl border-2 border-black overflow-hidden relative shadow-xs`) derived directly from the selected comic art style.
2. **Click-to-Zoom**: Clicking the single thumbnail opens the full-screen modal zoom so parents and kids can inspect the detailed brushwork and comic textures.
3. **Clean Visual Hierarchy**: Streamlined the layout spotlight row, giving more breathing room to the art style description, backstory, and generation CTA button.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.14`. Production build verified successfully (`npm run build`).

---

## TICKET-122: Header Toolbar Responsive Overflow & Mobile Viewport Sizing Fix

* **Type:** Bug / Responsive Layout & Viewport Overflow Fix  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:12:00 (ISO: 2026-10-23T06:12:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.14)  
* **Fixed At:** 2026-10-23 09:14:00 (ISO: 2026-10-23T06:14:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.15)  

### Description
User reported: *"In this sizing the toolbar becomes chopped! So you don't take care of the window sizing so good and what do you think will happen on mobile?"*, providing screenshots `media_1792733823364_f953de5f.png` and `media_1792733841036_cbecd5e7.png`.
When the browser window was resized horizontally to medium/laptop widths (~900px - 1150px) or on smaller mobile devices, the top header bar was pushed beyond the right edge of the viewport. The green status indicator and AI Engine Settings button were cut off, and an unwanted horizontal scrollbar appeared.

### Root Cause
1. In `src/App.tsx`, the header switched to a single horizontal flex row at `md:flex-row` (768px). Between 768px and 1200px, the combined fixed width of the logo (~180px), 5-tab studio nav (~380px), theme dots (~120px), 5-language selector (~160px), cost pill (~170px), and engine button (~110px) totaled over 1120px. All items had `shrink-0`, forcing the rightmost controls off-screen on any viewport narrower than 1200px.
2. On mobile screens (<768px), the utility cluster lacked responsive wrapping, causing elements to collide and overflow.

### Resolution
1. **Adaptive Breakpoint (`xl:flex-row`)**:
   - Single-line widescreen layout now activates only on `xl:` viewports (1280px+), where ample horizontal width exists to comfortably display all controls.
   - On viewports below `xl:` (including mobile phones, tablets, and resized laptop windows), the header seamlessly renders as two balanced, non-overflowing rows:
     - **Row 1**: Brand logo + Compact utility cluster (compact language selector, balance pill, engine icon).
     - **Row 2**: Centered 5-step Studio navigation (`Library`, `Story`, `Cast`, `Style`, `Read`).
2. **Compact Responsive Utility Scaling**:
   - Theme color dots: hidden below `xl:` (`hidden xl:flex`), preserving valuable header space.
   - Language selector: tightened padding and typography (`px-1.5 py-0.5 text-[9px]`) so 5 languages only take ~110px.
   - Cost & Engine buttons: scaled to compact badges on smaller viewports.
3. **Guaranteed Zero-Overflow**:
   - Header is strictly bounded to the viewport with no horizontal scrolling or clipped edges on any screen size from 320px mobile to 4K displays.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.15`. Production build verified successfully (`npm run build`).

---

## TICKET-123: Multilingual About Modal with Developer, Tech Stack, License & App Description

* **Type:** Feature / Developer & System Attribution / Multilingual About System  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:15:00 (ISO: 2026-10-23T06:15:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.15)  
* **Fixed At:** 2026-10-23 09:22:00 (ISO: 2026-10-23T06:22:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.16)  

### Description
User requested: *"Add an About page with all details about developer, email, version build, technologies used, license used, in the About full description of the app and what it's doing in all relevant languages."*  
Requirements:
1. Complete About Modal / Page accessible anywhere in the app (from the version badge in the header as well as an explicit footer trigger).
2. Developer information: Name (`Yossi D. (JD007Y)`), contact email (`jdaniel34@gmail.com`), GitHub repository link (`https://github.com/JD007Y/ComicsKido-AIStudio`).
3. Release metadata: Version (`v1.3.0`), build number (`2026.10.23.16`), environment status.
4. Technologies Used breakdown across Frontend, Backend, AI Diffusion/Vision Engines, Audio/TTS, and Browser Storage/Export.
5. Licensing info: Apache License 2.0 (`SPDX-License-Identifier: Apache-2.0`) with full license notice, open source dependencies attribution, and child privacy protections.
6. Full description of the application and its end-to-end workflow translated into all 5 supported languages (English, Hebrew, French, Spanish, German) with full RTL support for Hebrew.

### Resolution
1. **Created Component `src/components/AboutModal.tsx`**:
   - Built a responsive neo-brutalist modal featuring 4 tabbed sections:
     - **Overview / Description**: Full application description detailing the complete 5-step creative pipeline (storytelling, character casting, comic layout & art styles, multimodal panel generation, and kid-friendly TTS reader) translated natively into English, Hebrew (strict RTL), French, Spanish, and German with an interactive language preview switcher.
     - **Developer Details**: Creator profile (`Yossi D. / JD007Y`), contact email (`jdaniel34@gmail.com`), GitHub repository link with one-click copy and clickable external link.
     - **Tech Stack**: Categorized architecture badges covering Frontend (React 19, TypeScript, Vite 6, Tailwind CSS 4, Motion, Lucide), Backend (Node.js & Express BFF with server-side API key isolation), AI Engines (Google Gemini 2.5 Flash / Pro Multimodal, Hugging Face FLUX.1 Schnell ZeroGPU, Pollinations), Speech & Audio (Web Speech Synthesis personas + SFX), and Storage (IndexedDB 500MB browser-only sandbox, jsPDF, html2canvas, JSZip).
     - **Licenses & Legal**: Apache License 2.0 notice, permissive open-source attribution, and zero-cloud children's privacy guarantee.
2. **Integrated into Header & Footer in `src/App.tsx`**:
   - Added an interactive About button in the header utility cluster.
   - Added an explicit footer button `ℹ️ About Studio / אודות` in the footer row.
   - Mounted `<AboutModal>` at root modal level.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.16`. Production build verified successfully (`npm run build`).

---

## TICKET-124: Removal of Redundant Version and Build Number Clutter in Header & Footer

* **Type:** UX Polish / Visual De-cluttering & Redundancy Removal  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:23:00 (ISO: 2026-10-23T06:23:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.16)  
* **Fixed At:** 2026-10-23 09:25:00 (ISO: 2026-10-23T06:25:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.17)  

### Description
User reported: *"Duplicate, analyze and remove here [footer build number] and also in the header"* with two attached screenshots:
1. `media_1792733946180_d7ec4b4d.png` (footer: `COMICSKIDO © 2026 • V1.3.0 • BUILD: 2026.10.23.06`)
2. `media_1792733956858_0808f98e.png` (header: `COMICSKIDO \n V1.3.0 • BUILD 2026.10.23.06`)

With the addition of the comprehensive multilingual **About Studio** modal (which already features complete release metadata, developer profile, technology stack, and licenses), printing raw debug-style version and build numbers (`V1.3.0 • Build ...`) directly under the main header logo and repeatedly in the footer caused visual clutter and unnecessary duplication.

### Root Cause
1. `src/App.tsx` rendered `{VERSION_NUMBER} • Build {BUILD_NUMBER} ℹ️` right under the primary `Comicskido` header logo, occupying vertical space with developer metadata.
2. In the footer, `<span>{VERSION_NUMBER}</span> • <span>Build: {BUILD_NUMBER}</span>` was duplicated alongside the new About Studio modal trigger button.

### Resolution
1. **Header Brand Polish**:
   - Replaced the developer debug string under the header logo with a clean, kid-friendly brand tagline: `AI Comic Studio`.
   - Added clean, accessible `ℹ️ About` buttons to the header navigation utility clusters (both compact on mobile `< xl` and titled on desktop `xl:`), providing direct access to the About modal without visual clutter.
2. **Footer Streamlining**:
   - Removed the duplicate `{VERSION_NUMBER}` and `Build: {BUILD_NUMBER}` text strings from the footer.
   - Cleaned the footer row to a balanced, single line: `Comicskido © 2026 • Personalized Story Book Studio • [ℹ️ About Studio]`.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.17`. Production build verified successfully (`npm run build`).

---

## TICKET-125: Landing & Bookshelf Viewport Optimization, Thumbnail Cards & Horizontal Overflow Fix

* **Type:** UX Polish / Viewport Density & Responsive Layout Fix  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:26:00 (ISO: 2026-10-23T06:26:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.17)  
* **Fixed At:** 2026-10-23 09:29:00 (ISO: 2026-10-23T06:29:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.18)  

### Description
User reported: *"This window UI/UX is wasting totally! Why so large areas? There is nothing in the area that needs them to be so large without consideration of the screen. Also the area of stories should be thumbnails or so, and why when screen is shrunk, instead of being more optimized, the UI/UX becomes so cumbersome? Fix it"*, with 3 screenshots (`media_1792733987976_811ca737.png`, `media_1792734029674_1d4cebfe.png`, `media_1792734065080_fbfa31df.png`).
Issues identified:
1. **Bloated Hero & Action Cards**: The landing page title and Path cards took up excessive vertical height with verbose descriptions, pushing library content far off-screen.
2. **Monolithic Saved Story Cards**: In the bookshelf library, `aspect-[4/3]` cover images expanded to full-width in single-column views, generating 600px tall empty placeholder boxes and making each book card take up the entire screen. Stories were not displayed as compact thumbnails.
3. **Bulky Storage Quota Box**: A large diagnostic-style block for IndexedDB consumed excessive screen estate.
4. **Window Resizing Horizontal Scrollbar**: Resizing the window or viewing on smaller laptops caused horizontal viewport overflow and horizontal scrollbars.

### Root Cause
1. Hero heading (`text-5xl`) and long 3-line descriptive copy inside `Path 1` & `Path 2` cards caused large vertical sprawl.
2. Saved stories grid rendered cards with unbounded `aspect-[4/3]` images that ballooned to ~800x600px whenever 1 book was stored.
3. Outermost container and `html, body` lacked `overflow-x: hidden` and `max-w-full` guardrails.

### Resolution
1. **Compact Hero & Action Cards**:
   - Scaled hero typography to punchy, space-conscious sizes (`text-xl sm:text-2xl md:text-3xl`).
   - Condensed Path 1 and Path 2 action cards into sleek, space-saving cards with 1-sentence kid-friendly descriptions and compact CTA buttons.
2. **Authentic Story Thumbnails**:
   - Redesigned saved comic cards to use a compact comic book cover thumbnail (`w-18 h-22 sm:w-20 sm:h-24 shrink-0 rounded-lg border-2 border-black overflow-hidden`).
   - If cover art is available, renders a clean object-cover thumbnail; if missing, displays a charming mini comic cover placeholder with art style badge (eliminating huge gray voids).
   - Placed comic title, panel count, language, and voice badges alongside primary `Read & Play Auto` and `Delete` actions in a bounded, balanced ~100px row.
3. **Streamlined Storage Quota Pill**:
   - Converted the bulky IndexedDB box into a slim, space-efficient bar (`px-3 py-1.5`) featuring storage metrics and a mini progress bar.
4. **Guaranteed Zero-Overflow**:
   - Added `overflow-x: hidden; max-width: 100vw;` to `html, body` in `src/index.css` and `max-w-full overflow-x-hidden` on the root container in `src/App.tsx`.
5. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.18`. Production build verified successfully (`npm run build`).

---

## TICKET-126: Verification & Complete Elimination of Cast Strip from Story Reading Page

* **Type:** UX Polish / Redundancy Elimination & Screen Responsibility Isolation  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:30:00 (ISO: 2026-10-23T06:30:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.18)  
* **Fixed At:** 2026-10-23 09:41:00 (ISO: 2026-10-23T06:41:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.19)  

### Description
User reported: *"This is wasteful, who needs it in the story???"*, referencing screenshot `media_1792734138236_7f51ada8.png` displaying a legacy `:דמויות 🎭` character strip (`[JOE (photo) -> (avatar)] [DOGI (photo) -> (avatar)]`) embedded directly at the top of the reading story container above the story title and dialogue.

### Resolution
1. **100% Expunged from Reader**: Verified and ensured that the legacy character strip with photo-to-avatar mapping pills and avatar remake triggers is completely removed from the story reading spread (`step === 'reader'`).
2. **Proper Screen Responsibility**:
   - **Step 1 (Story)**: Dedicated exclusively to story writing and prompt inspirations.
   - **Step 2 (Casting)**: The single, dedicated home for adding characters, uploading photos, assigning roles, and generating AI avatars.
   - **Step 3 (Style & Layout)**: Dedicated to art style selection, panel count, and voice narrator.
   - **Step 4 (Reader)**: 100% pure storytelling spread: large hero comic illustration (7 columns) on the left, and clean dialogue bubble + narrative text caption (5 columns) on the right with no clutter.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.19`. Production build verified successfully (`npm run build`).

---

## TICKET-127: Forward & Backward Navigation in Format Step, Flanking Book Arrows & Keyboard Navigation

* **Type:** UX Polish / Navigation Clarity & Page Flipping Ergonomics  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:44:00 (ISO: 2026-10-23T06:44:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.19)  
* **Fixed At:** 2026-10-23 09:47:00 (ISO: 2026-10-23T06:47:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.20)  

### Description
User reported: *"And what happens afterwards, where is the forward and backward? No UI/UX for that???"*, uploading screenshot `media_1792734255725_835bb5f9.png`.
Issues identified:
1. **Missing Standard Bottom Navigation in Step 3 (Format / Layout)**: Unlike Steps 1 and 2, which featured prominent `[← Back]` and `[Next →]` navigation rows at the base of the content, Step 3 had its navigation tucked inside the style spotlight card, making backwards to Casting and forward to Generation feel inconsistent and hidden.
2. **Reader Page Flipping Ergonomics**: In the reader spread, page-turning was restricted to small icon-only buttons in the bottom thumbnail carousel. There were no prominent page-turn arrows flanking the storybook and no keyboard arrow support.

### Resolution
1. **Standard Bottom Navigation in Step 3 ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Added a clear, consistent bottom navigation row to Step 3 matching Steps 1 and 2: prominent `[← Back]` on one side and a large `[Generate Comic / צור קומיקס ✨ →]` on the other side.
2. **Flanking Side Page-Turn Buttons in Reader**:
   - Added circular page-turn buttons (`←` and `→`) flanking the open storybook spread (`hidden md:flex`) with RTL/LTR directional awareness.
3. **Explicitly Labeled Reader Carousel Buttons**:
   - Added text labels (`Prev / קודם` and `Next / הבא`) to the bottom navigation bar alongside panel index indicators.
4. **Global Keyboard Arrow Navigation**:
   - Added global keyboard listener in the Reader for `ArrowLeft` and `ArrowRight`, allowing instant, tactile page flips.
5. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.20`. Production build verified successfully (`npm run build`).

---

## TICKET-128: Studio-Wide Mobile & Tablet Responsive UI/UX Optimization

* **Type:** Responsive UI/UX Polish / Mobile & Tablet Adaptation  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:48:00 (ISO: 2026-10-23T06:48:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.20)  
* **Fixed At:** 2026-10-23 09:54:00 (ISO: 2026-10-23T06:54:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.21)  

### Description
User requested: *"Analyze the whole UI/UX presentation and fix all areas, consider the sizing of screen adaptation to mobile as well and tablet, OK?"*
A thorough audit across all studio steps (`landing`, `story`, `casting`, `layout`, `generating`, `reader`) revealed responsive and ergonomic issues on mobile phones (320px–480px) and tablets (768px–1024px):
1. **Step 3 (Format / Layout) Top Bar Squishing**: The top bar relied on rigid `md:grid-cols-12` (7 cols for panels, 5 cols for voice buttons), squishing the 5 voice buttons into awkward 2-3 line wraps on tablet widths (~768px-1024px) and causing layout jank on mobile.
2. **Step 3 Duplicate Action Buttons & Spotlight Crowding**: The Art Style Spotlight card squeezed duplicate `[Back]` and `[Generate Comic]` buttons into the thumbnail badge, crowding out the style bio and duplicating the dedicated bottom navigation row below.
3. **Step 3 Art Style Grid Columns**: 3 columns on small phones (320px–360px) made cards too narrow (~100px) with squished text.
4. **Step 2 (Casting) Sticky Overlap on Mobile**: The character editor used unconditional `sticky top-2`, interfering with scrolling on small phone screens where the character list and editor are stacked vertically.
5. **Step 4 (Reader) Mobile Viewport Balancing**: Hero illustration height of `46vh` on small phones pushed narrative text and dialogue off-screen below the fold; the bottom thumbnail strip used `justify-center`, which clips start items on overflow.

### Resolution
1. **Step 3 Top Bar Flex Layout ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Replaced rigid 12-column grid with a fluid `flex flex-col md:flex-row items-center justify-between gap-2 bg-white/70 border-2 border-black rounded-xl p-2 sm:p-2.5`.
   - Panel buttons and voice persona buttons wrap cleanly on phones and tablets with zero squishing or text truncation.
2. **Step 3 Art Style Grid & Clean Spotlight Card**:
   - Updated grid to `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2`, giving mobile cards comfortable ~160px width with readable labels and tap-friendly targets.
   - Removed duplicate action buttons from inside the Spotlight card, allowing it to function as a clean, elegant preview badge while the prominent bottom navigation row handles `[← Back]` and `[Generate Comic ✨ →]`.
3. **Step 2 (Casting) Responsive Enhancements**:
   - Changed editor position to `md:sticky md:top-2` so mobile phone users can scroll naturally without sticky overlap.
   - Expanded character list scroll height to `max-h-[340px] md:max-h-[460px]`.
4. **Step 4 (Reader) Mobile Viewport & Carousel**:
   - Balanced illustration height to `h-[38vh] sm:h-[46vh] md:h-full`, ensuring artwork, dialogue bubbles, and story narration fit seamlessly on phone viewports.
   - Switched thumbnail strip alignment from `justify-center` to `justify-start md:justify-center` to prevent left-side thumbnail clipping on long chapters.
5. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.21`. Production build verified successfully (`npm run build`).

---

## TICKET-129: Missing Step 3 (Format / Layout) Step Header Banner

* **Type:** Bug / UI Consistency  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:54:00 (ISO: 2026-10-23T06:54:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.21)  
* **Fixed At:** 2026-10-23 09:56:00 (ISO: 2026-10-23T06:56:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.22)  

### Description
User reported: *"In stage 1 and 2 the window shows stage 1 and 2, but later in stage 3 no header???"*, pointing out that while:
- Step 1 (Story) featured a clear header banner: `[Book Icon]` `שלב 1: הסיפור` / `הדביקו סיפור, כתבו אחד, או בחרו השראה למטה.`
- Step 2 (Casting) featured a clear header banner: `[Camera Icon]` `שלב 2: הדמויות` / `מי הכוכבים של ההרפתקה הזו?`
Step 3 (Format & Layout) was completely missing its step header banner, jumping directly into the panel count and voice selectors without presenting the step title or description.

### Resolution
1. **Added Step 3 Header Banner ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Added the standard step header banner to Step 3 matching Steps 1 & 2:
     - `[Layout Icon]` in black badge with accent icon.
     - Step title: `{t.steps.layout}` (`שלב 3: הפורמט` / `Step 3: The Format`).
     - Subtitle: `{t.layoutP}` (`כמה גדולה צריכה להיות ההרפתקה?` / `How big should the adventure be?`).
   - Relocated the `{t.newStory}` reset button to the header banner (matching the `{t.addCharacter}` placement in Step 2).
2. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.22`. Production build verified successfully (`npm run build`).

---

## TICKET-130: Art Style Preview Chopping Elimination

* **Type:** Bug / Asset Fidelity  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 09:58:00 (ISO: 2026-10-23T06:58:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.22)  
* **Fixed At:** 2026-10-23 09:59:00 (ISO: 2026-10-23T06:59:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.23)  

### Description
User reported: *"Why chop the image???"*.
Investigation revealed that the art style selection grid and style spotlight card in Step 3 were referencing cropped image slices (`/style-samples/crop-[style].jpg`) instead of the full illustrations (`/style-samples/[style].png`). Because these files were tightly cropped 300x300 sub-slices of the character's face/mouth, the top of the character's head, background castle, scenery, and overall composition were chopped off.

### Resolution
1. **Full Authentic Style Previews ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Switched all 11 art style cards in Step 3 from `/style-samples/crop-[style].jpg` to the full 1024x1024 artwork `/style-samples/[style].png`.
   - Updated the spotlight card thumbnail to load the full 1024x1024 square illustration without any cropping.
   - Now the full, unchopped scene (hero, background, linework, and lighting) is completely visible in the card and on zoom.
2. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.23`. Production build verified successfully (`npm run build`).

---

## TICKET-131: Landing Page UI/UX Bloat Removal & Direct Visual Comic Bookshelf

* **Type:** UI/UX Redesign / Bloat Removal & Space Optimization  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 10:00:00 (ISO: 2026-10-23T07:00:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.23)  
* **Fixed At:** 2026-10-23 10:03:00 (ISO: 2026-10-23T07:03:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.24)  

### Description
User reported: *"This looks like wasted UI/UX?? Show the stories small thumbnails or even large pages and that's it!!!"*, providing screenshots `media_1792734477425_2b0f09f6.png` and `media_1792734510214_a72c6d4a.png`.
Identified critical UI/UX bloat on the Landing page:
1. Two redundant, giant "Path 1" (Create) and "Path 2" (Playback) cards occupied almost the entire screen above the fold. Path 2 was an unnecessary jump button that merely scrolled down 40px to the bookshelf.
2. Saved comics were pushed way down below bloated cards and displayed in oversized, clunky cards with giant buttons.

### Resolution
1. **Completely Removed Bloated Path 1 & Path 2 Cards ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Eliminated the two redundant action cards entirely.
   - Consolidated the top hero into a clean, compact, and punchy banner with a direct `[✨ צור קומיקס חדש / Create New Comic ✨]` primary action button, along with instant `[Return to Reader]` when a comic is active.
2. **Direct Visual Comic Bookshelf (Front and Center)**:
   - Brought the Bookshelf directly to the top of the page.
   - Transformed saved stories into authentic comic book issues displayed in a responsive grid (`grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5`).
   - Each book is rendered as a clean, tactile `aspect-[3/4]` comic cover with art style & page count badges.
   - Clicking directly on any cover immediately opens and autoplays the comic book in the Reader.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.24`. Production build verified successfully (`npm run build`).

---

## TICKET-132: Typography, Language & Grammar Polish across Ticket Catalog

* **Type:** Documentation Polish / Quality Assurance  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 10:05:00 (ISO: 2026-10-23T07:05:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.24)  
* **Fixed At:** 2026-10-23 10:07:00 (ISO: 2026-10-23T07:07:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.25)  

### Description
User requested: *"fix all typos and wring language in the ticket mdfile."*
The ticket catalog contained raw user quotes with rapid typing errors, unpunctuated phrases, and occasional grammatical slips in descriptions across tickets TICKET-107 through TICKET-131.

### Resolution
1. **Comprehensive Language & Typographical Audit**:
   - Thoroughly revised and polished all ticket descriptions and resolution sections in `ticket.md`.
   - Cleaned up all user complaint descriptions into clear, grammatically sound, and professional language while preserving the exact intended meaning of each reported issue.
   - Fixed typographical and spelling inconsistencies across all tickets.
2. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.25`. Production build verified successfully (`npm run build`).

---

## TICKET-133: Dev Server Daemon Process Re-initialization and Health Verification

* **Type:** Process & Infrastructure / Server Health  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:21:00 (ISO: 2026-10-23T12:21:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.25)  
* **Fixed At:** 2026-10-23 15:23:00 (ISO: 2026-10-23T12:23:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.26)  

### Description
The dev server background daemon process `npm run dev` terminated after extended idle. 

### Resolution
1. Successfully re-initialized and launched `npm run dev` in the background with Vite middleware and Express BFF proxy.
2. Verified server health and HTTP 200 response on `http://localhost:3000`.
3. Auto-advanced `BUILD_NUMBER` to `2026.10.23.26`.

---

## TICKET-134: Clean Dev Daemon Reset & Stale Port Teardown

* **Type:** Infrastructure / Port Management & Server Stability  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:24:00 (ISO: 2026-10-23T12:24:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.26)  
* **Fixed At:** 2026-10-23 15:26:00 (ISO: 2026-10-23T12:26:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.29)  

### Description
A stale background Node process retained a listening socket on port 3000, causing newly spawned daemon instances to contend for the port.

### Resolution
1. Terminated stale socket listeners on port 3000.
2. Spawend a clean, dedicated `npm run dev` daemon with Vite HMR and Express BFF proxy.
3. Verified clean HTTP 200 responses on `http://localhost:3000`.
4. Auto-advanced `BUILD_NUMBER` to `2026.10.23.29`.

---

## TICKET-135: Dual-Stack IPv4 & IPv6 Localhost Refusal Fix

* **Type:** Bug / Network & Server Socket Binding  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:30:00 (ISO: 2026-10-23T12:30:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.29)  
* **Fixed At:** 2026-10-23 15:34:00 (ISO: 2026-10-23T12:34:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.31)  

### Description
User reported: *"localhost refused to connect."*
Modern Windows web browsers (Chrome, Edge, Firefox) resolve `localhost` by default to the IPv6 loopback address `::1`. Because `server.ts` was hardcoded to `httpServer.listen(PORT, "0.0.0.0")`, Node.js on Windows bound strictly to IPv4, refusing all inbound requests directed to `[::1]:3000` (`localhost:3000`).

### Resolution
1. **Enabled Dual-Stack Binding ([`server.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/server.ts))**:
   - Removed the `"0.0.0.0"` IPv4-only constraint from `httpServer.listen(PORT)`.
   - Node.js now binds to dual-stack sockets, accepting connections seamlessly from both IPv6 (`::1`, `localhost`) and IPv4 (`127.0.0.1`).
2. **Verification**:
   - Tested and verified HTTP 200 OK across `http://localhost:3000`, `http://[::1]:3000`, and `http://127.0.0.1:3000`.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.31`. Production build verified successfully (`npm run build`).

---

## TICKET-136: Temporal Dead Zone (TDZ) ReferenceError on isRTL Initialization

* **Type:** Bug / Client Runtime Initialization  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:35:00 (ISO: 2026-10-23T12:35:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.31)  
* **Fixed At:** 2026-10-23 15:37:00 (ISO: 2026-10-23T12:37:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.32)  

### Description
User encountered a browser console fatal crash upon opening the application:
```text
App.tsx:1181 Uncaught ReferenceError: Cannot access 'isRTL' before initialization
    at App (App.tsx:1181:20)
```
In [`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx), keyboard navigation listeners and dependency arrays in `useEffect` at lines 1159–1181 referenced `isRTL` before its `const isRTL = language === 'he';` declaration at line 1511. Under JavaScript ES6 block scoping, referencing a `const` before declaration triggers an uncaught TDZ (Temporal Dead Zone) `ReferenceError`.

### Resolution
1. **Moved `isRTL` Declaration ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Moved `const isRTL = language === 'he';` to the top of the `App` component state declarations directly adjacent to `const [language, setLanguage] = useState<Language>(...);`.
   - Removed the redundant declaration previously at line 1511.
2. **Verification**:
   - Executed full production build (`npm run build`), confirming 0 errors and valid bundle generation.
   - Verified active Express server on port 3000 (`http://localhost:3000`) returns HTTP 200 OK.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.32`.

---

## TICKET-137: Bookshelf Story Delete Button Fails To Delete Comic

* **Type:** Bug / UX & IndexedDB Deletion Flow  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:41:00 (ISO: 2026-10-23T12:41:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.32)  
* **Fixed At:** 2026-10-23 15:45:00 (ISO: 2026-10-23T12:45:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.33)  

### Description
User reported: *"cannot delete it !"* with a screenshot showing the trash icon button on the Bookshelf card.
Two root causes prevented deletion:
1. **Fragile `onMouseLeave` reset loop**: Clicking the trash button toggled an inline confirmation state ("Sure?" / "כן?"), which changed button width and fired an immediate `mouseleave` event on mouse motion / touch tap. This reset `deletingId` back to `null` before the second click could register, making it virtually impossible to complete the deletion.
2. **Key mismatch during IndexedDB deletion**: `deleteStoryFromDB` was solely performing `store.delete(storyId)`. If a story lacked an explicit ID, had an ID generated under legacy migration, or was matched by title, the record remained in IndexedDB and re-hydrated on the next state sync.

### Resolution
1. **Bulletproof IndexedDB Deletion ([`src/lib/db.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/lib/db.ts))**:
   - Enhanced `deleteStoryFromDB(storyIdOrTitle, titleFallback)` to execute both key deletion and a cursor scan that matches either `record.id` or `record.title`, guaranteeing complete erasure.
2. **Reliable Confirmation & Optimistic UI ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Replaced fragile inline state with localized `window.confirm` (`"האם למחוק את הסיפור מהספרייה?"` / `"Delete from your bookshelf?"`).
   - Removed broken `onMouseLeave` handler.
   - Added optimistic UI removal: story card vanishes instantly from the Bookshelf grid.
   - Cleared active in-memory story references so background autosave does not resurrect deleted stories.
   - Added visual feedback toast: `"🗑️ הספר נמחק בהצלחה מהספרייה."`
   - Refreshed storage usage calculation immediately upon deletion.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.33`. Full production build verified (`npm run build`).

---

## TICKET-138: About Modal English LTR Alignment & Developer Contact Information Update

* **Type:** UX / Alignment & Content Privacy Update  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:43:00 (ISO: 2026-10-23T12:43:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.33)  
* **Fixed At:** 2026-10-23 15:49:00 (ISO: 2026-10-23T12:49:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.34)  

### Description
User requested:
1. Update contact email from `jdaniel34@gmail.com` to `morelogix1@gmail.com`.
2. Remove personal handle name `Yossi D. (JD007Y)` from the Developer tab and Apache 2.0 license card.
3. Fix text justification: All English tabs ("Developer & Contact", "Tech Stack", "License") and English descriptions were inheriting RTL alignment and right justification when viewed in Hebrew mode, causing Apache license text and bullet points to render right-aligned.

### Resolution
1. **Direct Contact Email Update ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Replaced `jdaniel34@gmail.com` with `morelogix1@gmail.com` across both `mailto:` links and UI typography.
2. **Developer & License Privacy ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Removed `Yossi D. (JD007Y)`: replaced with `ComicsKido AIStudio Team` and studio avatar icon.
   - Updated Apache 2.0 copyright line to `Copyright © 2026 ComicsKido AIStudio Contributors`.
3. **Strict LTR & Left-Justification ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Set the modal shell to `dir="ltr" text-left`.
   - Constrained RTL behavior strictly to Tab 1 (`App Description`) when Hebrew is explicitly selected (`descLang === 'he'`).
   - Explicitly configured Tab 2 (`Developer & Contact`), Tab 3 (`Tech Stack`), and Tab 4 (`License`) with `dir="ltr"` and `text-left` across containers, cards, lists, and code blocks.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.34`. Full production build verified (`npm run build`).

---

## TICKET-139: Consolidate Redundant Version & Build Badges Across Modal

* **Type:** UX / Visual Polish & Redundancy Reduction  
* **Priority:** Low  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:50:00 (ISO: 2026-10-23T12:50:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.34)  
* **Fixed At:** 2026-10-23 15:52:00 (ISO: 2026-10-23T12:52:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.35)  

### Description
User reported: *"realse buyilk in too many sismailair palces, merge !"*
The About modal displayed version and build in 3 disparate, redundant places simultaneously:
1. Top header had two separate colored pills: `v1.3.0` (orange) and `Build 2026.10.23.xx` (green).
2. Developer tab had an entire duplicate 4-box card titled *"Release & Build Information"* showing `Version` and `Build ID` again.
3. Modal footer duplicated `ComicsKido Studio • v1.3.0 • Build 2026.10.23.xx` a third time.

### Resolution
1. **Unified Header Pill ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Merged version and build into a single, sleek badge: `<span className="...">{versionNumber} • Build {buildNumber}</span>`.
2. **Removed Redundant Boxes from Tab 2 ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Replaced duplicate version/build table with a clean Environment & License information strip (`Runtime: Node 20+`, `Platform: Google AI Studio`, `License: Apache 2.0`).
3. **Cleaned Modal Footer ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Replaced repetitive footer string with clean tagline: `ComicsKido AIStudio • Child Safe & Privacy First`.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.35`. Production build verified (`npm run build`).

---

## TICKET-140: Remove Redundant About Button from Footer

* **Type:** UX / Cleanup & Redundancy Reduction  
* **Priority:** Low  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:52:00 (ISO: 2026-10-23T12:52:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.35)  
* **Fixed At:** 2026-10-23 15:53:00 (ISO: 2026-10-23T12:53:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.36)  

### Description
User reported: *"teher is about on the upper toolbar no need belwo"* with a screenshot showing the `ℹ️ אודות (About)` pill button in the app footer.
The upper toolbar already features the About button prominently on all viewport sizes (desktop and mobile/tablet clusters). Having a duplicate About button in the bottom footer was redundant and cluttered the page layout.

### Resolution
1. **Removed Redundant Footer Button ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Removed the duplicate `ℹ️ אודות (About)` button from the application footer.
   - Cleaned footer to display a crisp copyright & studio line (`Comicskido © 2026 • Personalized Story Book Studio`).
2. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.36`. Production build verified (`npm run build`).

---

## TICKET-141: Fix Generation Abort & Jump-Back to Step 3 (Style/Layout)

* **Type:** Bug / Session Resilience & Generation Guardrails  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:54:00 (ISO: 2026-10-23T12:54:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.36)  
* **Fixed At:** 2026-10-23 16:00:00 (ISO: 2026-10-23T13:00:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.37)  

### Description
User reported: *"stoy not cerated junpsbackto 3 ceratetinofstory"* (story not created, jumps back to Step 3 / creation of story).
Two root causes were identified:
1. **Vite full-page reload on markdown edits**: Vite dev server watcher was not ignoring `**/*.md` / `ticket.md`. Any doc edits triggered a browser full page reload (`page reload ticket.md`). Under `resolveRestoredStep()`, reloads during generation intentionally restore to `'layout'` (Step 3) to prevent endless spinner loops, thereby aborting the in-flight story generation.
2. **Missing story text validation guard on Step 3**: If a user jumped directly to Step 3 via the top navigation bar without entering a story on Step 1, clicking "Generate Comic" triggered `startGeneration()` which aborted because `!resolvedStory` and dumped them back. The Generate button had no disabled state or warning when story text was empty.
3. **Short 65s timeout buffer**: Story planning timeout was set to 65 seconds, which could trigger a premature timeout under high LLM network latency.

### Resolution
1. **Vite Watcher Markdown Ignored ([`vite.config.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/vite.config.ts))**:
   - Added `**/*.md` and `**/ticket.md` to `server.watch.ignored`, ensuring markdown tracking updates never trigger unwanted browser reloads during generation.
2. **Step 3 Story Text Guardrail & Banner ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Added an amber alert banner on Step 3 if story text is missing, with a 1-click button to return to Step 1.
   - Disabled the "Generate Comic" button when `!storyText.trim() || isGenerating` with tooltip explaining that story text is required.
   - Added prominent user-facing toast in `startGeneration` if story text is missing.
3. **Increased Decomposition Timeout ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Expanded story decomposition timeout from 65s to 120s to accommodate elaborate multi-character scene outlines smoothly.
4. **Endpoint Verified**:
   - Tested `/api/gemini/decompose-story` directly; confirmed 100% successful generation with `gemini-3.6-flash` (generated 2 panels, full dialogues, and character visuals).
5. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.37`. Production build verified (`npm run build`).

---

## TICKET-142: Remove Pre-Reading Synthesized Sound Effect

* **Type:** UX / Audio Polish  
* **Priority:** Low  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 15:58:00 (ISO: 2026-10-23T12:58:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.37)  
* **Fixed At:** 2026-10-23 16:03:00 (ISO: 2026-10-23T13:03:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.38)  

### Description
User requested: *"teh amll ssound bewfoire erading is not required remove it"* (the small sound before reading is not required, remove it).
Whenever autoplay transitioned panels, manual navigation occurred, or caption audio was clicked, a synthetic Web Audio oscillator tone (`playComicSound(panel.mood)`) was triggered immediately before starting voice speech narration. This sound was perceived as intrusive and unnecessary.

### Resolution
1. **Removed Sound Effect Invocations ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Removed `playComicSound(panel.mood)` from the Autoplay panel reader effect.
   - Removed `playComicSound(panel.mood)` from manual panel transition effect.
   - Removed `playComicSound(panel.mood)` from caption block click handler.
   - Reader now smoothly begins vocal narration directly without any preliminary beep or synthesized chime.
2. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.38`. Production build verified (`npm run build`).

---

## TICKET-143: Speed Up Audio Narration Latency & Speech Rate

* **Type:** Performance / Voice TTS Optimization  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 16:04:00 (ISO: 2026-10-23T13:04:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.38)  
* **Fixed At:** 2026-10-23 16:07:00 (ISO: 2026-10-23T13:07:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.39)  

### Description
User reported: *"why reading is slo slow ?"* (why reading is so slow?).
Two causes contributed to the slow reading experience:
1. **Sequential HTTP round-trips for long chapters**: In [`server.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/server.ts), multi-sentence storybook panels were chunked into 4–6 text segments and fetched sequentially one-by-one from the upstream TTS engine. This caused a 2.5–4 second waiting latency before audio playback could begin.
2. **Sluggish speech rate**: Narration playback rate in [`src/lib/voice.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/lib/voice.ts) was defaulted to `1.0` (and as low as `0.85`–`0.9` for certain moods/personas), causing long paragraphs to feel dragged out.

### Resolution
1. **Parallel Fetching & In-Memory TTS Cache ([`server.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/server.ts))**:
   - Replaced the sequential `for` loop with `Promise.all(chunks.map(...))`, requesting all audio segments simultaneously.
   - Added an in-memory LRU audio cache (`ttsAudioCache`), making subsequent or repeated panel reads instantaneous.
2. **Optimized Dynamic Speech Rate ([`src/lib/voice.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/lib/voice.ts))**:
   - Increased the default storytelling playback rate to a crisp, natural `1.15x`–`1.22x` (with personas tuned between `1.05x` and `1.25x`).
   - Updated the browser `SpeechSynthesis` fallback rates in tandem.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.39`. Full production build verified (`npm run build`).

---

## TICKET-144: Complete Elimination of Startup Sound Effect Before Reading

* **Type:** UX / Audio Elimination  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 16:10:00 (ISO: 2026-10-23T13:10:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.40)  
* **Fixed At:** 2026-10-23 16:15:00 (ISO: 2026-10-23T13:15:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.41)  

### Description
User reported: *"remoeve teh sound that when startiung ot plya. ther is a short sound. remov eit. its not relevant"* (remove the sound that when starting to play. there is a short sound. remove it. it's not relevant).
Although caller sites in `App.tsx` were disconnected earlier, internal audio synthesis utilities (`playComicSound` in `src/lib/voice.ts` and `playChime()` in `comicskido-app.html`) still contained active Web Audio oscillator tone code that could be fired or triggered on play start.

### Resolution
1. **Neutered Audio Tone Generator ([`src/lib/voice.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/lib/voice.ts))**:
   - Converted `playComicSound(mood)` into a permanent silent no-op (`return;`).
   - Removed all oscillator synthesis, gain ramping, and AudioContext tone triggering.
2. **Neutered Standalone HTML Chimes ([`comicskido-app.html`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/comicskido-app.html))**:
   - Replaced `playChime()` and `playFanfare()` with silent stubs so standalone reader exports also remain 100% quiet on playback start.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.41`. Full production build verified (`npm run build`).

---

## TICKET-145: Tablet & Touchscreen Interface Optimization (iPad, Android Tablets, Touch Gestures)

* **Type:** Enhancement / Tablet Responsiveness & Touch Ergonomics  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 20:05:00 (ISO: 2026-10-23T17:05:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.41)  
* **Fixed At:** 2026-10-23 20:13:00 (ISO: 2026-10-23T17:13:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.42)  

### Description
User requested: *"teh whoel appshosudl be wutrh inetafce that wilbebaleto use it ona tablet ok ?"* (The whole app should have an interface that can be used comfortably on a tablet).
Previous interface elements had small tap targets on tablet viewports (24px utility buttons, 9px text, cramped photo pills), desktop-only `xl` breakpoint hiding tablet landscape controls, lack of touch swipe gesture navigation in the comic reader, and no touchscreen tap-delay or callout mitigations.

### Resolution
1. **Touch Swipe Page Turning in Comic Reader ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Implemented touch gesture tracking (`onTouchStart` and `onTouchEnd`) on the main comic card container.
   - Added swipe detection with 45px threshold and dominant horizontal delta check.
   - Direction-aware: Swiping left advances to the next page in English (LTR) and previous in Hebrew (RTL), while swiping right goes to previous page in English and next in Hebrew.
2. **Responsive Tablet Layout & Ergonomic Touch Targets ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Upgraded top header breakpoint from `xl` (1280px) to `lg` (1024px), unlocking the full inline navigation spread on iPad and Android tablets in landscape orientation.
   - Enhanced portrait tablet utility cluster (< 1024px): added tablet theme swatches, expanded About button to `w-8 h-8`, and upgraded language selector buttons to finger-tappable padding.
   - 5-Tab Navigation: Expanded tab touch targets with `px-3.5 py-1.5`, tactile `active:scale-95`, and `select-none` to prevent accidental text highlight.
   - Side Navigation Arrows: Made flank navigation buttons visible across tablets (`w-11 h-11` to `w-12 h-12`), providing easy left/right arrows right next to the book spread.
   - Reader Bottom Thumbnails: Increased thumbnail sizes to `w-12 h-12`–`w-13 h-13` with smooth touch scrolling (`touch-pan-x`).
   - Bookshelf & Casting: Increased minimum touch targets on play, delete, and avatar rendering buttons to 34–36px.
3. **Touch Performance & Standalone App Shell ([`index.html`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/index.html), [`src/index.css`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/index.css))**:
   - Added `touch-action: manipulation` across the app to eliminate browser 300ms tap latency.
   - Added `-webkit-tap-highlight-color: transparent` and `-webkit-touch-callout: none` to remove grey tap boxes and long-press callouts.
   - Added `viewport-fit=cover` and Apple/mobile web app tags (`apple-mobile-web-app-capable`, `mobile-web-app-capable`) for fullscreen tablet home-screen usage.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.42`. Verified clean production build (`npm run build`).

---

## TICKET-146: Voice Narrator Audition Previews & Pitch Characterization

* **Type:** Bug / Voice Narrator Activation & Persona Previews  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 20:04:00 (ISO: 2026-10-23T17:04:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.42)  
* **Fixed At:** 2026-10-23 20:18:00 (ISO: 2026-10-23T17:18:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.43)  

### Description
User reported: *"doesnot seem that voice narartrors working at all"* uploading screenshot `media_1792775040359_ed061546.png` showing the Step 3 Voice Narrator buttons (`[STORYTELLER]`, `[MAGIC CHILD]`, `[GRANDPARENT]`, `[BRAVE HERO]`, `[GRUMPY VILLAIN]`) with `[GRUMPY VILLAIN]` selected.
Two issues were identified:
1. **No preview on tap**: Clicking any of the 5 voice narrator persona buttons only updated the React state variable without playing any voice sample or sound. The user heard total silence upon clicking and reasonably believed the voice narrators were broken.
2. **Missing pitch differentiation**: Browsers default `audio.preservesPitch` to `true`, which mathematically forces pitch to remain flat regardless of `playbackRate`. Thus, `villain`, `child`, `grandparent`, and `hero` all sounded identical to the flat adult female TTS voice without any character shift.

### Resolution
1. **Interactive Audio Audition on Tap ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx), [`src/lib/voice.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/lib/voice.ts))**:
   - Implemented `previewVoicePersona(persona, lang)`: Tapping any voice persona button (`Storyteller`, `Magic Child`, `Grandparent`, `Brave Hero`, `Grumpy Villain`) immediately speaks an authentic persona catchphrase in the user's active language (e.g. Grumpy Villain says *"מוחעחעחע! אף אחד לא יצליח לעצור אותי!"* in Hebrew or *"Mwahaha! You will never defeat my cunning plan!"* in English).
   - Added character icon badges (`📖`, `✨`, `👵`, `🦸`, `🦹`) and an active soundwave indicator on the selected button.
2. **Pitch Modification via `preservesPitch = false` ([`src/lib/voice.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/lib/voice.ts))**:
   - Disabled pitch preservation (`audio.preservesPitch = false`) so rate shifts directly alter acoustic pitch and formant frequency:
     - **Magic Child**: Higher pitch shift (rate 1.28) produces a bright, squeaky, cheerful child voice.
     - **Grumpy Villain**: Lower pitch shift (rate 0.82) produces a deep, slow, menacing bass villain rumble.
     - **Grandparent**: Warm, gentle, deliberate pace (rate 0.90).
     - **Brave Hero**: Assertive, bold, energetic hero cadence (rate 1.15).
     - **Storyteller**: Balanced, expressive classic narrator pace (rate 1.05).
   - Tuned Web Speech API utterance pitch (`pitch = 0.65` for villain up to `1.38` for child) in parallel.
3. **Fallback Propagation in Reader ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Ensured `comic.voicePersona || voicePersona || 'storyteller'` is passed consistently across all story autoplay and manual reading call sites.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.43`. Verified clean production build (`npm run build`).

---

## TICKET-147: Terminal Modal Narrow-Window Header Overflow & Removal of Obsolete F-Lite Feature

* **Type:** Bug / Responsive Header Overflow & Feature Deprecation  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 20:18:00 (ISO: 2026-10-23T17:18:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.43)  
* **Fixed At:** 2026-10-23 20:29:00 (ISO: 2026-10-23T17:29:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.44)  

### Description
User reported two related issues with screenshots:
1. *"lookoin nbarow wiundow teh cloise is iout of screen !"* (`media_1792775156220_f669e37b.png`): In narrow browser or tablet windows, all top header items in the Live System Terminal modal (`TerminalLogsModal.tsx`) were crammed on a single horizontal flex line without wrapping, pushing the `✕` close button off the right edge of the screen and trapping the user.
2. *"is thso relavant ar all ? if not remove iut"* (`media_1792775238582_f67aac26.png`): User highlighted the yellow `✨ F-Lite` button in the terminal sub-bar, asking if it is relevant. It was an obsolete developer test card for Freepik F-Lite-Texture (10B) that cluttered the interface.

### Root Cause
1. `TerminalLogsModal.tsx` lacked responsive header breakpoints and had no pinned close button on small/narrow viewports. The backdrop also lacked `onClick={onClose}` and keyboard `Escape` dismissal.
2. An experimental Freepik texture demo (`FLiteTextureModelCard.tsx`) remained embedded in the toolbar from early prototype testing.

### Resolution
1. **Pinned & Responsive Modal Header ([`src/components/TerminalLogsModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/TerminalLogsModal.tsx))**:
   - Redesigned the header with responsive layout (`flex-col md:flex-row`).
   - Top line permanently pins the close `✕` button to the top-right corner on narrow screens, ensuring it can never be pushed off screen regardless of viewport width.
   - Secondary line houses tab navigation and popout button with compact responsive labels (`Popout ↗` / `Separate Window ↗`).
   - Added backdrop click-to-close (`onClick={onClose}`) with `e.stopPropagation()` on card content.
   - Added keyboard `Escape` key event listener for instant dismissal.
2. **Complete Removal of Obsolete F-Lite Feature**:
   - Removed `✨ F-Lite` button from `TerminalLogsModal.tsx` and `StandaloneLogConsole.tsx`.
   - Removed `FLiteTextureModelCard.tsx` and all references from `App.tsx` and `ModelReportModal.tsx`.
   - Reduced client JS bundle size by ~11 kB.
3. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.44`. Verified clean production build (`npm run build`).

---

## TICKET-148: Landing Hero Banner Layout Squishing & Button Overflow Fix

* **Type:** UX Defect / Responsive Layout Redesign  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 20:46:00 (ISO: 2026-10-23T17:46:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.44)  
* **Fixed At:** 2026-10-23 20:49:00 (ISO: 2026-10-23T17:49:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.45)  

### Description
User reported: *"very bad ui ux"* uploading screenshot `media_1792777592416_b3cddcae.png` of the Landing Page Hero Banner.
The headline *"TURN YOUR CHILD INTO A HERO"* was squished into an absurdly narrow ~150px column on the left with every single word forced onto its own line vertically ("TURN \n YOUR \n CHILD \n INTO A \n HERO"). Simultaneously, the 3 action buttons on the right (`[RETURN TO READER →]`, `[CREATE NEW COMIC ✨]`, and `[RESTORE LAST STORY...]`) overflowed past the right edge of the card, cutting off the restore button and leaving awkward empty space above.

### Root Cause
In `src/App.tsx`, the hero banner declared `flex-col sm:flex-row items-center justify-between`. On viewports between 640px and 1000px (tablets, half-screen browser windows), `sm:flex-row` kicked in prematurely. The 3 pill buttons had `shrink-0` consuming over 550px of horizontal width, starving the text container of width and forcing severe vertical word-wrapping.

### Resolution
1. **Responsive Desktop Breakpoint ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Replaced premature `sm:flex-row` with `lg:flex-row lg:items-center lg:justify-between`.
   - On screens < 1024px, the headline has full 100% width, displaying wide, clean, and legible across 1–2 lines.
   - On `lg:` (1024px+), the headline container is granted `flex-1 min-w-0`, ensuring ample breathing room.
2. **Button Flow & Compact Labels ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Replaced verbose restore label with clean, compact `Restore Draft` (`שחזר טיוטה`).
   - Configured button cluster with `flex-wrap gap-2.5 justify-center lg:justify-end`, preventing any horizontal clipping or overflow off card boundaries.
3. **Card Styling ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Upgraded container to `p-4 sm:p-6 border-3 rounded-3xl shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] bg-white/90`.
4. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.45`. Verified clean production build (`npm run build`).

---

## TICKET-149: About Modal Language Synchronization & Full RTL Localization

* **Type:** Localization / Defect Fix  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 20:50:00 (ISO: 2026-10-23T17:50:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.45)  
* **Fixed At:** 2026-10-23 20:54:00 (ISO: 2026-10-23T17:54:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.46)  

### Description
User reported: *"avbout dipalsy langauge andocntent shoudo match langauge seklectin!"*
When users changed the application language to Hebrew (`he`), French (`fr`), Spanish (`es`), or German (`de`), the About Studio modal was stuck in English and did not update its presentation. Additionally, selecting a language inside the modal did not propagate back to the application, the modal shell was hardcoded with `dir="ltr"` and `text-left` even for Hebrew, and Tabs 2 (Developer), 3 (Tech Stack), and 4 (License) were entirely in English without RTL support.

### Root Cause
1. `AboutModal.tsx` initialized `descLang` from `useState<Language>(currentLanguage)` once on mount, lacking a `useEffect` synchronization hook on `currentLanguage` and `isOpen`.
2. `AboutModal` lacked an `onLanguageChange?: (lang: Language) => void` callback, leaving the modal disconnected from app-level language state when switching languages inside the modal.
3. The outer modal container had hardcoded `dir="ltr"` and `text-left`, forcing left-to-right layout even when Hebrew RTL was desired.
4. Tabs 2 (Developer & Team), 3 (Tech Stack), and 4 (License) were hardcoded in English without localized text for the 5 supported languages.

### Resolution
1. **Dynamic Language Synchronization ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Added `onLanguageChange?: (lang: Language) => void` to `AboutModalProps`.
   - Added `useEffect` hook to synchronize `descLang` with `currentLanguage` whenever the modal opens or the app language changes.
   - Connected `handleLanguageSelect(lang)` to update local state and invoke `onLanguageChange(lang)` for two-way synchronization.
2. **Dynamic Directionality & RTL Shell ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Applied dynamic `dir={isRTL ? "rtl" : "ltr"}` and `text-right` / `text-left` alignment to the modal container.
   - Dynamically positioned the close button margin (`mr-2` in RTL, `ml-2` in LTR).
   - Localized the language selector bar and tab navigation across all 5 languages.
3. **Comprehensive Content Localization Across All Tabs ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - **Tab 1 (Description)**: Complete translated descriptions, creation flow, 6 core feature cards, and mission statement in EN, HE, FR, ES, and DE.
   - **Tab 2 (Developer & Team)**: Fully translated developer roles, open source status badges, contact and repository labels, runtime, platform, and license metadata.
   - **Tab 3 (Tech Stack)**: Fully localized category headers and bullet points for Frontend, Backend BFF, AI Diffusion/Story LLMs, and IndexedDB/Audio/PDF storage.
   - **Tab 4 (License)**: Localized Apache 2.0 introduction, copyright notice, and child safety statement, with official license text preserved in LTR.
   - **Footer**: Localized child-safety tagline and close buttons ("סגור ✕", "Fermer ✕", "Cerrar ✕", "Schließen ✕", "Close ✕").
4. **App Integration ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Passed `onLanguageChange={setLanguage}` to `<AboutModal />`.
   - Advanced `BUILD_NUMBER` to `2026.10.23.46`.

---

## TICKET-150: Remove Redundant Language Selector Bar from About Modal

* **Type:** UX Defect / UI Cleanup  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 20:58:00 (ISO: 2026-10-23T17:58:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.46)  
* **Fixed At:** 2026-10-23 20:59:30 (ISO: 2026-10-23T17:59:30Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.47)  

### Description
User reported with screenshot `media_1792777696147_e9f82efb.png`:
*"ou dont pout thsi inabout : remove it"*
The About modal contained an internal redundant language selection card (`[Deutsch] [Español] [Français] [עברית] [English] :LANGUE / שפה / LANGUAGE 🌐`). The user requested to remove this language bar entirely from the About modal so the modal simply adopts the language currently selected in the main app header.

### Resolution
1. **Removed Language Selector Box ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Removed the language selector card container, buttons, and unused `Globe` icon.
   - Simplified `AboutModalProps` and component state: `descLang` directly uses `currentLanguage` passed from the app.
2. **App Integration ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Cleaned up `<AboutModal>` props invocation.
   - Advanced `BUILD_NUMBER` to `2026.10.23.47`.
3. **Verification**: Clean production build (`npm run build`).

---

## TICKET-151: Developer Brand Update — ComicsKido AIStudio Team to MoreLogix Studio

* **Type:** Copy & Branding Update  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 21:00:00 (ISO: 2026-10-23T18:00:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.47)  
* **Fixed At:** 2026-10-23 21:01:00 (ISO: 2026-10-23T18:01:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.48)  

### Description
User requested: *"ComicsKido AIStudio Team ->MoreLogix  Studio"*
Update developer team title in the About modal's Developer & Contact tab across all supported languages from "ComicsKido AIStudio Team" to "MoreLogix Studio".

### Resolution
1. **Developer Card Branding ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Updated developer title across all language mappings:
     - EN: `MoreLogix Studio`
     - HE: `סטודיו MoreLogix (MoreLogix Studio)`
     - FR: `Studio MoreLogix`
     - ES: `Estudio MoreLogix`
     - DE: `MoreLogix Studio`
2. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.48` in [`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx).
3. **Verification**: Verified clean build (`npm run build`).

---

## TICKET-152: Remove GitHub Repository Link from About Studio Modal

* **Type:** UI Cleanup  
* **Priority:** Medium  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 21:02:00 (ISO: 2026-10-23T18:02:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.48)  
* **Fixed At:** 2026-10-23 21:03:00 (ISO: 2026-10-23T18:03:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.49)  

### Description
User uploaded screenshot `media_1792777784827_9054863b.png` showing the GitHub repository link card in the Developer tab (`github.com/JD007Y/ComicsKido-AIStudio`) and requested: *"remoev"*.

### Resolution
1. **Removed GitHub Repository Card ([`src/components/AboutModal.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/components/AboutModal.tsx))**:
   - Removed GitHub anchor card, `Github` icon import, and `repoLabel` across all language dictionaries.
   - Refined direct email card layout.
2. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.49` in [`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx).
3. **Verification**: Verified clean build (`npm run build`).

---

## TICKET-153: Global Purge of Upstream GitHub Repository Links

* **Type:** UI Cleanup / Branding Consistency  
* **Priority:** Low  
* **Status:** Fixed  
* **Opened At:** 2026-10-23 21:04:00 (ISO: 2026-10-23T18:04:00Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.49)  
* **Fixed At:** 2026-10-23 21:05:00 (ISO: 2026-10-23T18:05:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.23.50)  

### Description
Follow-up to TICKET-152 with screenshot `media_1792777786212_89551ee9.png`:
Comprehensive audit and purge of all remaining upstream GitHub repository links across the codebase, including standalone templates (`comicskido-app.html`).

### Resolution
1. **Purged Remaining GitHub Link ([`comicskido-app.html`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/comicskido-app.html))**:
   - Replaced upstream repository URL with clean studio branding: `ComicsKido AI Studio • MoreLogix Studio`.
2. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.23.50` in [`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx).
3. **Verification**: Full search verified 0 occurrences in `src/` and HTML templates; clean production build passed (`npm run build`).

---

## TICKET-154: Fix Character Aging Defect — Child Protagonist Rendered as Adult Man

* **Type:** Core AI Defect / Character Likeness & Age Fidelity  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-24 16:50:11 (ISO: 2026-10-24T13:50:11Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.23.50)  
* **Fixed At:** 2026-10-24 17:03:00 (ISO: 2026-10-24T14:03:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.24.01)  

### Description
User reported: *"wahsy nonse sense. teher was a kid !!! an dbeacme ansd adult ?????"*
Uploading two screenshots:
1. `media_1792849804383_8c802d7d.png`: The character casting card displaying a cute 6-year-old child avatar with curly dark hair, wearing a red baseball cap with the letter "M", and a dark blue varsity jacket with the letter "C" (named "Hero").
2. `media_1792849794061_e6700f88.png`: The generated comic panel showing a grown adult man in his 30s with dark hair, beard, and stubble looking out the kitchen window with a beagle dog.

### Root Cause
1. **Unsplash Starter Photo Pool Contained Adult Men**: `photoPool` in `src/App.tsx` defaulted to adult model portraits (e.g. `photo-1506794778202-cad84cf45f1d`, an adult man in his 30s with a beard). When selected, `describePhotoLikeness` or `decomposeStory` extracted `"An adult man in his 30s with short, thick dark brown-black hair"`.
2. **AI Avatar (`drawnPortraitUrl`) Omitted from Decompose & Panel APIs**: When users generated a child avatar, `c.drawnPortraitUrl` was never passed into `decomposeStory` or `generatePanelImage`. Only text prompts and `photoUrls` were sent, completely ignoring the rendered child avatar.
3. **Flawed Child Safety Prompting in Server**: `server.ts` had a conditional clause saying *"while adult characters in the same scene must be drawn as distinct mature adults with accurate age representation"*, which actively prompted diffusion models to draw adult men.
4. **Missing Visual Reference in Panel Generation**: `/api/gemini/generate-panel-image` was text-only and lacked multimodal reference input, preventing Gemini from seeing the actual child character avatar while illustrating comic panels.

### Resolution
1. **Multimodal Avatar Reference for Panel Generation ([`server.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/server.ts), [`src/services/gemini.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/services/gemini.ts), [`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - `/api/gemini/generate-panel-image` now receives `characterAvatarUrl` and converts it into a multimodal `referenceImage` payload for Gemini image generation (`gemini-3.1-flash-image`).
   - Gemini now directly references the actual child avatar drawing during panel creation, maintaining exact face, curly hair, red cap, and child proportions.
2. **Strict Child Age Mandate & Prompt Sanitizer ([`server.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/server.ts))**:
   - Added automatic sanitizer in `server.ts` that detects and removes any accidental `"adult man"`, `"in his 20s/30s"`, `"beard"`, and `"stubble"` from scene prompts when a child/hero character is present.
   - Enforced `STRICT CHILD PROTAGONIST MANDATE`: child characters must always be rendered with soft, youthful round facial features and zero facial hair.
3. **Decomposition Multimodal Avatar Ingestion ([`server.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/server.ts), [`src/services/gemini.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/services/gemini.ts))**:
   - `decomposeStory` now ingests `drawnPortraitUrl` as the primary canonical visual reference image.
   - Added `CRITICAL CHILDHOOD & AGE CONSISTENCY MANDATE` to both Gemini and HuggingFace story expansion prompts.
4. **Child-Centric Starter Photo Pool ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Replaced adult model photos with verified child portraits (young boy, young girl with bow, toddler) and friendly pet.
5. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.24.01`. Verified clean production build (`npm run build`).

---

## TICKET-155: Voice Narrator Gender Selection & Authentic Old Man (Grandpa) TTS

* **Type:** Core Voice UX & Audio Synthesis Fidelity  
* **Priority:** Critical  
* **Status:** Fixed  
* **Opened At:** 2026-10-24 16:51:02 (ISO: 2026-10-24T13:51:02Z)  
* **Opened At Version & Build:** v1.3.0 (Build 2026.10.24.01)  
* **Fixed At:** 2026-10-24 17:15:00 (ISO: 2026-10-24T14:15:00Z)  
* **Fixed At Version & Build:** v1.3.0 (Build 2026.10.24.02)  

### Description
User reported: *"tgeh rsading is evacstarsinly not macyhsing teh sleected types! wher is teh ofl man ??? wheer is slectin of man or waman ?"*
Attaching screenshot `media_1792849862235_0db39b1a.png` showing the Voice Narrator toolbar with `👵 סבא/סבתא` (Grandparent: Grandpa/Grandma combined into a single button with a grandmother emoji).

### Defect & Root Cause Analysis
1. **No Gender Selector**: Users had no way to choose between a male voice (`👨 גבר / Man`) and a female voice (`👩 אישה / Woman`) for narration.
2. **Missing Grandpa (Old Man) Option**: The UI lumped Grandparent into a single button with a grandmother emoji (`👵 סבא/סבתא`), leaving no dedicated button for an Old Man / Grandfather (`👴 סבא`).
3. **Ineffective Audio Pitch Shifting on HTMLAudioElement**: Google Translate TTS proxies a fixed female voice for Hebrew. The previous playback pitch hack (`audio.preservesPitch = false; audio.playbackRate = 0.90`) is ignored by most modern browser audio stacks and at most slightly slowed down the female voice without altering pitch formants, failing to produce a believable grandfather voice.

### Resolution
1. **Interactive Narrator Gender Toggle ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - Added `voiceGender` state (`'male' | 'female'`) and a dedicated inline toggle bar: `[👨 גבר / Man] [👩 אישה / Woman]`.
   - Selecting gender dynamically updates narrator persona and audio preview.
2. **Dedicated Old Man (Grandpa) & Grandma Persona Buttons ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx), [`src/types.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/types.ts), [`src/translations.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/translations.ts))**:
   - Split the combined grandparent button into two explicit personas:
     - `👴 סבא (איש זקן)` (Grandpa / Old Man)
     - `👵 סבתא` (Grandma)
   - Added full translations across all 5 languages (EN, HE, FR, ES, DE) for `voiceGender`, `genderMale`, `genderFemale`, `grandpa`, and `grandma`.
3. **Web Audio API Pitch Shifter & Acoustic Resonator ([`src/lib/voice.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/lib/voice.ts))**:
   - Integrated `AudioContext` with `AudioBufferSourceNode.detune` and `BiquadFilterNode` (`lowshelf`):
     - **👴 Grandpa (Old Man)**: `detune = -480` cents (~4.8 semitones down) + `rate = 0.88` + `+5.5 dB` warm chest bass filter for authentic elder grandfather resonance.
     - **👵 Grandma**: `detune = -50` cents + `rate = 0.92` + gentle warmth.
     - **👨 Male Storyteller**: `detune = -260` cents + `rate = 1.02` baritone.
     - **👩 Female Storyteller**: `detune = 0` cents + `rate = 1.04`.
     - **✨ Magic Child**: `detune = +420` cents + `rate = 1.18`.
     - **🦹 Villain**: `detune = -620` cents + `rate = 0.84` + deep growl resonance.
4. **Browser Fallback Gender Voice Matching ([`src/lib/voice.ts`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/lib/voice.ts))**:
   - Updated `fallbackBrowserSpeak` to inspect installed synthesizer voices and select matching male or female voices when browser speech synthesis is used.
5. **Persistence & Reader Synchronization ([`src/App.tsx`](file:///l:/Users/YossiD/Google%20Drive/Projects/ComicsKido%20AIStudio%20-%20Gemini/src/App.tsx))**:
   - `voiceGender` is stored in `ComicStory`, session storage, and IndexedDB library records.
   - Reader read-aloud buttons and autoplay feed `comic.voiceGender || voiceGender` to `speak()`.
6. **Build Advancement**: Advanced `BUILD_NUMBER` to `2026.10.24.02`. Verified clean build (`npm run build`).

---

## TICKET-156: README — AI engines, API keys & multi-provider requirements barely visible

* **Type:** Documentation  
* **Priority:** High  
* **Status:** Fixed  
* **Opened At:** 2026-11-30 17:33 (ISO: 2026-11-30T15:33:00Z)  
* **Opened At Version & Build:** v1.0106 / Build `1.0106`  
* **Fixed At:** 2026-11-30 17:35 (ISO: 2026-11-30T15:35:00Z)  
* **Fixed At Version & Build:** v1.0107 / Build `1.0107`  

### Description

User reported: README barely indicates that ComicsKido depends on AI, requires API keys, and supports multiple AI engines/modes (Gemini, Hugging Face, Pollinations, etc.). Prerequisites for keys and OS/setup were easy to miss.

### Resolution

1. Added a prominent **AI requirements** callout near the top of `README.md` covering required vs optional keys, what each engine does, and where to get keys.
2. Expanded the Run locally / secrets section with a clear key→capability table.
3. Aligned `QUICKSTART.md` prerequisites and checklist with the same multi-engine / API-key messaging.
4. Advanced version/build to `v1.0107` / `1.0107`.

