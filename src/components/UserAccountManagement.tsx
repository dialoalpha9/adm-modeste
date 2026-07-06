import React, { useState } from 'react';
import { UserPlus, Shield, User, Power, Lock, AlertCircle, Check } from 'lucide-react';

interface UserAccount {
  id: string;
  email: string;
  role: 'Administrateur' | 'Superviseur' | 'Agent';
  isActive: boolean;
}

// Mock data for demonstration - in production, this would be fetched from Firestore
const initialUsers: UserAccount[] = [
  { id: '1', email: 'admin@modeste.ci', role: 'Administrateur', isActive: true },
  { id: '2', email: 'supervisor@modeste.ci', role: 'Superviseur', isActive: true },
];

export const UserAccountManagement: React.FC = () => {
  const [users, setUsers] = useState<UserAccount[]>(initialUsers);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Administrateur' | 'Superviseur' | 'Agent'>('Agent');
  const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    const newUser: UserAccount = {
      id: Math.random().toString(36).substr(2, 9),
      email,
      role,
      isActive: true,
    };
    setUsers([...users, newUser]);
    setEmail('');
    setMessage({ text: 'Compte créé avec succès !', type: 'success' });
    setTimeout(() => setMessage(null), 3000);
  };

  const toggleStatus = (id: string) => {
    setUsers(users.map(u => u.id === id ? { ...u, isActive: !u.isActive } : u));
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
        <h2 className="text-lg font-bold text-white mb-4">Créer un nouvel utilisateur</h2>
        <form onSubmit={handleCreateUser} className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-sm text-white" required />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Rôle</label>
            <select value={role} onChange={e => setRole(e.target.value as any)} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-sm text-white">
              <option value="Agent">Agent recenseur</option>
              <option value="Superviseur">Superviseur</option>
              <option value="Administrateur">Administrateur</option>
            </select>
          </div>
          <button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-4 rounded-lg text-sm flex items-center gap-2">
            <UserPlus size={16} /> Créer
          </button>
        </form>
      </div>

      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
        <h2 className="text-lg font-bold text-white mb-4">Gestion des comptes</h2>
        <div className="space-y-2">
          {users.map(user => (
            <div key={user.id} className="flex items-center justify-between p-3 border border-slate-800 rounded-lg bg-slate-950">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${user.role === 'Administrateur' ? 'bg-rose-900/20 text-rose-400' : 'bg-slate-800 text-slate-400'}`}>
                  <Shield size={16} />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{user.email}</p>
                  <p className="text-xs text-slate-500">{user.role}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleStatus(user.id)} className={`p-2 rounded-lg ${user.isActive ? 'text-emerald-500 hover:bg-emerald-900/20' : 'text-slate-500 hover:bg-slate-800'}`}>
                  <Power size={16} />
                </button>
                <button className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white">
                  <Lock size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      {message && (
        <div className="flex items-center gap-2 p-3 rounded-lg text-sm bg-emerald-900/20 text-emerald-400">
          <Check className="w-4 h-4" /> {message.text}
        </div>
      )}
    </div>
  );
};
