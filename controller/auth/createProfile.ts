import { userTable } from "@/db/schema";
import { db } from "@/lib/db";
import { setToken } from "@/lib/token";
import type { ApiResponse } from "@/types/types";
import * as Crypto from 'expo-crypto';

export async function createProfile(name: string, email: string): Promise<ApiResponse> {
    try {
        const id = Crypto.randomUUID();
        const user = { id, name, email };
        await db.insert(userTable).values(user);

        const token = setToken(user);
        return { success: true, message: "User Profile created", token, data: user };
    } catch (error) {
        console.error("Error creating profile:", error);
        return { success: false, message: error instanceof Error ? error.message : "Profile creation failed" };
    }
}