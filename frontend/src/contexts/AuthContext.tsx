import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { getMyProfile } from '../api/users';
import type { UserProfile } from '../api/users';
import type { Session } from '@supabase/supabase-js';
import { warmupBackend } from '../lib/apiClient';

interface AuthContextType {
    session: Session | null;
    userProfile: UserProfile | null;
    loading: boolean;
    error: string | null;
    retryConnection: () => void;
    updateLocalProfile: (patch: Partial<UserProfile>) => void;
}

const USER_PROFILE_CACHE_KEY = 'octal_user_profile_cache';

function getCachedUserProfile(): UserProfile | null {
    try {
        const item = sessionStorage.getItem(USER_PROFILE_CACHE_KEY);
        return item ? JSON.parse(item) : null;
    } catch {
        return null;
    }
}

function setCachedUserProfile(profile: UserProfile | null) {
    try {
        if (profile) {
            sessionStorage.setItem(USER_PROFILE_CACHE_KEY, JSON.stringify(profile));
        } else {
            sessionStorage.removeItem(USER_PROFILE_CACHE_KEY);
        }
    } catch {
        // ignore storage errors
    }
}

const AuthContext = createContext<AuthContextType>({
    session: null,
    userProfile: null,
    loading: true,
    error: null,
    retryConnection: () => {},
    updateLocalProfile: () => {},
});

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(() => getCachedUserProfile());
    const [loading, setLoading] = useState<boolean>(() => !getCachedUserProfile());
    const [error, setError] = useState<string | null>(null);
    // Track current user ID via ref so the auth-state listener can guard against
    // silent token refreshes without reading stale state from a closure.
    const currentUserIdRef = useRef<string | null>(null);

    const initAuth = useCallback(async () => {
        setError(null);
        if (!getCachedUserProfile()) {
            setLoading(true);
        }

        warmupBackend();

        try {
            // Guard against silent infinite hang if network is down or asleep
            const timeoutPromise = new Promise<{ data: { session: null }; error: Error }>((_, reject) =>
                setTimeout(() => reject(new Error('Connection timed out. The server may be asleep.')), 10000)
            );

            const { data } = await Promise.race([supabase.auth.getSession(), timeoutPromise]);
            const currentSession = data.session ?? null;
            currentUserIdRef.current = currentSession?.user.id ?? null;
            setSession(currentSession);

            if (currentSession) {
                try {
                    const profile = await getMyProfile();
                    setUserProfile(profile);
                    setCachedUserProfile(profile);
                } catch (profileError) {
                    console.error('Failed to fetch user profile:', profileError);
                    if (!getCachedUserProfile()) {
                        setUserProfile(null);
                    }
                }
            } else {
                setUserProfile(null);
                setCachedUserProfile(null);
            }
        } catch (err: unknown) {
            console.error('Auth initialization error:', err);
            setError(err instanceof Error ? err.message : 'Connection failed');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void initAuth();

        // Subscribe to future auth changes — registered once, never re-registered.
        const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
            const newUserId = newSession?.user.id ?? null;
            // Guard: skip silent token refreshes where the user identity hasn't changed.
            if (newUserId === currentUserIdRef.current) return;

            currentUserIdRef.current = newUserId;
            setSession(newSession);

            if (newSession) {
                if (!getCachedUserProfile()) {
                    setLoading(true);
                }
                try {
                    const profile = await getMyProfile();
                    setUserProfile(profile);
                    setCachedUserProfile(profile);
                } catch (profileError) {
                    console.error('Failed to fetch user profile:', profileError);
                    if (!getCachedUserProfile()) {
                        setUserProfile(null);
                    }
                } finally {
                    setLoading(false);
                }
            } else {
                setUserProfile(null);
                setCachedUserProfile(null);
                setLoading(false);
            }
        });

        return () => listener.subscription.unsubscribe();
    }, [initAuth]);

    const updateLocalProfile = useCallback((patch: Partial<UserProfile>) => {
        setUserProfile((prev) => {
            if (!prev) return prev;
            const next = { ...prev, ...patch };
            setCachedUserProfile(next);
            return next;
        });
    }, []);

    return (
        <AuthContext.Provider value={{ session, userProfile, loading, error, retryConnection: () => void initAuth(), updateLocalProfile }}>
            {children}
        </AuthContext.Provider>
    );
};
