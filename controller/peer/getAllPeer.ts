import { peers } from "@/db/schema";
import { db } from "@/lib/db";

export async function getAllPeer() {
    try {
    const peersList = await db.select().from(peers);
    return { success: true, peers: peersList };
} catch (error) {
    return { success: false, message: error instanceof Error ? error.message : 'Internal Server Error' };
}
}