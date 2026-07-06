import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import React, { useState, useEffect } from 'react';
import { 
  Plus, CheckCircle2, AlertCircle, RefreshCw, LogOut, Lock, 
  MapPin, Check, Wifi, WifiOff, FileSignature, Sparkles, 
  Trash2, Search, QrCode, ClipboardCheck
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CitizenRecord, SyncLog } from '../types';
import { COUNTRIES, DEFAULT_COUNTRY, DEFAULT_CITY, DEFAULT_NEIGHBORHOOD, findHierarchyByNeighborhood } from '../data/locations';
import { getADMLogo } from './LogoConfig';
import { ChangePasswordModal } from './ChangePasswordModal';
import { CensusForm } from './CensusForm';
import { motion, AnimatePresence } from 'motion/react';

interface AgentDashboardProps {
  citizens: CitizenRecord[];
  setCitizens: React.Dispatch<React.SetStateAction<CitizenRecord[]>>;
  isOnline: boolean;
  setIsOnline: React.Dispatch<React.SetStateAction<boolean>>;
  addSyncLog: (action: string, details: string, status: 'Succès' | 'En attente' | 'Erreur') => void;
  onLogout: () => void;
}

export const AgentDashboard: React.FC<AgentDashboardProps> = ({
  citizens,
  setCitizens,
  isOnline,
  setIsOnline,
  addSyncLog,
  onLogout
}) => {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'form' | 'list'>('form');
  const [isChangePassOpen, setIsChangePassOpen] = useState(false);

  // Form Fields
  const [registeredSuccessRecord, setRegisteredSuccessRecord] = useState<CitizenRecord | null>(null);

  // Auto-sync when isOnline changes to true (Automatic Synchronization)
  useEffect(() => {
    if (isOnline) {
      const pendingCitizens = citizens.filter(c => c.syncStatus === 'pending');
      if (pendingCitizens.length > 0) {
        const updated = citizens.map(c => 
          c.syncStatus === 'pending' ? { ...c, syncStatus: 'synced' as const } : c
        );
        setCitizens(updated);
        localStorage.setItem('adm_citizens_v2', JSON.stringify(updated));
    // Push to Firestore
    updated.forEach((cit: any) => {
      setDoc(doc(db, 'citizens', cit.id), cit, { merge: true }).catch(console.error);
    });
        addSyncLog(
          'Synchronisation Automatique', 
          `Réseau détecté. ${pendingCitizens.length} dossier(s) en attente ont été synchronisés avec succès vers Cloud Firestore.`, 
          'Succès'
        );
      }
    }
  }, [isOnline, citizens, setCitizens]);

  const handleCensusSave = (newRecord: CitizenRecord) => {
    const updatedList = [newRecord, ...citizens];
    setCitizens(updatedList);
    localStorage.setItem('adm_citizens_v2', JSON.stringify(updatedList));
    // Push to Firestore
    updatedList.forEach((cit: any) => {
      setDoc(doc(db, 'citizens', cit.id), cit, { merge: true }).catch(console.error);
    });
  };

  // Sync pending items manually
  const handleSyncOfflineQueue = () => {
    if (!isOnline) {
      alert("Impossible de synchroniser sans connexion réseau.");
      return;
    }
    const hasPending = citizens.some(c => c.syncStatus === 'pending');
    if (!hasPending) {
      alert("Tout est déjà synchronisé.");
      return;
    }

    const updated = citizens.map(c => ({ ...c, syncStatus: 'synced' as const }));
    setCitizens(updated);
    localStorage.setItem('adm_citizens_v2', JSON.stringify(updated));
    // Push to Firestore
    updated.forEach((cit: any) => {
      setDoc(doc(db, 'citizens', cit.id), cit, { merge: true }).catch(console.error);
    });
    addSyncLog('Synchronisation Queue', 'Tous les dossiers locaux synchronisés vers Cloud Firestore avec succès', 'Succès');
    alert("Synchronisation effectuée avec succès !");
  };

  const personalEnrolledCount = citizens.filter(c => c.registrarAgent === profile?.fullName).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      
      {/* Ivory Coast Vertical Flag Header Margin */}
      <div className="h-1 flex shrink-0">
        <div className="w-1/3 bg-orange-500" />
        <div className="w-1/3 bg-white" />
        <div className="w-1/3 bg-emerald-500" />
      </div>

      {/* Agent Corporate Header */}
      <header className="bg-slate-900 border-b border-slate-800 p-4 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {getADMLogo("w-12 h-12")}
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-emerald-600 text-white text-[9px] uppercase font-black tracking-widest px-2 py-0.5 rounded">
                  PORTAIL RECONSEUR
                </span>
                <span className="text-[10px] font-mono text-slate-500">TERRAIN v1.8</span>
              </div>
              <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-1.5">
                Console d'Enrôlement Biométrique
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end md:self-auto">
            {/* Connectivity Badge Toggle */}
            <button
              onClick={() => {
                const nextOnline = !isOnline;
                setIsOnline(nextOnline);
                addSyncLog('Réseau', `État de la connexion changé en ${nextOnline ? 'En ligne' : 'Hors-ligne'}`, 'Succès');
              }}
              className={`p-2.5 rounded-xl border text-xs flex items-center gap-1.5 font-bold cursor-pointer transition-colors ${
                isOnline 
                  ? 'bg-emerald-950/40 border-emerald-900/60 text-emerald-400' 
                  : 'bg-rose-950/40 border-rose-900/60 text-rose-400'
              }`}
            >
              {isOnline ? <Wifi size={14} className="animate-pulse" /> : <WifiOff size={14} />}
              <span>{isOnline ? 'En Ligne' : 'Mode Hors-Ligne'}</span>
            </button>

            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-slate-300">{profile?.fullName}</p>
              <p className="text-[10px] text-emerald-400 font-mono">{profile?.email || 'agent@modeste.ci'}</p>
            </div>
            
            <button 
              onClick={() => setIsChangePassOpen(true)}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 text-xs flex items-center gap-1.5 font-bold cursor-pointer"
            >
              <Lock size={14} />
              <span>Sécurité</span>
            </button>

            <button 
              onClick={onLogout}
              className="p-2.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 hover:text-rose-300 rounded-xl border border-rose-900/40 text-xs flex items-center gap-1.5 font-bold cursor-pointer transition-colors"
            >
              <LogOut size={14} />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        
        {/* Statistics & Connection Alert */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-950 text-emerald-400 rounded-xl border border-emerald-900 font-mono text-center">
              <span className="block text-[9px] uppercase tracking-wider text-slate-400 leading-none mb-1">VOTRE ZONE</span>
              <span className="font-extrabold text-sm">{DEFAULT_CITY}</span>
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">Rapport d'activité personnel</h3>
              <p className="text-xs text-slate-400">Vous avez enregistré <strong className="text-slate-200">{personalEnrolledCount} citoyens</strong> dans votre session d'enrôlement.</p>
            </div>
          </div>

          <div className="flex gap-2">
            {citizens.some(c => c.syncStatus === 'pending') && (
              <button
                onClick={handleSyncOfflineQueue}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-lg shadow-indigo-600/10"
              >
                <RefreshCw size={13} className="animate-spin" />
                Synchroniser les dossiers ({citizens.filter(c => c.syncStatus === 'pending').length})
              </button>
            )}
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-slate-800 bg-slate-900/60 p-1 rounded-xl">
          <button 
            onClick={() => {
              setActiveTab('form');
              setRegisteredSuccessRecord(null);
            }}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'form' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/10' : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Plus size={15} />
            Recensement des habitants
          </button>
          
          <button 
            onClick={() => setActiveTab('list')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'list' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/10' : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <CheckCircle2 size={15} />
            Dossiers Enregistrés ({personalEnrolledCount})
          </button>
        </div>

        {/* Dynamic Panel */}
        <div>
          {/* TAB 1: ENROLLMENT FORM */}
          {activeTab === 'form' && (
            <CensusForm
              citizens={citizens}
              onSave={(newRecord) => {
                handleCensusSave(newRecord);
                setRegisteredSuccessRecord(newRecord);
              }}
              isOnline={isOnline}
              addSyncLog={addSyncLog}
              onCancel={() => {
                setActiveTab('list');
              }}
              loggedInAgentName={profile?.fullName || 'Agent de Zone'}
            />
          )}

          {/* TAB 2: REGISTERED LIST */}
          {activeTab === 'list' && (
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Dossiers d'Enregistrement de votre session</h3>
                <p className="text-xs text-slate-400 mt-1">Consultez la liste des dossiers que vous avez personnellement créés.</p>
              </div>

              {citizens.filter(c => c.registrarAgent === profile?.fullName).length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-800 rounded-xl space-y-2">
                  <Plus size={32} className="text-slate-700 mx-auto" />
                  <p className="text-slate-500 text-xs">Aucun dossier enregistré par vous dans cette session.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono text-[10px] uppercase">
                        <th className="p-3">Citoyen</th>
                        <th className="p-3">Numéro d'ID ADM</th>
                        <th className="p-3">Ville / Lieu</th>
                        <th className="p-3">Date d'Enregistrement</th>
                        <th className="p-3">Statut de validation</th>
                        <th className="p-3 text-right">État de synchro</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {citizens
                        .filter(c => c.registrarAgent === profile?.fullName)
                        .map(c => (
                          <tr key={c.id} className="hover:bg-slate-900/60 transition-colors">
                            <td className="p-3">
                              <div className="flex items-center gap-3">
                                <img src={c.photoUrl} alt="" className="w-9 h-9 rounded-full object-cover border border-slate-850" />
                                <div>
                                  <p className="font-bold text-slate-200 uppercase">{c.lastName} <span className="capitalize text-slate-300 font-medium">{c.firstNames}</span></p>
                                  <p className="text-[10px] text-slate-500 font-mono">{c.phone}</p>
                                </div>
                              </div>
                            </td>
                            <td className="p-3">
                              <span className="font-mono bg-slate-950/60 px-2 py-1 rounded text-[11px] text-slate-300 border border-slate-850 font-bold">
                                {c.idNumber}
                              </span>
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-1 text-slate-300">
                                <MapPin size={12} className="text-emerald-400 shrink-0" />
                                <span>{c.city}</span>
                                <span className="text-[10px] text-slate-500">({c.neighborhood})</span>
                              </div>
                            </td>
                            <td className="p-3 font-mono text-slate-500">
                              {new Date(c.registrationDate || c.createdAt).toLocaleDateString('fr-FR')}
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                                c.status === 'Validé' 
                                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-900/40' 
                                  : c.status === 'Rejeté' 
                                  ? 'bg-rose-950 text-rose-400 border border-rose-900/40' 
                                  : 'bg-amber-950 text-amber-400 border border-amber-900/40'
                              }`}>
                                {c.status}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                c.syncStatus === 'synced' ? 'bg-emerald-950 text-emerald-400' : 'bg-rose-950 text-rose-400'
                              }`}>
                                {c.syncStatus === 'synced' ? 'SYNCHRONISÉ' : 'CACHE LOCAL'}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="bg-slate-900 border-t border-slate-800 p-4 text-center text-xs text-slate-500 mt-12 shrink-0">
        © {new Date().getFullYear()} Direction de la Sécurité Nationale • République de Côte d'Ivoire
      </footer>

      <ChangePasswordModal isOpen={isChangePassOpen} onClose={() => setIsChangePassOpen(false)} />
    </div>
  );
};
