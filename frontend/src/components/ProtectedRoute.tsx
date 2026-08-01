import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const [checking, setChecking] = useState(true);
    const [authenticated, setAuthenticated] = useState(false);

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => {
        setAuthenticated(!!data.session);
        setChecking(false);
        });

        const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        setAuthenticated(!!session);
        });

        return () => listener.subscription.unsubscribe();
    }, []);

    if (checking) {
        return <div className="p-8 text-center">Loading...</div>;
    }

    if (!authenticated) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
}