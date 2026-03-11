import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDqzIlBKqFBBokcSi5mP9n7bAqwx1JB5b8",
  authDomain: "app-contrato-alunos-n8n.firebaseapp.com",
  projectId: "app-contrato-alunos-n8n",
  storageBucket: "app-contrato-alunos-n8n.firebasestorage.app",
  messagingSenderId: "161589876700",
  appId: "1:161589876700:web:9a7b3098dc8704c6b5a119",
  measurementId: "G-67VJ6B0Y77"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
