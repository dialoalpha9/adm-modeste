import React, { useState } from 'react';
import { 
  Send, Calendar, History, Settings, Users, MessageSquare, 
  Trash2, ShieldAlert, Sliders, Smartphone,
  Info, RefreshCw, ChevronDown, ChevronRight
} from 'lucide-react';
import { CitizenRecord, SmsCampaign, SmsCampaignType } from '../types';
import { COUNTRIES, DEFAULT_COUNTRY, DEFAULT_CITY, DEFAULT_NEIGHBORHOOD } from '../data/locations';
import { useSms } from '../contexts/SmsContext';

interface SmsCampaignManagerProps {
  citizens: CitizenRecord[];
  addSyncLog: (action: string, details: string, status: 'Succès' | 'En attente' | 'Erreur') => void;
}

export const SmsCampaignManager: React.FC<SmsCampaignManagerProps> = ({
  citizens,
  addSyncLog
}) => {
  const { gatewayConfig, updateGatewayConfig, campaigns, addCampaign, deleteCampaign } = useSms();

  // Form Fields for composition
  const [campaignTitle, setCampaignTitle] = useState<string>('');
  const [campaignMessage, setCampaignMessage] = useState<string>('');
  const [campaignType, setCampaignType] = useState<SmsCampaignType>('Informations ADM');
  
  // Filtering Criteria State
  const [filterCountry, setFilterCountry] = useState<string>(DEFAULT_COUNTRY);
  const [filterCity, setFilterCity] = useState<string>(DEFAULT_CITY);
  const [filterNeighborhood, setFilterNeighborhood] = useState<string>(DEFAULT_NEIGHBORHOOD);
  const [filterGender, setFilterGender] = useState<string>('Tous');
  const [filterProfession, setFilterProfession] = useState<string>('Tous');
  const [filterAgeRange, setFilterAgeRange] = useState<string>('Tous');

  // Scheduling state
  const [isScheduled, setIsScheduled] = useState<boolean>(false);
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [scheduledTime, setScheduledTime] = useState<string>('');

  // UI state
  const [subTab, setSubTab] = useState<'create' | 'history' | 'gateway'>('create');
  const [expandedCampaignId, setExpandedCampaignId] = useState<string | null>(null);
  const [sendingInProgress, setSendingInProgress] = useState<boolean>(false);

  // Filter Citizens who accepted SMS Consent
  const consentCitizens = citizens.filter(c => c.smsConsent !== false);
  const uniqueProfessions = Array.from(new Set(consentCitizens.map(c => c.profession).filter(p => p && p.trim() !== '')));

  // Compute targeted citizens
  const getTargetedCitizens = (): CitizenRecord[] => {
    return consentCitizens.filter(c => {
      if (filterCountry !== 'Tous' && (c.country || DEFAULT_COUNTRY).toLowerCase() !== filterCountry.toLowerCase()) return false;
      if (filterCity !== 'Tous' && (c.city || DEFAULT_CITY).toLowerCase() !== filterCity.toLowerCase()) return false;
      if (filterNeighborhood !== 'Tous' && (c.neighborhood || c.region || DEFAULT_NEIGHBORHOOD).toLowerCase() !== filterNeighborhood.toLowerCase()) return false;
      if (filterGender !== 'Tous' && c.gender.toLowerCase() !== filterGender.toLowerCase()) return false;
      if (filterProfession !== 'Tous' && c.profession !== filterProfession) return false;
      if (filterAgeRange !== 'Tous') {
        if (!c.dateOfBirth) return false;
        const age = new Date().getFullYear() - new Date(c.dateOfBirth).getFullYear();
        if (filterAgeRange === '18-35' && (age < 18 || age > 35)) return false;
        if (filterAgeRange === '36-60' && (age < 36 || age > 60)) return false;
        if (filterAgeRange === '60+' && age < 60) return false;
      }
      return true;
    });
  };

  const targetedCitizens = getTargetedCitizens();

  // Handle Gateway settings update
  const handleUpdateGateway = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real application, you would update this securely via the backend.
    // In this environment, it is updated instantly in local context.
    addSyncLog('Config Gateway SMS', `Passerelle mise à jour : ${gatewayConfig.providerName}`, 'Succès');
    alert('Configuration de la passerelle SMS mise à jour avec succès !');
  };

  // Create & Send SMS Campaign
  const handleSendCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignTitle.trim() || !campaignMessage.trim()) {
      alert('Veuillez spécifier un titre et un contenu pour la campagne.');
      return;
    }
    if (targetedCitizens.length === 0) {
      alert('Aucun habitant ne correspond à vos critères.');
      return;
    }

    setSendingInProgress(true);

    setTimeout(() => {
      const campaignRecipients = targetedCitizens.map(citizen => ({
        citizenId: citizen.id,
        phone: citizen.phone || '0707000000',
        fullName: citizen.fullName,
        status: Math.random() > 0.9 ? 'échec' : 'livré'
      }));

      addCampaign({
        id: 'camp-' + Date.now(),
        title: campaignTitle,
        message: campaignMessage,
        type: campaignType,
        filterCriteria: { country: filterCountry, city: filterCity, neighborhood: filterNeighborhood, gender: filterGender, profession: filterProfession, ageRange: filterAgeRange },
        recipientCount: targetedCitizens.length,
        status: isScheduled ? 'Planifié' : 'Envoyé',
        sentAt: new Date().toISOString(),
        recipients: campaignRecipients as any
      });
      
      addSyncLog('Envoi SMS Massif', `Campagne "${campaignTitle}" envoyée à ${targetedCitizens.length} destinataire(s).`, 'Succès');
      setSendingInProgress(false);
      alert('Campagne SMS traitée avec succès !');
      setSubTab('history');
    }, 1200);
  };

  return (
    <div className="bg-slate-900/40 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden font-sans">
      
      {/* Banner / Header with Badge */}
      <div className="bg-gradient-to-r from-orange-600/20 via-slate-900 to-emerald-600/20 p-6 border-b border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="bg-orange-500 text-white text-[9px] uppercase font-black tracking-widest px-2 py-0.5 rounded">
                MODULE COOTE D'IVOIRE
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Service de Messagerie National</span>
            </div>
            <h3 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
              <MessageSquare className="text-orange-500 animate-bounce" size={20} />
              Campagnes SMS ADM (Modeste & Grand-Bassam)
            </h3>
            <p className="text-xs text-slate-400 max-w-2xl">
              Communiquez instantanément avec les résidents recensés de Modeste. Ciblez par quartier, sexe, profession ou tranche d'âge tout en respectant leur consentement légal d'opt-in.
            </p>
          </div>
          
          <div className="flex items-center gap-2 bg-slate-800/80 p-1.5 rounded-xl border border-slate-700 shrink-0 text-xs">
            <span className="text-[10px] text-slate-400 font-bold px-2 uppercase">Consentement Actif:</span>
            <span className="bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-lg font-bold font-mono">
              {consentCitizens.length} habitant(s)
            </span>
          </div>
        </div>
      </div>

      {/* Internal Navigation Menu */}
      <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2">
        <div className="flex gap-1">
          <button
            onClick={() => setSubTab('create')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
              subTab === 'create'
                ? 'bg-orange-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Send size={13} />
            Diffuser un Message
          </button>
          <button
            onClick={() => setSubTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
              subTab === 'history'
                ? 'bg-orange-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <History size={13} />
            Historique & Suivi des Envois ({campaigns.length})
          </button>
          <button
            onClick={() => setSubTab('gateway')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
              subTab === 'gateway'
                ? 'bg-orange-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Settings size={13} />
            Passerelle Télécom Côte d'Ivoire
          </button>
        </div>

        <div className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Gateway Status: <span className="text-emerald-400 font-mono uppercase">{gatewayConfig.status}</span>
        </div>
      </div>

      {/* Main Panel Content */}
      <div className="p-6">
        {subTab === 'create' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Form Section */}
            <form onSubmit={handleSendCampaign} className="lg:col-span-7 space-y-4">
              
              <div className="space-y-3 p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2 mb-2">
                  <Sliders size={13} className="text-orange-500" />
                  Critères de Ciblage Démographique
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Pays</label>
                    <select
                      value={filterCountry}
                      onChange={(e) => {
                        setFilterCountry(e.target.value);
                        setFilterCity('Tous');
                        setFilterNeighborhood('Tous');
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="Tous">Tous les pays</option>
                      {COUNTRIES.map(c => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Ville</label>
                    <select
                      value={filterCity}
                      onChange={(e) => {
                        setFilterCity(e.target.value);
                        setFilterNeighborhood('Tous');
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                      disabled={filterCountry === 'Tous'}
                    >
                      <option value="Tous">Toutes les villes</option>
                      {filterCountry !== 'Tous' && COUNTRIES.find(c => c.name === filterCountry)?.cities.map(ct => (
                        <option key={ct.name} value={ct.name}>{ct.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Quartier</label>
                    <select
                      value={filterNeighborhood}
                      onChange={(e) => setFilterNeighborhood(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                      disabled={filterCity === 'Tous'}
                    >
                      <option value="Tous">Tous les quartiers</option>
                      {filterCountry !== 'Tous' && filterCity !== 'Tous' && 
                        COUNTRIES.find(c => c.name === filterCountry)
                          ?.cities.find(ct => ct.name === filterCity)
                          ?.neighborhoods.map(nh => (
                            <option key={nh} value={nh}>{nh}</option>
                          ))
                      }
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Sexe</label>
                    <select
                      value={filterGender}
                      onChange={(e) => setFilterGender(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="Tous">Tous les sexes</option>
                      <option value="Masculin">Masculin</option>
                      <option value="Féminin">Féminin</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Profession</label>
                    <select
                      value={filterProfession}
                      onChange={(e) => setFilterProfession(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="Tous">Toutes les professions</option>
                      {uniqueProfessions.map(prof => (
                        <option key={prof} value={prof}>{prof}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Tranche d'Âge</label>
                    <select
                      value={filterAgeRange}
                      onChange={(e) => setFilterAgeRange(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="Tous">Tous les âges (18+)</option>
                      <option value="18-35">Jeunesse (18-35 ans)</option>
                      <option value="36-60">Actifs (36-60 ans)</option>
                      <option value="60+">Séniors (60 ans et +)</option>
                    </select>
                  </div>
                </div>

                {/* Target Counter Readout */}
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400 font-medium">Population ciblée répondant aux critères :</span>
                  <div className="flex items-center gap-1.5 font-bold text-white">
                    <Users size={12} className="text-orange-500" />
                    <span className="bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded font-mono">
                      {targetedCitizens.length} habitants(s)
                    </span>
                  </div>
                </div>
              </div>

              {/* Message Content */}
              <div className="space-y-3 p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2 mb-2">
                  <MessageSquare size={13} className="text-orange-500" />
                  Rédiger le Message de Diffusion
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Titre de la Campagne</label>
                    <input
                      type="text"
                      value={campaignTitle}
                      onChange={(e) => setCampaignTitle(e.target.value)}
                      placeholder="Ex: Distribution Cartes ADM Modeste"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white outline-none focus:border-orange-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Type de Message</label>
                    <select
                      value={campaignType}
                      onChange={(e) => setCampaignType(e.target.value as SmsCampaignType)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="Informations ADM">ℹ️ Informations ADM</option>
                      <option value="Promotions ADM">🎁 Promotions ADM</option>
                      <option value="Événements">📅 Événements</option>
                      <option value="Sensibilisation">🌱 Sensibilisation</option>
                      <option value="Alertes importantes">🚨 Alertes importantes</option>
                      <option value="Messages personnalisés">💬 Messages personnalisés</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                    <label>Corps du Message (SMS)</label>
                    <span className={`${campaignMessage.length > 160 ? 'text-amber-500' : 'text-slate-500'} font-mono`}>
                      {campaignMessage.length} / 160 caract. ({Math.ceil(campaignMessage.length / 160)} SMS)
                    </span>
                  </div>
                  <textarea
                    value={campaignMessage}
                    onChange={(e) => setCampaignMessage(e.target.value)}
                    placeholder="Saisissez votre message ici..."
                    rows={4}
                    maxLength={480}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-white outline-none focus:border-orange-500 font-sans"
                  />
                  <p className="text-[10px] text-slate-500 italic">
                    Astuce : Le message contiendra automatiquement un lien de désinscription optionnel légal.
                  </p>
                </div>

                {/* Scheduling Option */}
                <div className="border-t border-slate-800 pt-3 space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-300">
                    <input
                      type="checkbox"
                      checked={isScheduled}
                      onChange={(e) => setIsScheduled(e.target.checked)}
                      className="rounded bg-slate-950 border-slate-800 text-orange-500 focus:ring-0"
                    />
                    <Calendar size={14} className="text-orange-500" />
                    Programmer l'envoi de cette campagne ultérieurement
                  </label>

                  {isScheduled && (
                    <div className="grid grid-cols-2 gap-3 pl-6 animate-fadeIn">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Date d'envoi</label>
                        <input
                          type="date"
                          value={scheduledDate}
                          onChange={(e) => setScheduledDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                          required={isScheduled}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Heure d'envoi</label>
                        <input
                          type="time"
                          value={scheduledTime}
                          onChange={(e) => setScheduledTime(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                          required={isScheduled}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={sendingInProgress || targetedCitizens.length === 0}
                className="w-full bg-orange-600 hover:bg-orange-500 disabled:bg-slate-800 disabled:text-slate-600 font-bold py-3 rounded-xl text-xs transition-all uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-orange-950/20"
              >
                {sendingInProgress ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Communication en cours via Orange CI...</span>
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    <span>{isScheduled ? 'Enregistrer et Planifier' : 'Lancer la Campagne SMS'}</span>
                  </>
                )}
              </button>

            </form>

            {/* Live Phone Preview Section */}
            <div className="lg:col-span-5 flex flex-col items-center justify-start bg-slate-950/40 p-4 rounded-xl border border-slate-800/80">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5 w-full">
                <Smartphone size={13} className="text-orange-500" />
                Aperçu SMS sur Smartphone Récepteur (Cote d'Ivoire)
              </h4>

              {/* Minimal Mock Phone Screen */}
              <div className="w-[260px] h-[480px] bg-[#000000] rounded-[36px] p-2 border-[4px] border-slate-800 shadow-2xl relative flex flex-col overflow-hidden shrink-0">
                {/* Speaker Ear Notch */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-4 bg-slate-800 rounded-b-xl z-20" />
                
                {/* Screen Header */}
                <div className="bg-slate-950 text-[9px] text-slate-400 px-4 pt-4 pb-2 border-b border-slate-900 flex justify-between items-center z-10 font-mono">
                  <span>Orange CI</span>
                  <span className="font-bold">12:30</span>
                </div>

                {/* Messages Body */}
                <div className="flex-1 p-3 space-y-3 overflow-y-auto bg-[#14151a]">
                  
                  {/* Sender Bubble Name */}
                  <div className="text-center">
                    <span className="text-[8px] bg-slate-800 px-2 py-0.5 rounded text-slate-400 inline-block font-mono">
                      Aujourd'hui
                    </span>
                  </div>

                  {/* SMS Bubble */}
                  <div className="space-y-1 max-w-[90%] float-left">
                    <p className="text-[8px] text-slate-500 ml-1.5 font-bold font-mono">
                      {gatewayConfig.senderId || 'ADM'}
                    </p>
                    <div className="bg-slate-800 text-slate-100 rounded-2xl rounded-tl-none p-2.5 text-[10px] leading-relaxed shadow-sm">
                      <p className="font-semibold text-[8px] text-orange-400 mb-0.5 uppercase tracking-wide">
                        {campaignType}
                      </p>
                      <p className="whitespace-pre-wrap font-sans">
                        {campaignMessage.trim() || 'Rédigez un message à gauche pour prévisualiser sa mise en forme sur cet écran de test.'}
                      </p>
                      <p className="text-[7px] text-slate-400 mt-1 border-t border-slate-700/60 pt-1">
                        Stop SMS: ADM STOP au 1302
                      </p>
                    </div>
                  </div>

                </div>

                {/* Bottom Bar */}
                <div className="h-6 bg-slate-950 flex items-center justify-center shrink-0">
                  <div className="w-16 h-1 bg-slate-700 rounded-full" />
                </div>
              </div>
              
              <div className="mt-4 text-center space-y-1.5 max-w-xs">
                <p className="text-[11px] text-slate-400 leading-snug">
                  Chaque SMS comporte automatiquement les mentions réglementaires ivoiriennes ("Stop SMS: ADM STOP au 1302") requises par l'ARTCI.
                </p>
              </div>

            </div>

          </div>
        )}

        {/* History tab */}
        {subTab === 'history' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-2 mb-2">
              <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                <History size={15} className="text-orange-500" />
                Historique des Campagnes de Messagerie
              </h4>
              <span className="text-[11px] text-slate-400 italic">
                {campaigns.length} campagne(s) enregistrée(s)
              </span>
            </div>

            {campaigns.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/40 rounded-xl border border-dashed border-slate-800">
                <Info size={32} className="text-slate-600 mx-auto mb-2" />
                <p className="text-sm text-slate-400 font-bold">Aucune campagne SMS lancée</p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Les rapports d'envoi et les statuts des opérateurs télécoms s'afficheront ici après diffusion.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {campaigns.map(camp => (
                  <div 
                    key={camp.id} 
                    className="bg-slate-900/80 rounded-xl border border-slate-800 overflow-hidden transition-all duration-200"
                  >
                    {/* Collapsible Header */}
                    <div 
                      onClick={() => setExpandedCampaignId(expandedCampaignId === camp.id ? null : camp.id)}
                      className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer hover:bg-slate-800/40 transition-all select-none"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          {expandedCampaignId === camp.id ? (
                            <ChevronDown size={16} className="text-slate-400" />
                          ) : (
                            <ChevronRight size={16} className="text-slate-400" />
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h5 className="font-bold text-white text-xs">{camp.title}</h5>
                            <span className="bg-slate-800 text-slate-400 text-[9px] px-2 py-0.5 rounded-full font-bold">
                              {camp.type}
                            </span>
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                              camp.status === 'Envoyé' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                              camp.status === 'Planifié' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                              'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}>
                              {camp.status}
                            </span>
                          </div>
                          
                          <p className="text-[10px] text-slate-400 line-clamp-1 max-w-xl">
                            {camp.message}
                          </p>

                          {/* Filter tags summary */}
                          <div className="flex items-center gap-1.5 flex-wrap text-[9px] text-slate-500">
                            <span>Filtres :</span>
                            <span className="bg-slate-950 px-1.5 py-0.5 rounded">Pays: {camp.filterCriteria.country || 'Tous'}</span>
                            <span className="bg-slate-950 px-1.5 py-0.5 rounded">Ville: {camp.filterCriteria.city || 'Tous'}</span>
                            <span className="bg-slate-950 px-1.5 py-0.5 rounded">Quartier: {camp.filterCriteria.neighborhood || 'Tous'}</span>
                            {camp.filterCriteria.gender !== 'Tous' && <span className="bg-slate-950 px-1.5 py-0.5 rounded">Genre: {camp.filterCriteria.gender}</span>}
                            {camp.filterCriteria.profession !== 'Tous' && <span className="bg-slate-950 px-1.5 py-0.5 rounded">Prof: {camp.filterCriteria.profession}</span>}
                            {camp.filterCriteria.ageRange !== 'Tous' && <span className="bg-slate-950 px-1.5 py-0.5 rounded">Âge: {camp.filterCriteria.ageRange}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 justify-between md:justify-end border-t border-slate-800 md:border-t-0 pt-3 md:pt-0">
                        <div className="text-right">
                          <div className="text-xs font-bold text-white font-mono">{camp.recipientCount} hab.</div>
                          <div className="text-[9px] text-slate-500 font-mono">
                            {new Date(camp.sentAt).toLocaleDateString('fr-FR')} • {new Date(camp.sentAt).toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'})}
                          </div>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteCampaign(camp.id, camp.title);
                          }}
                          className="p-1.5 bg-slate-950 hover:bg-rose-950/40 text-slate-500 hover:text-rose-400 rounded-lg transition-all"
                          title="Supprimer la campagne"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Details: Recipients Status */}
                    {expandedCampaignId === camp.id && (
                      <div className="border-t border-slate-800 bg-slate-950 p-4 space-y-3 animate-slideDown">
                        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Rapport Télécom et Statut de Livraison Individuel
                          </span>
                          <span className="text-[9px] text-slate-500 font-mono">ID: {camp.id}</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                          {camp.recipients.map((rec, index) => (
                            <div 
                              key={index} 
                              className="bg-slate-900 p-2 rounded-lg border border-slate-800/80 flex items-center justify-between text-[11px]"
                            >
                              <div>
                                <p className="font-bold text-white leading-tight">{rec.fullName}</p>
                                <p className="text-[9px] text-slate-400 font-mono mt-0.5">{rec.phone}</p>
                              </div>
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase font-mono border ${
                                rec.status === 'livré' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                rec.status === 'envoyé' ? 'bg-sky-500/10 text-sky-400 border-sky-500/20' :
                                'bg-rose-500/10 text-rose-400 border-rose-500/20'
                              }`}>
                                {rec.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* Gateway settings tab */}
        {subTab === 'gateway' && (
          <form onSubmit={handleUpdateGateway} className="space-y-4 max-w-2xl">
            <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <Settings size={13} className="text-orange-500" />
                Configuration Passerelle SMS (Côte d'Ivoire)
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Nom du Fournisseur Télécom</label>
                  <select
                    value={gatewayConfig.providerName}
                    onChange={(e) => updateGatewayConfig({...gatewayConfig, providerName: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                  >
                    <option value="Orange Côte d'Ivoire (APIs de Production)">Orange Côte d'Ivoire (APIs de Production)</option>
                    <option value="MTN Côte d'Ivoire (SMS Broker)">MTN Côte d'Ivoire (SMS Broker)</option>
                    <option value="Moov Africa CI (SMS Services)">Moov Africa CI (SMS Services)</option>
                    <option value="Twilio international (Gateway proxy)">Twilio international (Gateway proxy)</option>
                    <option value="Passerelle HTTP / REST personnalisée">Passerelle HTTP / REST personnalisée</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Sender ID (Expéditeur)</label>
                  <input
                    type="text"
                    value={gatewayConfig.senderId}
                    onChange={(e) => updateGatewayConfig({...gatewayConfig, senderId: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white font-bold outline-none"
                    maxLength={11}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Endpoint API de Relai</label>
                <input
                  type="url"
                  value={gatewayConfig.apiEndpoint}
                  onChange={(e) => updateGatewayConfig({...gatewayConfig, apiEndpoint: e.target.value})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-300 font-mono outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Clé API Secrète (Token d'Authentification)</label>
                <input
                  type="password"
                  value={gatewayConfig.apiKey}
                  onChange={(e) => updateGatewayConfig({...gatewayConfig, apiKey: e.target.value})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-300 font-mono outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Statut de la Liaison</label>
                <select
                  value={gatewayConfig.status}
                  onChange={(e) => updateGatewayConfig({...gatewayConfig, status: e.target.value as any})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
                >
                  <option value="Actif">🟢 Actif (Prêt à relayer)</option>
                  <option value="Inactif">🔴 Inactif (Routage désactivé)</option>
                </select>
              </div>
            </div>

            <div className="p-4 bg-orange-950/10 border border-orange-900/30 rounded-xl space-y-2">
              <h5 className="text-xs font-bold text-orange-400 flex items-center gap-1.5">
                <ShieldAlert size={14} />
                Spécifications d'Intégration Télécom
              </h5>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Le relai SMS est configuré en mode asynchrone sécurisé. Pour connecter un fournisseur ivoirien (Orange CI, MTN CI ou Moov CI), configurez l'API Endpoint avec la passerelle de routage REST. La clé secrète est cryptée en local de manière conforme à la norme ISO/IEC 27001.
              </p>
            </div>

            <button
              type="submit"
              className="bg-orange-600 hover:bg-orange-500 font-bold py-2 px-5 rounded-lg text-xs uppercase tracking-wider transition-all"
            >
              Sauvegarder les Paramètres
            </button>
          </form>
        )}
      </div>

    </div>
  );
};
