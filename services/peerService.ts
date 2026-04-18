import { getAllPeer } from "@/controller/peer/getAllPeer";
import { getPeerById as getPeerByIdApi } from "@/controller/peer/getPeerById";
import { handleHandshake } from "@/controller/peer/handleHandshake";
import { updateStatus } from "@/controller/peer/updateStatus";
import { disconnectAll } from "@/controller/peer/disconnectAll";
import { updateEndpointIdByName } from "@/controller/peer/updateEndpointIdByName";

const getAllPeers = async () => {
    try {
        const data = await getAllPeer();
        if (!data.success) {
            throw new Error(data.message);
        }
        return data.peers;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to retrieve peers");
    }
};

const updatePeerStatus = async (endpointId: string, isOnline: boolean) => {
    try {
        const data = await updateStatus(endpointId, isOnline);
        if (!data.success) {
            throw new Error(data.message);
        }
        return data;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to update peer status");
    }
};

const handlePeerHandshake = async (peerData: any, endpointId: string) => {
    try {
        const data = await handleHandshake(peerData, endpointId);
        if (!data.success) {
            throw new Error(data.message);
        }
        return data;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to handle peer handshake");
    }
};

const getPeerById = async (id: string) => {
    try {
        const data = await getPeerByIdApi(id);
        if (!data.success) {
            throw new Error(data.message);
        }
        return data.peer;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to retrieve peer");
    }
};

const disconnectAllPeers = async () => {
    try {
        const data = await disconnectAll();
        if (!data.success) {
            throw new Error(data.message);
        }
        return data;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to disconnect all peers");
    }
};

const updatePeerEndpointIdByName = async (name: string, endpointId: string) => {
    try {
        const data = await updateEndpointIdByName(name, endpointId);
        if (!data.success) {
            throw new Error(data.message);
        }
        return data;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Failed to update endpoint ID");
    }
};

export const PeerService = {
    getAllPeers,
    getPeerById,
    updateStatus: updatePeerStatus,
    handleHandshake: handlePeerHandshake,
    disconnectAllPeers,
    updateEndpointIdByName: updatePeerEndpointIdByName
};
