import { peers } from "@/db/schema";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function getPeerById(id: string) {
    try {
        const result = await db.select().from(peers).where(eq(peers.id, id)).limit(1);
        if (result.length === 0) {
            return { success: false, message: "Peer not found" };
        }
        return { success: true, peer: result[0] };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'Internal Server Error' };
    }
}
