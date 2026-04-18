import { useToast } from '@/components/toast';
import { messages as messagesTable, peers as peersTable } from '@/db/schema';
import { chatService } from '@/services/chatService';
import { PeerService } from '@/services/peerService';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardEvent,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Peer = typeof peersTable.$inferSelect;
type MessageType = typeof messagesTable.$inferSelect;

const KEYBOARD_EXTRA_HEIGHT = 46;

export default function ChatScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [peer, setPeer] = useState<Peer | null>(null);
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [text, setText] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const toast = useToast();

  const flatListRef = useRef<FlatList>(null);
  const refreshInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onKeyboardShow = (e: KeyboardEvent) => {
      setKeyboardHeight(e.endCoordinates.height);
    };
    const onKeyboardHide = () => setKeyboardHeight(0);

    const showSub = Keyboard.addListener(showEvent, onKeyboardShow);
    const hideSub = Keyboard.addListener(hideEvent, onKeyboardHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const loadData = useCallback(async () => {
    if (!id || typeof id !== 'string') return;
    try {
      const p = await PeerService.getPeerById(id);
      if (p) setPeer(p);
      const msgs = await chatService.getMessagesByPeerId(id);
      setMessages(msgs || []);
    } catch (err) {
      console.error("Failed to load chat data", err);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
      refreshInterval.current = setInterval(loadData, 2000);
      return () => {
        if (refreshInterval.current) clearInterval(refreshInterval.current);
      };
    }, [loadData])
  );

  const handleSend = async () => {
    if (!text.trim() || !peer || !peer.endpointId) return;
    const messageContent = text.trim();
    setText('');
    try {
      await chatService.sendMessage(peer.id, peer.endpointId, messageContent);
    } catch (e) {
      console.error("Failed to send message", e);
      toast.error("Peer is disconnected or unreachable. Failed to send the message.");
    } finally {
      await loadData();
    }
  };

  const renderMessage = ({ item }: { item: MessageType }) => {
    const isMe = item.isMe;
    return (
      <View className={`mb-3 flex-row px-4 ${isMe ? 'justify-end' : 'justify-start'}`}>
        <View className={`max-w-[75%] px-4 py-3 rounded-2xl ${isMe ? 'bg-blue-600 rounded-tr-sm' : 'bg-gray-100 rounded-tl-sm'}`}>
          <Text className={`text-base ${isMe ? 'text-white' : 'text-gray-900'}`}>{item.content}</Text>
          <Text className={`text-[10px] mt-1 ${isMe ? 'text-blue-200 text-right' : 'text-gray-400'}`}>
            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-white">
      <Stack.Screen
        options={{
          headerShown: true,
          headerShadowVisible: false,
          headerTitle: "",
          headerLeft: () => (
            <View className="flex-row items-center">
              <TouchableOpacity onPress={() => router.back()} className="mr-3 p-1">
                <Ionicons name="chevron-back" size={28} color="#2563eb" />
              </TouchableOpacity>
              {peer && (
                <View className="flex-row items-center">
                  <View className="w-10 h-10 rounded-full justify-center items-center mr-3" style={{ backgroundColor: peer.avatarColor }}>
                    <Text className="text-white font-bold text-base">{peer.name[0]?.toUpperCase() ?? "?"}</Text>
                  </View>
                  <View>
                    <Text className="text-lg font-bold text-gray-900 leading-tight">{peer.name}</Text>
                    <Text className={`text-xs ${peer.isConnected ? 'text-green-600' : 'text-gray-400'}`}>
                      {peer.isConnected ? 'Online' : 'Offline'}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          ),
        }}
      />

      <FlatList
        ref={flatListRef}
        data={[...messages].reverse()}
        inverted
        keyExtractor={(item) => String(item.id)}
        renderItem={renderMessage}
        contentContainerStyle={{ paddingVertical: 20 }}
      />

      <View
        style={{
          paddingBottom: keyboardHeight > 0
            ? keyboardHeight + KEYBOARD_EXTRA_HEIGHT
            : Math.max(insets.bottom, 12),
          backgroundColor: 'white',
          borderTopWidth: 1,
          borderTopColor: '#f3f4f6'
        }}
      >
        <View className="px-4 py-3 flex-row items-end">
          <View className="flex-1 bg-gray-50 rounded-3xl px-4 py-2 mr-3 border border-gray-200 min-h-[48px] justify-center">
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={peer?.isConnected ? "Message..." : "Peer is offline"}
              placeholderTextColor="#9ca3af"
              multiline
              maxLength={500}
              editable={peer?.isConnected !== false}
              className="text-base text-gray-900 max-h-32"
            />
          </View>

          <TouchableOpacity
            onPress={handleSend}
            disabled={!text.trim() || !peer?.isConnected}
            className={`w-12 h-12 rounded-full justify-center items-center ${text.trim() && peer?.isConnected ? 'bg-blue-600' : 'bg-gray-200'
              }`}
          >
            <Ionicons
              name="paper-plane"
              size={20}
              color={text.trim() && peer?.isConnected ? '#ffffff' : '#9ca3af'}
              style={{ marginLeft: 2 }}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}