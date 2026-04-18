import { getMessagesByPeerId as getMessagesByPeerIdApi } from "@/controller/chat/getMessagesByPeerId";
import { initializeMessageListener } from "@/controller/chat/getMessage";
import { sendMessage } from "@/controller/chat/sendMessage";

const sendChatMessage = async (peerId: string, endpointId: string, content: string) => {
    try {
        const data = await sendMessage(peerId, endpointId, content);
        if (!data.success) {
            throw new Error(data.message);
        }
        return data;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to send message");
    }
};

const initMessageListener = async () => {
    try {
        await initializeMessageListener();
        return { success: true, message: "Message listener initialized" };
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to initialize message listener");
    }
};

const getMessagesByPeerId = async (peerId: string) => {
    try {
        const data = await getMessagesByPeerIdApi(peerId);
        if (!data.success) {
            throw new Error(data.message);
        }
        return data.messages;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to retrieve messages");
    }
};

export const chatService = {
    sendMessage: sendChatMessage,
    getMessage: initMessageListener,
    getMessagesByPeerId
};
