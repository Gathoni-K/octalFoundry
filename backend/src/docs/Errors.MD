# ERRORS.

1.

    git pull origin main
    From github.com:Gathoni-K/octalFoundry
     * branch            main       -> FETCH_HEAD
    hint: You have divergent branches and need to specify how to reconcile them.
    hint: You can do so by running one of the following commands sometime before
    hint: your next pull:
    hint:
    hint:   git config pull.rebase false  # merge
    hint:   git config pull.rebase true   # rebase
    hint:   git config pull.ff only       # fast-forward only
    hint:
    hint: You can replace "git config" with "git config --global" to set a default
    hint: preference for all repositories. You can also pass --rebase, --no-rebase,
    hint: or --ff-only on the command line to override the configured default per
    hint: invocation.
    fatal: Need to specify how to reconcile divergent branches.

for context, I noticed I did not have a dependency I needed so first I committed on my own branch, then switched to the main branch, then installed the dependency, committed the changes then I wanted to switch to own branch again and this is what I get.

-This happens when the local main branch and the version of the main on Github have both moved forward with diferent commits, and Git foes not want to guess how we are to join them together.

-The best ways to fix this would be:

    git pull origin main --no-rebase

        OR:

    git pull origin main --rebase


2. 

    [AppError: AUTH_ERROR] Invalid or expired token
    <!-- that is what the terminal shows when uploading a timetable image -->

    ![alt text](image.png)
    <!-- below is what the frontend shows -->

- The problem was that the upload path was isolated to the timetable features and uses Supabase-backed auth.
- The upload has 2 authenticated steps: storage upload then POST/api/timetable/timetables
- The backend verifies the bearer token locally with SUPABASE_JWT_SECRET while the frontend's auth listener deliberately ignores the silent token refresh events.
- The API client already calls 'getSession()' which normally refreshes an expires Supabase session, so creating another account should not be necessary.
- The error was that the backend 401 leaves the stale session in place so the app keeps retrying the same invalid token.

3.

    [AppError: AUTH_ERROR] Invalid or expired token

- A private browser window and server restart did not solve the problem, so the issue was not only stale browser storage.
- The backend was verifying Supabase access tokens locally with the legacy SUPABASE_JWT_SECRET.
- The auth middleware was changed to validate the bearer token through `supabaseAdmin.auth.getUser(token)` instead.
- The frontend API client was also updated to refresh the Supabase session once after a 401 response. If refresh fails, it signs the user out and asks them to log in again.
- The user does not need to create a new account for an expired session.

4.

    User not found.

- Supabase authentication created the user in `auth.users`, but the application also requires a matching row in the custom `public.users` table.
- There was no reliable profile row for some existing accounts, so `/api/users/me` returned 404.
- `getMe` was updated to create the missing application profile from the verified Supabase user.
- New profiles use the current computed calendar mode instead of relying on a hardcoded database default.

5.

    [AppError: AI_PROVIDER_ERROR] Timetable extraction failed
    Workers AI API error (401 Unauthorized)

- Authentication had reached the AI stage, but Cloudflare rejected the request before the vision model processed the timetable.
- The request used Cloudflare Workers AI for the `@cf/meta/llama-3.2-11b-vision-instruct` model.
- The old `image` content part was deprecated by the AI SDK and was changed to a `file` content part with an image media type.
- The extraction code was changed to log the underlying provider error instead of hiding it behind the generic message.
- The final credential lesson was important: a general Cloudflare account API token can verify successfully but still fail on the Workers AI model endpoint. The working credential was generated through the Cloudflare Workers AI page using the REST API flow.
- The account ID identifies the account. It is not the API token, and R2 S3 access keys are unrelated.

6.

    Bucket not found

- Resource uploads initially failed in the browser before reaching the backend because the `resource-documents` Supabase Storage bucket did not exist.
- The bucket must be created in Supabase Storage with the exact name `resource-documents`.
- The bucket is private and needs an insert policy allowing authenticated users to upload only into their own user-id folder.
- The frontend now uploads the selected file to Storage first, then submits the Storage path to the backend.
- The frontend also displays Storage errors instead of logging them only in the browser console.

7.

    Failed to parse PDF document

- Storage succeeded and the backend received the resource, but PDF extraction failed.
- The project had `pdf-parse` version 2 installed while the code still used the version 1 API, `pdf(buffer)`.
- The parser was changed to the v2 API: `new PDFParse({ data: buffer }).getText()`.
- Parser resources are destroyed in a `finally` block after extraction.

8.

    Failed to generate embeddings for document chunks
    Workers AI API error (401 Unauthorized)

- This was a later stage of the same resource pipeline, not a new PDF problem.
- The document had already uploaded, parsed, and been split into chunks.
- The failing request was to the Cloudflare embedding model `@cf/baai/bge-base-en-v1.5`.
- Cloudflare returned the same authentication error as the timetable vision request, proving that the Cloudflare credential was rejected for Workers AI execution.
- The embedding code now logs the underlying provider error before returning the user-facing 502 response.
- Once the token generated through the Workers AI REST API flow was used, both vision and embeddings could use the same Workers AI credentials.

9.

    [AppError: RATE_LIMIT] Too many probe requests - please wait a moment

- These messages came from the probe endpoints used by the dashboard.
- They were separate from timetable uploads, resource uploads, PDF parsing, and Cloudflare authentication.
- Repeated dashboard requests or reloads exhausted the existing probe rate limit.
- The messages do not indicate a failed upload and do not cause the Storage or AI provider errors.

10.

    Frontend build errors

- The frontend build was blocked by six existing TypeScript errors: unused `BarChart3` imports in Navbar and Sidebar, a missing `processing` route entry in AIReviewLab, an unused React import in LearningPath, and unused `HardDrive` and `Trash2` imports in Resources.
- The unused imports are build-time cleanup failures caused by `noUnusedLocals`; they do not directly break runtime behavior.
- The missing `processing` route configuration can leave the AI Review Lab without a status display for processing results.
- These errors are separate from authentication, Storage, PDF parsing, and Workers AI failures.


