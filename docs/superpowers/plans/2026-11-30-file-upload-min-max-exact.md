# File upload Min, Max and Exact tests Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Playwright coverage for the file upload question's Minimum, Maximum and Exact file count settings, in the designer and in the draft preview.

**Architecture:** One new spec, `1.15`, laid out like `1.14 - repeater_min_max.spec.ts`. The designer field locators and one setter go on `EditQuestionPage`. The preview helpers (upload a file, error summary) live in the spec, as they do in `1.14`.

**Tech Stack:** Playwright Test and TypeScript, run against the local harness (designer :3000, runner, `cdp-uploader`).

**Spec:** `docs/superpowers/specs/2026-11-30-file-upload-min-max-exact-design.md`

## Global Constraints

- New spec path: `tests/1.BasicFormCreationTests/1.15 - file_upload_min_max_exact.spec.ts`
- Test IDs `1.15.1`–`1.15.9`. Each title says what is tested in plain words, like `1.14`
- `test.describe.configure({ timeout: 90_000 })`
- Error summary locator: `page.locator('[data-module="govuk-error-summary"]')`
- Upload file: `test-data/test_upload.txt`
- `npm run format:check` and `npm run lint` must pass (the pre-commit hook runs both)
- No Claude attribution (no Co-Authored-By, no "Generated with") in commits or the PR

Copy, verbatim:

| Where              | Text                                                                                                                                                                                                                                                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Designer labels    | `Minimum file count (optional)`, `Maximum file count (optional)`, `Exact file count (optional)`                                                                                                                                                                                                                                              |
| Designer errors    | `Minimum file count must be a whole number between 1 and 25`, `Maximum file count must be a whole number between 1 and 25`, `Exact file count must be a whole number between 1 and 25`, `The minimum number of files you accept cannot be greater than the maximum`, `Enter an exact amount or choose the minimum and maximum range allowed` |
| Form errors        | `You must upload 2 files or more`, `You must upload exactly 2 files`                                                                                                                                                                                                                                                                         |
| Form at Max        | `You have reached the maximum number of files. Please remove a file to upload more.` (warning text; the upload form is not rendered)                                                                                                                                                                                                         |
| Form upload button | `Upload file` (`js-hidden`; JS may upload on file selection instead)                                                                                                                                                                                                                                                                         |

**Change from the design:** the engine hides the upload form once Max is reached, so 1.15.8 can't put 3 files on a Max 2 question. It asserts the Max warning instead, and that Continue then passes.

## Review Focus

1. **Upload not finished when Continue is clicked:** `cdp-uploader` scans each file asynchronously, so Continue can be rejected with "has not fully uploaded". `uploadFile` must wait until the row for the new file shows a complete status before it returns. Test: 1.15.7's final Continue passes with no error summary.
2. **The same file uploaded twice:** two rows can share a name. Assert the row count (e.g. `govuk-summary-list__row` inside the uploaded-files list) rather than the file name. Covered by 1.15.7/1.15.9 counting 2 rows.
3. **Remove link:** if a later test removes a file, it must target one row, not "the first Remove on the page". This plan doesn't remove files, so no test is needed. Don't add one.
4. **Preview error summary in the designer:** the designer page can render a second error summary from its preview panel. The `data-module` locator excludes it. Covered by every designer error test.
5. **Exact error placement:** the min/max-or-exact message may be attached to the Exact field or to Min. Assert it in the error summary only, not on a specific field, so the test doesn't break if the field changes.

---

### Task 1: Designer field locators and setter

**Files:**

- Modify: `pages/EditQuestionPage.ts` (next to `minLengthInput` / `setAnswerLimits`)

**Interfaces:**

- Produces:
  - `readonly minFilesInput: Locator` — `page.getByLabel('Minimum file count (optional)')`
  - `readonly maxFilesInput: Locator` — `page.getByLabel('Maximum file count (optional)')`
  - `readonly exactFilesInput: Locator` — `page.getByLabel('Exact file count (optional)')`
  - `async setFileCounts(counts: { min?: string; max?: string; exact?: string }): Promise<void>` — fills each given key and leaves the others alone. Strings, so invalid values can be entered.

- [ ] **Step 1:** Add the three locators in the constructor and `setFileCounts`.
- [ ] **Step 2:** `npm run lint` → no errors.
- [ ] **Step 3:** Commit: `git add pages/EditQuestionPage.ts && git commit -m "Add file count fields to EditQuestionPage"`

### Task 2: Designer tests 1.15.1–1.15.6

**Files:**

- Create: `tests/1.BasicFormCreationTests/1.15 - file_upload_min_max_exact.spec.ts`

**Interfaces:**

- Consumes: Task 1; `FormPage.createFileUpload(question, description)`, `PageOverview.clickChangeLinkForQuestionByName`, `PageOverview.verifySuccessBanner`, `EditQuestionPage.expandAdditionalSettings`, `EditQuestionPage.clickSaveAndContinue`
- Produces, for Task 3:
  - `QUESTION = 'Upload your proof of address'`
  - fixtures `formPage`, `selectPageTypePage`, `selectQuestionTypePage`, `pageOverview`, `editQuestionPage`
  - `errorSummary(page: Page): Locator`
  - `openFileCountSettings(pageOverview, editQuestionPage): Promise<void>` — Change link for `QUESTION`, then expand Additional settings
  - `saveFileCounts(counts, pageOverview, editQuestionPage): Promise<void>` — open, `setFileCounts`, save

Set up the fixtures and form creation the same way as `1.14`, adding an `editQuestionPage` fixture. `beforeEach`: add page → `question` → `fileUpload` → Save and continue → `createFileUpload(QUESTION, 'proof of address')` → success banner.

- [ ] **Step 1: Write the tests**, in `test.describe('1.15 - File upload: "Minimum", "Maximum" and "Exact" file count in the designer')`:

| Test                                       | Action                                              | Assertions                                                                                   |
| ------------------------------------------ | --------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 1.15.1 – Min 2 and Max 4 are saved         | `saveFileCounts({min:'2',max:'4'})`; banner; reopen | `minFilesInput` = `'2'`, `maxFilesInput` = `'4'`, `exactFilesInput` = `''`                   |
| 1.15.2 – Exact 3 is saved                  | `{exact:'3'}`; banner; reopen                       | `exactFilesInput` = `'3'`, min and max `''`                                                  |
| 1.15.3 – Min 0 and Max 26 are out of range | `{min:'0',max:'26'}`                                | the summary contains both the Minimum and Maximum range messages                             |
| 1.15.4 – Exact 26 is out of range          | `{exact:'26'}`                                      | the summary contains the Exact range message                                                 |
| 1.15.5 – Min 4 above Max 2 is rejected     | `{min:'4',max:'2'}`                                 | the summary contains the "cannot be greater than the maximum" message                        |
| 1.15.6 – Exact with Min is rejected        | `{min:'1',exact:'2'}`                               | the summary contains `Enter an exact amount or choose the minimum and maximum range allowed` |

- [ ] **Step 2: Run** with the harness up: `npx playwright test "1.15" --workers 1 --project "Google Chrome"` → 6 passed. If one fails on copy, check it against designer `advanced-settings-schemas.js` on `origin/main` and report it. Don't loosen the assertion.
- [ ] **Step 3: Check that 1.15.1 can fail:** temporarily change its expected `'4'` to `'5'`, run it and see it fail, then revert.
- [ ] **Step 4:** `npm run format:check && npm run lint` → clean.
- [ ] **Step 5:** Commit: `git commit -m "Add file upload Min, Max and Exact designer tests"`

### Task 3: Preview tests 1.15.7–1.15.9

**Files:**

- Modify: `tests/1.BasicFormCreationTests/1.15 - file_upload_min_max_exact.spec.ts`

**Interfaces:**

- Consumes: Task 2 exports; `getPreviewUrl(page)` from `~/tests/utils/preview.js`
- Produces (spec-local):
  - `uploadFile(page: Page): Promise<void>` — `setInputFiles('test-data/test_upload.txt')` on the file input, clicks `Upload file` only if it is visible, then waits until the uploaded-files list has one more row than before and the new row's status is no longer in progress. Find the real row and status selectors by running it once in the harness. Wait on the locator; never use a fixed timeout.
  - `uploadedRows(page: Page): Locator` — the rows of the uploaded-files summary list

- [ ] **Step 1: Write the tests**, in `test.describe('1.15 - File upload: file counts are enforced when filling in the form')`. Each test: `saveFileCounts(...)`, banner, `page.goto(await getPreviewUrl(page))`.

| Test                                                                           | Setting       | Steps and assertions                                                                                                                                                                              |
| ------------------------------------------------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.15.7 – with Min 2, 1 file is rejected and 2 files continue                   | `{min:'2'}`   | upload 1 → Continue → summary contains `You must upload 2 files or more`; upload 1 more → `uploadedRows` count 2 → Continue → `errorSummary` hidden and the heading `QUESTION` is no longer shown |
| 1.15.8 – with Max 2, the upload control is replaced by a warning after 2 files | `{max:'2'}`   | upload 2 → `uploadedRows` count 2 → the warning text (Global Constraints) is visible and the file input count is 0 → Continue → `errorSummary` hidden                                             |
| 1.15.9 – with Exact 2, 1 file is rejected and 2 files continue                 | `{exact:'2'}` | upload 1 → Continue → summary contains `You must upload exactly 2 files`; upload 1 more → Continue → `errorSummary` hidden                                                                        |

- [ ] **Step 2: Run** `npx playwright test "1.15" --workers 1 --project "Google Chrome"` → 9 passed.
- [ ] **Step 3: Check for flakiness:** `npx playwright test "1.15 - File upload: file counts" --workers 1 --project "Google Chrome" --repeat-each 3` → all passed.
- [ ] **Step 4:** `npm run format:check && npm run lint` → clean.
- [ ] **Step 5:** Commit: `git commit -m "Add file upload Min, Max and Exact form tests"`
- [ ] **Step 6:** Update the design doc's 1.15.8 row to match the behaviour above, and fold that into this commit (`git commit --amend --no-edit` before pushing).
