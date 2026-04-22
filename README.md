# Mini-Project: Secure Offline P2P Chat

An advanced [Expo](https://expo.dev) application designed for strictly offline, peer-to-peer communication using Google's **Nearby Connections API**. This app allows users to discover, connect, and chat with nearby devices without any internet connection, cellular data, or centralized servers.

## 🚀 Key Features

- **True Offline P2P**: Communicates directly over Bluetooth and localized Wi-Fi Direct/Hotspots.
- **Automatic Peer Discovery**: Real-time scanning and detection of nearby users using a "Lobby" system.
- **Lexicographical Handshaking**: Built-in deterministic logic to prevent Bluetooth connection collisions (phones automatically "agree" on who initiates the request).
- **Secure Local Identity**: User profiles are signed locally using JWTs for integrity checks without a backend.
- **Local Persistence**: Full chat history and peer data stored locally on-device using **SQLite (Drizzle ORM)**.

## 🛠 Tech Stack

- **Framework**: Expo (React Native)
- **Engine**: Bun 
- **P2P Layer**: `expo-nearby-connections` (Google Nearby API Wrapper)
- **Database**: `expo-sqlite` with **Drizzle ORM**
- **Styling**: NativeWind (Tailwind CSS)
- **Security**: Local JWT signing with `JWT_SECRET`

## 📋 Prerequisites

- **Bun** installed on your machine.
- **Android Physical Device**: P2P features **will not work** on emulators as they lack the necessary Bluetooth/Wi-Fi Direct hardware abstraction.
- **EAS CLI** (`npm install -g eas-cli`) for production builds.

## ⚙️ Getting Started

### 1. Install Dependencies
```bash
bun install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory and add a secure secret for token signing:
```env
JWT_SECRET=your_high_entropy_secret_here
```

### 3. Start Development
To run the app on your physical device via the Expo Go or Development Client:
```bash
bun start
```

## 🔐 Security & Deployment

### Moving Secrets to EAS
For production builds, never hardcode your `JWT_SECRET`. Upload it to the Expo Dashboard using:
```bash
eas secret:create --name JWT_SECRET --value "your-secure-value"
```

### Build for Production (Android APK)
To generate an installable APK for testing on physical devices:
```bash
eas build --profile production --platform android
```

## 📡 How the P2P Logic Works

To ensure reliability in a "Crowded Air" environment, the app implements a **Collision Avoidance Protocol**.

### Connection Flow Algorithm

```mermaid
flowchart TD
    A[Start Peer Discovery] --> B{onPeerFound}
    B --> C[Compare Names Alphabetically]
    
    C -- "I am alphabetically FIRST (e.g. Alice)" --> D[Designated: INITIATOR]
    C -- "I am alphabetically LAST (e.g. Bob)" --> E[Designated: RECEIVER]
    
    D --> F[Wait 500ms Buffer]
    F --> G[Call requestConnection]
    
    E --> H[Wait for Invitation]
    H -- "Invitation Received" --> I[Call acceptConnection]
    
    G & I --> J{onConnected}
    J --> K[Wait 1000ms Native Stability]
    K --> L[Send HANDSHAKE Payload]
    L --> M[Update SQLite: isConnected = true]
    M --> N[Chat Session Ready]
```

1. **Discovery**: Both phones scan and advertise simultaneously.
2. **Identification**: Upon discovery, the phones compare their usernames alphabetically.
3. **Deterministic Choice**: The phone that comes first alphabetically (e.g., "Alice") is designated the **Initiator**. The other phone ("Bob") becomes the **Receiver** and waits.
4. **Reliable Link**: Only the Initiator fires the `requestConnection` call. This prevents the "Double-Request" hang common in Bluetooth stacks.

## 📱 Permissions Required

The app requires and will request the following on Android:
- **Nearby Devices**: For Bluetooth scanning and advertising.
- **Location (Fine/Coarse)**: Required by Android to access Bluetooth/Wi-Fi radio hardware.
- **Wi-Fi State**: To establish high-speed data bridges during active chats.

## 📄 License
Private Project - All Rights Reserved.
