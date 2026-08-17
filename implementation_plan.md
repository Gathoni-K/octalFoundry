# Code Review Comment Generation — Sub-Piece 1

## Step 1 Discovery Findings

### Finding 1.1 — `review_comments` table

**File**: [`reviewComments.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie/OctalFoundry/App/octalFoundry/backend/src/db/schema/aiReviewer/reviewComments.ts)
**Exported via**: [`aiReviewer/schema.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie/OctalFoundry/App/octalFoundry/backend/src/db/schema/aiReviewer/schema.ts) → [`db/schema/index.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie/OctalFoundry/App/octalFoundry/backend/src/db/schema/index.ts)

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK, `defaultRandom()` |
| `submission_id` | `uuid` | NOT NULL, FK → `submissions.id` ON DELETE CASCADE |
| `line_number` | `integer` | nullable |
| `step_number` | `integer` | nullable |
| `comment` | `text` | NOT NULL |
| `created_at` | `timestamptz` | `defaultNow()` |

**RLS**: Table-level RLS enabled. One SELECT policy: users see only comments on their own submissions (via `problem_attempts.user_id = auth.uid()`). No INSERT/UPDATE/DELETE student policies — the schema comment notes this is deferred to a later service pass. **No schema gap that blocks this task** — all columns this task needs are present.

---

### Finding 1.2 — `submissions` table

**File**: [`submission.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie/OctalFoundry/App/octalFoundry/backend/src/db/schema/conceptDiagnosis/submission.ts)

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` | PK |
| `problem_attempt_id` | `uuid` | FK → `problem_attempts.id` |
| `attempt_number` | `integer` | NOT NULL |
| `content` | `text` | **nullable** (null until math OCR runs) |
| `submission_type` | `submission_type` enum | `"code"` \| `"math"` |
| `language` | `language` enum | nullable; `"javascript"` \| `"typescript"` \| `"python"` \| `"java"` \| `"php"` \| `"c"` \| `"cpp"` \| `"csharp"` |
| `route` | `route` enum | NOT NULL; `"syntax_error"` \| `"runtime_error"` \| `"correct"` \| `"needs_diagnosis"` \| `"unparseable"` |
| `created_at` | `timestamptz` | NOT NULL |

---

### Finding 1.3 — Error hierarchy

**File**: [`middleware/errorHandler.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie/OctalFoundry/App/octalFoundry/backend/src/middleware/errorHandler.ts)

> [!NOTE]
> **Note**: `lib/errors.ts` also exists but is a different, less-complete hierarchy. All AI features import from `middleware/errorHandler.ts` — that is the canonical location.

Classes available: `AppError`, `ValidationError`, `AuthError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `RateLimitError`, **`AIProviderError`**.

`AIProviderError` — status `502`, code `"AI_PROVIDER_ERROR"` — is the correct error for AI provider failures. Import path used throughout the codebase: `"../../../middleware/errorHandler.js"`.

---

### Finding 1.4 — AI-facing Zod schema and `generateObject` pattern

**Reference file (end-to-end)**: [`extractMathSubmission.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie/OctalFoundry/App/octalFoundry/backend/src/features/ai/mathOcr/extractMathSubmission.ts) + [`mathExtractionSchema.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie\OctalFoundry\App\octalFoundry\backend\src\features\ai\mathOcr\mathExtractionSchema.ts)

Schema convention:
```ts
import { z } from "zod";
export const mySchema = z.object({ ... }).describe(...)  // or field-level .describe()
export type MyGeneration = z.infer<typeof mySchema>;
```

Generation function convention:
```ts
import { generateObject, NoObjectGeneratedError } from "ai";
import { AIProviderError } from "../../../middleware/errorHandler.js";

try {
    const { object } = await generateObject({
        model: 'google/gemini-2.5-flash',
        schema: mySchema,
        prompt: `...`,
    });
    return object;
} catch (err) {
    if (NoObjectGeneratedError.isInstance(err)) {
        throw new AIProviderError("specific message");
    }
    throw new AIProviderError("generic fallback message");
}
```

Test mock pattern for `ai`:
```ts
vi.mock("ai", () => {
    class MockNoObjectGeneratedError extends Error {
        static isInstance(err: any) { return err instanceof MockNoObjectGeneratedError; }
    }
    return { generateObject: vi.fn(), NoObjectGeneratedError: MockNoObjectGeneratedError };
});
```

Model used everywhere: `'google/gemini-2.5-flash'`.

---

### Finding 1.5 — Ownership / state-verification pattern in service functions

**Reference file**: [`createDiagnosis.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie/OctalFoundry/App/octalFoundry/backend/src/features/ai/conceptDiagnosis/createDiagnosis.ts)

Pattern:
1. Fetch the submission by ID. If empty → `throw new AppError("... not found", 404, "NOT_FOUND")`.
2. Check ownership/context field mismatch → `throw new AppError("...", 400, "MISMATCHED_...")`.
3. Check `route` eligibility → `throw new AppError("...", 400, "INVALID_ROUTE_FOR_...")`.
4. Fetch any other dependencies (attempt, history, etc.).
5. Call the AI generation function.
6. Wrap the DB insert in `try/catch`; re-throw `AppError` instances as-is; wrap unknown errors with a domain-specific code.

The nested-catch pattern in `processMathSubmission.ts` shows the outer `try/catch` pattern for multi-step operations where a single catch wraps the entire pipeline.

---

## Existing Asset Discovered

**[`hintGeneration/codeReviewSchema.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie/OctalFoundry/App/octalFoundry/backend/src/features/ai/hintGeneration/codeReviewSchema.ts)** already exists and already defines a `codeReviewSchema` and `CodeReviewGeneration` type that matches what Step 2 asks for. **This is reusable as-is** — Step 2 should import from it rather than creating a duplicate.

---

## Three Decisions Requiring Approval

> [!IMPORTANT]
> **Decision 1 — Submission state eligibility (Step 5.1)**
>
> The `route` enum values are: `"syntax_error"`, `"runtime_error"`, `"correct"`, `"needs_diagnosis"`, `"unparseable"`.
>
> My conclusion: **only `"correct"` is eligible for a code review**. The task states "the review always passes" and review comments are for accepted work. Routes `syntax_error`, `runtime_error`, and `unparseable` represent submissions that are outright broken and should be fixed first. Route `needs_diagnosis` means the submission was wrong enough that the AI diagnosed a conceptual error — not an accepted submission. Only `"correct"` means the submission passed. The service will reject any submission not on `"correct"` with code `"INVALID_ROUTE_FOR_REVIEW"`.
>
> **Confirm or correct this conclusion before implementation begins.**

> [!IMPORTANT]
> **Decision 2 — Guardrail fallback behavior (Step 4)**
>
> If the tone guardrail detects punitive, blocking, or answer-revealing content, I propose: **fall back to storing zero comments for that submission** (an empty array), rather than retrying generation with an adjusted prompt.
>
> **Reasoning**: A retry introduces a second live AI call cost and latency spike, and still has no guarantee of tone compliance — we'd need a third guardrail pass to be certain. Storing zero comments is safe (the schema and service already explicitly handle empty arrays; the task states clean code can produce zero comments), deterministic, and prevents any punitive content from reaching a student. The student sees no comments, which is better than seeing a borderline-punitive comment that slipped through a retry. The only downside is lost signal on submissions that genuinely deserved Socratic feedback; that trade-off is acceptable here because correctness of tone is a product safety concern, not just a quality concern.
>
> **Confirm or choose the retry alternative before implementation begins.**

> [!IMPORTANT]
> **Decision 3 — File placement for new files**
>
> The `hintGeneration` folder currently has only `codeReviewSchema.ts` and no generation or service file. The `conceptDiagnosis` and `mathOcr` folders each co-locate their schema, generation function, and service. I'll create:
> - `src/features/ai/hintGeneration/generateCodeReview.ts` — generation function (imports the existing schema)
> - `src/features/ai/hintGeneration/toneGuardrail.ts` — guardrail schema + guardrail function
> - `src/features/ai/hintGeneration/createCodeReview.ts` — service function
> - `src/routing/tests/hintGeneration/` — test folder mirroring the existing `mathOcr/`, `roadmap/` pattern, with `generateCodeReview.test.ts`, `toneGuardrail.test.ts`, and `createCodeReview.test.ts`
>
> **Confirm placement or redirect.**

---

## Proposed Changes (pending approval of three decisions above)

### `hintGeneration` feature

#### [EXISTING] [`codeReviewSchema.ts`](file:///c:/Users/User/Desktop/CODEINE/Monnaie/OctalFoundry/App/octalFoundry/backend/src/features/ai/hintGeneration/codeReviewSchema.ts)
No changes — reused as-is.

#### [NEW] `generateCodeReview.ts`
Generation function. Accepts `content: string` and `language: string`. Calls `generateObject` with `codeReviewSchema`, `'google/gemini-2.5-flash'`, and a prompt instructing Socratic, line-anchored feedback. Exact `NoObjectGeneratedError` catch pattern from 1.4.

#### [NEW] `toneGuardrail.ts`
Two exports:
- `toneGuardrailSchema` — `z.object({ passed: z.boolean(), reason: z.string() })` for the guardrail result.
- `checkReviewTone(comments)` — calls `generateObject` with a lightweight prompt asking whether the comment set is punitive, blocking, or reveals solutions. Returns `{ passed, reason }`. Same `NoObjectGeneratedError` catch pattern.

#### [NEW] `createCodeReview.ts`
Service function `createCodeReview(submissionId: string)`:
1. Fetch submission; throw `NOT_FOUND` if missing.
2. Throw `INVALID_SUBMISSION_TYPE` if `submissionType !== "code"`.
3. Throw `INVALID_ROUTE_FOR_REVIEW` if `route !== "correct"`.
4. Throw `REVIEW_MISSING_CONTENT` if `content` is null.
5. Call `generateCodeReview(content, language ?? "unknown")`.
6. Call `checkReviewTone(comments)`.
7. If guardrail fails → store empty array; return `[]`.
8. Insert comments into `review_comments` with `lineNumber` set, `stepNumber` null.
9. Return inserted rows.
Outer `try/catch` re-throws `AppError` instances; wraps unknown errors as `AppError("Failed to store review comments", 500, "REVIEW_STORAGE_ERROR")`.

---

### Tests (pending approval)

**Location**: `src/routing/tests/hintGeneration/`

#### `generateCodeReview.test.ts`
- Successful generation with comments → returns array
- Successful generation with zero comments (clean code) → returns empty array
- `NoObjectGeneratedError` → throws `AIProviderError` (code `AI_PROVIDER_ERROR`)
- Generic error → throws `AIProviderError`

**Mock**: `vi.mock("ai", ...)` using the class-based `MockNoObjectGeneratedError` pattern from `extractMathSubmission.test.ts`.

#### `toneGuardrail.test.ts`
- Guardrail passes cleanly → `{ passed: true, reason: "..." }`
- Guardrail detects punitive content → `{ passed: false, reason: "..." }`
- `NoObjectGeneratedError` from guardrail call → throws `AIProviderError`
- Generic guardrail error → throws `AIProviderError`

#### `createCodeReview.test.ts`
- Successful generation with comments → comments stored and returned
- Successful generation with zero comments → `[]` stored and returned
- Submission not found → throws `NOT_FOUND`
- Submission is `math` type → throws `INVALID_SUBMISSION_TYPE`
- Submission route is not `correct` (e.g. `needs_diagnosis`) → throws `INVALID_ROUTE_FOR_REVIEW`
- Generation throws `AIProviderError` → propagated without wrapping
- Guardrail fails (punitive) → stores empty array, returns `[]`
- DB insert failure → throws `REVIEW_STORAGE_ERROR`

**Mocks**: `vi.mock("../../../features/ai/hintGeneration/generateCodeReview.js", ...)`, `vi.mock("../../../features/ai/hintGeneration/toneGuardrail.js", ...)`, `vi.mock("../../../db/client.js", ...)`.

---

## Verification Plan

### Automated Tests
```
cd backend && npm test -- --reporter=verbose
```

### Manual Verification
No routes are built in this task. Verification is entirely via the test suite.
