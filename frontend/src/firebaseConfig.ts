import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY || "";
const appId = import.meta.env.VITE_FIREBASE_APP_ID || "";

export const isFirebaseConfigured = Boolean(
  apiKey &&
    appId &&
    !apiKey.includes("YOUR_") &&
    !appId.includes("YOUR_")
);

const firebaseConfig = {
  apiKey: apiKey || "placeholder-api-key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "adventurer-65d6a.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "adventurer-65d6a",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "adventurer-65d6a.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "000000000000",
  appId: appId || "1:000000000000:web:placeholder",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
