# Mini-Project

This is an [Expo](https://expo.dev) project dedicated to Android development.

## Prerequisites

- [Android Studio](https://developer.android.com/studio) installed and configured.
- An Android Virtual Device (AVD) set up through Android Studio's Device Manager.

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the Android Emulator**

   - Open **Android Studio**.
   - Open the **Device Manager**.
   - Click the **Play** button next to your configured Android emulator to start it.

3. **Start the App**

   Once your emulator is running, start the Expo app directly on Android:

   ```bash
   npm run android
   ```
   *(Alternatively, you can run `npx expo start --android`)*

This will start the development server and automatically launch the application inside your active Android emulator.

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).
