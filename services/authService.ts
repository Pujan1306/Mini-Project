import { createProfile as createProfileApi } from '@/controller/auth/createProfile';
import { getProfile } from '@/controller/auth/getProfile';
import { removeProfile } from '@/controller/auth/removeProfile';
import * as SecureStore from 'expo-secure-store';

const createProfile = async (name: string, email: string) => {
    try {
        const data = await createProfileApi(name, email);
        if (!data.success) {
            throw new Error(data.message);
        }
        if (data.token) {
            await SecureStore.setItemAsync("token", String(data.token));
        }
        return data;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Profile creation failed");
    }
};

const getUserProfile = async () => {
    try {
        const userData = await getProfile();
        return userData;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Profile retrieval failed");
    }
};

const logout = async () => {
    try {
        const data = await removeProfile();
        if (!data.success) {
            throw new Error(data.message);
        }
        await SecureStore.deleteItemAsync("token");
        return data;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Profile deletion failed");
    }
};

export const authService = {
    createProfile,
    getUserProfile,
    logout
};

