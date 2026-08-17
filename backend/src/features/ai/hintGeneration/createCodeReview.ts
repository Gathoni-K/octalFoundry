import { db } from "../../../db/client.js";
import { submissions, reviewComments } from "../../../db/schema/index.js";
import { generateCodeReview } from "./generateCodeReview.js";
import { checkReviewTone } from "./toneGuardrail.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { eq } from "drizzle-orm";

// Routes eligible for code review.
//
// Rationale: a student with a genuine conceptual misconception (needs_diagnosis)
// or a runtime crash (runtime_error) should still receive the gentler, encouraging,
// line-anchored review as a complement to — not a replacement for — Conceptual
// Diagnosis. Restricting review to only fully-correct submissions would mean the
// students struggling most get the least supportive tooling, which runs against the
// product's "supportive engineering mentor" design principle.
//
// Excluded:
//   syntax_error  — the code never ran; there is nothing coherent to review line-by-line.
//   unparseable   — not applicable to code submissions.
const ELIGIBLE_ROUTES = new Set(["correct", "needs_diagnosis", "runtime_error"] as const);

export interface ReviewCommentRow {
    id: string;
    submissionId: string;
    lineNumber: number | null;
    stepNumber: number | null;
    comment: string;
    createdAt: Date | null;
}

export async function createCodeReview(submissionId: string): Promise<ReviewCommentRow[]> {
    // ── 1. Fetch submission ──────────────────────────────────────────────────
    const [submission] = await db
        .select({
            id: submissions.id,
            content: submissions.content,
            submissionType: submissions.submissionType,
            language: submissions.language,
            route: submissions.route,
        })
        .from(submissions)
        .where(eq(submissions.id, submissionId));

    if (!submission) {
        throw new AppError("Submission not found", 404, "NOT_FOUND");
    }

    // ── 2. Type guard — only code submissions have line-anchored review ──────
    if (submission.submissionType !== "code") {
        throw new AppError(
            `Code review is only available for code submissions, got: ${submission.submissionType}`,
            400,
            "INVALID_SUBMISSION_TYPE"
        );
    }

    // ── 3. Route eligibility check ───────────────────────────────────────────
    if (!ELIGIBLE_ROUTES.has(submission.route as any)) {
        throw new AppError(
            `Code review cannot be generated for submissions with route: ${submission.route}`,
            400,
            "INVALID_ROUTE_FOR_REVIEW"
        );
    }

    // ── 4. Content guard — content is nullable until OCR resolves ───────────
    if (!submission.content) {
        throw new AppError(
            "Submission content is missing; cannot generate a code review",
            400,
            "REVIEW_MISSING_CONTENT"
        );
    }

    // ── 5. Generate review comments ──────────────────────────────────────────
    const generated = await generateCodeReview(
        submission.content,
        submission.language ?? "unknown"
    );

    // ── 6. Tone guardrail ────────────────────────────────────────────────────
    // On guardrail failure: store zero comments (empty array). No retry.
    // Rationale: a retry introduces a second live AI call with no guarantee of
    // tone compliance and requires a third guardrail pass to be certain. Storing
    // zero comments is deterministic and prevents any punitive content from
    // reaching a student. The student sees no comments — preferable to seeing
    // content that slipped through a borderline check.
    const guardrail = await checkReviewTone(generated.comments);

    if (!guardrail.passed) {
        return [];
    }

    // ── 7. Insert via service-role db client ─────────────────────────────────
    // The review_comments table has no student-facing INSERT policy (deferred to
    // a later service pass). All AI-written inserts in this codebase go through
    // the single `db` client, which connects via DATABASE_URL — the Supabase
    // connection pooler URL that carries the service role key and bypasses RLS.
    if (generated.comments.length === 0) {
        return [];
    }

    try {
        const insertedRows = await db
            .insert(reviewComments)
            .values(
                generated.comments.map((c) => ({
                    submissionId,
                    lineNumber: c.lineNumber,
                    stepNumber: null,
                    comment: c.comment,
                }))
            )
            .returning();

        return insertedRows as ReviewCommentRow[];
    } catch (err) {
        if (err instanceof AppError) throw err;
        throw new AppError("Failed to store review comments", 500, "REVIEW_STORAGE_ERROR");
    }
}
