import { supabase } from "./supabaseClient";

export interface AuthResult {
  success: boolean;
  /** true when signUp succeeded but Supabase requires email confirmation before login */
  requiresEmailConfirmation?: boolean;
  errorMessage?: string;
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { success: false, errorMessage: error.message };
  }

  return { success: true };
}

export async function signUp(email: string, password: string, fullName: string): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName }, // stored in auth.users' metadata, not profiles directly — see note below
      emailRedirectTo: `${window.location.origin}/auth/callback`,
    },
  });

  if (error) {
    return { success: false, errorMessage: error.message };
  }

  if (!data.user) {
    return { success: false, errorMessage: "Sign up succeeded but no user was returned." };
  }

  // data.session is null when Supabase's "Confirm email" setting is ON.
  // data.session is populated when it is OFF (user is immediately signed in).
  const requiresEmailConfirmation = data.session === null;

  return { success: true, requiresEmailConfirmation };
}