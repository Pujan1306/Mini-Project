import { peers } from "@/db/schema";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function updateStatus(endpointId: string, isOnline: boolean) {
    try {
    await db.update(peers)
      .set({ isConnected: isOnline, lastSeen: Date.now() })
      .where(eq(peers.endpointId, endpointId));

    return { success: true, message: "Peer status updated successfully" };
} catch (error) {
    return { success: false, message: error instanceof Error ? error.message : 'Internal Server Error' };
}
}