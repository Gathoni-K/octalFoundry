/**
 * Shared demo account configuration.
 * The demo account always triggers onboarding on Dashboard visits and never persists onboarding completion.
 */
export const DEMO_EMAIL = (process.env.DEMO_EMAIL ?? 'mureithir89@gmail.com').trim().toLowerCase();

export function isDemoUser(email?: string | null): boolean {
    if (!email) return false;
    return email.trim().toLowerCase() === DEMO_EMAIL;
}
