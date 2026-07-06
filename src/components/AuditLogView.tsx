import React, { useState, useEffect } from 'react';
import { ShieldAlert, Search } from 'lucide-react';

interface AuditLogEntry {
  id: string;
  timestamp: string;
  operator: string;
  operatorEmail: string;
  actionCategory: 'Connexion' | 'Modification' | 'Suppression' | 'Validation' | 'Campagne SMS' | 'Export';
  details: string;
  status: 'Succès' | 'Alerte' | 'Échec';
  ipAddress: string;
}

export const AuditLogView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('adm_security_audit_logs');
    if (saved) {
      setLogs(JSON.parse(saved));
    }
  }, []);

  const filteredLogs = logs.filter(log => 
    log.actionCategory.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.operator.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
      <h2 className="text-lg font-bold text-white mb-4">Journal d'Audit Système</h2>
      
      <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg flex items-center gap-2">
        <Search size={16} className="text-slate-500" />
        <input 
          type="text"
          placeholder="Rechercher une action ou un utilisateur..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="bg-transparent text-sm text-white w-full outline-none"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-400 uppercase bg-slate-950">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Opérateur</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Détails</th>
              <th className="px-4 py-3">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredLogs.map(log => (
              <tr key={log.id} className="text-slate-300">
                <td className="px-4 py-3 text-xs text-slate-500">{new Date(log.timestamp).toLocaleString()}</td>
                <td className="px-4 py-3 font-medium">{log.operator}</td>
                <td className="px-4 py-3 text-orange-400">{log.actionCategory}</td>
                <td className="px-4 py-3 max-w-xs truncate">{log.details}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${log.status === 'Succès' ? 'bg-emerald-900/20 text-emerald-400' : 'bg-rose-900/20 text-rose-400'}`}>
                    {log.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
