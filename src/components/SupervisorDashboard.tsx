import React from 'react';
import { CitizenRecord } from '../types';
import { CommandCenter } from './CommandCenter';

interface SupervisorDashboardProps {
  citizens: CitizenRecord[];
  setCitizens: React.Dispatch<React.SetStateAction<CitizenRecord[]>>;
  addSyncLog: (action: string, details: string, status: 'Succès' | 'En attente' | 'Erreur') => void;
  onLogout: () => void;
}

export const SupervisorDashboard: React.FC<SupervisorDashboardProps> = ({
  citizens,
  setCitizens,
  addSyncLog,
  onLogout
}) => {
  return (
    <CommandCenter 
      role="supervisor"
      citizens={citizens}
      setCitizens={setCitizens}
      addSyncLog={addSyncLog}
      onLogout={onLogout}
    />
  );
};
