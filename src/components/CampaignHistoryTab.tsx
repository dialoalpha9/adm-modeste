import React, { useState, useEffect, useMemo } from 'react';
import { Database, Search, Filter, MessageSquare, Mail, Bell, Calendar, Trash2, CheckCircle2, AlertTriangle, Play } from 'lucide-react';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy, limit, doc, deleteDoc } from 'firebase/firestore';

export const CampaignHistoryTab: React.FC = () => {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterChannel, setFilterChannel] = useState<'all' | 'SMS' | 'Email' | 'Notification'>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Load both campaigns & notifications to show a fully unified stream
  useEffect(() => {
    const q = query(collection(db, 'campaigns'), orderBy('sentAt', 'desc'), limit(100));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: any[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setCampaigns(list);
    }, (error) => {
      console.error('Error fetching campaigns history:', error);
    });
    return () => unsubscribe();
  }, []);

  // Filter campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(c => {
      const q = searchTerm.toLowerCase();
      const matchesSearch = 
        (c.title || '').toLowerCase().includes(q) || 
        (c.message || '').toLowerCase().includes(q);
      
      const channel = c.channel || 'SMS';
      const matchesChannel = filterChannel === 'all' || channel === filterChannel;
      const matchesStatus = filterStatus === 'all' || c.status === filterStatus;

      return matchesSearch && matchesChannel && matchesStatus;
    });
  }, [campaigns, searchTerm, filterChannel, filterStatus]);

  // Compute stats counters
  const stats = useMemo(() => {
    let totalSms = 0;
    let totalEmail = 0;
    
    campaigns.forEach(c => {
      if (c.channel === 'SMS') {
        totalSms += c.recipientCount || 0;
      } else if (c.channel === 'Email') {
        totalEmail += c.recipientCount || 0;
      }
    });

    return {
      totalSms,
      totalEmail,
      totalCampaigns: campaigns.length,
    };
  }, [campaigns]);

  const handleDeleteCampaign = async (id: string) => {
    if (!confirm('Voulez-vous supprimer définitivement cet enregistrement de campagne ?')) return;
    try {
      await deleteDoc(doc(db, 'campaigns', id));
      alert('Campagne supprimée de l\'historique.');
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la suppression.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Visual Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Campaigns */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">Campagnes Diffusées</span>
            <strong className="text-2xl font-black text-white mt-1 block">{stats.totalCampaigns}</strong>
          </div>
          <div className="h-10 w-10 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-400 border border-orange-500/20">
            <Calendar size={18} />
          </div>
        </div>

        {/* Total SMS */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">SMS Individuels Reçus</span>
            <strong className="text-2xl font-black text-teal-400 mt-1 block">{stats.totalSms}</strong>
          </div>
          <div className="h-10 w-10 rounded-full bg-teal-500/10 flex items-center justify-center text-teal-400 border border-teal-500/20">
            <MessageSquare size={18} />
          </div>
        </div>

        {/* Total Emails */}
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">E-mails Transmis</span>
            <strong className="text-2xl font-black text-sky-400 mt-1 block">{stats.totalEmail}</strong>
          </div>
          <div className="h-10 w-10 rounded-full bg-sky-500/10 flex items-center justify-center text-sky-400 border border-sky-500/20">
            <Mail size={18} />
          </div>
        </div>
      </div>

      {/* Table filters */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3">
        <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">Filtres de l'Historique</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Search bar */}
          <div className="bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl flex items-center gap-2">
            <Search size={15} className="text-slate-500" />
            <input 
              type="text"
              placeholder="Rechercher par titre ou contenu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent text-xs text-white w-full outline-none placeholder:text-slate-600"
            />
          </div>

          {/* Channel Filter */}
          <select 
            value={filterChannel} 
            onChange={(e) => setFilterChannel(e.target.value as any)} 
            className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl p-2.5 outline-none focus:border-orange-500"
          >
            <option value="all">Tous les canaux (SMS & E-mails)</option>
            <option value="SMS">SMS uniquement</option>
            <option value="Email">Email uniquement</option>
          </select>

          {/* Status Filter */}
          <select 
            value={filterStatus} 
            onChange={(e) => setFilterStatus(e.target.value)} 
            className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl p-2.5 outline-none focus:border-orange-500"
          >
            <option value="all">Tous les statuts</option>
            <option value="Envoyé">Envoyé</option>
            <option value="Planifié">Planifié</option>
            <option value="Échec">Échec</option>
          </select>
        </div>
      </div>

      {/* Main campaigns logs list */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800">
              <tr>
                <th className="px-5 py-4">Date de création</th>
                <th className="px-5 py-4">Titre / Objet</th>
                <th className="px-5 py-4">Canal</th>
                <th className="px-5 py-4">Audience</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850">
              {filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500 font-mono">
                    <Database size={20} className="mx-auto mb-2 text-slate-600" />
                    Aucun historique de campagne trouvé.
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map(c => {
                  const chan = c.channel || 'SMS';
                  return (
                    <tr key={c.id} className="hover:bg-slate-800/20 transition-all">
                      <td className="px-5 py-4 font-mono text-slate-400">
                        {c.sentAt ? new Date(c.sentAt).toLocaleString('fr-FR') : 'Date inconnue'}
                      </td>
                      <td className="px-5 py-4">
                        <div>
                          <strong className="text-white text-xs">{c.title}</strong>
                          <p className="text-slate-400 truncate max-w-sm mt-0.5">{c.message}</p>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                          chan === 'SMS' ? 'bg-teal-500/10 text-teal-400' : 'bg-sky-500/10 text-sky-400'
                        }`}>
                          {chan === 'SMS' ? <MessageSquare size={10} /> : <Mail size={10} />}
                          {chan}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <strong className="text-white font-mono">{c.recipientCount || 0}</strong> destinataire(s)
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          c.status === 'Envoyé' ? 'bg-emerald-500/10 text-emerald-400' :
                          c.status === 'Planifié' ? 'bg-amber-500/10 text-amber-400' :
                          'bg-rose-500/10 text-rose-400'
                        }`}>
                          {c.status === 'Envoyé' ? <CheckCircle2 size={10} /> :
                           c.status === 'Planifié' ? <Play size={10} /> :
                           <AlertTriangle size={10} />}
                          {c.status || 'Envoyé'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <button 
                          onClick={() => handleDeleteCampaign(c.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
                          title="Supprimer la campagne"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
