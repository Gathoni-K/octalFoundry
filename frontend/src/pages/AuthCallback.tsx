import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

const AuthCallback = () => {
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Supabase automatically detects the `code` in the URL and exchanges it in the background.
    // We need to listen for the SIGNED_IN event to know when this async process finishes.
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        navigate("/dashboard");
      }
    });

    const checkSession = async () => {
      // Check if the URL contains an explicit error (e.g., expired token)
      const url = new URL(window.location.href);
      const errorDescription = url.searchParams.get("error_description") || url.hash.match(/error_description=([^&]+)/)?.[1];
      
      if (errorDescription) {
        setError(decodeURIComponent(errorDescription.replace(/\+/g, ' ')));
        return;
      }

      // Check if we already have a session (e.g. they clicked the link but were already logged in)
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        setError(sessionError.message);
        return;
      }

      if (session) {
        navigate("/dashboard");
      } else {
        // If there's no session yet, we wait for the onAuthStateChange listener.
        // We set a fallback timeout just in case the link was genuinely invalid and no event fires.
        setTimeout(() => {
          setError("The confirmation link is invalid or has expired. Please try signing up again or logging in.");
        }, 3000);
      }
    };

    checkSession();

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
        {error ? (
          <>
            <h2 className="text-2xl font-bold text-red-600 mb-4">Authentication Error</h2>
            <p className="text-gray-700 mb-6">{error}</p>
            <button 
              onClick={() => navigate("/login")}
              className="bg-orange-500 text-white px-6 py-2 rounded hover:bg-orange-600 transition"
            >
              Go to Login
            </button>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Verifying...</h2>
            <p className="text-gray-600">Please wait while we confirm your account.</p>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;
