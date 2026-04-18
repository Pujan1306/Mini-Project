import { peers } from "@/db/schema";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function updateEndpointIdByName(name: string, endpointId: string) {
    try {
        await db.update(peers)
            .set({ 
                endpointId: endpointId, 
                lastSeen: Date.now() 
            })
            .where(eq(peers.name, name));

        return { success: true, message: "Endpoint ID updated successfully" };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'Internal Server Error' };
    }
}
