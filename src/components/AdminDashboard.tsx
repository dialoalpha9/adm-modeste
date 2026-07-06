import React, { useState } from 'react';
import { CitizenRecord, SyncLog } from '../types';
import { CommandCenter } from './CommandCenter';
import { IdentitySettings } from './IdentitySettings';
import { UserAccountManagement } from './UserAccountManagement';
import { AuditLogView } from './AuditLogView';

interface AdminDashboardProps {
  citizens: CitizenRecord[];
  setCitizens: React.Dispatch<React.SetStateAction<CitizenRecord[]>>;
  syncLogs: SyncLog[];
  clearLogs: () => void;
  addSyncLog: (action: string, details: string, status: 'Succès' | 'En attente' | 'Erreur') => void;
  onLogout: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  citizens,
  setCitizens,
  syncLogs,
  clearLogs,
  addSyncLog,
  onLogout
}) => {
  const [activeView, setActiveView] = useState<'dashboard' | 'identity' | 'accounts' | 'logs'>('dashboard');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Tableau de bord Administrateur</h1>
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveView('dashboard')}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg ${activeView === 'dashboard' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Commandes
          </button>
          <button 
            onClick={() => setActiveView('identity')}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg ${activeView === 'identity' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Identité
          </button>
          <button 
            onClick={() => setActiveView('accounts')}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg ${activeView === 'accounts' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Comptes
          </button>
          <button 
            onClick={() => setActiveView('logs')}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg ${activeView === 'logs' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            Logs
          </button>
        </div>
      </div>

      {activeView === 'identity' ? (
        <IdentitySettings />
      ) : activeView === 'accounts' ? (
        <UserAccountManagement />
      ) : activeView === 'logs' ? (
        <AuditLogView />
      ) : (
        <CommandCenter 
          role="administrator"
          citizens={citizens}
          setCitizens={setCitizens}
          addSyncLog={addSyncLog}
          onLogout={onLogout}
        />
      )}
    </div>
  );
};
