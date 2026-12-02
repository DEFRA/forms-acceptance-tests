# File upload: Minimum, Maximum and Exact file count tests

## Intent

Add acceptance coverage for the file upload question's "Minimum file count",
"Maximum file count" and "Exact file count" additional settings. Today nothing
tests them. This is the first of several min/max/exact components (checkboxes,
number and geospatial come later). Repeater pages are already covered by `1.14`.

## Goals

- The designer saves each setting, and it is still there after a reload.
- The designer rejects bad values with the right message.
- The form (draft preview) enforces each setting, at the limit and one past it.

## Non-goals

- File type, size, virus and empty-file errors.
- Welsh messages.
- File upload inside a repeater page.

## Approaches

1. **Designer and preview in one spec** (chosen). Full coverage. Preview tests
   are slower because each file goes through `cdp-uploader`.
2. Designer only. Fast and stable, but doesn't prove the form blocks anyone.
3. Build forms from JSON. Ruled out: the JSON upload test (`3.2.2`) is
   skipped, and the designer UI is part of what is under test.

## Design

New spec `tests/1.BasicFormCreationTests/1.15 - file_upload_min_max_exact.spec.ts`,
laid out like `1.14`: same fixtures, `beforeEach` adds a file upload question,
90 s timeout, error summary matched on `[data-module="govuk-error-summary"]`.

**Designer (`1.15 - designer`)**

| Test   | Input              | Expected                                                                                |
| ------ | ------------------ | --------------------------------------------------------------------------------------- |
| 1.15.1 | Min 2, Max 4       | Saved, values kept after reload                                                         |
| 1.15.2 | Exact 3            | Saved, value kept after reload                                                          |
| 1.15.3 | Min 0, Max 26      | "Minimum file count must be a whole number between 1 and 25" and the Maximum equivalent |
| 1.15.4 | Exact 26           | "Exact file count must be a whole number between 1 and 25"                              |
| 1.15.5 | Min 4, Max 2       | "The minimum number of files you accept cannot be greater than the maximum"             |
| 1.15.6 | Exact 2 with Min 1 | The "min/max or exact" error from the designer schema                                   |

**Form preview (`1.15 - form`)**

| Test    | Setting | Expected                                                                                                                                                   |
| ------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.15.7  | Min 2   | 1 file → "You must upload 2 files or more"; 2 files → continues                                                                                            |
| 1.15.8  | Max 2   | 2 files → "You have reached the maximum number of files…" warning, no Upload file button; a 3rd file chosen is not added (still 2 after reload); continues |
| 1.15.9  | Exact 2 | 1 file → "You must upload exactly 2 files"; 2 files → continues                                                                                            |
| 1.15.10 | Exact 2 | 3 files → "You must upload exactly 2 files"                                                                                                                |

## Calls made by the builder (Claude)

- Page object additions go in `PageOverview` or `FormPage` next to the existing
  helpers (`createFileUpload`, `configureRepeater`), accepting strings so
  invalid values can be entered.
- Uploads use `test-data/test_upload.txt`, uploaded once per file needed.
- The exact wording of the min/max-or-exact message is read from the designer
  at build time.
- Whether the form blocks a 3rd upload when Max is 2, or only errors on
  Continue, is checked live and the test asserts whichever the form does.

## Constraints

- Runs against the local harness (`cdp-uploader` is part of it) and CI.
- No Claude attribution in commits or PRs.
