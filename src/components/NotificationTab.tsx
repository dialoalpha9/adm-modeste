import React, { useState, useMemo, useEffect } from 'react';
import { Bell, Send, Clock, ShieldAlert, CheckCircle, Database, Calendar, Trash2, X } from 'lucide-react';
import { CitizenRecord } from '../types';
import { db } from '../firebase';
import { collection, addDoc, getDocs, onSnapshot, query, orderBy, limit, doc, deleteDoc } from 'firebase/firestore';

interface NotificationTabProps {
  recordAuditLog: (category: string, details: string) => void;
}

export const NotificationTab: React.FC<NotificationTabProps> = ({ recordAuditLog }) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'info' | 'critical' | 'validation' | 'sync_fail'>('info');
  const [targetRole, setTargetRole] = useState<'all' | 'Administrateur' | 'Superviseur' | 'Agent'>('all');
  const [publishDate, setPublishDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const [activeNotifications, setActiveNotifications] = useState<any[]>([]);

  // Fetch from Firestore
  useEffect(() => {
    const q = query(collection(db, 'notifications'), orderBy('timestamp', 'desc'), limit(30));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: any[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setActiveNotifications(list);
    }, (error) => {
      console.error('Error fetching notifications:', error);
    });
    return () => unsubscribe();
  }, []);

  const handleCreateNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      alert('Veuillez remplir le titre et le contenu du message.');
      return;
    }

    const newNotification = {
      title,
      message,
      type,
      targetRole,
      publishDate: publishDate || new Date().toISOString().split('T')[0],
      expiryDate: expiryDate || null,
      timestamp: new Date().toISOString(),
      active: true,
      author: 'Centre de Commandement ADM'
    };

    try {
      await addDoc(collection(db, 'notifications'), newNotification);
      recordAuditLog('Modification', `Création d'une notification in-app : "${title}" ciblée pour [${targetRole}].`);
      alert('Notification publiée avec succès dans le flux !');
      setTitle('');
      setMessage('');
      setPublishDate('');
      setExpiryDate('');
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la publication de la notification.');
    }
  };

  const handleDeleteNotification = async (id: string, titleStr: string) => {
    if (!confirm(`Supprimer définitivement l'alerte "${titleStr}" ?`)) return;
    try {
      await deleteDoc(doc(db, 'notifications', id));
      recordAuditLog('Modification', `Retrait de la notification in-app : "${titleStr}".`);
      alert('Notification supprimée.');
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la suppression.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* PUBLISHER FORM */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-6 space-y-4">
          <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
            <Bell size={16} className="text-orange-500 animate-pulse" />
            Créer et Cibler une Alerte / Annonce In-App
          </h3>

          <form onSubmit={handleCreateNotification} className="space-y-3.5 text-xs">
            {/* Title */}
            <div className="space-y-1">
              <label className="text-slate-400 font-bold block">Titre de l'annonce</label>
              <input 
                type="text"
                placeholder="ex: Maintenance planifiée du portail ADM"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-orange-500"
                required
              />
            </div>

            {/* Type & Target */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-slate-400 font-bold block">Type d'affichage</label>
                <select 
                  value={type} 
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 outline-none focus:border-orange-500"
                >
                  <option value="info">💡 Information générale</option>
                  <option value="critical">🚨 Alerte critique (Rouge)</option>
                  <option value="validation">✅ Notification de validation (Vert)</option>
                  <option value="sync_fail">⚠️ Échec ou Avertissement (Orange)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-bold block">Audience ciblée</label>
                <select 
                  value={targetRole} 
                  onChange={(e) => setTargetRole(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 outline-none focus:border-orange-500"
                >
                  <option value="all">Tout le personnel (Admins, Superviseurs, Agents)</option>
                  <option value="Administrateur">Administrateurs uniquement</option>
                  <option value="Superviseur">Superviseurs uniquement</option>
                  <option value="Agent">Agents recenseurs uniquement</option>
                </select>
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/40 p-3 border border-slate-800 rounded-xl">
              <div className="space-y-1">
                <label className="text-slate-500 font-bold block">Date de publication</label>
                <input 
                  type="date"
                  value={publishDate}
                  onChange={(e) => setPublishDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white outline-none focus:border-orange-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-500 font-bold block">Date d'expiration</label>
                <input 
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* Message */}
            <div className="space-y-1">
              <label className="text-slate-400 font-bold block">Texte de l'alerte</label>
              <textarea 
                rows={4}
                placeholder="Décrivez précisément l'annonce qui s'affichera à l'écran des utilisateurs à la connexion..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-xs outline-none focus:border-orange-500 placeholder:text-slate-700 resize-none"
                required
              />
            </div>

            <button 
              type="submit"
              className="w-full bg-orange-500 hover:bg-orange-600 text-slate-950 font-extrabold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <Send size={14} /> Publier la Notification Officielle
            </button>
          </form>
        </div>

        {/* FEED STREAM PREVIEW & LIST */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <Calendar size={13} /> Flux des Notifications Actives ({activeNotifications.length})
            </h3>

            <div className="space-y-3 overflow-y-auto max-h-[420px] pr-1">
              {activeNotifications.map(notif => (
                <div 
                  key={notif.id}
                  className={`p-4 rounded-xl border flex items-start gap-3 transition-all text-xs relative group ${
                    notif.type === 'critical' ? 'bg-rose-950/20 border-rose-900/40 text-rose-300' :
                    notif.type === 'validation' ? 'bg-emerald-950/20 border-emerald-900/40 text-emerald-300' :
                    notif.type === 'sync_fail' ? 'bg-amber-950/20 border-amber-900/40 text-amber-300' :
                    'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  {/* Delete button (hover only) */}
                  <button 
                    onClick={() => handleDeleteNotification(notif.id, notif.title)}
                    className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 p-1 bg-slate-900 hover:bg-slate-800 text-rose-400 rounded transition-all cursor-pointer"
                    title="Retirer cette notification"
                  >
                    <Trash2 size={12} />
                  </button>

                  <div className="mt-0.5">
                    {notif.type === 'critical' ? <ShieldAlert size={14} className="text-rose-500" /> :
                     notif.type === 'validation' ? <CheckCircle size={14} className="text-emerald-400" /> :
                     notif.type === 'sync_fail' ? <Database size={14} className="text-amber-400 animate-spin" /> :
                     <Bell size={14} className="text-sky-400" />}
                  </div>

                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between items-center pr-6">
                      <strong className="text-white text-[13px]">{notif.title}</strong>
                      <span className="text-[9px] text-slate-500 font-mono">{notif.publishDate}</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed break-words">{notif.message}</p>
                    <div className="flex gap-2 text-[9px] pt-1 text-slate-500 font-mono">
                      <span>Cible : <strong className="text-orange-400">{notif.targetRole === 'all' ? 'Tous' : notif.targetRole}</strong></span>
                      {notif.expiryDate && <span>• Expire : {notif.expiryDate}</span>}
                    </div>
                  </div>
                </div>
              ))}

              {activeNotifications.length === 0 && (
                <div className="text-center py-12 text-slate-600">Aucune notification active ou programmée dans la base de données.</div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
