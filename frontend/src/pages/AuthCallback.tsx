import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

const AuthCallback = () => {
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      const url = new URL(window.location.href);

      // Step 1: Check if Supabase redirected back with an error in the URL.
      const errorCode = url.searchParams.get("error");
      const errorDescription =
        url.searchParams.get("error_description") ||
        url.hash.match(/error_description=([^&]+)/)?.[1];

      if (errorCode || errorDescription) {
        setError(
          errorDescription
            ? decodeURIComponent(errorDescription.replace(/\+/g, " "))
            : "An unknown authentication error occurred."
        );
        return;
      }

      // Step 2: supabase-js v2 uses PKCE by default.
      // The email link contains a one-time `?code=` param that MUST be
      // explicitly exchanged for a session. Without this call, getSession()
      // returns null and onAuthStateChange never fires — causing the
      // "invalid or expired" error shown to the user.
      const code = url.searchParams.get("code");

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) {
          setError(exchangeError.message);
          return;
        }

        // Exchange succeeded — session is now active, navigate to dashboard.
        navigate("/dashboard", { replace: true });
        return;
      }

      // Step 3: Fallback — no code in URL. Check for a pre-existing session
      // (e.g., user clicked the link from the same tab that was already signed in).
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        setError(sessionError.message);
        return;
      }

      if (session) {
        navigate("/dashboard", { replace: true });
        return;
      }

      // No code, no session, no error — the link is genuinely malformed or expired.
      setError(
        "The confirmation link is invalid or has expired. Please try signing up again."
      );
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
        {error ? (
          <>
            <h2 className="text-2xl font-bold text-red-600 mb-4">Authentication Error</h2>
            <p className="text-gray-700 mb-6">{error}</p>
            <button
              onClick={() => navigate("/signup")}
              className="bg-orange-500 text-white px-6 py-2 rounded hover:bg-orange-600 transition mr-3"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate("/login")}
              className="border border-gray-300 text-gray-600 px-6 py-2 rounded hover:bg-gray-100 transition"
            >
              Go to Login
            </button>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Verifying your email...</h2>
            <p className="text-gray-600">Please wait while we confirm your account.</p>
            <div className="mt-4 flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;

