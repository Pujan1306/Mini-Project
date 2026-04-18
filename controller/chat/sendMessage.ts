import { messages } from "@/db/schema";
import { db } from "@/lib/db";
import { updateStatus } from "@/controller/peer/updateStatus";
import { sendText } from 'expo-nearby-connections';

export async function sendMessage(peerId: string, endpointId: string, content: string) {
    try {
        const timestamp = Date.now();

        const payload = JSON.stringify({
            type: "CHAT_MESSAGE",
            data: {
                content: content,
                timestamp: timestamp,
            }
        });

        await sendText(endpointId, payload);

        await db.insert(messages).values({
            peerId: peerId,
            content: content,
            isMe: true,
            timestamp: timestamp,
        });

        return { success: true, message: 'Message sent successfully' };
    } catch (error) {
        await updateStatus(endpointId, false);
        return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
    }
}