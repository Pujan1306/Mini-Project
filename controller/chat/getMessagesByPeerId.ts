import { messages } from "@/db/schema";
import { db } from "@/lib/db";
import { asc, eq } from "drizzle-orm";

export async function getMessagesByPeerId(peerId: string) {
    try {
        const result = await db
            .select()
            .from(messages)
            .where(eq(messages.peerId, peerId))
            .orderBy(asc(messages.timestamp));
            
        return { success: true, messages: result };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'Internal Server Error' };
    }
}
