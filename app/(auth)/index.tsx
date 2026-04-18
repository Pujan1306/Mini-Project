import { useToast } from "@/components/toast";
import { useAuth } from "@/context/AuthContext";
import { authService } from "@/services/authService";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AuthIndex() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const toast = useToast();
  const { checkAuth } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    setIsLoading(true);
    if (!name.trim() || !email.trim()) {
      toast.error("Please fill in all fields.", { position: "top" });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email address.", { position: "top" });
      return;
    }

    Keyboard.dismiss();

    try {
      const response = await authService.createProfile(name, email);
      if (response.success) {
        toast.success(response.message, { position: "top" });
        await checkAuth();
        router.replace("/(tabs)");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create profile.", { position: "top" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          <View className="flex-1 justify-center px-6">

            <View className="mb-10">
              <Text className="text-4xl font-extrabold text-gray-900 tracking-tight mb-2">
                Create Profile
              </Text>
              <Text className="text-base text-gray-500">
                Enter your details below to get started.
              </Text>
            </View>

            <View>
              <View className="mb-5">
                <Text className="text-sm font-semibold text-gray-700 mb-2 ml-1">
                  Full Name
                </Text>
                <TextInput
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 text-base text-gray-900"
                  placeholder="e.g. John Doe"
                  placeholderTextColor="#9CA3AF"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  autoCorrect={false}
                />
              </View>

              <View className="mb-5">
                <Text className="text-sm font-semibold text-gray-700 mb-2 ml-1">
                  Email Address
                </Text>
                <TextInput
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 text-base text-gray-900"
                  placeholder="e.g. john@example.com"
                  placeholderTextColor="#9CA3AF"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            <TouchableOpacity
              className="w-full bg-blue-600 rounded-2xl py-4 items-center mt-6 active:bg-blue-700"
              onPress={handleSubmit}
            >
              <Text className="text-white text-lg font-bold">
                {isLoading ? "Creating..." : "Create Profile"}
              </Text>
            </TouchableOpacity>

          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}