import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import DashboardSkeleton from "./DashboardSkeleton";
import OttoAvatar from "./OttoAvatar";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { session, loading, error, retryConnection } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen bg-[var(--bg-app)] p-6 sm:p-10">
                <DashboardSkeleton />
            </div>
        );
    }

    if (error && !session) {
        return (
            <div className="min-h-screen bg-[var(--bg-app)] flex flex-col items-center justify-center p-6 text-center space-y-4">
                <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20 shadow-inner">
                    <OttoAvatar size="md" />
                </div>
                <h2 className="text-lg font-bold text-[var(--text-app)]">Connection Issue</h2>
                <p className="text-xs sm:text-sm text-[var(--text-app)]/70 max-w-sm leading-relaxed">
                    {error}
                </p>
                <button
                    type="button"
                    onClick={retryConnection}
                    className="px-5 py-2.5 bg-primary text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-primary/20 hover:bg-orange-600 active:scale-[0.98] transition-all cursor-pointer"
                >
                    Retry Connection
                </button>
            </div>
        );
    }

    if (!session) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
}
