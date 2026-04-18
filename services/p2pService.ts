import * as NearbyConnections from 'expo-nearby-connections';
import { Strategy } from 'expo-nearby-connections';
import { authService } from './authService';
import { PeerService } from './peerService';

let myLocalPeerId = "";
let listenersUnsubscribe: (() => void)[] = [];
let activeConnections: Set<string> = new Set();

const startLobby = async () => {
  try {
    const meResponse = await authService.getUserProfile();
    const me = meResponse?.success ? meResponse.data : null;
    if (!me) throw new Error("No local profile found. Please register first.");

    // 0. Ensure clean state before starting
    try {
      await NearbyConnections.stopAdvertise();
      await NearbyConnections.stopDiscovery();
      activeConnections.forEach((peerId) => {
        NearbyConnections.disconnect(peerId).catch(() => {});
      });
      activeConnections.clear();
      
      // If JS was reloaded but Native wasn't, activeConnections will be empty, but SQLite might still know!
      if (PeerService?.getAllPeers) {
        try {
          const allPeers = await PeerService.getAllPeers();
          allPeers?.forEach((p) => {
            if (p.isConnected && p.endpointId) {
              NearbyConnections.disconnect(p.endpointId).catch(() => {});
            }
          });
        } catch (_) {}
      }

      if (PeerService?.disconnectAllPeers) {
        await PeerService.disconnectAllPeers();
      }
    } catch (_) {
      // Ignore errors during cleanup
    }

    // 1. Advertise: Let others find you
    myLocalPeerId = await NearbyConnections.startAdvertise(me.name, Strategy.P2P_CLUSTER);

    // 2. Discovery: Look for others — stop advertising if this fails to avoid leaked state
    try {
      await NearbyConnections.startDiscovery(me.name, Strategy.P2P_CLUSTER);
    } catch (discoveryError) {
      // Roll back advertising so native state stays clean
      try { await NearbyConnections.stopAdvertise(); } catch (_) { }
      throw discoveryError;
    }

    return { success: true, message: "Lobby active" };
  } catch (error) {
    console.error("Lobby Start Failed:", error);
    throw error;
  }
};

const connectToPeer = async (peerId: string, peerName: string = "the peer") => {
  // 1. If we are ALREADY natively connected, don't request again (prevents native hangs)
  if (activeConnections.has(peerId)) {
    console.log(`Already natively connected to ${peerId}, skipping request.`);
    return;
  }

  try {
    // 2. Add a 20-second timeout to the native request to prevent the UI from spinning forever
    // if the Android Nearby stack hangs or the peer disappears.
    const connectionPromise = NearbyConnections.requestConnection(peerId);
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("Connection request timed out")), 20000)
    );

    await Promise.race([connectionPromise, timeoutPromise]);
  } catch (error) {
    // Force the DB status to offline if the connection attempt fails to clear stale "Connected" states
    if (PeerService?.updateStatus) {
      PeerService.updateStatus(peerId, false).catch(() => {});
    }

    const errMsg = error instanceof Error ? error.message : "Unknown error";
    let userFriendlyMsg = `Connection failed: ${errMsg}`;

    // Convert generic native errors into human-readable suggestions
    const lowerErr = errMsg.toLowerCase();
    if (lowerErr.includes("failed to request connection") || lowerErr.includes("endpoint unknown")) {
      userFriendlyMsg = `Couldn't reach ${peerName}. They might be out of range, offline, or their lobby is closed.`;
    } else if (lowerErr.includes("rejected")) {
      userFriendlyMsg = `${peerName} declined the connection request.`;
    } else if (lowerErr.includes("already connected")) {
      userFriendlyMsg = `You are already connected to ${peerName}.`;
    } else if (lowerErr.includes("bluetooth") || lowerErr.includes("wifi")) {
      userFriendlyMsg = `Network error. Please check your Bluetooth and Wi-Fi connections.`;
    }

    throw new Error(userFriendlyMsg);
  }
};

const stopLobby = async () => {
  try {
    await NearbyConnections.stopAdvertise();
    await NearbyConnections.stopDiscovery();
    activeConnections.forEach((peerId) => {
      NearbyConnections.disconnect(peerId).catch(() => {});
    });
    activeConnections.clear();
    console.log("Lobby antennas and sockets shut down.");
    return { success: true };
  } catch (error) {
    console.error("Failed to stop antennas:", error);
    throw error;
  }
};


const initListeners = () => {
  // Clear any existing listeners to prevent duplicates
  listenersUnsubscribe.forEach(unsub => unsub());
  listenersUnsubscribe = [];

  // 1. Found someone in the air
  const unsubPeerFound = NearbyConnections.onPeerFound(async ({ peerId, name }) => {
    console.log(`Discovered: ${name} (${peerId})`);
    
    // Proactively update the database with the new ID so manual connection attempts work
    if (PeerService?.updateEndpointIdByName) {
      await PeerService.updateEndpointIdByName(name, peerId).catch(() => {});
    }
    
    const meResponse = await authService.getUserProfile();
    const me = meResponse?.success ? meResponse.data : null;
    if (!me) return;

    // Deterministic connection generation to avoid symmetric protocol collision natively
    const shouldIInitiate = me.name !== name 
         ? me.name < name 
         : myLocalPeerId < peerId;

    if (shouldIInitiate) {
      console.log(`Initiating connection strictly from my side to ${name}`);
      // Auto-connect to perform handshake after a slight delay
      setTimeout(async () => {
        try {
          await connectToPeer(peerId, name);
        } catch (err) {
          console.warn("Auto-connect failed for discovered peer:", err);
        }
      }, 500);
    } else {
      console.log(`Waiting for ${name} to initiate connection to me...`);
    }
  });

  // 2. Someone wants to connect to you
  const unsubInvitation = NearbyConnections.onInvitationReceived(async ({ peerId }) => {
    console.log(`Received invitation from: ${peerId}`);
    await NearbyConnections.acceptConnection(peerId);
  });

  // 3. Connection Established
  // This replaces 'onConnectionResult'. It only fires when successfully connected.
  const unsubConnected = NearbyConnections.onConnected(async ({ peerId }) => {
    console.log(`Connected to peer: ${peerId}`);
    activeConnections.add(peerId);

    // Update status in SQLite immediately so the UI reflects the connection
    if (PeerService?.updateStatus) {
      PeerService.updateStatus(peerId, true).catch(() => {});
    }

    const meResponse = await authService.getUserProfile();
    const me = meResponse?.success ? meResponse.data : null;
    if (!me) return;

    // Send Handshake: Link P2P peerId to your Global DB Identity
    const handshakePayload = JSON.stringify({
      type: 'HANDSHAKE',
      payload: {
        id: me.id, // Your Global UUID from DB
        name: me.name,
        email: me.email
      }
    });

    // Delay sending the handshake by 1000ms to guarantee that the native NearbyConnections 
    // payload routing socket has fully stabilized across both devices.
    setTimeout(async () => {
      try {
        await NearbyConnections.sendText(peerId, handshakePayload);
      } catch (err) {
        console.warn("Failed to send handshake:", err);
      }
    }, 1000);
  });

  // 4. Lost Connection
  const unsubDisconnected = NearbyConnections.onDisconnected(({ peerId }) => {
    console.log(`Peer disconnected: ${peerId}`);
    activeConnections.delete(peerId);
    // Optional: Update Drizzle to show "Offline" status
    if (PeerService?.updateStatus) {
      PeerService.updateStatus(peerId, false).catch(() => {});
    }
  });

  listenersUnsubscribe.push(unsubPeerFound, unsubInvitation, unsubConnected, unsubDisconnected);
};

const shouldIInitiateConnection = async (peerName: string, peerEndpointId: string) => {
  const meResponse = await authService.getUserProfile();
  const me = meResponse?.success ? meResponse.data : null;
  if (!me) return false;

  return me.name !== peerName 
    ? me.name < peerName 
    : myLocalPeerId < peerEndpointId;
};

export const p2pService = {
  startLobby,
  stopLobby,
  connectToPeer,
  initListeners,
  shouldIInitiateConnection
};
