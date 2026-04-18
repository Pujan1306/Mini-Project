import { useAuth } from "@/context/AuthContext";
import { Redirect, Stack } from "expo-router";
import React from "react";
import { Text, View } from "react-native";
export default function AuthLayout() {
 const { isAuthenticated, isLoading } = useAuth();

  if (isAuthenticated) {
    return <Redirect href="./(tabs)" />
  }
  if (isLoading) {
    return (
      <View className="h-screen flex justify-center items-center">
        <Text>Loading...</Text>
      </View>
    )
  }

 return (
    <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
    </Stack>
 );
}