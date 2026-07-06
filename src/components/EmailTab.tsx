import React, { useState, useMemo, useEffect } from 'react';
import { Mail, Send, Paperclip, X, Eye, FileText, Check, AlertCircle } from 'lucide-react';
import { CitizenRecord, SmsCampaign } from '../types';
import { db } from '../firebase';
import { collection, addDoc, onSnapshot, query, orderBy, limit } from 'firebase/firestore';

interface EmailTabProps {
  citizens: CitizenRecord[];
  recordAuditLog: (category: string, details: string) => void;
}

export const EmailTab: React.FC<EmailTabProps> = ({ citizens, recordAuditLog }) => {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('Annonce officielle');
  const [targetType, setTargetType] = useState<'all' | 'individual' | 'neighborhood'>('all');
  const [selectedIndividual, setSelectedIndividual] = useState('');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState('Tous');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  // Email campaigns logs
  const [emailCampaigns, setEmailCampaigns] = useState<any[]>([]);

  // Filter citizens who have email address
  const eligibleCitizens = useMemo(() => {
    return citizens.filter(c => c.email && c.email.trim() !== '' && !c.isDeleted);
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
      const camps: any[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.channel === 'Email') {
          camps.push({ id: doc.id, ...data });
        }
      });
      setEmailCampaigns(camps);
    }, (error) => {
      console.error('Error fetching Email campaigns:', error);
    });
    return () => unsubscribe();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) {
      alert('Veuillez remplir l\'objet et le contenu de l\'e-mail.');
      return;
    }

    // Determine recipients
    let recipientsList = [...eligibleCitizens];
    if (targetType === 'individual') {
      recipientsList = eligibleCitizens.filter(c => c.id === selectedIndividual);
    } else if (targetType === 'neighborhood') {
      recipientsList = eligibleCitizens.filter(c => c.neighborhood === selectedNeighborhood);
    }

    if (recipientsList.length === 0) {
      alert('Aucun habitant ne possède une adresse e-mail valide pour ce filtre.');
      return;
    }

    const campaignData = {
      title: subject,
      message: body,
      type: category,
      channel: 'Email',
      filterCriteria: {
        neighborhood: targetType === 'neighborhood' ? selectedNeighborhood : undefined,
        individual: targetType === 'individual' ? selectedIndividual : undefined,
      },
      status: 'Envoyé',
      sentAt: new Date().toISOString(),
      recipientCount: recipientsList.length,
      attachmentsCount: attachments.length,
      attachmentsNames: attachments.map(f => f.name),
      recipients: recipientsList.map(c => ({
        citizenId: c.id,
        email: c.email,
        fullName: c.fullName,
        status: 'envoyé'
      }))
    };

    try {
      await addDoc(collection(db, 'campaigns'), campaignData);
      recordAuditLog('Campagne Email', `Diffusion de l'e-mail officiel "${subject}" à ${recipientsList.length} citoyens.`);
      alert('Diffusion de l\'e-mail réussie !');
      setSubject('');
      setBody('');
      setAttachments([]);
      setShowPreview(false);
    } catch (err) {
      console.error(err);
      alert('Erreur lors du stockage de la campagne d\'e-mails.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* COMPOSER PANEL */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-8 space-y-4">
          <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
            <Mail size={16} className="text-orange-500" />
            Nouveau message électronique officiel
          </h3>

          <form onSubmit={handleSendEmail} className="space-y-4 text-xs">
            {/* Target Select */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/40 p-3.5 border border-slate-800 rounded-xl">
              <div className="space-y-1">
                <label className="text-slate-400 font-bold block">Destinataires</label>
                <select 
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 outline-none focus:border-orange-500"
                >
                  <option value="all">Tous les habitants ayant fourni un e-mail ({eligibleCitizens.length} personnes)</option>
                  <option value="individual">Sélection individuelle d'un habitant</option>
                  <option value="neighborhood">Par quartier de résidence</option>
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
                      <option key={c.id} value={c.id}>{c.fullName} ({c.email})</option>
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
            </div>

            {/* Subject & Category */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-slate-400 font-bold block">Objet du message</label>
                <input 
                  type="text"
                  placeholder="ex: Convocation assemblée de quartier Modeste"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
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
                  <option value="Annonce officielle">Annonce officielle</option>
                  <option value="Sensibilisation">Sensibilisation</option>
                  <option value="Alerte Sanitaire/Sécurité">Alerte Sanitaire/Sécurité</option>
                  <option value="Suivi de dossier">Suivi de dossier</option>
                </select>
              </div>
            </div>

            {/* Body */}
            <div className="space-y-1">
              <label className="text-slate-400 font-bold block">Corps du message (HTML / Texte enrichi)</label>
              <textarea 
                rows={8}
                placeholder="Rédigez le contenu officiel de votre e-mail..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-xs outline-none focus:border-orange-500 placeholder:text-slate-700"
                required
              />
            </div>

            {/* Drag & Drop Attachments */}
            <div className="space-y-1">
              <label className="text-slate-400 font-bold block">Pièces jointes (Documents, PDF, Images)</label>
              <div className="border border-dashed border-slate-800 rounded-xl p-4 bg-slate-950/30 flex flex-col items-center justify-center space-y-1 text-center cursor-pointer hover:bg-slate-950/50 transition-all relative">
                <Paperclip className="text-slate-500 mb-1" size={20} />
                <span className="text-slate-300">Ajouter des fichiers joints</span>
                <span className="text-[10px] text-slate-500">Glissez-déposez ou cliquez pour sélectionner</span>
                <input 
                  type="file" 
                  multiple 
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                />
              </div>

              {attachments.length > 0 && (
                <div className="mt-2 space-y-1 bg-slate-950 p-2 rounded-xl border border-slate-800/80">
                  {attachments.map((file, index) => (
                    <div key={index} className="flex justify-between items-center text-[11px] text-slate-400 px-2 py-1 bg-slate-900 rounded border border-slate-800">
                      <span className="truncate flex items-center gap-1.5 font-mono">
                        <FileText size={12} className="text-orange-500" />
                        {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </span>
                      <button type="button" onClick={() => removeAttachment(index)} className="text-rose-400 hover:text-rose-300">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button 
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl font-bold transition-all flex items-center gap-1.5"
              >
                <Eye size={14} /> {showPreview ? 'Masquer l\'aperçu' : 'Aperçu du mail'}
              </button>
              <button 
                type="submit"
                className="bg-orange-500 hover:bg-orange-600 text-slate-950 font-extrabold px-6 py-2.5 rounded-xl transition-all flex items-center gap-2"
              >
                <Send size={14} /> Diffuser le Mail
              </button>
            </div>
          </form>
        </div>

        {/* PREVIEW CONTAINER */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-4 flex flex-col justify-start">
          <h4 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1">
            <Eye size={12} /> Aperçu de l'E-mail Client
          </h4>

          {/* Realistic Mail Client Frame */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl text-[11px] flex flex-col h-[400px]">
            {/* Header window */}
            <div className="bg-slate-900 p-2 border-b border-slate-850 flex gap-1.5 items-center">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
              <span className="text-slate-500 font-mono text-[9px] ml-auto">Messagerie Officielle ADM</span>
            </div>

            {/* Mail details */}
            <div className="p-3 border-b border-slate-850 space-y-1.5">
              <div>
                <span className="text-slate-500 font-semibold block">De :</span>
                <span className="text-orange-400 font-bold">recensement@modeste.ci</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Objet :</span>
                <span className="text-white font-extrabold">{subject || '(Sans objet)'}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Catégorie :</span>
                <span className="bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded text-[9px]">{category}</span>
              </div>
            </div>

            {/* Message Body preview */}
            <div className="flex-1 p-4 bg-slate-950 text-slate-300 font-sans leading-relaxed overflow-y-auto whitespace-pre-line border-b border-slate-850">
              {body || 'Commencez à rédiger votre mail officiel pour générer l\'aperçu civique...'}
            </div>

            {/* Footer window attachments summary */}
            {attachments.length > 0 && (
              <div className="bg-slate-900 p-2.5 text-[10px] text-slate-400 flex items-center gap-1.5">
                <Paperclip size={12} className="text-orange-500" />
                <span><strong>{attachments.length}</strong> fichier(s) joint(s) prêt(s) à l'envoi.</span>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
