import { peers } from "@/db/schema";
import { db } from "@/lib/db";

export async function disconnectAll() {
    try {
        await db.update(peers)
          .set({ isConnected: false });

        return { success: true, message: "All peers disconnected successfully" };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'Internal Server Error' };
    }
}
