import { apiClient } from '../lib/apiClient';

export interface UserProfile {
    id: string;
    email: string;
    displayName: string;
    role: string;
    createdAt?: string;
    updatedAt?: string;
}

export async function getMyProfile(): Promise<UserProfile> {
    return apiClient.get<UserProfile>('/api/users/me');
}
