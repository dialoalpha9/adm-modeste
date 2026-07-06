import React, { useState, useMemo } from 'react';
import { 
  User, Trash2, RotateCcw, Search, AlertCircle, Check, Eye, Pencil, 
  Download, MessageSquare, Mail, X, ArrowUpDown, Calendar, ChevronLeft, ChevronRight,
  UserCheck, ShieldAlert, FileText, Send, Paperclip
} from 'lucide-react';
import { CitizenRecord } from '../types';
import { db } from '../firebase';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';

interface ResidentManagementProps {
  citizens: CitizenRecord[];
  setCitizens: React.Dispatch<React.SetStateAction<CitizenRecord[]>>;
  logAuditAction: (category: 'Modification' | 'Suppression' | 'Campagne SMS' | 'Campagne Email' | 'Export', details: string) => void;
}

export const ResidentManagement: React.FC<ResidentManagementProps> = ({ citizens, setCitizens, logAuditAction }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGender, setFilterGender] = useState<string>('Tous');
  const [filterStatus, setFilterStatus] = useState<string>('Tous');
  const [filterNeighborhood, setFilterNeighborhood] = useState<string>('Tous');
  
  const [showTrash, setShowTrash] = useState(false);
  const [page, setPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{key: keyof CitizenRecord, direction: 'asc' | 'desc'} | null>({ key: 'registrationDate', direction: 'desc' });
  const rowsPerPage = 10;

  // Modal States
  const [viewingCitizen, setViewingCitizen] = useState<CitizenRecord | null>(null);
  const [editingCitizen, setEditingCitizen] = useState<CitizenRecord | null>(null);
  const [smsCitizen, setSmsCitizen] = useState<CitizenRecord | null>(null);
  const [emailCitizen, setEmailCitizen] = useState<CitizenRecord | null>(null);

  // SMS & Email draft states
  const [smsText, setSmsText] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailAttachments, setEmailAttachments] = useState<File[]>([]);

  // Unique list of neighborhoods for filtering
  const uniqueNeighborhoods = useMemo(() => {
    const set = new Set(citizens.map(c => c.neighborhood).filter(Boolean));
    return Array.from(set);
  }, [citizens]);

  // Filter and Sort Logic
  const filteredAndSortedCitizens = useMemo(() => {
    let result = citizens.filter(c => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        (c.fullName || '').toLowerCase().includes(q) || 
        (c.lastName || '').toLowerCase().includes(q) || 
        (c.firstNames || '').toLowerCase().includes(q) || 
        (c.idNumber || '').toLowerCase().includes(q) || 
        (c.phone || '').toLowerCase().includes(q);
        
      const matchesGender = filterGender === 'Tous' || c.gender === filterGender;
      const matchesStatus = filterStatus === 'Tous' || c.status === filterStatus;
      const matchesNeighborhood = filterNeighborhood === 'Tous' || c.neighborhood === filterNeighborhood;
      const matchesTrash = showTrash ? c.isDeleted === true : !c.isDeleted;
      
      return matchesSearch && matchesGender && matchesStatus && matchesNeighborhood && matchesTrash;
    });

    if (sortConfig) {
      result.sort((a, b) => {
        let aVal = a[sortConfig.key] || '';
        let bVal = b[sortConfig.key] || '';
        if (typeof aVal === 'string') aVal = aVal.toLowerCase();
        if (typeof bVal === 'string') bVal = bVal.toLowerCase();
        
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return result;
  }, [citizens, searchQuery, filterGender, filterStatus, filterNeighborhood, showTrash, sortConfig]);

  const totalPages = Math.ceil(filteredAndSortedCitizens.length / rowsPerPage);
  const paginatedCitizens = filteredAndSortedCitizens.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const requestSort = (key: keyof CitizenRecord) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Actions
  const handleDelete = async (citizen: CitizenRecord) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${citizen.fullName} ? Il sera déplacé dans la corbeille pendant 30 jours.`)) return;
    
    const updatedCitizen: CitizenRecord = {
      ...citizen,
      isDeleted: true,
      deletedAt: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'citizens', citizen.id), updatedCitizen, { merge: true });
      logAuditAction('Suppression', `L'habitant ${citizen.fullName} (${citizen.idNumber}) a été déplacé dans la corbeille.`);
      alert('Habitant déplacé dans la corbeille avec succès.');
    } catch (e) {
      console.error(e);
      alert('Erreur lors du déplacement dans la corbeille.');
    }
  };

  const handleRestore = async (citizen: CitizenRecord) => {
    const updatedCitizen: CitizenRecord = {
      ...citizen,
      isDeleted: false,
      deletedAt: undefined
    };

    try {
      await setDoc(doc(db, 'citizens', citizen.id), updatedCitizen);
      logAuditAction('Modification', `L'habitant ${citizen.fullName} (${citizen.idNumber}) a été restauré de la corbeille.`);
      alert('Habitant restauré avec succès.');
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la restauration.');
    }
  };

  const handlePermanentDelete = async (citizen: CitizenRecord) => {
    if (!confirm(`ATTENTION : Suppression définitive de ${citizen.fullName}. Cette action est irréversible. Confirmer ?`)) return;
    
    try {
      await deleteDoc(doc(db, 'citizens', citizen.id));
      logAuditAction('Suppression', `L'habitant ${citizen.fullName} (${citizen.idNumber}) a été supprimé définitivement de la base de données.`);
      alert('Habitant supprimé définitivement.');
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la suppression définitive.');
    }
  };

  const handleUpdateCitizen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCitizen) return;

    try {
      await setDoc(doc(db, 'citizens', editingCitizen.id), editingCitizen, { merge: true });
      logAuditAction('Modification', `Fiche d'identité mise à jour pour ${editingCitizen.fullName} (${editingCitizen.idNumber}).`);
      alert('Fiche de l\'habitant modifiée avec succès.');
      setEditingCitizen(null);
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la mise à jour de la fiche.');
    }
  };

  const handleSendQuickSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsCitizen || !smsText.trim()) return;

    const campaignId = `campaign-sms-${Date.now()}`;
    const smsCampaign = {
      id: campaignId,
      title: `SMS individuel à ${smsCitizen.fullName}`,
      message: smsText,
      type: 'Messages personnalisés',
      filterCriteria: { gender: smsCitizen.gender, neighborhood: smsCitizen.neighborhood },
      status: 'Envoyé',
      sentAt: new Date().toISOString(),
      recipientCount: 1,
      recipients: [
        {
          citizenId: smsCitizen.id,
          phone: smsCitizen.phone,
          fullName: smsCitizen.fullName,
          status: 'envoyé'
        }
      ]
    };

    try {
      await setDoc(doc(db, 'campaigns', campaignId), smsCampaign);
      logAuditAction('Campagne SMS', `SMS envoyé individuellement à ${smsCitizen.fullName} (${smsCitizen.phone}) : "${smsText.substring(0, 30)}..."`);
      alert('SMS envoyé avec succès !');
      setSmsText('');
      setSmsCitizen(null);
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la transmission du SMS.');
    }
  };

  const handleSendQuickEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailCitizen || !emailSubject.trim() || !emailBody.trim()) return;

    const campaignId = `campaign-email-${Date.now()}`;
    const emailCampaign = {
      id: campaignId,
      title: emailSubject,
      message: emailBody,
      type: 'Email Individuel',
      channel: 'Email',
      status: 'Envoyé',
      sentAt: new Date().toISOString(),
      recipientCount: 1,
      attachmentsCount: emailAttachments.length,
      recipients: [
        {
          citizenId: emailCitizen.id,
          email: emailCitizen.email,
          fullName: emailCitizen.fullName,
          status: 'envoyé'
        }
      ]
    };

    try {
      await setDoc(doc(db, 'campaigns', campaignId), emailCampaign);
      logAuditAction('Campagne Email', `E-mail envoyé à ${emailCitizen.fullName} (${emailCitizen.email}) : "${emailSubject}"`);
      alert('E-mail transmis avec succès !');
      setEmailSubject('');
      setEmailBody('');
      setEmailAttachments([]);
      setEmailCitizen(null);
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la transmission de l\'e-mail.');
    }
  };

  const handleDownloadPdf = (citizen: CitizenRecord) => {
    logAuditAction('Export', `Téléchargement de la fiche PDF individuelle de ${citizen.fullName} (${citizen.idNumber}).`);
    
    // Create a beautiful print-only structure
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Erreur : Veuillez autoriser les popups pour générer le PDF.');
      return;
    }

    const htmlContent = `
      <html>
        <head>
          <title>Fiche d'enrôlement ADM - ${citizen.fullName}</title>
          <style>
            body { font-family: 'Inter', sans-serif; color: #1e293b; padding: 40px; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #f97316; }
            .title { font-size: 20px; font-weight: bold; text-transform: uppercase; text-align: right; }
            .badge { background: #f0fdf4; color: #15803d; padding: 6px 12px; border-radius: 9999px; font-size: 12px; font-weight: bold; border: 1px solid #bbf7d0; display: inline-block; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
            .section-title { font-size: 14px; font-weight: bold; color: #f97316; text-transform: uppercase; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px; margin-bottom: 12px; }
            .field { margin-bottom: 10px; font-size: 14px; }
            .label { font-weight: 600; color: #64748b; }
            .photo-box { width: 150px; height: 150px; border: 2px dashed #cbd5e1; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #94a3b8; border-radius: 8px; overflow: hidden; }
            .photo-box img { width: 100%; height: 100%; object-fit: cover; }
            .footer { margin-top: 50px; font-size: 11px; text-align: center; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="logo">ADMINISTRATION CIVIQUE</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Grand-Bassam • District Autonome d'Abidjan</div>
            </div>
            <div>
              <div class="title">Fiche Individuelle d'Habitant</div>
              <div style="text-align: right; font-size: 12px; color: #64748b; margin-top: 4px;">Matricule : <strong>${citizen.idNumber}</strong></div>
            </div>
          </div>

          <div style="display: flex; gap: 40px; margin-bottom: 40px;">
            <div class="photo-box">
              ${citizen.photoUrl ? `<img src="${citizen.photoUrl}" />` : 'Aucune photo'}
            </div>
            <div style="flex: 1;">
              <div class="section-title">État Civil & Statut</div>
              <div class="grid">
                <div class="field"><span class="label">Nom Complet :</span> ${citizen.fullName}</div>
                <div class="field"><span class="label">Statut ADM :</span> <span class="badge">${citizen.status}</span></div>
                <div class="field"><span class="label">Sexe :</span> ${citizen.gender}</div>
                <div class="field"><span class="label">Date de Naissance :</span> ${citizen.dateOfBirth}</div>
                <div class="field"><span class="label">Lieu de Naissance :</span> ${citizen.birthPlace}</div>
                <div class="field"><span class="label">Nationalité :</span> ${citizen.nationality}</div>
              </div>
            </div>
          </div>

          <div class="section-title">Localisation & Coordonnées</div>
          <div class="grid">
            <div class="field"><span class="label">Ville / Commune :</span> ${citizen.city || 'Grand-Bassam'}</div>
            <div class="field"><span class="label">Quartier :</span> ${citizen.neighborhood}</div>
            <div class="field"><span class="label">Adresse Complète :</span> ${citizen.address}</div>
            <div class="field"><span class="label">Téléphone :</span> ${citizen.phone}</div>
            <div class="field"><span class="label">E-mail :</span> ${citizen.email || 'Non renseigné'}</div>
            <div class="field"><span class="label">Consentement SMS :</span> ${citizen.smsConsent ? 'Oui (Opt-in activé)' : 'Non'}</div>
          </div>

          <div class="section-title">Profession & Niveau d'études</div>
          <div class="grid">
            <div class="field"><span class="label">Profession :</span> ${citizen.profession}</div>
            <div class="field"><span class="label">Niveau d'études :</span> ${citizen.educationLevel}</div>
            <div class="field"><span class="label">Activité Principale :</span> ${citizen.primaryActivity}</div>
            <div class="field"><span class="label">Date d'Enrôlement :</span> ${citizen.registrationDate} à ${citizen.registrationTime || 'N/A'}</div>
          </div>

          <div class="footer">
            <p>Cette fiche est générée automatiquement par la plateforme officielle d'administration et de recensement civique.</p>
            <p><strong>ADM Modeste © 2026 - Tous droits réservés</strong></p>
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6">
      {/* Upper Navigation & Toggle Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <User className="text-orange-500" /> 
            {showTrash ? 'Corbeille des Habitants' : 'Gestion des Habitants Recensés'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Consultez, modifiez, filtrez et gérez l'ensemble des fiches d'enrôlement de Modeste.
          </p>
        </div>
        <button 
          onClick={() => { setShowTrash(!showTrash); setPage(1); }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            showTrash 
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20' 
              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20'
          }`}
        >
          <Trash2 size={16} /> 
          {showTrash ? 'Retour au Recensement Actif' : 'Consulter la Corbeille'}
        </button>
      </div>

      {/* Advanced Filter Box */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3">
        <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">Recherche & Filtres Avancés</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search bar */}
          <div className="bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl flex items-center gap-2 md:col-span-2">
            <Search size={16} className="text-slate-500" />
            <input 
              type="text"
              placeholder="Rechercher par nom, matricule ou téléphone..."
              value={searchQuery}
              onChange={(e) => {setSearchQuery(e.target.value); setPage(1);}}
              className="bg-transparent text-sm text-white w-full outline-none placeholder:text-slate-600"
            />
          </div>

          {/* Gender Filter */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Sexe</label>
            <select 
              value={filterGender} 
              onChange={(e) => {setFilterGender(e.target.value); setPage(1);}} 
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl p-2.5 outline-none focus:border-orange-500"
            >
              <option value="Tous">Tous</option>
              <option value="Homme">Homme</option>
              <option value="Femme">Femme</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Statut ADM</label>
            <select 
              value={filterStatus} 
              onChange={(e) => {setFilterStatus(e.target.value); setPage(1);}} 
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl p-2.5 outline-none focus:border-orange-500"
            >
              <option value="Tous">Tous</option>
              <option value="Validé">Validé</option>
              <option value="En attente">En attente</option>
              <option value="Rejeté">Rejeté</option>
            </select>
          </div>

          {/* Neighborhood Filter */}
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Quartier / Secteur</label>
            <select 
              value={filterNeighborhood} 
              onChange={(e) => {setFilterNeighborhood(e.target.value); setPage(1);}} 
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl p-2.5 outline-none focus:border-orange-500"
            >
              <option value="Tous">Tous les quartiers</option>
              {uniqueNeighborhoods.map(nb => (
                <option key={nb} value={nb}>{nb}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-950/80 text-slate-400 text-xs uppercase border-b border-slate-800 font-mono">
              <tr>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => requestSort('idNumber')}>
                  <span className="flex items-center gap-1.5">Matricule <ArrowUpDown size={12} /></span>
                </th>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => requestSort('lastName')}>
                  <span className="flex items-center gap-1.5">Identité <ArrowUpDown size={12} /></span>
                </th>
                <th className="px-5 py-4 cursor-pointer hover:text-white transition-colors" onClick={() => requestSort('neighborhood')}>
                  <span className="flex items-center gap-1.5">Quartier <ArrowUpDown size={12} /></span>
                </th>
                <th className="px-5 py-4">Sexe</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {paginatedCitizens.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    <AlertCircle className="mx-auto mb-2 text-slate-600" size={24} />
                    Aucun habitant ne correspond à vos critères de recherche.
                  </td>
                </tr>
              ) : (
                paginatedCitizens.map(c => (
                  <tr key={c.id} className="hover:bg-slate-800/30 transition-all group">
                    <td className="px-5 py-4 font-mono font-bold text-orange-500 text-xs">{c.idNumber}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 font-bold overflow-hidden">
                          {c.photoUrl ? (
                            <img src={c.photoUrl} alt="Avatar" className="h-full w-full object-cover" />
                          ) : (
                            c.fullName ? c.fullName.charAt(0) : 'H'
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-white group-hover:text-orange-400 transition-colors">{c.fullName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{c.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-300 font-medium">{c.neighborhood}</td>
                    <td className="px-5 py-4 text-slate-400 text-xs">{c.gender}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        c.status === 'Validé' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : c.status === 'Rejeté'
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {c.isDeleted ? (
                          <>
                            <button 
                              onClick={() => handleRestore(c)} 
                              title="Restaurer" 
                              className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all"
                            >
                              <RotateCcw size={14} />
                            </button>
                            <button 
                              onClick={() => handlePermanentDelete(c)} 
                              title="Supprimer Définitivement" 
                              className="p-2 rounded-lg bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500/20 transition-all"
                            >
                              <X size={14} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button 
                              onClick={() => setViewingCitizen(c)} 
                              title="Consulter" 
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white border border-slate-700 hover:bg-slate-750 transition-all"
                            >
                              <Eye size={14} />
                            </button>
                            <button 
                              onClick={() => setEditingCitizen(c)} 
                              title="Modifier" 
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-amber-400 border border-slate-700 hover:bg-slate-750 transition-all"
                            >
                              <Pencil size={14} />
                            </button>
                            <button 
                              onClick={() => handleDownloadPdf(c)} 
                              title="Télécharger Fiche PDF" 
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-purple-400 border border-slate-700 hover:bg-slate-750 transition-all"
                            >
                              <Download size={14} />
                            </button>
                            <button 
                              onClick={() => setSmsCitizen(c)} 
                              title="Envoyer SMS" 
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-teal-400 border border-slate-700 hover:bg-slate-750 transition-all"
                            >
                              <MessageSquare size={14} />
                            </button>
                            <button 
                              onClick={() => {
                                setEmailCitizen(c);
                                setEmailSubject(`Administration Civique - Information`);
                                setEmailBody(`Bonjour M./Mme ${c.fullName},\n\n`);
                              }} 
                              title="Envoyer Email" 
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-sky-400 border border-slate-700 hover:bg-slate-750 transition-all"
                            >
                              <Mail size={14} />
                            </button>
                            <button 
                              onClick={() => handleDelete(c)} 
                              title="Supprimer" 
                              className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Unified Elegant Pagination footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 bg-slate-950/55 border-t border-slate-800">
            <span className="text-xs text-slate-400">
              Affichage de la page <strong className="text-white">{page}</strong> sur <strong className="text-white">{totalPages}</strong> ({filteredAndSortedCitizens.length} habitants)
            </span>
            <div className="flex gap-2">
              <button 
                disabled={page === 1} 
                onClick={() => setPage(p => p - 1)} 
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 transition-all"
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                disabled={page === totalPages} 
                onClick={() => setPage(p => p + 1)} 
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 transition-all"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: VIEW CITIZEN DETAILS */}
      {viewingCitizen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
              <h3 className="text-sm font-mono font-bold text-orange-400 uppercase tracking-widest flex items-center gap-2">
                <FileText size={16} /> Fiche d'identification habitant
              </h3>
              <button onClick={() => setViewingCitizen(null)} className="text-slate-400 hover:text-white transition-all">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Photo & Header info */}
              <div className="flex flex-col sm:flex-row gap-5 items-center bg-slate-950/40 p-4 border border-slate-800 rounded-xl">
                <div className="h-28 w-28 rounded-xl bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center">
                  {viewingCitizen.photoUrl ? (
                    <img src={viewingCitizen.photoUrl} alt="Photo habitant" className="h-full w-full object-cover" />
                  ) : (
                    <User size={40} className="text-slate-600" />
                  )}
                </div>
                <div className="text-center sm:text-left space-y-1">
                  <h4 className="text-lg font-extrabold text-white">{viewingCitizen.fullName}</h4>
                  <p className="text-xs text-orange-500 font-mono font-semibold">Matricule: {viewingCitizen.idNumber}</p>
                  <p className="text-xs text-slate-400">{viewingCitizen.profession} • {viewingCitizen.neighborhood}</p>
                  <div className="mt-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      viewingCitizen.status === 'Validé' 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : viewingCitizen.status === 'Rejeté'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {viewingCitizen.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Detail list grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block mb-0.5">Sexe</span>
                  <strong className="text-white text-sm">{viewingCitizen.gender}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Date et Lieu de Naissance</span>
                  <strong className="text-white text-sm">{viewingCitizen.dateOfBirth} à {viewingCitizen.birthPlace}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Téléphone</span>
                  <strong className="text-white text-sm font-mono">{viewingCitizen.phone}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Adresse de résidence</span>
                  <strong className="text-white text-sm">{viewingCitizen.address}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Nationalité</span>
                  <strong className="text-white text-sm">{viewingCitizen.nationality}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Niveau d'études</span>
                  <strong className="text-white text-sm">{viewingCitizen.educationLevel}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Enrôlé le</span>
                  <strong className="text-white text-sm">{viewingCitizen.registrationDate} à {viewingCitizen.registrationTime || 'N/A'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Agent Recenseur</span>
                  <strong className="text-white text-sm">{viewingCitizen.registrarAgent}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Consentement SMS</span>
                  <strong className="text-white text-sm">{viewingCitizen.smsConsent ? 'Oui (Abonné)' : 'Non'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">E-mail</span>
                  <strong className="text-white text-sm">{viewingCitizen.email || 'Non renseigné'}</strong>
                </div>
              </div>

              {/* Document photos */}
              {(viewingCitizen.docPhotoRecto || viewingCitizen.docPhotoVerso) && (
                <div className="space-y-3 pt-4 border-t border-slate-800">
                  <h5 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">Justificatifs d'Identité</h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {viewingCitizen.docPhotoRecto && (
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 font-bold block">Recto Pièce d'Identité</span>
                        <div className="border border-slate-800 rounded-xl overflow-hidden h-36 bg-slate-950 flex items-center justify-center">
                          <img src={viewingCitizen.docPhotoRecto} alt="Recto" className="h-full w-full object-contain" />
                        </div>
                      </div>
                    )}
                    {viewingCitizen.docPhotoVerso && (
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-500 font-bold block">Verso Pièce d'Identité</span>
                        <div className="border border-slate-800 rounded-xl overflow-hidden h-36 bg-slate-950 flex items-center justify-center">
                          <img src={viewingCitizen.docPhotoVerso} alt="Verso" className="h-full w-full object-contain" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end gap-2">
              <button 
                onClick={() => handleDownloadPdf(viewingCitizen)}
                className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                <Download size={14} /> Imprimer / Fiche PDF
              </button>
              <button 
                onClick={() => setViewingCitizen(null)} 
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition-all"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT CITIZEN */}
      {editingCitizen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
              <h3 className="text-sm font-mono font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2">
                <Pencil size={16} /> Modifier la fiche d'identité
              </h3>
              <button onClick={() => setEditingCitizen(null)} className="text-slate-400 hover:text-white transition-all">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateCitizen} className="flex flex-col overflow-hidden h-full">
              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Last Name */}
                  <div className="space-y-1">
                    <label className="text-slate-400 block font-semibold">Nom de famille</label>
                    <input 
                      type="text" 
                      value={editingCitizen.lastName || ''} 
                      onChange={(e) => setEditingCitizen({ ...editingCitizen, lastName: e.target.value, fullName: `${e.target.value} ${editingCitizen.firstNames}` })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-amber-500"
                      required
                    />
                  </div>

                  {/* First Names */}
                  <div className="space-y-1">
                    <label className="text-slate-400 block font-semibold">Prénoms</label>
                    <input 
                      type="text" 
                      value={editingCitizen.firstNames || ''} 
                      onChange={(e) => setEditingCitizen({ ...editingCitizen, firstNames: e.target.value, fullName: `${editingCitizen.lastName} ${e.target.value}` })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-amber-500"
                      required
                    />
                  </div>

                  {/* Gender */}
                  <div className="space-y-1">
                    <label className="text-slate-400 block font-semibold">Sexe</label>
                    <select 
                      value={editingCitizen.gender} 
                      onChange={(e) => setEditingCitizen({ ...editingCitizen, gender: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 outline-none focus:border-amber-500"
                    >
                      <option value="Homme">Homme</option>
                      <option value="Femme">Femme</option>
                    </select>
                  </div>

                  {/* Date of Birth */}
                  <div className="space-y-1">
                    <label className="text-slate-400 block font-semibold">Date de naissance</label>
                    <input 
                      type="date" 
                      value={editingCitizen.dateOfBirth} 
                      onChange={(e) => setEditingCitizen({ ...editingCitizen, dateOfBirth: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-amber-500"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div className="space-y-1">
                    <label className="text-slate-400 block font-semibold">Numéro de téléphone</label>
                    <input 
                      type="tel" 
                      value={editingCitizen.phone} 
                      onChange={(e) => setEditingCitizen({ ...editingCitizen, phone: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-amber-500"
                      required
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1">
                    <label className="text-slate-400 block font-semibold">Adresse e-mail</label>
                    <input 
                      type="email" 
                      value={editingCitizen.email || ''} 
                      onChange={(e) => setEditingCitizen({ ...editingCitizen, email: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* Neighborhood */}
                  <div className="space-y-1">
                    <label className="text-slate-400 block font-semibold">Quartier</label>
                    <input 
                      type="text" 
                      value={editingCitizen.neighborhood} 
                      onChange={(e) => setEditingCitizen({ ...editingCitizen, neighborhood: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-amber-500"
                      required
                    />
                  </div>

                  {/* Status */}
                  <div className="space-y-1">
                    <label className="text-slate-400 block font-semibold">Statut d'enrôlement ADM</label>
                    <select 
                      value={editingCitizen.status} 
                      onChange={(e) => setEditingCitizen({ ...editingCitizen, status: e.target.value as any })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 outline-none focus:border-amber-500"
                    >
                      <option value="Validé">Validé</option>
                      <option value="En attente">En attente</option>
                      <option value="Rejeté">Rejeté</option>
                    </select>
                  </div>

                  {/* Profession */}
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-slate-400 block font-semibold">Profession</label>
                    <input 
                      type="text" 
                      value={editingCitizen.profession} 
                      onChange={(e) => setEditingCitizen({ ...editingCitizen, profession: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-amber-500"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end gap-2">
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold transition-all"
                >
                  Enregistrer les modifications
                </button>
                <button 
                  type="button" 
                  onClick={() => setEditingCitizen(null)} 
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition-all"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: SEND SMS */}
      {smsCitizen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
              <h3 className="text-sm font-mono font-bold text-teal-400 uppercase tracking-widest flex items-center gap-2">
                <MessageSquare size={16} /> Envoyer un SMS Individuel
              </h3>
              <button onClick={() => setSmsCitizen(null)} className="text-slate-400 hover:text-white transition-all">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSendQuickSms} className="space-y-4 p-6">
              <div className="text-xs space-y-3">
                <div className="bg-slate-950/40 p-3 border border-slate-800 rounded-xl flex justify-between">
                  <div>
                    <span className="text-slate-500 block">Destinataire</span>
                    <strong className="text-white">{smsCitizen.fullName}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block">Téléphone</span>
                    <strong className="text-white font-mono">{smsCitizen.phone}</strong>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-slate-400 block font-semibold">Message</label>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {smsText.length} / 160 caractères ({Math.ceil(smsText.length / 160)} SMS)
                    </span>
                  </div>
                  <textarea 
                    rows={4}
                    placeholder="Rédigez votre SMS civique ici..."
                    value={smsText}
                    onChange={(e) => setSmsText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-teal-400 placeholder:text-slate-700 resize-none"
                    maxLength={480}
                    required
                  />
                </div>

                {/* Simulated Phone Preview */}
                <div className="border border-slate-800 rounded-xl p-3 bg-slate-950/80 font-sans space-y-2">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500 block">Aperçu Téléphone</span>
                  <div className="bg-slate-900 border border-slate-800 text-xs rounded-xl p-3 max-w-[85%] relative self-start ml-2 text-slate-200">
                    <div className="absolute left-[-6px] top-3 w-3 h-3 bg-slate-900 border-l border-b border-slate-800 transform rotate-45"></div>
                    <p className="font-semibold text-orange-500 text-[10px] mb-1">ADM-CIVIQUE</p>
                    <p className="break-words">{smsText || 'Rédigez un message pour voir l\'aperçu...'}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
                <button 
                  type="submit" 
                  className="flex items-center gap-1 px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl text-xs font-bold transition-all"
                >
                  <Send size={14} /> Envoyer par passerelle
                </button>
                <button 
                  type="button" 
                  onClick={() => setSmsCitizen(null)} 
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition-all"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: SEND EMAIL */}
      {emailCitizen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
              <h3 className="text-sm font-mono font-bold text-sky-400 uppercase tracking-widest flex items-center gap-2">
                <Mail size={16} /> Envoyer un E-mail
              </h3>
              <button onClick={() => setEmailCitizen(null)} className="text-slate-400 hover:text-white transition-all">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSendQuickEmail} className="flex flex-col overflow-hidden h-full">
              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                <div className="bg-slate-950/40 p-3 border border-slate-800 rounded-xl flex justify-between">
                  <div>
                    <span className="text-slate-500 block">Destinataire</span>
                    <strong className="text-white">{emailCitizen.fullName}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block">Adresse de messagerie</span>
                    <strong className="text-white font-mono">{emailCitizen.email || 'Aucune adresse enregistrée'}</strong>
                  </div>
                </div>

                {/* Email Subject */}
                <div className="space-y-1">
                  <label className="text-slate-400 block font-semibold">Objet de l'E-mail</label>
                  <input 
                    type="text" 
                    placeholder="Saisissez l'objet du message..."
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-sky-400 placeholder:text-slate-700"
                    required
                  />
                </div>

                {/* Email Body */}
                <div className="space-y-1">
                  <label className="text-slate-400 block font-semibold">Corps du message</label>
                  <textarea 
                    rows={6}
                    placeholder="Rédigez votre message officiel..."
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white outline-none focus:border-sky-400 placeholder:text-slate-700"
                    required
                  />
                </div>

                {/* Attachments drag & drop / select */}
                <div className="space-y-1">
                  <label className="text-slate-400 block font-semibold">Pièces jointes</label>
                  <div className="border border-dashed border-slate-800 rounded-xl p-4 bg-slate-950/30 flex flex-col items-center justify-center space-y-1 text-center cursor-pointer hover:bg-slate-950/50 transition-all">
                    <Paperclip className="text-slate-500 mb-1" size={20} />
                    <span className="text-slate-300">Ajouter des fichiers joints</span>
                    <span className="text-[10px] text-slate-500">Glissez-déposez ou cliquez pour sélectionner</span>
                    <input 
                      type="file" 
                      multiple 
                      onChange={(e) => {
                        if (e.target.files) {
                          setEmailAttachments(Array.from(e.target.files));
                        }
                      }}
                      className="hidden" 
                    />
                  </div>
                  {emailAttachments.length > 0 && (
                    <div className="mt-2 space-y-1 bg-slate-950/50 p-2 rounded-lg border border-slate-800">
                      {emailAttachments.map((f, i) => (
                        <div key={i} className="flex justify-between items-center text-[11px] text-slate-400">
                          <span className="truncate">{f.name} ({(f.size/1024).toFixed(1)} KB)</span>
                          <button type="button" onClick={() => setEmailAttachments(prev => prev.filter((_, idx) => idx !== i))} className="text-rose-400 hover:text-rose-300">
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end gap-2">
                <button 
                  type="submit" 
                  disabled={!emailCitizen.email}
                  className="flex items-center gap-1 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl text-xs font-bold transition-all disabled:opacity-30 disabled:pointer-events-none"
                >
                  <Send size={14} /> Transmettre l'Email
                </button>
                <button 
                  type="button" 
                  onClick={() => setEmailCitizen(null)} 
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition-all"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
