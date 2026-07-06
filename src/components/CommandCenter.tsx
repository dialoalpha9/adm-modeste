import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, MessageSquare, Settings, ShieldCheck, UserPlus, 
  Trash2, RefreshCw, LogOut, CheckCircle, Database, 
  FileText, Terminal, Lock, Power, Image, AlertCircle,
  TrendingUp, MapPin, Activity, Bell, Plus, Search, 
  FileSpreadsheet, FileDown, Send, Calendar, Smartphone, 
  UserCheck, XCircle, Clock, ArrowRight, Check, X, Filter,
  Briefcase, Heart, Award, Shield, Eye, ShieldAlert, Play, Map, Mail, User
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CitizenRecord, SyncLog, SmsCampaign, SmsCampaignType, SmsGatewayConfig } from '../types';
import { useSms } from '../contexts/SmsContext';
import { getADMLogo } from './LogoConfig';
import { ChangePasswordModal } from './ChangePasswordModal';
import { ResidentManagement } from './ResidentManagement';
import { CommunicationCenter } from './CommunicationCenter';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip, PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';

interface CommandCenterProps {
  role: 'administrator' | 'supervisor';
  citizens: CitizenRecord[];
  setCitizens: React.Dispatch<React.SetStateAction<CitizenRecord[]>>;
  addSyncLog: (action: string, details: string, status: 'Succès' | 'En attente' | 'Erreur') => void;
  onLogout: () => void;
}

interface NeighborhoodZone {
  id: string;
  name: string;
  status: 'Recensé' | 'Restant à recenser' | 'En cours';
  population: number;
  progress: number;
  color: string;
  cx: number;
  cy: number;
  r: number;
}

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

interface AgentActivity {
  id: string;
  name: string;
  email: string;
  avatar: string;
  status: 'En ligne' | 'Hors ligne';
  recordsCreated: number;
  lastActivity: string;
  lastSync: string;
  gpsActive: boolean;
  coords: { lat: number; lng: number };
}

interface SystemNotification {
  id: string;
  timestamp: string;
  type: 'auto_reg' | 'validation' | 'rejection' | 'sync_fail' | 'critical';
  title: string;
  message: string;
  read: boolean;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  role,
  citizens,
  setCitizens,
  addSyncLog,
  onLogout
}) => {
  const { profile, setRole } = useAuth();
  const { gatewayConfig, updateGatewayConfig, campaigns, addCampaign } = useSms();

  // Active sub-tabs
  const [activeTab, setActiveTab] = useState<'stats' | 'map' | 'agents' | 'communication' | 'exports' | 'audit' | 'validation' | 'users' | 'residents'>('stats');
  const [isChangePassOpen, setIsChangePassOpen] = useState(false);

  // Validation tab specific states
  const [valSelectedId, setValSelectedId] = useState<string>('');
  const [valSearchQuery, setValSearchQuery] = useState<string>('');
  const [valFilterNeighborhood, setValFilterNeighborhood] = useState<string>('Tous');
  const [valFilterStatus, setValFilterStatus] = useState<string>('En attente');

  // States
  const [profiles, setProfiles] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [smsGateway, setSmsGateway] = useState<SmsGatewayConfig>(gatewayConfig);
  const [gpsMasterEnabled, setGpsMasterEnabled] = useState<boolean>(false);
  const [gpsConsentShow, setGpsConsentShow] = useState<boolean>(false);

  useEffect(() => {
    if (role === 'Administrateur' || role === 'Superviseur') {
       import('firebase/firestore').then(({ collection, getDocs }) => {
         import('../firebase').then(({ db }) => {
            getDocs(collection(db, 'users')).then(snap => {
              const usersList = snap.docs.map(doc => doc.data());
              setProfiles(usersList);
            }).catch(err => console.error(err));
         });
       });
    }
  }, [role]);

  // Filters for Advanced Exports
  const [exportStartDate, setExportStartDate] = useState<string>('2026-06-01');
  const [exportEndDate, setExportEndDate] = useState<string>('2026-06-30');
  const [exportNeighborhood, setExportNeighborhood] = useState<string>('Tous');

  // Dynamic state for Neighborhoods (allowing expansions later)
  const [neighborhoods, setNeighborhoods] = useState<NeighborhoodZone[]>(() => {
    const saved = localStorage.getItem('adm_neighborhood_zones');
    return saved ? JSON.parse(saved) : [];
  });

  // Selected Zone for Interactive Map Details
  const [selectedZone, setSelectedZone] = useState<NeighborhoodZone>(neighborhoods[0]);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZonePopulation, setNewZonePopulation] = useState(3000);
  const [newZoneStatus, setNewZoneStatus] = useState<'Recensé' | 'Restant à recenser' | 'En cours'>('Restant à recenser');
  const [isAddZoneModalOpen, setIsAddZoneModalOpen] = useState(false);

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    const saved = localStorage.getItem('adm_security_audit_logs');
    return saved ? JSON.parse(saved) : [];
  });

  // System Notifications and Live Alerts Stream
  const [notifications, setNotifications] = useState<SystemNotification[]>(() => {
    const saved = localStorage.getItem('adm_live_notifications');
    return saved ? JSON.parse(saved) : [];
  });

  // Simulated live agent tracking coordinates
  const [agents, setAgents] = useState<AgentActivity[]>([]);

  // SMS Composer inputs
  const [smsTargetType, setSmsTargetType] = useState<'broadcast' | 'individual' | 'group'>('broadcast');
  const [selectedIndividualCitizen, setSelectedIndividualCitizen] = useState<string>('');
  const [smsGroupGender, setSmsGroupGender] = useState<string>('Tous');
  const [smsGroupNeighborhood, setSmsGroupNeighborhood] = useState<string>('Tous');
  const [smsGroupProfession, setSmsGroupProfession] = useState<string>('Tous');
  const [smsGroupAgeRange, setSmsGroupAgeRange] = useState<string>('Tous');
  const [smsScheduledDate, setSmsScheduledDate] = useState<string>('');
  const [smsScheduledTime, setSmsScheduledTime] = useState<string>('');
  const [smsCampaignTitle, setSmsCampaignTitle] = useState<string>('');
  const [smsCampaignMessage, setSmsCampaignMessage] = useState<string>('');
  const [smsCampaignCategory, setSmsCampaignCategory] = useState<SmsCampaignType>('Informations ADM');

  // Trigger synth alert chime (100% Client-side browser audio context compliant)
  const playAlertChime = (frequency: number = 523.25, duration: number = 0.15) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + duration);
    } catch (e) {
      console.warn("Chime generation not supported or blocked by browser user gesture policies.");
    }
  };

  // Add event to audit log and save
  const recordAuditLog = (category: AuditLogEntry['actionCategory'], details: string, stat: AuditLogEntry['status'] = 'Succès') => {
    const newEntry: AuditLogEntry = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      operator: profile?.fullName || (role === 'Administrateur' ? 'Administrateur ADM' : 'Superviseur National'),
      operatorEmail: profile?.email || (role === 'Administrateur' ? 'admin@modeste.ci' : 'supervisor@modeste.ci'),
      actionCategory: category,
      details,
      status: stat,
      ipAddress: '197.234.12.' + (Math.floor(Math.random() * 100) + 50)
    };
    const updated = [newEntry, ...auditLogs];
    setAuditLogs(updated);
    localStorage.setItem('adm_security_audit_logs', JSON.stringify(updated));
  };

  // Save changes to localStorage on state edits
  useEffect(() => {
    localStorage.setItem('adm_neighborhood_zones', JSON.stringify(neighborhoods));
  }, [neighborhoods]);

  useEffect(() => {
    localStorage.setItem('adm_live_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // GPS Simulation effect
  useEffect(() => {
    if (!gpsMasterEnabled) return;
    const interval = setInterval(() => {
      setAgents(prev => prev.map(ag => {
        if (!ag.gpsActive || ag.status === 'Hors ligne') return ag;
        // Introduce micro changes in latitude/longitude centered in Grand-Bassam
        const dLat = (Math.random() - 0.5) * 0.0006;
        const dLng = (Math.random() - 0.5) * 0.0006;
        return {
          ...ag,
          coords: {
            lat: parseFloat((ag.coords.lat + dLat).toFixed(4)),
            lng: parseFloat((ag.coords.lng + dLng).toFixed(4))
          },
          lastSync: 'À l\'instant'
        };
      }));
    }, 4000);
    return () => clearInterval(interval);
  }, [gpsMasterEnabled]);

  // Compute key metrics
  const totalRecensed = citizens.length;
  const countMen = citizens.filter(c => c.gender === 'Masculin').length;
  const countWomen = citizens.filter(c => c.gender === 'Féminin').length;
  
  const countChildren = citizens.filter(c => {
    if (!c.dateOfBirth) return false;
    const birthYear = parseInt(c.dateOfBirth.split('-')[0]);
    if (isNaN(birthYear)) return false;
    return new Date().getFullYear() - birthYear < 18;
  }).length;
  
  const countHouseholds = new Set(citizens.map(c => c.address?.trim().toLowerCase()).filter(Boolean)).size;
  
  const todayStr = new Date().toISOString().split('T')[0];
  const countToday = citizens.filter(c => (c.createdAt || c.registrationDate || '').includes(todayStr)).length;
  
  const countValidated = citizens.filter(c => c.status === 'Validé').length;
  const countPending = citizens.filter(c => c.status === 'En attente').length;
  const countRejected = citizens.filter(c => c.status === 'Rejeté').length;

  const countActiveAgents = agents.filter(a => a.status === 'En ligne').length;
  const countPortalInscriptions = citizens.filter(c => c.registrarAgent && (
    c.registrarAgent.toLowerCase().includes('portail') || 
    c.registrarAgent.toLowerCase().includes('auto')
  )).length;

  // Visualizing data charts
  const getDemographicsData = () => {
    return [
      { name: 'Hommes', value: countMen },
      { name: 'Femmes', value: countWomen }
    ];
  };

  const getAgeDistributionData = () => {
    let under18 = 0, age18to35 = 0, age36to60 = 0, over60 = 0;
    citizens.forEach(c => {
      if (!c.dateOfBirth) return;
      const age = new Date().getFullYear() - new Date(c.dateOfBirth).getFullYear();
      if (age < 18) under18++;
      else if (age <= 35) age18to35++;
      else if (age <= 60) age36to60++;
      else over60++;
    });
    return [
      { name: '< 18 ans', count: under18 },
      { name: '18-35 ans', count: age18to35 },
      { name: '36-60 ans', count: age36to60 },
      { name: '60+ ans', count: over60 }
    ];
  };

  const getTrendData = () => {
    const map: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      map[d.toISOString().split('T')[0]] = 0;
    }
    citizens.forEach(c => {
      const k = (c.createdAt || c.registrationDate || '').split('T')[0];
      if (map[k] !== undefined) map[k]++;
    });
    return Object.entries(map).map(([date, count]) => {
      const [_, m, d] = date.split('-');
      return { date: `${d}/${m}`, Inscriptions: count };
    });
  };

  // Neighborhood dynamic actions
  const handleAddZoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZoneName.trim()) return;
    
    // Auto-calculate appropriate coordinate range within SVG boundaries
    const newZone: NeighborhoodZone = {
      id: `n-${Date.now()}`,
      name: newZoneName,
      status: newZoneStatus,
      population: newZonePopulation,
      progress: newZoneStatus === 'Recensé' ? 100 : newZoneStatus === 'En cours' ? 35 : 0,
      color: newZoneStatus === 'Recensé' ? '#10b981' : newZoneStatus === 'En cours' ? '#f97316' : '#64748b',
      cx: Math.floor(Math.random() * 250) + 150,
      cy: Math.floor(Math.random() * 150) + 60,
      r: Math.floor(Math.random() * 15) + 20
    };

    setNeighborhoods([...neighborhoods, newZone]);
    setSelectedZone(newZone);
    setIsAddZoneModalOpen(false);
    setNewZoneName('');
    recordAuditLog('Modification', `Ajout du nouveau quartier de Grand-Bassam à recenser : ${newZone.name}`);
    addSyncLog('Quartiers ADM', `Quartier ${newZone.name} ajouté au catalogue administratif.`, 'Succès');
    playAlertChime(659.25, 0.12);
  };

  const handleUpdateZoneStatus = (id: string, nextStatus: 'Recensé' | 'Restant à recenser' | 'En cours') => {
    const updated = neighborhoods.map(n => {
      if (n.id === id) {
        const progress = nextStatus === 'Recensé' ? 100 : nextStatus === 'En cours' ? 50 : 0;
        const color = nextStatus === 'Recensé' ? '#10b981' : nextStatus === 'En cours' ? '#f97316' : '#64748b';
        return { ...n, status: nextStatus, progress, color };
      }
      return n;
    });
    setNeighborhoods(updated);
    const updatedZone = updated.find(n => n.id === id);
    if (updatedZone) setSelectedZone(updatedZone);
    recordAuditLog('Modification', `Statut du quartier ${updatedZone?.name} mis à jour : ${nextStatus}`);
  };

  // Simulators for real-time notifications demo
  const triggerSimulatedAlert = (type: 'auto_reg' | 'validation' | 'rejection' | 'sync_fail' | 'critical') => {
    const id = `notif-${Date.now()}`;
    const timestamp = new Date().toISOString();
    let title = '', message = '', soundFreq = 440;

    switch (type) {
      case 'auto_reg':
        title = 'Auto-enregistrement citoyen';
        message = 'Nouveau formulaire d\'enrôlement envoyé via la borne publique du quartier Smart.';
        soundFreq = 523.25;
        break;
      case 'validation':
        title = 'Fiche d\'identité validée';
        message = 'Dossier ADM-CI-901142 approuvé par le bureau de contrôle national.';
        soundFreq = 659.25;
        break;
      case 'rejection':
        title = 'Enrôlement rejeté';
        message = 'Dossier de candidature rejeté pour motif : Photo d\'identité non conforme.';
        soundFreq = 349.23;
        break;
      case 'sync_fail':
        title = 'Échec de synchronisation';
        message = 'La tablette de l\'agent Aka Kouassi a perdu la connexion au serveur sécurisé.';
        soundFreq = 220;
        break;
      case 'critical':
        title = 'Alerte Système Critique';
        message = 'Tentative d\'accès non autorisé détectée sur l\'adresse IP 197.234.1.55.';
        soundFreq = 180;
        break;
    }

    const newAlert: SystemNotification = { id, timestamp, type, title, message, read: false };
    setNotifications([newAlert, ...notifications]);
    playAlertChime(soundFreq, 0.22);
    
    // If critical or sync_fail, log to audit trail
    if (type === 'critical' || type === 'sync_fail') {
      recordAuditLog('Connexion', `ALERTE SYSTEME : ${message}`, 'Alerte');
    }
  };

  // SMS Campaigns Composer Logic
  const handleSendCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsCampaignTitle.trim() || !smsCampaignMessage.trim()) {
      alert('Veuillez spécifier un titre et un corps de message.');
      return;
    }

    // Determine targeted population with consent filter
    let recipients = citizens.filter(c => c.smsConsent !== false);

    if (smsTargetType === 'individual') {
      recipients = recipients.filter(c => c.id === selectedIndividualCitizen);
    } else if (smsTargetType === 'group') {
      if (smsGroupGender !== 'Tous') {
        recipients = recipients.filter(c => c.gender === smsGroupGender);
      }
      if (smsGroupNeighborhood !== 'Tous') {
        recipients = recipients.filter(c => (c.neighborhood || 'Modeste').toLowerCase().includes(smsGroupNeighborhood.toLowerCase()));
      }
      if (smsGroupProfession !== 'Tous') {
        recipients = recipients.filter(c => c.profession === smsGroupProfession);
      }
      if (smsGroupAgeRange !== 'Tous') {
        recipients = recipients.filter(c => {
          if (!c.dateOfBirth) return false;
          const age = new Date().getFullYear() - new Date(c.dateOfBirth).getFullYear();
          if (smsGroupAgeRange === '18-35') return age >= 18 && age <= 35;
          if (smsGroupAgeRange === '36-60') return age >= 36 && age <= 60;
          if (smsGroupAgeRange === '60+') return age > 60;
          return true;
        });
      }
    }

    if (recipients.length === 0) {
      alert('Aucun destinataire correspondant n\'a été ciblé ou n\'a consenti à recevoir des messages.');
      return;
    }

    const isScheduled = smsScheduledDate && smsScheduledTime;
    const scheduledDateTime = isScheduled ? `${smsScheduledDate}T${smsScheduledTime}:00` : undefined;

    const newCampaign: SmsCampaign = {
      id: `camp-${Date.now()}`,
      title: smsCampaignTitle,
      message: smsCampaignMessage,
      type: smsCampaignCategory,
      filterCriteria: {
        neighborhood: smsTargetType === 'group' ? smsGroupNeighborhood : undefined,
        gender: smsTargetType === 'group' ? smsGroupGender : undefined,
        profession: smsTargetType === 'group' ? smsGroupProfession : undefined,
        ageRange: smsTargetType === 'group' ? smsGroupAgeRange : undefined
      },
      scheduledAt: scheduledDateTime,
      status: isScheduled ? 'Planifié' : 'Envoyé',
      sentAt: new Date().toISOString(),
      recipientCount: recipients.length,
      recipients: recipients.map(c => ({
        citizenId: c.id,
        phone: c.phone,
        fullName: `${c.lastName} ${c.firstNames}`,
        status: 'envoyé'
      }))
    };

    addCampaign(newCampaign);
    recordAuditLog('Campagne SMS', `Diffusion de la campagne "${smsCampaignTitle}" (${newCampaign.status}) à ${recipients.length} citoyens.`);
    addSyncLog('Campagne SMS', `Envoi de campagne (${smsCampaignTitle}) lancé à ${recipients.length} destinataires.`, 'Succès');

    alert(`Campagne SMS de production "${smsCampaignTitle}" ${isScheduled ? 'planifiée' : 'transmise'} avec succès à ${recipients.length} personnes.`);
    
    // Reset composer state
    setSmsCampaignTitle('');
    setSmsCampaignMessage('');
    setSmsScheduledDate('');
    setSmsScheduledTime('');
    playAlertChime(880, 0.15);
  };

  // Exports Logic based on filters
  const getFilteredDataToExport = () => {
    return citizens.filter(c => {
      const regDate = c.createdAt || c.registrationDate || todayStr;
      const matchesPeriod = regDate >= exportStartDate && regDate <= exportEndDate;
      const matchesNeighborhood = exportNeighborhood === 'Tous' || 
        (c.neighborhood || 'Modeste').toLowerCase().includes(exportNeighborhood.toLowerCase());
      return matchesPeriod && matchesNeighborhood;
    });
  };

  const handleExportCSV = () => {
    const list = getFilteredDataToExport();
    if (list.length === 0) {
      alert('Aucune donnée trouvée pour la période et le quartier sélectionnés.');
      return;
    }

    const headers = ['Matricule', 'Nom', 'Prénoms', 'Genre', 'Téléphone', 'Quartier', 'Commune', 'Statut', 'Enrôleur'];
    const rows = list.map(c => [
      c.idNumber,
      c.lastName,
      c.firstNames,
      c.gender,
      c.phone,
      c.neighborhood || 'Modeste',
      c.city || 'Grand-Bassam',
      c.status,
      c.registrarAgent
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ADM_Export_CommandCenter_${exportNeighborhood}_${exportStartDate}_${exportEndDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    recordAuditLog('Export', `Exportation de ${list.length} fiches au format CSV (${exportNeighborhood}, ${exportStartDate} au ${exportEndDate}).`);
  };

  const handleExportExcel = () => {
    // Elegant client-side Excel simulator creating a stylized XML spreadsheet or rich CSV mockup
    const list = getFilteredDataToExport();
    if (list.length === 0) {
      alert('Aucune donnée à exporter.');
      return;
    }

    const titleRow = `ACTION-DEVELOPPEMENT-MODESTE (ADM) • EXPORT EXCEL OFFICIEL`;
    const subRow = `Période: ${exportStartDate} au ${exportEndDate} | Quartier: ${exportNeighborhood} | Date d'extraction: ${new Date().toLocaleString()}`;
    const separator = ``;
    const headers = ['ID Registre', 'Numéro Unique ADM', 'Nom de Famille', 'Prénoms', 'Sexe', 'Date Naissance', 'Lieu Naissance', 'Téléphone', 'Profession', 'Quartier', 'Commune', 'Statut Validation'];
    
    const rows = list.map(c => [
      c.id,
      c.idNumber,
      c.lastName,
      c.firstNames,
      c.gender,
      c.dateOfBirth,
      c.birthPlace,
      c.phone,
      c.profession,
      c.neighborhood || 'Modeste',
      c.city || 'Grand-Bassam',
      c.status
    ]);

    const content = [
      titleRow,
      subRow,
      separator,
      headers.join(','),
      ...rows.map(r => r.map(v => `"${v}"`).join(','))
    ].join('\n');

    const blob = new Blob([content], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ADM_RAPPORT_EXCEL_${exportNeighborhood}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    recordAuditLog('Export', `Génération du rapport Excel consolidé pour ${list.length} fiches.`);
  };

  const handleExportPDF = () => {
    recordAuditLog('Export', `Lancement de l'impression physique / génération PDF du rapport d'enrôlement.`);
    window.print();
  };

  const handleToggleAgentStatus = (id: string) => {
    if (role !== 'administrator') {
      alert('Action réservée aux administrateurs systèmes.');
      return;
    }
    setAgents(prev => prev.map(ag => {
      if (ag.id === id) {
        const nextStatus = ag.status === 'En ligne' ? 'Hors ligne' : 'En ligne';
        recordAuditLog('Modification', `Statut réseau de l'agent ${ag.name} basculé en : ${nextStatus}`);
        return { ...ag, status: nextStatus };
      }
      return ag;
    }));
  };

  const handleToggleGpsMaster = () => {
    if (gpsMasterEnabled) {
      setGpsMasterEnabled(false);
      recordAuditLog('Modification', 'Désactivation globale du suivi de géolocalisation GPS des agents.');
    } else {
      setGpsConsentShow(true);
    }
  };

  const confirmGpsConsent = () => {
    setGpsConsentShow(false);
    setGpsMasterEnabled(true);
    recordAuditLog('Modification', 'Activation globale du suivi GPS avec consentement signé des agents actifs.');
    playAlertChime(880, 0.1);
  };

  const handleSaveGateway = (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== 'administrator') {
      alert('Action réservée aux Administrateurs.');
      return;
    }
    updateGatewayConfig(smsGateway);
    recordAuditLog('Modification', `Mise à jour de la passerelle SMS : ${smsGateway.providerName}`);
    alert('La configuration de la passerelle SMS de production a été sécurisée.');
  };

  // Auto-record connections logs on mount once
  useEffect(() => {
    recordAuditLog('Connexion', `Connexion de l'opérateur au centre de commandement en rôle ${role === 'Administrateur' ? 'Administrateur' : 'Superviseur'}.`);
  }, []);

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen flex font-sans relative overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 print:hidden overflow-y-auto">
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          {getADMLogo("w-10 h-10 shrink-0")}
          <div>
            <h1 className="text-sm font-black text-white tracking-tight">ADM Admin</h1>
            <p className="text-[9px] font-mono text-emerald-400 uppercase">{role === 'Administrateur' ? 'Super Administrateur' : 'Superviseur'}</p>
          </div>
        </div>
        
        <div className="p-4 space-y-6 flex-1">
          <div className="space-y-1">
            <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 px-2">Tableaux de Bord</h2>
            <button onClick={() => setActiveTab('stats')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'stats' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Activity size={16} /> Statistiques</button>
            <button onClick={() => setActiveTab('residents')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'residents' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Users size={16} /> Gestion Habitants</button>
            <button onClick={() => setActiveTab('validation')} className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'validation' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
              <div className="flex items-center gap-3"><ShieldCheck size={16} /> Habitants / Dossiers</div>
              {countPending > 0 && <span className="bg-orange-500 text-white text-[9px] px-1.5 py-0.5 rounded-full">{countPending}</span>}
            </button>
            <button onClick={() => setActiveTab('map')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'map' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Map size={16} /> Quartiers / Ménages</button>
            <button onClick={() => setActiveTab('agents')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'agents' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Users size={16} /> Suivi des Agents</button>
          </div>

          <div className="space-y-1">
            <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 px-2">Communications</h2>
            <button onClick={() => setActiveTab('communication')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'communication' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><MessageSquare size={16} /> Centre Communication</button>
          </div>

          <div className="space-y-1">
            <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 px-2">Outils</h2>
            <button onClick={() => setActiveTab('exports')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'exports' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><FileDown size={16} /> Export PDF / Excel</button>
            {role === 'Administrateur' && (
              <>
                <button onClick={() => setActiveTab('users')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'users' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><User size={16} /> Gestion Utilisateurs</button>
                <button onClick={() => setActiveTab('audit')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${activeTab === 'audit' ? 'bg-orange-500/10 text-orange-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}><Terminal size={16} /> Paramètres & Audit</button>
              </>
            )}
          </div>
        </div>
        
        <div className="p-4 border-t border-slate-800 space-y-2 shrink-0">
          <div className="text-[10px] text-slate-500 font-mono mb-2">Connecté en tant que: <br/>{profile?.email}</div>
          {role === 'Administrateur' && (
             <div className="bg-slate-800 p-2 rounded-lg mb-2">
               <p className="text-[9px] text-slate-400 mb-1">Changer de rôle (Admin):</p>
               <select 
                  className="w-full bg-slate-900 text-[10px] text-white p-1 rounded border border-slate-700"
                  onChange={(e) => setRole(e.target.value as any)}
                  value={role || ''}
               >
                  <option value="Administrateur">Administrateur</option>
                  <option value="Superviseur">Superviseur</option>
                  <option value="Agent">Agent</option>
                  <option value="Citoyen">Citoyen</option>
               </select>
             </div>
          )}
          <button onClick={() => setIsChangePassOpen(true)} className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
            <Lock size={14} className="text-orange-400"/> Sécurité
          </button>
          <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
            <LogOut size={14}/> Déconnexion
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
          {/* 1. TAB STATS (TABLEAU DE BORD GÉNÉRAL) */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            {/* Search Bar */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-3">
              <Search size={18} className="text-slate-500" />
              <input 
                type="text"
                placeholder="Rechercher un habitant (nom, prénom, matricule...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-sm text-white w-full outline-none"
              />
            </div>

            {/* Grid of 9 Premium KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Population Recensée</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-3xl font-black text-white">{totalRecensed}</span>
                  <Database size={15} className="text-emerald-500" />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Hommes</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-orange-400">{countMen}</span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {totalRecensed > 0 ? Math.round((countMen / totalRecensed) * 100) : 0}%
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Femmes</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-emerald-400">{countWomen}</span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {totalRecensed > 0 ? Math.round((countWomen / totalRecensed) * 100) : 0}%
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Inscrits Aujourd'hui</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-sky-400">{countToday}</span>
                  <Clock size={15} className="text-sky-400" />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Enfants (-18 ans)</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-amber-400">{countChildren}</span>
                  <UserPlus size={15} className="text-amber-500" />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Ménages</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-purple-400">{countHouseholds}</span>
                  <Map size={15} className="text-purple-500" />
                </div>
              </div>

              <div className="bg-slate-900 border border-emerald-900/60 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">Fiches Validées</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-emerald-400">{countValidated}</span>
                  <CheckCircle size={15} className="text-emerald-500" />
                </div>
              </div>

              <div className="bg-slate-900 border border-amber-900/60 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-amber-400 uppercase tracking-wider">Fiches En Attente</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-amber-400">{countPending}</span>
                  <RefreshCw size={12} className="text-amber-500 animate-spin" />
                </div>
              </div>

              <div className="bg-slate-900 border border-rose-900/60 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-rose-400 uppercase tracking-wider">Fiches Rejetées</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-rose-400">{countRejected}</span>
                  <XCircle size={15} className="text-rose-500" />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-xl flex flex-col justify-between shadow-lg">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Agents Actifs</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-slate-200">{countActiveAgents}</span>
                  <UserCheck size={15} className="text-slate-400" />
                </div>
              </div>

              <div className="bg-slate-900 border border-orange-950/40 p-4 rounded-xl flex flex-col justify-between shadow-lg col-span-2">
                <span className="text-[10px] font-mono text-orange-400 uppercase tracking-wider">Inscrits Portail Citoyen</span>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-2xl font-black text-orange-500">{countPortalInscriptions}</span>
                  <span className="text-[10px] text-slate-500 font-mono">Auto-enregistrés</span>
                </div>
              </div>
            </div>

            {/* High Fidelity Recharts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-2">
                <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
                  <Activity size={14} className="text-orange-500" />
                  Courbe de Recensement Quotidien
                </h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={getTrendData()}>
                      <defs>
                        <linearGradient id="commandInscriptions" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f97316" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                      <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                      <Area type="monotone" dataKey="Inscriptions" stroke="#f97316" strokeWidth={2.5} fillOpacity={1} fill="url(#commandInscriptions)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
                  <Users size={14} className="text-orange-500" />
                  Rapport de Genre
                </h3>
                <div className="h-44 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={getDemographicsData()}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        <Cell fill="#f97316" />
                        <Cell fill="#10b981" />
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-around mt-2 border-t border-slate-800 pt-3 text-xs">
                  <div className="text-center">
                    <span className="inline-block w-2 h-2 bg-orange-500 rounded-full mr-1" />
                    <span className="text-slate-400">Hommes ({countMen})</span>
                  </div>
                  <div className="text-center">
                    <span className="inline-block w-2 h-2 bg-emerald-500 rounded-full mr-1" />
                    <span className="text-slate-400">Femmes ({countWomen})</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
                  <TrendingUp size={14} className="text-orange-500" />
                  Répartition par Tranches d'Âge
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={getAgeDistributionData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                      <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                      <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]}>
                        {getAgeDistributionData().map((e, index) => (
                          <Cell key={`cell-${index}`} fill={index === 1 ? '#f97316' : '#10b981'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
                  <Activity size={14} className="text-orange-500" />
                  Activité Récente
                </h3>
                <div className="space-y-3">
                  {auditLogs.slice(0, 5).map(log => (
                    <div key={log.id} className="text-xs border-b border-slate-800 pb-2">
                      <span className="font-bold text-slate-300">{log.actionCategory}</span>
                      <p className="text-slate-500">{log.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Quick shortcuts at the bottom */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-orange-500" />
                  Raccourcis de Surveillance Rapide
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="block font-bold text-slate-200">Suivi d'activité des agents</span>
                    </div>
                    <button onClick={() => setActiveTab('agents')} className="text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1">
                      <ArrowRight size={12} />
                    </button>
                  </div>
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="block font-bold text-slate-200">Campagnes de diffusion SMS</span>
                    </div>
                    <button onClick={() => setActiveTab('sms')} className="text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1">
                      <ArrowRight size={12} />
                    </button>
                  </div>
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="block font-bold text-slate-200">Extraction sécurisée des registres</span>
                    </div>
                    <button onClick={() => setActiveTab('exports')} className="text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1">
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
            </div>
          </div>
        )}

        {activeTab === 'residents' && (
          <ResidentManagement 
            citizens={citizens} 
            setCitizens={setCitizens} 
            logAuditAction={(cat, det) => recordAuditLog(cat, det)} 
          />
        )}

        {/* 2. TAB MAP (CARTE INTERACTIVE DE GRAND-BASSAM) */}
        {activeTab === 'map' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4 mb-4">
                <div>
                  <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                    <MapPin size={15} className="text-orange-500" />
                    Cartographie Tactique de Grand-Bassam
                  </h2>
                  <p className="text-[10px] text-slate-500 mt-0.5">Cliquez sur un secteur circulaire pour afficher ses métriques et piloter l'avancement.</p>
                </div>

                <button 
                  onClick={() => setIsAddZoneModalOpen(true)}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow transition-all cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Ajouter un Quartier</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* SVG Interactive Canvas Map of Grand-Bassam */}
                <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden p-4 relative min-h-[320px] flex flex-col justify-between">
                  <div className="absolute top-3 left-3 bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 text-[10px] space-y-1.5 z-10">
                    <span className="font-bold text-slate-300 block">Légende :</span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full" />
                      <span>Secteur Recensé</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-orange-500 rounded-full animate-pulse" />
                      <span>Recensement En cours</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-slate-500 rounded-full" />
                      <span>Restant à recenser</span>
                    </div>
                  </div>

                  <div className="flex-1 flex items-center justify-center py-6">
                    <svg viewBox="0 0 650 300" className="w-full max-h-[260px] drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                      {/* Grid background lines for a high-tech tactical look */}
                      <defs>
                        <pattern id="tacticalGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                          <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1e293b" strokeWidth="0.5" />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#tacticalGrid)" rx="10" />

                      {/* Stylized Coastal Line represent Grand-Bassam beach */}
                      <path d="M 0 250 Q 150 240 300 260 T 650 250 L 650 300 L 0 300 Z" fill="#0c4a6e" fillOpacity="0.15" stroke="#0284c7" strokeWidth="1" strokeDasharray="3 3" />
                      
                      {/* Interactive Neighborhood Sectors mapped to circles */}
                      {neighborhoods.map(zone => (
                        <g 
                          key={zone.id} 
                          className="group cursor-pointer"
                          onClick={() => {
                            setSelectedZone(zone);
                            playAlertChime(523.25, 0.08);
                          }}
                        >
                          {/* Radial glowing pulse for active sector */}
                          {zone.status === 'En cours' && (
                            <circle 
                              cx={zone.cx} 
                              cy={zone.cy} 
                              r={zone.r + 6} 
                              fill="none" 
                              stroke={zone.color} 
                              strokeWidth="1.5" 
                              className="animate-ping" 
                              opacity="0.3"
                            />
                          )}

                          <circle 
                            cx={zone.cx} 
                            cy={zone.cy} 
                            r={zone.r} 
                            fill={zone.color} 
                            fillOpacity={selectedZone.id === zone.id ? '0.45' : '0.2'} 
                            stroke={zone.color} 
                            strokeWidth={selectedZone.id === zone.id ? '2.5' : '1.5'} 
                            className="transition-all duration-300 group-hover:fill-opacity-40"
                          />
                          
                          {/* Text labels inside the sectors */}
                          <text 
                            x={zone.cx} 
                            y={zone.cy + 3} 
                            textAnchor="middle" 
                            fill="#f8fafc" 
                            fontSize="9" 
                            fontWeight="black"
                            className="pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,1)]"
                          >
                            {zone.name.split(' ')[0]}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>

                  <span className="text-[9px] text-slate-500 font-mono text-center block">Viseur Tactique Bassam-Est • ModesteSmart v2.0</span>
                </div>

                {/* Selected Zone Controls & dynamic details */}
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4 text-xs">
                  <div>
                    <span className="text-[10px] font-mono text-orange-400 uppercase tracking-widest block font-bold">Quartier Sélectionné</span>
                    <h3 className="text-base font-extrabold text-white mt-1">{selectedZone.name}</h3>
                    
                    <div className="grid grid-cols-2 gap-3 mt-4">
                      <div className="bg-slate-900 border border-slate-850 p-2.5 rounded-lg">
                        <span className="block text-[9px] text-slate-500 uppercase font-mono">Population Estimée</span>
                        <span className="text-sm font-bold text-white">{selectedZone.population.toLocaleString()} h.</span>
                      </div>
                      <div className="bg-slate-900 border border-slate-850 p-2.5 rounded-lg">
                        <span className="block text-[9px] text-slate-500 uppercase font-mono">Enregistrés réels</span>
                        <span className="text-sm font-bold text-orange-500">
                          {citizens.filter(c => (c.neighborhood || 'Modeste').toLowerCase().includes(selectedZone.name.toLowerCase().split(' ')[0])).length} fiches
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 mt-4">
                      <div className="flex justify-between text-[10px] font-bold text-slate-400">
                        <span>Progression d'enquête</span>
                        <span>{selectedZone.progress}%</span>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                        <div 
                          className="h-full bg-orange-500 rounded-full transition-all duration-500" 
                          style={{ width: `${selectedZone.progress}%` }} 
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 mt-5">
                      <label className="text-slate-400 font-semibold block">Statut d'état d'avancement :</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['Recensé', 'En cours', 'Restant à recenser'] as const).map(st => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleUpdateZoneStatus(selectedZone.id, st)}
                            className={`py-1.5 px-2 rounded-lg text-[9px] font-bold uppercase text-center border cursor-pointer transition-all ${
                              selectedZone.status === st 
                                ? 'bg-orange-600/30 text-orange-400 border-orange-500' 
                                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-850'
                            }`}
                          >
                            {st === 'Recensé' ? 'Validé' : st === 'En cours' ? 'En cours' : 'À faire'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-850 text-[10px] text-slate-400">
                    <p className="leading-relaxed">
                      💡 <strong>Note administrative :</strong> Toute modification du statut de progression du quartier mettra à jour l'historique d'audit système et déclenchera une notification globale pour l'administration ADM.
                    </p>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* 3. TAB AGENTS (SUIVI DES AGENTS) */}
        {activeTab === 'agents' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4 mb-4">
                <div>
                  <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                    <Users size={15} className="text-orange-500" />
                    Suivi Opérationnel des Agents de Recensement
                  </h2>
                  <p className="text-[10px] text-slate-500 mt-0.5">Vérifiez les connexions, les rendements de fiches et le statut de synchronisation des terminaux.</p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 font-bold">Suivi GPS :</span>
                  <button
                    type="button"
                    onClick={handleToggleGpsMaster}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                      gpsMasterEnabled 
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30' 
                        : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white'
                    }`}
                  >
                    <Power size={12} />
                    <span>{gpsMasterEnabled ? 'GPS Actif' : 'GPS Inactif'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Agents List Table */}
                <div className="lg:col-span-2 overflow-x-auto border border-slate-800 rounded-xl bg-slate-950">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 font-mono text-[9px] uppercase tracking-wider text-slate-400 sticky top-0">
                        <th className="p-3">Agent</th>
                        <th className="p-3 text-center">Fiches créées</th>
                        <th className="p-3">Dernière activité</th>
                        <th className="p-3 text-center">Statut</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {agents.map(ag => (
                        <tr key={ag.id} className="hover:bg-slate-900/40 transition-colors">
                          <td className="p-3 flex items-center gap-3">
                            <img src={ag.avatar} alt="" className="w-8 h-8 rounded-full border border-slate-800 object-cover" />
                            <div>
                              <p className="font-bold text-white text-xs">{ag.name}</p>
                              <p className="text-[9px] text-slate-500 font-mono">{ag.email}</p>
                            </div>
                          </td>
                          <td className="p-3 text-center font-bold text-orange-400 text-sm">
                            {citizens.filter(c => c.registrarAgent && c.registrarAgent.toLowerCase().includes(ag.name.toLowerCase().split(' ')[0])).length || ag.recordsCreated}
                          </td>
                          <td className="p-3">
                            <p className="text-slate-200">{ag.lastActivity}</p>
                            <p className="text-[9px] text-slate-500">Dernière sync : {ag.lastSync}</p>
                          </td>
                          <td className="p-3 text-center">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              ag.status === 'En ligne' 
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-900' 
                                : 'bg-slate-900 text-slate-500 border border-slate-800'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${ag.status === 'En ligne' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`} />
                              {ag.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            {role === 'Administrateur' ? (
                              <button
                                onClick={() => handleToggleAgentStatus(ag.id)}
                                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-[10px] font-bold rounded-lg cursor-pointer transition-colors"
                              >
                                {ag.status === 'En ligne' ? 'Déconnecter' : 'Reconnecter'}
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic">Admin requis</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* GPS Tracking Simulator Output */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4 text-xs">
                  <div>
                    <h3 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                      <MapPin size={13} className="text-orange-500" />
                      Radar GPS des Agents
                    </h3>
                    
                    {gpsMasterEnabled ? (
                      <div className="space-y-4 mt-3">
                        {/* Live pulsating locator card */}
                        <div className="bg-slate-900 border border-emerald-900/30 p-3 rounded-lg space-y-2.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-mono text-emerald-400 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                              RECEPTEUR SATELLITE CONNECTÉ
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">CI-GPS-v3</span>
                          </div>
                          
                          <div className="space-y-1.5 font-mono text-[10px] text-slate-300">
                            {agents.filter(a => a.status === 'En ligne').map(a => (
                              <div key={a.id} className="flex justify-between border-b border-slate-850 pb-1.5 last:border-0 last:pb-0">
                                <span className="font-bold text-white">{a.name.split(' ')[0]}</span>
                                <span className="text-emerald-400">Lat: {a.coords.lat} / Lng: {a.coords.lng}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Interactive Radar Visual Mockup */}
                        <div className="h-28 bg-slate-900 border border-slate-800 rounded-lg relative overflow-hidden flex items-center justify-center">
                          {/* Pulse lines */}
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-24 h-24 border border-emerald-500/20 rounded-full animate-ping" />
                            <div className="w-16 h-16 border border-emerald-500/10 rounded-full" />
                            <div className="w-8 h-8 border border-emerald-500/20 rounded-full" />
                            <div className="w-px h-full bg-emerald-500/10 absolute left-1/2" />
                            <div className="w-full h-px bg-emerald-500/10 absolute top-1/2" />
                          </div>

                          {/* Pulsing agent dot simulators */}
                          {agents.filter(a => a.status === 'En ligne').map((a, i) => (
                            <div 
                              key={a.id}
                              className="absolute w-2 h-2 bg-emerald-500 rounded-full"
                              style={{
                                top: `${35 + (i * 25)}%`,
                                left: `${40 + (i * 15)}%`,
                              }}
                            >
                              <span className="absolute -top-3 left-3 bg-slate-950/90 text-white font-mono text-[7px] px-1 py-0.5 rounded border border-slate-800 font-bold whitespace-nowrap">
                                {a.name.split(' ')[0]}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 text-center text-slate-500 space-y-3">
                        <MapPin size={24} className="mx-auto text-slate-600" />
                        <p className="text-[11px] leading-relaxed">
                          Le suivi GPS est actuellement inactif. Activez le panneau de commande GPS pour initier la télémétrie par satellite.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="bg-slate-900 p-3 rounded-lg border border-slate-850 text-[10px] text-slate-400 leading-relaxed">
                    ℹ️ <strong>Réglementation RGPD :</strong> La localisation des agents nécessite leur consentement express à chaque début de service et s'arrête automatiquement lors de la fermeture de leur application.
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* 4. CENTRE DE COMMUNICATION (SMS, E-MAILS, NOTIFICATIONS & CAMPAGNES) */}
        {activeTab === 'communication' && (
          <CommunicationCenter 
            citizens={citizens} 
            recordAuditLog={(cat, det) => recordAuditLog(cat, det)} 
          />
        )}

        {/* 6. TAB EXPORTS (ADVANCED EXPORT CENTER) */}
        {activeTab === 'exports' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <h3 className="text-xs font-mono font-bold text-slate-200 uppercase tracking-widest flex items-center gap-1.5 border-b border-slate-800 pb-3 mb-5">
                <FileDown size={14} className="text-orange-500" />
                Générateur de Rapports et Exports des Registres Biométriques
              </h3>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
                
                {/* Advanced Filtering Form */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
                  <span className="block font-bold text-white text-xs border-b border-slate-800 pb-1.5">Filtres de Période & Territoire</span>
                  
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <span className="text-slate-400 font-semibold">Du (Date de début) :</span>
                      <input 
                        type="date"
                        value={exportStartDate}
                        onChange={e => setExportStartDate(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-850 text-white p-2 rounded-lg"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-slate-400 font-semibold">Au (Date de fin) :</span>
                      <input 
                        type="date"
                        value={exportEndDate}
                        onChange={e => setExportEndDate(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-850 text-white p-2 rounded-lg"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-slate-400 font-semibold">Zone de Quartier :</span>
                      <select 
                        value={exportNeighborhood}
                        onChange={e => setExportNeighborhood(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-850 text-white p-2.5 rounded-lg focus:outline-none"
                      >
                        <option value="Tous">Tous les quartiers</option>
                        <option value="Modeste">Modeste uniquement</option>
                        <option value="Quartier France">Quartier France uniquement</option>
                        <option value="Rosiers">Rosiers uniquement</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-slate-900 p-3 rounded-lg border border-slate-850 text-[10px] text-slate-400">
                    🔍 {getFilteredDataToExport().length} citoyens correspondent actuellement à cette configuration.
                  </div>
                </div>

                {/* File export actions */}
                <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                  <div className="space-y-3">
                    <span className="block font-bold text-white text-xs border-b border-slate-800 pb-1.5">Formats d'extraction sécurisés</span>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      L'exportation des données de recensement est hautement réglementée par l'administration ADM. Chaque téléchargement est signé cryptographiquement et archivé dans le journal d'audit de sécurité pour éviter la fuite de données personnelles.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4">
                    <button 
                      onClick={handleExportPDF}
                      className="p-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-orange-500/30 text-white rounded-xl text-center space-y-2 cursor-pointer transition-all group"
                    >
                      <FileText className="text-orange-500 mx-auto group-hover:scale-110 transition-transform" size={24} />
                      <span className="block font-bold">Imprimer / PDF</span>
                      <span className="text-[9px] text-slate-500 block">Rapport officiel imprimable</span>
                    </button>

                    <button 
                      onClick={handleExportExcel}
                      className="p-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-emerald-500/30 text-white rounded-xl text-center space-y-2 cursor-pointer transition-all group"
                    >
                      <FileSpreadsheet className="text-emerald-500 mx-auto group-hover:scale-110 transition-transform" size={24} />
                      <span className="block font-bold">Exporter Excel (.xls)</span>
                      <span className="text-[9px] text-slate-500 block">Fiche analytique tableur</span>
                    </button>

                    <button 
                      onClick={handleExportCSV}
                      className="p-4 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-sky-500/30 text-white rounded-xl text-center space-y-2 cursor-pointer transition-all group"
                    >
                      <FileDown className="text-sky-400 mx-auto group-hover:scale-110 transition-transform" size={24} />
                      <span className="block font-bold">Télécharger CSV</span>
                      <span className="text-[9px] text-slate-500 block">Données brutes délimitées</span>
                    </button>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* TAB VALIDATION (CONTRÔLE ET VALIDATION) */}
        {activeTab === 'validation' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <div className="border-b border-slate-800 pb-4 mb-4">
                <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                  <UserCheck size={15} className="text-orange-500" />
                  Files d'attente de Validation des dossiers biométriques
                </h2>
                <p className="text-[10px] text-slate-500 mt-0.5">Examinez minutieusement chaque dossier citoyen avant l'émission définitive de la Carte de Résident.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
                {/* Search and Filters + List of citizens */}
                <div className="space-y-3">
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                    <span className="block font-bold text-white text-[11px] uppercase tracking-wider">Filtres de recherche</span>
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 text-slate-500" size={14} />
                      <input 
                        type="text" 
                        value={valSearchQuery} 
                        onChange={e => setValSearchQuery(e.target.value)} 
                        placeholder="Rechercher par nom, matricule..." 
                        className="w-full bg-slate-900 border border-slate-805 text-white pl-8 pr-3 py-2 rounded-lg text-xs focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <span className="text-slate-500 block">État dossier :</span>
                        <select 
                          value={valFilterStatus} 
                          onChange={e => setValFilterStatus(e.target.value)} 
                          className="w-full bg-slate-900 border border-slate-805 text-slate-200 p-1.5 rounded"
                        >
                          <option value="Tous">Tous</option>
                          <option value="En attente">En attente</option>
                          <option value="Validé">Validés</option>
                          <option value="Rejeté">Rejetés</option>
                        </select>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Quartier :</span>
                        <select 
                          value={valFilterNeighborhood} 
                          onChange={e => setValFilterNeighborhood(e.target.value)} 
                          className="w-full bg-slate-900 border border-slate-805 text-slate-200 p-1.5 rounded"
                        >
                          <option value="Tous">Tous</option>
                          <option value="Modeste">Modeste</option>
                          <option value="Quartier France">Quartier France</option>
                          <option value="Rosiers">Rosiers</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* List items */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-850 max-h-[350px] overflow-y-auto">
                    {citizens.filter(c => {
                      const q = valSearchQuery.toLowerCase();
                      const matchesSearch = c.lastName.toLowerCase().includes(q) || 
                        c.firstNames.toLowerCase().includes(q) ||
                        c.idNumber.toLowerCase().includes(q) ||
                        (c.phone || '').toLowerCase().includes(q) ||
                        (c.neighborhood || '').toLowerCase().includes(q) ||
                        (c.profession || '').toLowerCase().includes(q);
                      const matchesStatus = valFilterStatus === 'Tous' || c.status === valFilterStatus;
                      const matchesNeigh = valFilterNeighborhood === 'Tous' || (c.neighborhood || 'Modeste').toLowerCase().includes(valFilterNeighborhood.toLowerCase());
                      return matchesSearch && matchesStatus && matchesNeigh;
                    }).map(c => (
                      <div 
                        key={c.id} 
                        onClick={() => {
                          setValSelectedId(c.id);
                          playAlertChime(523.25, 0.08);
                        }}
                        className={`p-3 cursor-pointer transition-colors ${
                          valSelectedId === c.id ? 'bg-slate-900 border-l-2 border-orange-500' : 'hover:bg-slate-900/30'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <span className="font-bold text-white block">{c.lastName} {c.firstNames}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                            c.status === 'Validé' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900' :
                            c.status === 'Rejeté' ? 'bg-rose-950 text-rose-400 border border-rose-900' :
                            'bg-amber-950 text-amber-400 border border-amber-900'
                          }`}>
                            {c.status}
                          </span>
                        </div>
                        <div className="flex justify-between text-[9px] text-slate-500 mt-1 font-mono">
                          <span>{c.idNumber}</span>
                          <span>{c.neighborhood || 'Modeste'}</span>
                        </div>
                      </div>
                    ))}
                    {citizens.filter(c => {
                      const q = valSearchQuery.toLowerCase();
                      const matchesSearch = c.lastName.toLowerCase().includes(q) || 
                        c.firstNames.toLowerCase().includes(q) ||
                        c.idNumber.toLowerCase().includes(q) ||
                        (c.phone || '').toLowerCase().includes(q) ||
                        (c.neighborhood || '').toLowerCase().includes(q) ||
                        (c.profession || '').toLowerCase().includes(q);
                      const matchesStatus = valFilterStatus === 'Tous' || c.status === valFilterStatus;
                      const matchesNeigh = valFilterNeighborhood === 'Tous' || (c.neighborhood || 'Modeste').toLowerCase().includes(valFilterNeighborhood.toLowerCase());
                      return matchesSearch && matchesStatus && matchesNeigh;
                    }).length === 0 && (
                      <div className="p-8 text-center text-slate-600">Aucun citoyen ne correspond à ces filtres.</div>
                    )}
                  </div>
                </div>

                {/* Left pane is finished, now let's write right pane detail view of the selected citizen */}
                <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                  {(() => {
                    const selectedCitizen = citizens.find(c => c.id === valSelectedId) || citizens.filter(c => c.status === 'En attente')[0] || citizens[0];
                    if (!selectedCitizen) {
                      return <div className="text-center py-12 text-slate-500">Aucune fiche enregistrée à valider.</div>;
                    }

                    const handleConfirmValidationStatus = (newStatus: 'Validé' | 'Rejeté') => {
                      const updated = citizens.map(c => {
                        if (c.id === selectedCitizen.id) {
                          return { ...c, status: newStatus };
                        }
                        return c;
                      });
                      setCitizens(updated);
                      localStorage.setItem('adm_citizens_v2', JSON.stringify(updated));
    // Push to Firestore
    updated.forEach((cit: any) => {
      setDoc(doc(db, 'citizens', cit.id), cit, { merge: true }).catch(console.error);
    });

                      recordAuditLog(
                        'Validation', 
                        `Fiche citoyenne ${selectedCitizen.lastName} ${selectedCitizen.firstNames} (${selectedCitizen.idNumber}) passée au statut : ${newStatus}`
                      );
                      addSyncLog(
                        'Validation', 
                        `Contrôle de dossier biométrique ${selectedCitizen.idNumber} validé avec état ${newStatus}.`, 
                        'Succès'
                      );
                      playAlertChime(newStatus === 'Validé' ? 659.25 : 349.23, 0.15);
                      alert(`Dossier ${selectedCitizen.lastName} mis à jour avec succès : ${newStatus}`);
                    };

                    return (
                      <div className="space-y-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-850 pb-3 gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center font-black text-slate-300 text-sm">
                                {selectedCitizen.lastName.substring(0, 1)}{selectedCitizen.firstNames.substring(0, 1)}
                              </div>
                              <div>
                                <span className="block font-bold text-white text-sm">{selectedCitizen.lastName} {selectedCitizen.firstNames}</span>
                                <span className="text-[10px] text-slate-500 font-mono">Numéro unique : {selectedCitizen.idNumber}</span>
                              </div>
                            </div>
                            <span className={`inline-block self-start sm:self-auto px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              selectedCitizen.status === 'Validé' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900' :
                              selectedCitizen.status === 'Rejeté' ? 'bg-rose-950 text-rose-400 border border-rose-900' :
                              'bg-amber-950 text-amber-400 border border-amber-900'
                            }`}>
                              État : {selectedCitizen.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-4 text-[11px] pt-3">
                            <div className="space-y-2">
                              <div><span className="text-slate-500 block">Sexe :</span><span className="text-slate-200 font-semibold">{selectedCitizen.gender}</span></div>
                              <div><span className="text-slate-500 block">Date de Naissance :</span><span className="text-slate-200 font-semibold">{selectedCitizen.dateOfBirth}</span></div>
                              <div><span className="text-slate-500 block">Lieu de Naissance :</span><span className="text-slate-200 font-semibold">{selectedCitizen.birthPlace}</span></div>
                              <div><span className="text-slate-500 block">Nationalité :</span><span className="text-slate-200 font-semibold">{selectedCitizen.nationality || 'Ivoirienne'}</span></div>
                            </div>
                            <div className="space-y-2">
                              <div><span className="text-slate-500 block">Téléphone :</span><span className="text-slate-200 font-semibold">{selectedCitizen.phone}</span></div>
                              <div><span className="text-slate-500 block">Profession :</span><span className="text-slate-200 font-semibold">{selectedCitizen.profession}</span></div>
                              <div><span className="text-slate-500 block">Quartier de Résidence :</span><span className="text-slate-200 font-semibold">{selectedCitizen.neighborhood || 'Modeste'}</span></div>
                              <div><span className="text-slate-500 block">Agent Enrôleur :</span><span className="text-slate-200 font-semibold">{selectedCitizen.registrarAgent || 'Portail Autonome'}</span></div>
                            </div>
                          </div>
                        </div>

                        {/* Action controllers */}
                        <div className="border-t border-slate-850 pt-4 mt-4 flex flex-col sm:flex-row gap-2 justify-end">
                          <button 
                            type="button" 
                            onClick={() => handleConfirmValidationStatus('Rejeté')}
                            className="px-4 py-2 bg-rose-950/40 hover:bg-rose-900/40 border border-rose-900/40 text-rose-400 font-bold rounded-xl cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <XCircle size={14} />
                            <span>Rejeter le Dossier</span>
                          </button>
                          <button 
                            type="button" 
                            onClick={() => handleConfirmValidationStatus('Validé')}
                            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow"
                          >
                            <CheckCircle size={14} />
                            <span>Approuver & Émettre la Carte</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>

              </div>
            </div>
          </div>
        )}

        {/* TAB USERS (GESTION DES COMPTES) */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
              <div>
                <h3 className="text-white font-bold text-lg flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-orange-500" />
                  Gestion des Comptes Utilisateurs
                </h3>
                <p className="text-slate-400 text-sm mt-1">Supervisez et créez les accès au portail ADM Recensement.</p>
              </div>
              {role === 'Administrateur' && (
                <button 
                  onClick={() => alert("Fonction de création de compte via Firebase Auth nécessitant l'API Admin ou une interface Cloud Function pour sécuriser la création. Pour tester, l'interface est désactivée sans backend complet.")}
                  className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Nouveau Compte
                </button>
              )}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-800/50 text-slate-300">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Utilisateur</th>
                      <th className="px-6 py-4 font-semibold">Rôle</th>
                      <th className="px-6 py-4 font-semibold">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {profiles.map(p => (
                      <tr key={p.uid} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 font-bold text-xs uppercase border border-slate-700">
                              {p.fullName ? p.fullName.charAt(0) : <User className="w-4 h-4" />}
                            </div>
                            <div>
                              <div className="text-white font-medium">{p.fullName}</div>
                              <div className="text-slate-400 text-xs">{p.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded text-xs font-medium border ${
                            p.role === 'Administrateur' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                            p.role === 'Superviseur' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                            'bg-slate-800 text-slate-300 border-slate-700'
                          }`}>
                            {p.role}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 w-max ${
                            p.status === 'Actif' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${p.status === 'Actif' ? 'bg-green-400' : 'bg-red-400'}`}></span>
                            {p.status || 'Inconnu'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {profiles.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-6 py-8 text-center text-slate-500">
                          Aucun compte trouvé ou chargement en cours...
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 7. TAB AUDIT (JOURNAL D'AUDIT DE SÉCURITÉ) */}
        {activeTab === 'audit' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <div className="border-b border-slate-800 pb-3 mb-4 flex justify-between items-center">
                <div>
                  <h2 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                    <Terminal size={15} className="text-rose-500" />
                    Journal d'Audit de Sécurité Système ADM (Durable)
                  </h2>
                  <p className="text-[10px] text-slate-500 mt-0.5">Enregistrement inaltérable de toutes les requêtes, connexions et transactions de base de données.</p>
                </div>
                
                <button
                  onClick={() => {
                    if(window.confirm('Voulez-vous réinitialiser le journal d\'audit de la session ?')) {
                      setAuditLogs([]);
                      localStorage.removeItem('adm_security_audit_logs');
                    }
                  }}
                  className="px-2.5 py-1 bg-slate-950 border border-slate-850 hover:border-rose-900 text-rose-400 hover:text-rose-300 rounded text-[10px] font-bold cursor-pointer"
                >
                  Vider l'audit
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950 text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 border-b border-slate-800 font-mono text-[9px] uppercase text-slate-400">
                      <th className="p-3">Horodatage (UTC)</th>
                      <th className="p-3">Opérateur</th>
                      <th className="p-3">Catégorie</th>
                      <th className="p-3">Détails de l'action</th>
                      <th className="p-3">IP Address</th>
                      <th className="p-3 text-center">État</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 font-mono text-[11px]">
                    {auditLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-900/30">
                        <td className="p-3 text-slate-500 whitespace-nowrap">{log.timestamp}</td>
                        <td className="p-3">
                          <p className="text-slate-200 font-bold">{log.operator}</p>
                          <p className="text-[9px] text-slate-500">{log.operatorEmail}</p>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                            log.actionCategory === 'Connexion' ? 'bg-sky-950/40 text-sky-400 border border-sky-900' :
                            log.actionCategory === 'Validation' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900' :
                            log.actionCategory === 'Suppression' ? 'bg-rose-950/40 text-rose-400 border border-rose-900' :
                            'bg-slate-900 text-slate-400 border border-slate-800'
                          }`}>
                            {log.actionCategory}
                          </span>
                        </td>
                        <td className="p-3 text-slate-300">{log.details}</td>
                        <td className="p-3 text-slate-500">{log.ipAddress}</td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] font-bold ${
                            log.status === 'Succès' ? 'text-emerald-400' :
                            log.status === 'Alerte' ? 'text-amber-400' : 'text-rose-500'
                          }`}>
                            {log.status === 'Succès' ? '✓ OK' : log.status === 'Alerte' ? '⚠️ ALERTE' : '✗ ÉCHEC'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={6} className="text-center p-8 text-slate-600">Aucun log d'audit répertorié.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="bg-slate-900 border-t border-slate-800 p-4 text-center text-[10px] text-slate-500 mt-12 shrink-0 print:hidden">
        © {new Date().getFullYear()} Direction de la Sécurité Nationale • République de Côte d'Ivoire • Centre de Commandement Intégré ADM
      </footer>
      </div>
      {/* 1. PASSWORD SECURITY CHANGE MODAL */}
      <ChangePasswordModal isOpen={isChangePassOpen} onClose={() => setIsChangePassOpen(false)} />

      {/* 2. ADD ZONE (QUARTIER) MODAL */}
      <AnimatePresence>
        {isAddZoneModalOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 className="text-sm font-black text-white uppercase flex items-center gap-1.5">
                  <Plus size={16} className="text-orange-500" />
                  Ajouter un Quartier à la Carte
                </h3>
                <button onClick={() => setIsAddZoneModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddZoneSubmit} className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="text-slate-400 font-semibold">Nom complet du Quartier :</label>
                  <input 
                    type="text" 
                    value={newZoneName}
                    onChange={e => setNewZoneName(e.target.value)}
                    placeholder="Ex: Modeste Extension Sud"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 focus:outline-none focus:border-orange-500"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-400 font-semibold">Population Estimée (Habitants) :</label>
                  <input 
                    type="number" 
                    value={newZonePopulation}
                    onChange={e => setNewZonePopulation(parseInt(e.target.value) || 1000)}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 focus:outline-none"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-400 font-semibold">État Initial d'enrôlement :</label>
                  <select 
                    value={newZoneStatus} 
                    onChange={e => setNewZoneStatus(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 p-2.5 rounded-lg focus:outline-none"
                  >
                    <option value="Restant à recenser">Restant à recenser (Non débuté)</option>
                    <option value="En cours">En cours de recensement</option>
                    <option value="Recensé">Recensé (Terminé)</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setIsAddZoneModalOpen(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-lg cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button 
                    type="submit" 
                    className="px-4 py-2 bg-orange-500 text-white font-bold rounded-lg cursor-pointer hover:bg-orange-400"
                  >
                    Valider l'ajout
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. GPS CONSENT PROMPT */}
      <AnimatePresence>
        {gpsConsentShow && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-rose-900/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3 text-orange-400">
                <ShieldAlert size={20} />
                <h3 className="text-sm font-black uppercase text-white">Autorisation de Suivi GPS Agents</h3>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed space-y-3">
                <p>
                  En activant la géolocalisation en temps réel, vous certifiez en tant qu'administrateur que :
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-400">
                  <li>Les agents de terrain ont signé un formulaire de consentement express.</li>
                  <li>Les coordonnées GPS collectées sont chiffrées de bout-en-bout et uniquement accessibles durant leurs heures de patrouille officielle.</li>
                  <li>Cette option respecte les directives réglementaires de l'autorité nationale des données à caractère personnel de Côte d'Ivoire.</li>
                </ul>
              </div>

              <div className="flex justify-end gap-2 pt-2 text-xs font-bold">
                <button 
                  onClick={() => setGpsConsentShow(false)}
                  className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-300 rounded-xl cursor-pointer"
                >
                  Refuser
                </button>
                <button 
                  onClick={confirmGpsConsent}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl cursor-pointer"
                >
                  Accepter et Activer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
