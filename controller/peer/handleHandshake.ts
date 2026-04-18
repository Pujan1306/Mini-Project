import { peers } from "@/db/schema";
import { generateColor } from "@/lib/colorGenerator";
import { db } from "@/lib/db";

export async function handleHandshake(peerData: any, endpointId: string) {
    try {
    const color = generateColor(peerData.name)

    await db.insert(peers).values({
        id: peerData.id,
        endpointId: endpointId,
        name: peerData.name,
        email: peerData.email,
        avatarColor: color,
        isConnected: true,
        lastSeen: Date.now(),
    }).onConflictDoUpdate({
        target: peers.id,
        set: {
            endpointId,
            isConnected: true,
            lastSeen: Date.now(),
        }
    });

    return { success: true, message: "Peer added successfully" };
} catch (error) {
    return { success: false, message: error instanceof Error ? error.message : 'Internal Server Error' };
}
}