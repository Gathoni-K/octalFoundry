import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { getMyProfile } from '../api/users';
import type { UserProfile } from '../api/users';
import type { Session } from '@supabase/supabase-js';

interface AuthContextType {
    session: Session | null;
    userProfile: UserProfile | null;
    loading: boolean;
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
});

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(() => getCachedUserProfile());
    const [loading, setLoading] = useState<boolean>(() => !getCachedUserProfile());
    // Track current user ID via ref so the auth-state listener can guard against
    // silent token refreshes without reading stale state from a closure.
    const currentUserIdRef = useRef<string | null>(null);

    useEffect(() => {
        // Phase 1: Hydrate session once on mount.
        supabase.auth.getSession().then(async ({ data }) => {
            const currentSession = data.session ?? null;
            currentUserIdRef.current = currentSession?.user.id ?? null;
            setSession(currentSession);

            if (currentSession) {
                try {
                    const profile = await getMyProfile();
                    setUserProfile(profile);
                    setCachedUserProfile(profile);
                } catch (error) {
                    console.error('Failed to fetch user profile:', error);
                    if (!getCachedUserProfile()) {
                        setUserProfile(null);
                    }
                }
            } else {
                setUserProfile(null);
                setCachedUserProfile(null);
            }
            setLoading(false);
        });

        // Phase 2: Subscribe to future auth changes — registered once, never re-registered.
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
                } catch (error) {
                    console.error('Failed to fetch user profile:', error);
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
    }, []); // ← Empty deps: this effect runs exactly once. DO NOT add `session` here.

    return (
        <AuthContext.Provider value={{ session, userProfile, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
