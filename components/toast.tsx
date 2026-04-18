// contexts/ToastContext.tsx
import { Feather } from "@expo/vector-icons";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { Animated, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type ToastType = "success" | "error" | "info";
export type ToastPosition = "top" | "bottom";

interface ToastOptions {
  position?: ToastPosition;
  duration?: number; // Added optional duration customization
}

interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  position: ToastPosition;
  duration: number;
}

interface ToastContextType {
  success: (message: string, options?: ToastOptions) => void;
  error: (message: string, options?: ToastOptions) => void;
  info: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within a ToastProvider");
  return context;
};

// --- Individual Animated Toast Component ---
const ToastItem = ({ toast, onHide }: { toast: ToastMessage; onHide: (id: string) => void }) => {
  const isTop = toast.position === "top";
  const startOffset = isTop ? -100 : 100; // Slide from above if top, from below if bottom
  
  const translateY = useRef(new Animated.Value(startOffset)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Slide in & fade in
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 10,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto dismiss after custom duration
    const timer = setTimeout(() => {
      hideToast();
    }, toast.duration);

    return () => clearTimeout(timer);
  },[]);

  const hideToast = () => {
    // Slide out & fade out
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: startOffset,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onHide(toast.id);
    });
  };

  const getToastStyles = () => {
    switch (toast.type) {
      case "success":
        return {
          icon: "check-circle",
          color: "#10b981", // Emerald 500
          bgClass: "bg-emerald-50 dark:bg-emerald-950/30",
          borderClass: "border-emerald-500",
        };
      case "error":
        return {
          icon: "alert-circle",
          color: "#ef4444", // Red 500
          bgClass: "bg-red-50 dark:bg-red-950/30",
          borderClass: "border-red-500",
        };
      default:
        return {
          icon: "info",
          color: "#3b82f6", // Blue 500
          bgClass: "bg-blue-50 dark:bg-blue-950/30",
          borderClass: "border-blue-500",
        };
    }
  };

  const styles = getToastStyles();

  return (
    <Animated.View
      style={{
        transform: [{ translateY }],
        opacity,
      }}
      className="w-full px-4 mb-3"
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={hideToast}
        className={`flex-row items-center p-4 rounded-2xl border-l-4 shadow-sm bg-white dark:bg-neutral-900 ${styles.borderClass}`}
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        }}
      >
        <View className={`p-2 rounded-full ${styles.bgClass} mr-3`}>
          <Feather name={styles.icon as any} size={20} color={styles.color} />
        </View>
        <Text className="flex-1 text-base font-medium text-neutral-800 dark:text-neutral-100">
          {toast.message}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

// --- Provider Component ---
export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const insets = useSafeAreaInsets();

  const addToast = (type: ToastType, message: string, options?: ToastOptions) => {
    const id = Math.random().toString(36).substring(7);
    setToasts((prev) =>[
      ...prev,
      {
        id,
        type,
        message,
        position: options?.position || "top", // Default to top
        duration: options?.duration || 3000, // Default to 3 seconds
      },
    ]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Separate toasts by position so they render in their respective corners
  const topToasts = toasts.filter((t) => t.position === "top");
  const bottomToasts = toasts.filter((t) => t.position === "bottom");

  return (
    <ToastContext.Provider
      value={{
        success: (msg, options) => addToast("success", msg, options),
        error: (msg, options) => addToast("error", msg, options),
        info: (msg, options) => addToast("info", msg, options),
      }}
    >
      {children}
      
      {/* Top Toasts Container */}
      <View
        className="absolute top-0 left-0 right-0 z-50 pointer-events-none"
        style={{ paddingTop: insets.top + 10 }}
      >
        {topToasts.map((toast) => (
          <View key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} onHide={removeToast} />
          </View>
        ))}
      </View>

      {/* Bottom Toasts Container */}
      <View
        className="absolute bottom-0 left-0 right-0 z-50 pointer-events-none flex-col-reverse"
        style={{ paddingBottom: insets.bottom > 0 ? insets.bottom : 20 }}
      >
        {bottomToasts.map((toast) => (
          <View key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} onHide={removeToast} />
          </View>
        ))}
      </View>
    </ToastContext.Provider>
  );
};