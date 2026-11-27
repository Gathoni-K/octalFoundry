import { apiClient } from '../lib/apiClient';

export interface UserProfile {
    id: string;
    email: string;
    displayName: string;
    role: string;
    hasOnboarded: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export async function getMyProfile(): Promise<UserProfile> {
    return apiClient.get<UserProfile>('/api/users/me');
}

export async function markOnboarded(): Promise<{ hasOnboarded: boolean }> {
    return apiClient.patch<{ hasOnboarded: boolean }>('/api/users/me/onboarded', {});
}

export async function updateUsername(displayName: string): Promise<UserProfile> {
    return apiClient.patch<UserProfile>('/api/users/me', { displayName });
}
