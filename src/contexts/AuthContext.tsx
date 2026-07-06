import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, UserRole, UserProfile } from '../firebase';

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  setRole: (role: UserRole | null) => void;
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => void;
}

const AuthContext = createContext<AuthContextType>({ 
  user: null, 
  role: null,
  setRole: () => {},
  profile: null, 
  loading: true,
  refreshProfile: () => {}
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (firebaseUser: User | null) => {
    if (firebaseUser) {
      try {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userDocRef);
        if (userSnap.exists()) {
          const userData = userSnap.data() as UserProfile;
          setRole(userData.role);
          setProfile(userData);
        } else {
          // If no profile exists, create a default citizen profile locally for context
          const defaultRole = firebaseUser.email === 'dialoalpha9@gmail.com' ? 'Administrateur' : 'Citoyen';
          setRole(defaultRole);
          setProfile({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            role: defaultRole,
            fullName: firebaseUser.displayName || (defaultRole === 'Administrateur' ? 'Super Administrateur' : 'Citoyen'),
            avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop',
            status: 'Actif'
          });
        }
      } catch (error) {
        console.warn("Error fetching profile, using local fallback:", error);
        // Fallback for offline or disabled Firestore API
        const fallbackRole = firebaseUser.email === 'dialoalpha9@gmail.com' ? 'Administrateur' : 'Citoyen';
        setRole(fallbackRole);
        setProfile({
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          role: fallbackRole,
          fullName: firebaseUser.displayName || (fallbackRole === 'Administrateur' ? 'Super Administrateur' : 'Citoyen'),
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop',
          status: 'Actif'
        });
      }
    } else {
      setRole(null);
      setProfile(null);
    }
  };

  useEffect(() => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await fetchProfile(firebaseUser);
      setLoading(false);
      
      if (firebaseUser) {
        // Also listen to changes
        const unsubscribe = onSnapshot(doc(db, 'users', firebaseUser.uid), (docSnap) => {
           if (docSnap.exists()) {
             const userData = docSnap.data() as UserProfile;
             setRole(userData.role);
             setProfile(userData);
           }
        }, (error) => {
           console.error("Snapshot error:", error);
        });
        return () => unsubscribe();
      }
    });
  }, []);

  const refreshProfile = () => {
    if (user) {
      fetchProfile(user);
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, setRole, profile, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);


