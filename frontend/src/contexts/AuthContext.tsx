import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { getMyProfile } from '../api/users';
import type { UserProfile } from '../api/users';
import type { Session } from '@supabase/supabase-js';

interface AuthContextType {
    session: Session | null;
    userProfile: UserProfile | null;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
    session: null,
    userProfile: null,
    loading: true,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSessionAndProfile = async (currentSession: Session | null) => {
            setSession(currentSession);
            if (currentSession) {
                try {
                    const profile = await getMyProfile();
                    setUserProfile(profile);
                } catch (error) {
                    console.error('Failed to fetch user profile:', error);
                    setUserProfile(null);
                }
            } else {
                setUserProfile(null);
            }
            setLoading(false);
        };

        supabase.auth.getSession().then(({ data }) => {
            fetchSessionAndProfile(data.session);
        });

        const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
            // Only refetch profile if session actually changes from null to valid or vice versa
            if (!!newSession !== !!session) {
                setLoading(true);
                fetchSessionAndProfile(newSession);
            }
        });

        return () => listener.subscription.unsubscribe();
    }, [session]);

    return (
        <AuthContext.Provider value={{ session, userProfile, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
