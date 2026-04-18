import { ToastProvider } from '@/components/toast';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import migrations from '@/drizzle/migrations';
import { db } from '@/lib/db';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack } from 'expo-router';
import { Text, View } from 'react-native';
import '../global.css';


export default function RootLayout() {
  return (
    <AuthProvider>
      <ToastProvider>
        <RootNavigation />
      </ToastProvider>
    </AuthProvider>
  );
}

function RootNavigation() {
  const { isAuthenticated, isLoading } = useAuth();
  const { success, error } = useMigrations(db, migrations)

  if (error) {
    return <View><Text>Migration Error: {error.message}</Text></View>;
  }

  if (!success) {
    return <View><Text>Setting up database...</Text></View>;
  }

  console.log("RootNavigation - isLoading:", isLoading, "isAuthenticated:", isAuthenticated);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
