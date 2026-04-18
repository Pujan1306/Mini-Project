import * as Location from "expo-location";
import type { Permission } from "react-native";
import { PermissionsAndroid, Platform } from "react-native";

export async function ensureNearbyPermissions(): Promise<{ granted: boolean; reason?: string }> {
  if (Platform.OS !== "android") return { granted: true };

  const locationEnabled = await Location.hasServicesEnabledAsync();
  if (!locationEnabled) {
    return {
      granted: false,
      reason: "Location Services are off. Please enable Location (GPS) in your device settings and try again.",
    };
  }

  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    return { granted: false, reason: "Location permission denied." };
  }

  const permissions: Permission[] = [];
  const version = typeof Platform.Version === "number" ? Platform.Version : Number(Platform.Version);

  if (version >= 31) {
    permissions.push(
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );
  }

  if (version >= 33) {
    permissions.push("android.permission.NEARBY_WIFI_DEVICES" as Permission);
  }

  if (permissions.length === 0) return { granted: true };

  const result = await PermissionsAndroid.requestMultiple(permissions);
  const resultRecord = result as Record<Permission, string>;
  const allGranted = permissions.every(
    (p) => resultRecord[p] === PermissionsAndroid.RESULTS.GRANTED
  );

  return allGranted
    ? { granted: true }
    : { granted: false, reason: "Bluetooth or Nearby Wi-Fi permissions denied." };
}
