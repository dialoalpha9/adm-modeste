import { useState, useEffect } from 'react';
import { LoginScreen } from './components/LoginScreen';
import { SplashScreen } from './components/SplashScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { SupervisorDashboard } from './components/SupervisorDashboard';
import { AgentDashboard } from './components/AgentDashboard';
import { CitizenPortal } from './components/CitizenPortal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { collection, onSnapshot, doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';

import { SmsProvider } from './contexts/SmsContext';
import { auth, UserRole } from './firebase';
import { signOut } from 'firebase/auth';
import { CitizenRecord, SyncLog } from './types';
import { getADMLogo } from './components/LogoConfig';
import { Lock, LogOut, Globe } from 'lucide-react';

const initialDemoCitizens: CitizenRecord[] = [];



// Dashboard dispatching handled by RoleRouter



function DashboardLayout({ children, handleLogout, role }: any) {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans text-slate-100">
       <header className="bg-slate-900 border-b border-slate-800 p-4 sticky top-0 z-40">
         <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex gap-4">
              {role === 'Administrateur' && (
                <>
                  <a href="/admin/dashboard" className="text-xs font-bold hover:text-orange-500">Admin</a>
                  <a href="/supervisor/dashboard" className="text-xs font-bold hover:text-orange-500">Supervisor</a>
                  <a href="/agent/dashboard" className="text-xs font-bold hover:text-orange-500">Agent</a>
                  <a href="/citizen/dashboard" className="text-xs font-bold hover:text-orange-500">Citizen</a>
                </>
              )}
            </div>
           <button onClick={handleLogout} className="text-xs text-rose-400 font-bold hover:text-rose-300">Déconnexion</button>
         </div>
       </header>
       <main className="flex-1 max-w-7xl w-full mx-auto p-4">
         {children}
       </main>
    </div>
  );
}

function RoleRouter({ citizens, setCitizens, syncLogs, clearLogs, addSyncLog, handleLogout, isOnline, setIsOnline }: any) {
  const { user, role, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 font-sans text-slate-400">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-mono uppercase tracking-widest">Chargement de la session ADM...</span>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={() => {}} onAccessPublicPortal={() => {}} />;
  }

  // Redirections basées sur les rôles (Admin bypass)
  if (role !== 'Administrateur') {
    if (role === 'Superviseur' && !location.pathname.startsWith('/supervisor')) {
      return <Navigate to="/supervisor/dashboard" replace />;
    }
    if (role === 'Agent' && !location.pathname.startsWith('/agent')) {
      return <Navigate to="/agent/dashboard" replace />;
    }
    if (role === 'Citoyen' && !location.pathname.startsWith('/citizen')) {
      return <Navigate to="/citizen/dashboard" replace />;
    }
  }

  const filteredCitizens = citizens.filter(c => {
    if (role === 'Administrateur') return true;
    if (role === 'Agent') return c.registrarAgent === profile?.fullName;
    if (role === 'Superviseur') return c.neighborhood === profile?.neighborhood;
    return false;
  });

  return (
    <Routes>
      <Route path="/admin/dashboard" element={
        <DashboardLayout handleLogout={handleLogout} role={role}>
          <AdminDashboard 
            citizens={filteredCitizens}
            setCitizens={setCitizens}
            syncLogs={syncLogs}
            clearLogs={clearLogs}
            addSyncLog={addSyncLog}
            onLogout={handleLogout}
          />
        </DashboardLayout>
      } />
      <Route path="/supervisor/dashboard" element={
        <DashboardLayout handleLogout={handleLogout} role={role}>
          <SupervisorDashboard 
            citizens={filteredCitizens}
            setCitizens={setCitizens}
            addSyncLog={addSyncLog}
            onLogout={handleLogout}
          />
        </DashboardLayout>
      } />
      <Route path="/agent/dashboard" element={
        <DashboardLayout handleLogout={handleLogout} role={role}>
          <AgentDashboard 
            citizens={filteredCitizens}
            setCitizens={setCitizens}
            isOnline={isOnline}
            setIsOnline={setIsOnline}
            addSyncLog={addSyncLog}
            onLogout={handleLogout}
          />
        </DashboardLayout>
      } />
      <Route path="/citizen/dashboard" element={
        <DashboardLayout handleLogout={handleLogout} role={role}>
          <CitizenPortal 
            citizens={citizens}
            setCitizens={setCitizens}
            isOnline={isOnline}
            addSyncLog={addSyncLog}
          />
        </DashboardLayout>
      } />
      <Route path="*" element={<Navigate to={`/${role === 'Administrateur' ? 'admin' : role === 'Superviseur' ? 'supervisor' : role === 'Agent' ? 'agent' : 'citizen'}/dashboard`} replace />} />
    </Routes>
  );
}


export default function App() {
  const [citizens, setCitizens] = useState<CitizenRecord[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    // Fetch custom logo
    const fetchLogo = async () => {
      try {
        const docRef = doc(db, 'app_settings', 'identity');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.logoUrl) {
            localStorage.setItem('adm_logo_custom_url', data.logoUrl);
            window.dispatchEvent(new Event('adm_logo_changed'));
          }
        }
      } catch (e) {
        console.error("Erreur lors de la récupération du logo :", e);
      }
    };
    fetchLogo();

    // Load local cache first
    const cachedCitizens = localStorage.getItem('adm_citizens_v2');
    if (cachedCitizens) {
      try {
        setCitizens(JSON.parse(cachedCitizens));
      } catch (e) {
        console.error("Erreur de parsing des citoyens locaux", e);
      }
    }

    // Écoute en temps réel de Firestore pour les citoyens
    const unsubscribeCitizens = onSnapshot(collection(db, 'citizens'), (snapshot) => {
      const cits = snapshot.docs.map(doc => doc.data() as CitizenRecord);
      setCitizens(cits);
      localStorage.setItem('adm_citizens_v2', JSON.stringify(cits)); // update cache
    }, (error) => {
      console.warn("Erreur de synchronisation Firestore (utilisation du cache local):", error);
    });

    // Sync logs
    const savedLogs = localStorage.getItem('adm_synclogs_v2');
    if (savedLogs) {
      setSyncLogs(JSON.parse(savedLogs));
    }
    
    return () => unsubscribeCitizens();
  }, []);

  const addSyncLog = (action: string, details: string, status: 'Succès' | 'En attente' | 'Erreur') => {
    const newLog: SyncLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action,
      details,
      status
    };
    setSyncLogs(prev => {
      const updated = [newLog, ...prev];
      localStorage.setItem('adm_synclogs_v2', JSON.stringify(updated));
      return updated;
    });
  };

  const clearLogs = () => {
    setSyncLogs([]);
    localStorage.removeItem('adm_synclogs_v2');
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <BrowserRouter>
      <AuthProvider>
        <SmsProvider>
          <RoleRouter 
            citizens={citizens}
            setCitizens={setCitizens}
            syncLogs={syncLogs}
            clearLogs={clearLogs}
            addSyncLog={addSyncLog}
            handleLogout={handleLogout}
            isOnline={isOnline}
            setIsOnline={setIsOnline}
          />
        </SmsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
