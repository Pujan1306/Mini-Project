import { handleHandshake } from "@/controller/peer/handleHandshake";
import { messages, peers } from "@/db/schema";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { onTextReceived } from "expo-nearby-connections";

let unsubTextReceived: (() => void) | null = null;

export async function initializeMessageListener() {
  if (unsubTextReceived) {
    unsubTextReceived();
    unsubTextReceived = null;
  }

  unsubTextReceived = onTextReceived((data) => {
    void (async () => {
      try {
        const endpointId =
          "endpointId" in data
            ? String((data as { endpointId: unknown }).endpointId)
            : "peerId" in data
              ? String((data as { peerId: unknown }).peerId)
              : "";

        const text = (data as { text?: unknown }).text;
        if (typeof text !== "string") {
          console.warn("Received non-text payload:", data);
          return;
        }

        const parsed = JSON.parse(text);

        if (!parsed || typeof parsed !== "object") {
          console.warn("Received invalid JSON payload:", text);
          return;
        }

        const type = (parsed as { type?: unknown }).type;

        if (type === "HANDSHAKE") {
          const payload = (parsed as { payload?: unknown }).payload;
          if (payload && typeof payload === "object") {
            await handleHandshake(payload, endpointId);
          } else {
            console.warn("Invalid HANDSHAKE payload:", parsed);
          }
          return;
        }

        if (type !== "CHAT_MESSAGE") {
          console.warn("Unknown message type:", type);
          return;
        }

        const sender = await db
          .select()
          .from(peers)
          .where(eq(peers.endpointId, endpointId))
          .limit(1);

        if (sender.length > 0) {
          const peer = sender[0];

          await db.insert(messages).values({
            peerId: peer.id,
            content: (parsed as { data?: { content?: string } }).data?.content ?? "",
            isMe: false,
            timestamp: (parsed as { data?: { timestamp?: number } }).data?.timestamp || Date.now(),
          });

          console.log(`Message saved from ${peer.name}`);
          return;
        } else {
          console.warn(`Received message from unknown endpoint: ${endpointId}`);
          return;
        }
      } catch (error) {
        console.error("Failed to process incoming P2P text:", error);
        return;
      }
    })();
  });
};