import { userTable } from "@/db/schema";
import { db } from "@/lib/db";
import type { ApiResponse } from "@/types/types";

export async function removeProfile(): Promise<ApiResponse> {
    try {
        const deletedRows = await db.delete(userTable).returning();

        if (deletedRows.length === 0) {
            return {
                success: false,
                message: "Profile not found (Database is already empty)"
            };
        }

        return {
            success: true,
            message: "Profile successfully deleted",
            data: deletedRows[0]
        };
    } catch (error) {
        console.error("Error removing profile:", error);
        return {
            success: false,
            message: error instanceof Error ? error.message : "Profile deletion failed"
        };
    }
}