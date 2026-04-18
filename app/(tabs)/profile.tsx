import { useAuth } from '@/context/AuthContext';
import { generateColor } from '@/lib/colorGenerator';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfileTab() {
  const { user, logout } = useAuth();

  const avatarColor = useMemo(() => generateColor(user?.name || '?'), [user?.name]);

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out? This will disconnect you and remove your local profile.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => logout() }
    ]);
  };

  if (!user) return null;

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 pt-4 pb-6">
        <Text className="text-4xl font-extrabold text-gray-900 tracking-tight">
          Profile
        </Text>
      </View>

      <View className="flex-1 justify-between px-6 pb-8">

        <View>
          <View className="items-center mb-8 mt-4">
            <View
              className="w-28 h-28 rounded-full items-center justify-center mb-5 border-4 border-gray-50"
              style={{ backgroundColor: avatarColor }}
            >
              <Text className="text-5xl text-white font-bold pb-1">
                {user.name[0]?.toUpperCase() ?? "?"}
              </Text>
            </View>
            <Text className="text-3xl font-extrabold text-gray-900 tracking-tight">{user.name}</Text>
            <Text className="text-base text-gray-500 mt-1 font-medium">{user.email}</Text>
          </View>

          <View className="bg-gray-50 border border-gray-100 rounded-3xl p-5 mb-4">
            <View className="flex-row items-center mb-2">
              <Ionicons name="finger-print" size={18} color="#6b7280" />
              <Text className="text-sm font-bold text-gray-500 ml-2 uppercase tracking-wider">
                Device UUID
              </Text>
            </View>
            <Text
              className="text-sm text-gray-900 font-mono bg-white p-3 rounded-xl border border-gray-100 overflow-hidden"
              selectable={true}
            >
              {user.id}
            </Text>
            <View className="flex-row items-start mt-3">
              <Ionicons name="information-circle-outline" size={16} color="#9ca3af" style={{ marginTop: 1 }} />
              <Text className="text-xs text-gray-400 ml-1.5 flex-1 leading-relaxed">
                This is your unique device signature. It is shared during P2P handshakes so your peers can securely identify you.
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={handleLogout}
          className="w-full bg-red-50 border border-red-100 rounded-2xl py-4 flex-row justify-center items-center active:bg-red-100"
          activeOpacity={0.7}
        >
          <Ionicons name="log-out-outline" size={20} color="#dc2626" />
          <Text className="text-red-600 text-lg font-bold ml-2">
            Log Out
          </Text>
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
}