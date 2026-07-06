import React, { useState, useMemo, useEffect } from 'react';
import { Send, Settings, Clock, MessageSquare, Check, Trash2, Smartphone, Search, Filter } from 'lucide-react';
import { CitizenRecord, SmsCampaign, SmsGatewayConfig } from '../types';
import { db } from '../firebase';
import { collection, addDoc, getDocs, onSnapshot, query, orderBy, limit } from 'firebase/firestore';

interface SmsTabProps {
  citizens: CitizenRecord[];
  recordAuditLog: (category: string, details: string) => void;
}

export const SmsTab: React.FC<SmsTabProps> = ({ citizens, recordAuditLog }) => {
  // Campaign form state
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<string>('Informations ADM');
  const [targetType, setTargetType] = useState<'all' | 'individual' | 'neighborhood' | 'gender'>('all');
  const [selectedIndividual, setSelectedIndividual] = useState('');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState('Tous');
  const [selectedGender, setSelectedGender] = useState('Homme');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');

  // Gateway configuration
  const [activeProvider, setActiveProvider] = useState<'orange' | 'mtn' | 'moov' | 'twilio'>('orange');
  const [gatewayStatus, setGatewayStatus] = useState<'Actif' | 'Inactif'>('Actif');
  const [senderId, setSenderId] = useState('ADM-MODESTE');
  const [apiKey, setApiKey] = useState('••••••••••••••••••••••••');
  const [apiEndpoint, setApiEndpoint] = useState('https://api.orange.ci/sms/v1/send');

  // Campaign History
  const [campaigns, setCampaigns] = useState<SmsCampaign[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Character counter helper
  const charCount = message.length;
  const smsCount = Math.ceil(charCount / 160) || 1;

  // Filter citizens who opted-in
  const eligibleCitizens = useMemo(() => {
    return citizens.filter(c => c.smsConsent !== false && !c.isDeleted);
  }, [citizens]);

  // Unique neighborhoods
  const uniqueNeighborhoods = useMemo(() => {
    const set = new Set(eligibleCitizens.map(c => c.neighborhood).filter(Boolean));
    return Array.from(set);
  }, [eligibleCitizens]);

  // Fetch campaigns from Firestore
  useEffect(() => {
    const q = query(collection(db, 'campaigns'), orderBy('sentAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const camps: SmsCampaign[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.channel === 'SMS' || (!data.channel && data.recipients?.[0]?.phone)) {
          camps.push({ id: doc.id, ...data } as SmsCampaign);
        }
      });
      setCampaigns(camps);
    }, (error) => {
      console.error('Error fetching SMS campaigns:', error);
    });
    return () => unsubscribe();
  }, []);

  const handleProviderChange = (prov: 'orange' | 'mtn' | 'moov' | 'twilio') => {
    setActiveProvider(prov);
    if (prov === 'orange') {
      setApiEndpoint('https://api.orange.ci/sms/v1/send');
    } else if (prov === 'mtn') {
      setApiEndpoint('https://api.mtn.ci/sms/api/v2');
    } else if (prov === 'moov') {
      setApiEndpoint('https://api.moov-africa.ci/bulk-sms');
    } else {
      setApiEndpoint('https://api.twilio.com/2010-04-01/Accounts/...');
    }
  };

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      alert('Veuillez remplir le titre et le contenu du message.');
      return;
    }

    // Determine recipients
    let recipientsList = [...eligibleCitizens];
    if (targetType === 'individual') {
      recipientsList = eligibleCitizens.filter(c => c.id === selectedIndividual);
    } else if (targetType === 'neighborhood') {
      recipientsList = eligibleCitizens.filter(c => c.neighborhood === selectedNeighborhood);
    } else if (targetType === 'gender') {
      recipientsList = eligibleCitizens.filter(c => c.gender === selectedGender);
    }

    if (recipientsList.length === 0) {
      alert('Aucun habitant ne correspond à ce filtre ou n\'a activé le consentement SMS.');
      return;
    }

    const isScheduled = scheduledDate && scheduledTime;
    const campaignData = {
      title,
      message,
      type: category,
      channel: 'SMS',
      filterCriteria: {
        neighborhood: targetType === 'neighborhood' ? selectedNeighborhood : undefined,
        gender: targetType === 'gender' ? selectedGender : undefined,
        individual: targetType === 'individual' ? selectedIndividual : undefined,
      },
      scheduledAt: isScheduled ? `${scheduledDate}T${scheduledTime}` : null,
      status: isScheduled ? 'Planifié' : 'Envoyé',
      sentAt: new Date().toISOString(),
      recipientCount: recipientsList.length,
      gatewayProvider: activeProvider,
      senderId,
      recipients: recipientsList.map(c => ({
        citizenId: c.id,
        phone: c.phone,
        fullName: c.fullName,
        status: 'envoyé'
      }))
    };

    try {
      await addDoc(collection(db, 'campaigns'), campaignData);
      recordAuditLog('Campagne SMS', `Lancement de la campagne SMS "${title}" à ${recipientsList.length} habitants via ${activeProvider.toUpperCase()} CI.`);
      alert(isScheduled ? 'Campagne programmée avec succès.' : 'Campagne SMS transmise avec succès !');
      setTitle('');
      setMessage('');
      setScheduledDate('');
      setScheduledTime('');
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la création de la campagne.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Upper Panel: Composer & Live Preview & Provider settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* COMPOSER FORM */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-7 space-y-4">
          <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
            <MessageSquare size={16} className="text-orange-500" />
            Rédiger une Campagne SMS Civique
          </h3>

          <form onSubmit={handleSendCampaign} className="space-y-4 text-xs">
            {/* Title & Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-slate-400 font-bold block">Titre de la campagne</label>
                <input 
                  type="text"
                  placeholder="ex: Recensement Modeste Phase II"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-bold block">Catégorie</label>
                <select 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 outline-none focus:border-orange-500"
                >
                  <option value="Informations ADM">Informations ADM</option>
                  <option value="Alertes importantes">Alertes importantes</option>
                  <option value="Sensibilisation">Sensibilisation</option>
                  <option value="Événements">Événements</option>
                </select>
              </div>
            </div>

            {/* Target Selector */}
            <div className="space-y-3 bg-slate-950/40 p-3.5 border border-slate-800 rounded-xl">
              <div className="space-y-1">
                <label className="text-slate-400 font-bold block">Sélectionner les destinataires</label>
                <select 
                  value={targetType} 
                  onChange={(e) => setTargetType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 outline-none focus:border-orange-500"
                >
                  <option value="all">Tous les habitants ayant consenti (Opt-in SMS) ({eligibleCitizens.length} personnes)</option>
                  <option value="individual">Un habitant individuel</option>
                  <option value="neighborhood">Par quartier / Secteur</option>
                  <option value="gender">Par genre / Sexe</option>
                </select>
              </div>

              {targetType === 'individual' && (
                <div className="space-y-1 animate-fadeIn">
                  <label className="text-slate-500 font-bold block">Sélectionner le citoyen</label>
                  <select 
                    value={selectedIndividual}
                    onChange={(e) => setSelectedIndividual(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 outline-none focus:border-orange-500"
                    required
                  >
                    <option value="">-- Sélectionner un habitant --</option>
                    {eligibleCitizens.map(c => (
                      <option key={c.id} value={c.id}>{c.fullName} ({c.phone})</option>
                    ))}
                  </select>
                </div>
              )}

              {targetType === 'neighborhood' && (
                <div className="space-y-1 animate-fadeIn">
                  <label className="text-slate-500 font-bold block">Choisir le quartier</label>
                  <select 
                    value={selectedNeighborhood}
                    onChange={(e) => setSelectedNeighborhood(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 outline-none focus:border-orange-500"
                  >
                    <option value="Tous">Tous</option>
                    {uniqueNeighborhoods.map(nb => (
                      <option key={nb} value={nb}>{nb}</option>
                    ))}
                  </select>
                </div>
              )}

              {targetType === 'gender' && (
                <div className="space-y-1 animate-fadeIn">
                  <label className="text-slate-500 font-bold block">Sexe ciblé</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-1.5 text-slate-300">
                      <input type="radio" checked={selectedGender === 'Homme'} onChange={() => setSelectedGender('Homme')} name="smsGender" /> Hommes
                    </label>
                    <label className="flex items-center gap-1.5 text-slate-300">
                      <input type="radio" checked={selectedGender === 'Femme'} onChange={() => setSelectedGender('Femme')} name="smsGender" /> Femmes
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Message Body */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-slate-400 font-bold block">Contenu du message (Texte brut)</label>
                <span className="text-[10px] font-mono text-slate-500">
                  {charCount} caractères • <strong>{smsCount}</strong> partie(s) SMS
                </span>
              </div>
              <textarea 
                rows={5}
                placeholder="Rédigez l'annonce à diffuser par SMS..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-xs outline-none focus:border-orange-500 placeholder:text-slate-700 resize-none"
                maxLength={480}
                required
              />
            </div>

            {/* Scheduling & Submit */}
            <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-1.5 bg-slate-950/20 p-2.5 border border-slate-800 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider"><Clock size={12} className="inline mr-1" /> Programmer l'envoi (Optionnel)</span>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-1.5 text-[11px] text-white outline-none" />
                  <input type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-1.5 text-[11px] text-white outline-none" />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-orange-500 hover:bg-orange-600 text-slate-950 font-extrabold text-xs py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <Send size={14} /> {scheduledDate ? 'Planifier la Campagne' : 'Diffuser le SMS Maintenant'}
              </button>
            </div>
          </form>
        </div>

        {/* MOBILE REAL-TIME PREVIEW */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          
          {/* PHONE MOCKUP */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col items-center">
            <h4 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1">
              <Smartphone size={12} /> Aperçu interactif Smartphone
            </h4>

            {/* Smart Phone Case */}
            <div className="w-64 h-[28rem] rounded-[2.5rem] bg-slate-950 border-[6px] border-slate-800 shadow-2xl relative flex flex-col overflow-hidden">
              {/* Speaker & camera notch */}
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 h-5 w-24 bg-slate-800 rounded-b-xl z-20 flex items-center justify-center">
                <div className="w-8 h-1 bg-slate-950 rounded-full"></div>
              </div>

              {/* Status bar */}
              <div className="h-6 bg-slate-950 flex justify-between px-6 items-end text-[9px] text-slate-400 font-sans z-10 pt-1">
                <span>09:41</span>
                <span className="flex items-center gap-1">4G • 🔋 100%</span>
              </div>

              {/* Message Header */}
              <div className="bg-slate-900/90 border-b border-slate-850 p-3 text-center text-xs font-bold text-slate-200 z-10 flex flex-col items-center">
                <span className="text-[10px] font-mono text-orange-400">{senderId || 'ADM-CIVIQUE'}</span>
                <span className="text-[9px] text-slate-500 font-normal">SMS Officiel d'enrôlement</span>
              </div>

              {/* Chat Body */}
              <div className="flex-1 bg-slate-950 p-3 space-y-3 overflow-y-auto flex flex-col justify-end">
                <div className="bg-slate-900 text-xs rounded-xl p-3 max-w-[85%] relative self-start ml-2 text-slate-300 border border-slate-850">
                  {/* Speech bubble arrow */}
                  <div className="absolute left-[-6px] top-3.5 w-3 h-3 bg-slate-900 border-l border-b border-slate-850 transform rotate-45"></div>
                  <p className="font-extrabold text-[9px] text-orange-400 mb-1">{senderId}</p>
                  <p className="break-words font-sans text-[11px] leading-relaxed">
                    {message || 'Saisissez votre message dans l\'éditeur à gauche pour afficher l\'aperçu officiel...'}
                  </p>
                  <span className="text-[8px] text-slate-500 block text-right mt-1.5 font-mono">09:41 • Reçu</span>
                </div>
              </div>
            </div>
          </div>

          {/* GATEWAY CONNECTOR PANEL */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
            <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2.5">
              <Settings size={14} className="text-orange-500 animate-spin" />
              Connecteur CI (Orange, MTN, Moov)
            </h3>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-slate-500 font-bold block">Opérateur Réseau National</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['orange', 'mtn', 'moov', 'twilio'] as const).map(op => (
                    <button 
                      key={op}
                      type="button"
                      onClick={() => handleProviderChange(op)}
                      className={`py-2 text-[10px] rounded-lg font-extrabold uppercase transition-colors border ${
                        activeProvider === op 
                          ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' 
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 bg-slate-950 p-3 rounded-xl border border-slate-850 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 text-[11px] font-bold">Passerelle :</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${gatewayStatus === 'Actif' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>{gatewayStatus}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500">Sender ID :</span>
                    <input type="text" value={senderId} onChange={(e) => setSenderId(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-white outline-none" />
                  </div>
                  <div>
                    <span className="text-slate-500">API Key CI :</span>
                    <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-white outline-none" />
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 text-[10px]">Endpoint de routage :</span>
                  <input type="text" value={apiEndpoint} onChange={(e) => setApiEndpoint(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-slate-400 text-[10px] outline-none" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
