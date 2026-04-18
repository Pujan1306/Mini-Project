import { useToast } from "@/components/toast";
import { peers as peersTable } from "@/db/schema";
import { chatService } from "@/services/chatService";
import { p2pService } from "@/services/p2pService";
import { PeerService } from "@/services/peerService";
import { ensureNearbyPermissions } from "@/utils/permissions";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Peer = typeof peersTable.$inferSelect;

export default function ChatsTab() {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [isLobbyActive, setIsLobbyActive] = useState(false);
  const [isStartingLobby, setIsStartingLobby] = useState(false);
  const [connectingPeerId, setConnectingPeerId] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToast();
  const refreshInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  React.useEffect(() => {
    const initCleanState = async () => {
      try {
        await p2pService.stopLobby();
        await PeerService.disconnectAllPeers();
        await loadPeers();
      } catch (err) {
        console.warn("Initial state cleanup failed:", err);
      }
    };
    initCleanState();
  }, []);

  const loadPeers = useCallback(async () => {
    try {
      const rows = await PeerService.getAllPeers();
      setPeers(rows ?? []);
    } catch (err) {
      console.error("Failed to load peers:", err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPeers();
      refreshInterval.current = setInterval(loadPeers, 3000);
      return () => {
        if (refreshInterval.current) clearInterval(refreshInterval.current);
      };
    }, [loadPeers])
  );

  const handleCreateConnection = async () => {
    setIsStartingLobby(true);
    try {
      const { granted, reason } = await ensureNearbyPermissions();
      if (!granted) {
        toast.error(reason ?? "Nearby / Bluetooth permissions denied.", { position: "top" });
        return;
      }

      p2pService.initListeners();
      await chatService.getMessage();
      await p2pService.startLobby();

      setIsLobbyActive(true);
      toast.success("Lobby active — looking for peers!", { position: "top" });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to start lobby.",
        { position: "top" }
      );
    } finally {
      setIsStartingLobby(false);
    }
  };

  const handleReconnect = async (peer: Peer) => {
    setConnectingPeerId(peer.id);
    try {
      if (!isLobbyActive) {
        const { granted, reason } = await ensureNearbyPermissions();
        if (!granted) {
          toast.error(reason ?? "Nearby / Bluetooth permissions denied.", { position: "top" });
          return;
        }
        p2pService.initListeners();
        await chatService.getMessage();
        await p2pService.startLobby();
        setIsLobbyActive(true);
      }

      const freshPeer = await PeerService.getPeerById(peer.id);
      const targetId = freshPeer?.endpointId || peer.endpointId;

      if (targetId) {
        const shouldInitiate = await p2pService.shouldIInitiateConnection(peer.name, targetId);

        if (shouldInitiate) {
          await p2pService.connectToPeer(targetId, peer.name);
          toast.success(`Requesting connection to ${peer.name}…`, { position: "top" });
        } else {
          toast.success(`Waiting for ${peer.name} to connect to you... stay close!`, { position: "top" });
        }
      } else {
        toast.success(
          `Lobby active — looking for ${peer.name}.`,
          { position: "top" }
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unknown error", { position: "top" });
    } finally {
      setConnectingPeerId(null);
    }
  };

  const handleOpenChat = (peer: Peer) => {
    router.push(`/chat/${peer.id}`);
  };
  const renderPeer = ({ item: peer }: { item: Peer }) => {
    const isConnecting = connectingPeerId === peer.id;

    return (
      <Pressable
        onPress={() => peer.isConnected && handleOpenChat(peer)}
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
        className="flex-row items-center px-5 py-4 bg-white border border-gray-100 rounded-2xl mb-3 mx-5"
      >

        <View
          className="w-12 h-12 rounded-full items-center justify-center mr-4"
          style={{ backgroundColor: peer.avatarColor }}
        >
          <Text className="text-white text-lg font-bold">
            {peer.name[0]?.toUpperCase() ?? "?"}
          </Text>
        </View>

        <View className="flex-1">
          <Text className="text-gray-900 text-base font-semibold" numberOfLines={1}>
            {peer.name}
          </Text>
          <View className="flex-row items-center mt-0.5">
            <Ionicons
              name={peer.isConnected ? "radio-button-on" : "radio-button-off"}
              size={12}
              color={peer.isConnected ? "#16a34a" : "#9ca3af"}
            />
            <Text
              className={`text-xs ml-1 ${peer.isConnected ? "text-green-600" : "text-gray-400"}`}
            >
              {peer.isConnected ? "Connected" : "Offline"}
            </Text>
          </View>
        </View>

        {peer.isConnected ? (
          <Ionicons name="chevron-forward" size={20} color="#2563eb" />
        ) : isConnecting ? (
          <ActivityIndicator size="small" color="#2563eb" />
        ) : (
          <TouchableOpacity
            onPress={() => handleReconnect(peer)}
            className="flex-row items-center bg-blue-50 px-3 py-1.5 rounded-xl"
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={15} color="#2563eb" />
            <Text className="text-blue-600 text-xs font-semibold ml-1">Connect</Text>
          </TouchableOpacity>
        )}
      </Pressable>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white">

      <View className="px-6 pt-4 pb-3">
        <Text className="text-4xl font-extrabold text-gray-900 tracking-tight">
          Chats
        </Text>
        <Text className="text-base text-gray-500 mt-1">
          {isLobbyActive
            ? "Lobby active — scanning for peers…"
            : "Start a connection to find nearby devices."}
        </Text>
      </View>

      <View className="px-6 mb-4">
        <View
          className={`self-start flex-row items-center px-3 py-1.5 rounded-full ${isLobbyActive ? "bg-green-50" : "bg-gray-100"
            }`}
        >
          <Ionicons
            name={isLobbyActive ? "wifi" : "wifi-outline"}
            size={14}
            color={isLobbyActive ? "#16a34a" : "#6b7280"}
          />
          <Text
            className={`text-xs font-semibold ml-1.5 ${isLobbyActive ? "text-green-700" : "text-gray-500"
              }`}
          >
            {isLobbyActive ? "Lobby Active" : "No active lobby"}
          </Text>
        </View>
      </View>

      {!isLobbyActive && (
        <View className="px-6 mb-6">
          <TouchableOpacity
            className="w-full bg-blue-600 rounded-2xl py-4 items-center active:bg-blue-700"
            onPress={handleCreateConnection}
            disabled={isStartingLobby}
            activeOpacity={0.8}
          >
            {isStartingLobby ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <View className="flex-row items-center">
                <Ionicons name="add-circle-outline" size={20} color="#ffffff" />
                <Text className="text-white text-lg font-bold ml-2">
                  Create Connection
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      )}

      <View className="flex-1">
        <View className="px-6 mb-3 flex-row items-center justify-between">
          <Text className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
            Nearby Peers
          </Text>
          <Text className="text-xs text-gray-400">{peers.length} found</Text>
        </View>

        {peers.length === 0 ? (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="people-outline" size={56} color="#d1d5db" />
            <Text className="text-gray-400 text-base mt-4 text-center">
              No active connections
            </Text>
            <Text className="text-gray-300 text-sm mt-1 text-center">
              Tap "Create Connection" to start discovering nearby devices.
            </Text>
          </View>
        ) : (
          <FlatList
            data={peers}
            keyExtractor={(item) => item.id}
            renderItem={renderPeer}
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

    </SafeAreaView>
  );
}
