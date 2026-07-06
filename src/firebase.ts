import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// ⚠️ CONFIGURATION ADM-MODESTE
const firebaseConfig = {
  apiKey: "AIzaSyC-QpXnEqltCpqmm6_OLNmlrZHHQfCBIZE",
  authDomain: "adm-modeste.firebaseapp.com",
  projectId: "adm-modeste",
  storageBucket: "adm-modeste.firebasestorage.app",
  messagingSenderId: "933926223643",
  appId: "1:933926223643:web:76e455d7aeb62151b59dbe",
  measurementId: "G-215KDM7691"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

export type UserRole = 'Administrateur' | 'Superviseur' | 'Agent' | 'Citoyen';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  fullName: string;
  avatarUrl: string;
  status: 'Actif' | 'Inactif';
  neighborhood?: string;
}

