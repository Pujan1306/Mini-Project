import { userTable } from "@/db/schema";
import { db } from "@/lib/db";
import type { ApiResponse } from "@/types/types";

export async function getProfile(): Promise<ApiResponse> {
    try {
        const user = await db.select().from(userTable).limit(1);
        if (user.length === 0) {
            return { success: false, message: "Profile not found" };
        }
        return { success: true, message: "Profile found", data: user[0] };
    } catch (error) {
        console.error("Error getting profile:", error);
        return { success: false, message: error instanceof Error ? error.message : "Profile retrieval failed" };
    }
}
