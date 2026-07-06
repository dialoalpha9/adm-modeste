import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyC-QpXnEqltCpqmm6_OLNmlrZHHQfCBIZE",
  authDomain: "adm-modeste.firebaseapp.com",
  projectId: "adm-modeste",
  storageBucket: "adm-modeste.firebasestorage.app",
  messagingSenderId: "933926223643",
  appId: "1:933926223643:web:76e455d7aeb62151b59dbe",
  measurementId: "G-215KDM7691"
};

try {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  if (auth) {
    console.log("Firebase Auth initialized successfully with ADM-MODESTE config.");
  }
} catch (error) {
  console.error("Error initializing Firebase:", error);
}
