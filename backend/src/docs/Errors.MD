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


