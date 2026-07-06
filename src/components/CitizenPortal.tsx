import React, { useState } from 'react';
import { 
  Globe, UserCheck, QrCode, ClipboardCheck, ArrowLeft, 
  Search, Lock, AlertTriangle, FileText, CheckCircle2, 
  Edit, Shield, Download, Camera, Check, RefreshCw, X,
  Clock, MessageSquare, BellOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CitizenRecord } from '../types';
import { getADMLogo } from './LogoConfig';
import { ResidentCard } from './ResidentCard';
import { 
  DISTRICTS, 
  DEFAULT_DISTRICT, 
  DEFAULT_REGION, 
  DEFAULT_DEPARTMENT, 
  DEFAULT_SUB_PREFECTURE, 
  DEFAULT_COMMUNE, 
  DEFAULT_QUARTIER 
} from '../data/locations';

interface CitizenPortalProps {
  citizens: CitizenRecord[];
  setCitizens: React.Dispatch<React.SetStateAction<CitizenRecord[]>>;
  isOnline: boolean;
  addSyncLog: (action: string, details: string, status: 'Succès' | 'En attente' | 'Erreur') => void;
}

export const CitizenPortal: React.FC<CitizenPortalProps> = ({
  citizens,
  setCitizens,
  isOnline,
  addSyncLog
}) => {
  // Navigation & Sub-views
  const [activeStep, setActiveStep] = useState<'landing' | 'new_form' | 'receipt' | 'search' | 'edit_form'>('landing');
  const [receiptTab, setReceiptTab] = useState<'receipt' | 'card'>('receipt');
  
  // Security PIN and record tracking
  const [pinCode, setPinCode] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');
  const [searchId, setSearchId] = useState<string>('');
  const [searchError, setSearchError] = useState<string>('');
  const [selectedCitizen, setSelectedCitizen] = useState<CitizenRecord | null>(null);

  // Contact ADM modal states
  const [isContactOpen, setIsContactOpen] = useState<boolean>(false);
  const [contactName, setContactName] = useState<string>('');
  const [contactEmail, setContactEmail] = useState<string>('');
  const [contactSubject, setContactSubject] = useState<string>('Assistance Recensement');
  const [contactMessage, setContactMessage] = useState<string>('');
  const [contactSuccess, setContactSuccess] = useState<boolean>(false);

  // Math CAPTCHA states
  const [captchaValue1, setCaptchaValue1] = useState<number>(() => Math.floor(Math.random() * 8) + 2);
  const [captchaValue2, setCaptchaValue2] = useState<number>(() => Math.floor(Math.random() * 8) + 2);
  const [captchaUserAnswer, setCaptchaUserAnswer] = useState<string>('');

  const generateCaptcha = () => {
    setCaptchaValue1(Math.floor(Math.random() * 8) + 2);
    setCaptchaValue2(Math.floor(Math.random() * 8) + 2);
    setCaptchaUserAnswer('');
  };

  // Form Field states for citizens
  const [lastName, setLastName] = useState<string>('');
  const [firstNames, setFirstNames] = useState<string>('');
  const [gender, setGender] = useState<string>('Masculin');
  const [dateOfBirth, setDateOfBirth] = useState<string>('');
  const [birthPlace, setBirthPlace] = useState<string>('');
  const [nationality, setNationality] = useState<string>('Ivoirienne');
  const [maritalStatus, setMaritalStatus] = useState<string>('Célibataire');
  const [address, setAddress] = useState<string>('');
  const [profession, setProfession] = useState<string>('');
  const [educationLevel, setEducationLevel] = useState<string>('Universitaire');
  const [primaryActivity, setPrimaryActivity] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [documentType, setDocumentType] = useState<string>('CNI');
  const [documentNumber, setDocumentNumber] = useState<string>('');
  const [region, setRegion] = useState<string>(DEFAULT_REGION);

  // Official Côte d'Ivoire location hierarchy states
  const [selectedDistrict, setSelectedDistrict] = useState<string>(DEFAULT_DISTRICT);
  const [selectedRegion, setSelectedRegion] = useState<string>(DEFAULT_REGION);
  const [selectedDepartment, setSelectedDepartment] = useState<string>(DEFAULT_DEPARTMENT);
  const [selectedSubPrefecture, setSelectedSubPrefecture] = useState<string>(DEFAULT_SUB_PREFECTURE);
  const [selectedCommune, setSelectedCommune] = useState<string>(DEFAULT_COMMUNE);
  const [selectedQuartier, setSelectedQuartier] = useState<string>(DEFAULT_QUARTIER);

  // Cascading location handlers
  const handleDistrictChange = (districtName: string) => {
    setSelectedDistrict(districtName);
    const dist = DISTRICTS.find(d => d.name === districtName);
    if (dist && dist.regions.length > 0) {
      const reg = dist.regions[0];
      setSelectedRegion(reg.name);
      setRegion(reg.name);
      if (reg.departments.length > 0) {
        const dep = reg.departments[0];
        setSelectedDepartment(dep.name);
        if (dep.subPrefectures.length > 0) {
          const sp = dep.subPrefectures[0];
          setSelectedSubPrefecture(sp.name);
          if (sp.communes.length > 0) {
            const com = sp.communes[0];
            setSelectedCommune(com.name);
            if (com.neighborhoods.length > 0) {
              setSelectedQuartier(com.neighborhoods[0]);
            }
          }
        }
      }
    }
  };

  const handleRegionChange = (regionName: string) => {
    setSelectedRegion(regionName);
    setRegion(regionName);
    const dist = DISTRICTS.find(d => d.name === selectedDistrict);
    const reg = dist?.regions.find(r => r.name === regionName);
    if (reg && reg.departments.length > 0) {
      const dep = reg.departments[0];
      setSelectedDepartment(dep.name);
      if (dep.subPrefectures.length > 0) {
        const sp = dep.subPrefectures[0];
        setSelectedSubPrefecture(sp.name);
        if (sp.communes.length > 0) {
          const com = sp.communes[0];
          setSelectedCommune(com.name);
          if (com.neighborhoods.length > 0) {
            setSelectedQuartier(com.neighborhoods[0]);
          }
        }
      }
    }
  };

  const handleDepartmentChange = (depName: string) => {
    setSelectedDepartment(depName);
    const dist = DISTRICTS.find(d => d.name === selectedDistrict);
    const reg = dist?.regions.find(r => r.name === selectedRegion);
    const dep = reg?.departments.find(d => d.name === depName);
    if (dep && dep.subPrefectures.length > 0) {
      const sp = dep.subPrefectures[0];
      setSelectedSubPrefecture(sp.name);
      if (sp.communes.length > 0) {
        const com = sp.communes[0];
        setSelectedCommune(com.name);
        if (com.neighborhoods.length > 0) {
          setSelectedQuartier(com.neighborhoods[0]);
        }
      }
    }
  };

  const handleSubPrefectureChange = (spName: string) => {
    setSelectedSubPrefecture(spName);
    const dist = DISTRICTS.find(d => d.name === selectedDistrict);
    const reg = dist?.regions.find(r => r.name === selectedRegion);
    const dep = reg?.departments.find(d => d.name === selectedDepartment);
    const sp = dep?.subPrefectures.find(s => s.name === spName);
    if (sp && sp.communes.length > 0) {
      const com = sp.communes[0];
      setSelectedCommune(com.name);
      if (com.neighborhoods.length > 0) {
        setSelectedQuartier(com.neighborhoods[0]);
      }
    }
  };

  const handleCommuneChange = (comName: string) => {
    setSelectedCommune(comName);
    const dist = DISTRICTS.find(d => d.name === selectedDistrict);
    const reg = dist?.regions.find(r => r.name === selectedRegion);
    const dep = reg?.departments.find(d => d.name === selectedDepartment);
    const sp = dep?.subPrefectures.find(s => s.name === selectedSubPrefecture);
    const com = sp?.communes.find(c => c.name === comName);
    if (com && com.neighborhoods.length > 0) {
      setSelectedQuartier(com.neighborhoods[0]);
    }
  };

  const [citizenPin, setCitizenPin] = useState<string>(''); // 4-digit security PIN code
  const [smsConsent, setSmsConsent] = useState<boolean>(false); // SMS Consent
  const [photoUrl, setPhotoUrl] = useState<string>('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop');

  // Photo avatars presets for citizens
  const avatarPresets = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&h=120&fit=crop',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&h=120&fit=crop',
    'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&h=120&fit=crop'
  ];

  // QR Scanner simulation state
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [scannerNotice, setScannerNotice] = useState<string>('');
  const [successAnimation, setSuccessAnimation] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Reset Form helper
  const resetForm = () => {
    setLastName('');
    setFirstNames('');
    setGender('Masculin');
    setDateOfBirth('');
    setBirthPlace('');
    setNationality('Ivoirienne');
    setMaritalStatus('Célibataire');
    setAddress('');
    setProfession('');
    setEducationLevel('Universitaire');
    setPrimaryActivity('');
    setPhone('');
    setEmail('');
    setDocumentType('CNI');
    setDocumentNumber('');
    setRegion(DEFAULT_REGION);
    setSelectedDistrict(DEFAULT_DISTRICT);
    setSelectedRegion(DEFAULT_REGION);
    setSelectedDepartment(DEFAULT_DEPARTMENT);
    setSelectedSubPrefecture(DEFAULT_SUB_PREFECTURE);
    setSelectedCommune(DEFAULT_COMMUNE);
    setSelectedQuartier(DEFAULT_QUARTIER);
    setCitizenPin('');
    setSmsConsent(false);
    setFormErrors({});
    setSelectedCitizen(null);
    generateCaptcha();
  };

  // Pre-fill form for editing
  const prefillForm = (record: CitizenRecord) => {
    setLastName(record.lastName);
    setFirstNames(record.firstNames);
    setGender(record.gender);
    setDateOfBirth(record.dateOfBirth);
    setBirthPlace(record.birthPlace);
    setNationality(record.nationality);
    setMaritalStatus(record.maritalStatus);
    setAddress(record.address);
    setProfession(record.profession);
    setEducationLevel(record.educationLevel);
    setPrimaryActivity(record.primaryActivity);
    setPhone(record.phone);
    setEmail(record.email);
    setDocumentType(record.documentType);
    setDocumentNumber(record.documentNumber);
    setRegion(record.region || DEFAULT_REGION);
    setPhotoUrl(record.photoUrl);

    // Set official Côte d'Ivoire location states
    setSelectedDistrict(record.district || DEFAULT_DISTRICT);
    setSelectedRegion(record.region || DEFAULT_REGION);
    setSelectedDepartment(record.department || DEFAULT_DEPARTMENT);
    setSelectedSubPrefecture(record.subPrefecture || DEFAULT_SUB_PREFECTURE);
    setSelectedCommune(record.city || DEFAULT_COMMUNE);
    setSelectedQuartier(record.neighborhood || DEFAULT_QUARTIER);
    
    // Extract PIN from QR if formatted
    let extractedPin = '';
    if (record.qrCodeData && record.qrCodeData.includes('|PIN:')) {
      extractedPin = record.qrCodeData.split('|PIN:')[1]?.split('|')[0] || '';
    }
    setCitizenPin(extractedPin || '1234');
    setSmsConsent(record.smsConsent ?? false);
    setSelectedCitizen(record);
    setFormErrors({});
  };

  // Form Validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!lastName.trim()) errors.lastName = 'Le nom est obligatoire';
    if (!firstNames.trim()) errors.firstNames = 'Les prénoms sont obligatoires';
    if (!dateOfBirth) errors.dateOfBirth = 'La date de naissance est obligatoire';
    if (!birthPlace.trim()) errors.birthPlace = 'Le lieu de naissance est obligatoire';
    if (!address.trim()) errors.address = 'L\'adresse est obligatoire';
    
    // Auto-verify telephone number format (must be 10 digits clean)
    const cleanPhone = phone.replace(/\D/g, '');
    if (!phone.trim()) {
      errors.phone = 'Le numéro de téléphone est obligatoire';
    } else if (cleanPhone.length !== 10) {
      errors.phone = 'Format de téléphone incorrect. Le numéro de Côte d\'Ivoire doit comporter 10 chiffres (ex: 07 07 01 02 03).';
    }

    if (!email.trim()) {
      errors.email = 'L\'adresse e-mail est obligatoire';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Format d\'adresse e-mail invalide';
    }

    // Auto-verify ID document format (CNI, Passeport, etc. must be alphanumeric)
    if (documentType !== 'Aucun') {
      const docNumClean = documentNumber.trim();
      if (!docNumClean) {
        errors.documentNumber = 'Le numéro de pièce est obligatoire';
      } else if (docNumClean.length < 5) {
        errors.documentNumber = 'Le numéro de pièce d\'identité doit comporter au moins 5 caractères.';
      } else if (!/^[A-Za-z0-9-]+$/.test(docNumClean)) {
        errors.documentNumber = 'Le numéro de pièce d\'identité doit être composé uniquement de lettres, chiffres ou tirets.';
      }
    }

    if (!citizenPin.trim()) {
      errors.citizenPin = 'Le code PIN de sécurité est obligatoire';
    } else if (!/^\d{4}$/.test(citizenPin)) {
      errors.citizenPin = 'Le PIN doit être composé de 4 chiffres exactement';
    }

    // Duplicate Prevention: check if phone or document number is already used by another citizen
    const phoneNormalized = phone.trim().replace(/\s+/g, '');
    const isPhoneDuplicate = citizens.some(c => 
      c.id !== (selectedCitizen?.id || '') && 
      c.phone.trim().replace(/\s+/g, '') === phoneNormalized
    );
    if (isPhoneDuplicate) {
      errors.phone = 'Ce numéro de téléphone est déjà enregistré pour un autre citoyen ADM. Les doublons sont interdits.';
    }

    if (documentType !== 'Aucun' && documentNumber.trim()) {
      const docNormalized = documentNumber.trim().toUpperCase().replace(/\s+/g, '');
      const isDocDuplicate = citizens.some(c => 
        c.id !== (selectedCitizen?.id || '') && 
        c.documentType !== 'Aucun' &&
        c.documentNumber.trim().toUpperCase().replace(/\s+/g, '') === docNormalized
      );
      if (isDocDuplicate) {
        errors.documentNumber = 'Ce numéro de pièce d\'identité est déjà enregistré pour un autre citoyen ADM.';
      }
    }

    // Protect against bots with a math CAPTCHA
    const expectedAnswer = captchaValue1 + captchaValue2;
    if (!captchaUserAnswer.trim()) {
      errors.captcha = 'Veuillez résoudre l\'équation de sécurité (anti-robot).';
    } else if (parseInt(captchaUserAnswer) !== expectedAnswer) {
      errors.captcha = 'Réponse de sécurité (CAPTCHA) incorrecte. Veuillez réessayer.';
      generateCaptcha();
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle Form Submission (New Enrolment)
  const handleNewEnrolmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const generatedIdNumber = 'ADM-CI-' + Math.floor(100000 + Math.random() * 900000);
    const newRecord: CitizenRecord = {
      id: 'cit-' + Date.now(),
      lastName: lastName.toUpperCase(),
      firstNames,
      fullName: `${lastName.toUpperCase()} ${firstNames}`,
      gender,
      dateOfBirth,
      birthPlace,
      nationality,
      maritalStatus,
      address,
      profession,
      educationLevel,
      primaryActivity,
      phone,
      email,
      documentType,
      documentNumber,
      photoUrl,
      registrationDate: new Date().toISOString().split('T')[0],
      registrarAgent: 'Portail Citoyen Libre-Service',
      status: 'En attente', // Production initial status
      observations: '',
      idNumber: generatedIdNumber,
      region: selectedRegion,
      qrCodeData: `ADM-SECURE|ID:${generatedIdNumber}|NAME:${lastName.toUpperCase()} ${firstNames}|PIN:${citizenPin}|REG:${selectedQuartier}`,
      syncStatus: isOnline ? 'synced' : 'pending',
      createdAt: new Date().toISOString(),
      smsConsent,
      country: "Côte d'Ivoire",
      district: selectedDistrict,
      department: selectedDepartment,
      subPrefecture: selectedSubPrefecture,
      city: selectedCommune,
      neighborhood: selectedQuartier
    };

    setCitizens(prev => [newRecord, ...prev]);
    setSelectedCitizen(newRecord);
    addSyncLog(
      'Autorescription', 
      `Nouveau citoyen ${newRecord.fullName} enregistré via le Portail Web Public. Matricule: ${generatedIdNumber}`, 
      isOnline ? 'Succès' : 'En attente'
    );

    setSuccessAnimation(true);
    setTimeout(() => {
      setSuccessAnimation(false);
      setActiveStep('receipt');
    }, 1500);
  };

  // Handle Modification Submission
  const handleEditEnrolmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || !selectedCitizen) return;

    if (selectedCitizen.status === 'Validé') {
      alert('Erreur: Ce dossier a été validé et ne peut plus être modifié.');
      return;
    }

    const updatedRecord: CitizenRecord = {
      ...selectedCitizen,
      lastName: lastName.toUpperCase(),
      firstNames,
      fullName: `${lastName.toUpperCase()} ${firstNames}`,
      gender,
      dateOfBirth,
      birthPlace,
      nationality,
      maritalStatus,
      address,
      profession,
      educationLevel,
      primaryActivity,
      phone,
      email,
      documentType,
      documentNumber,
      photoUrl,
      region: selectedRegion,
      qrCodeData: `ADM-SECURE|ID:${selectedCitizen.idNumber}|NAME:${lastName.toUpperCase()} ${firstNames}|PIN:${citizenPin}|REG:${selectedQuartier}`,
      syncStatus: isOnline ? 'synced' : 'pending',
      smsConsent,
      country: "Côte d'Ivoire",
      district: selectedDistrict,
      department: selectedDepartment,
      subPrefecture: selectedSubPrefecture,
      city: selectedCommune,
      neighborhood: selectedQuartier
    };

    setCitizens(prev => prev.map(c => c.id === selectedCitizen.id ? updatedRecord : c));
    setSelectedCitizen(updatedRecord);
    addSyncLog(
      'Mise à jour Citoyen', 
      `Dossier ${updatedRecord.fullName} modifié par le citoyen via le Portail Web. Statut: En attente`, 
      isOnline ? 'Succès' : 'En attente'
    );

    setSuccessAnimation(true);
    setTimeout(() => {
      setSuccessAnimation(false);
      setActiveStep('receipt');
    }, 1500);
  };

  // Search Application by Registration ID or Phone Number
  const handleSearchAndAccess = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    setPinError('');

    const query = searchId.trim();
    if (!query) {
      setSearchError('Veuillez saisir votre numéro d\'enregistrement ADM ou votre numéro de téléphone.');
      return;
    }

    const cleanQuery = query.replace(/\D/g, '');

    const found = citizens.find(c => {
      const matchId = c.idNumber.toLowerCase().trim() === query.toLowerCase();
      // Only match by phone if phone query length is significant (at least 8 digits)
      const matchPhone = cleanQuery.length >= 8 && c.phone.replace(/\D/g, '') === cleanQuery;
      return matchId || matchPhone;
    });

    if (!found) {
      setSearchError('Aucun dossier trouvé pour cet identifiant ou numéro de téléphone.');
      return;
    }

    setSelectedCitizen(found);
    setPinCode('');
    setPinError('');
  };

  // Verify PIN Code to unlock file
  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');

    if (!selectedCitizen) return;

    // Check PIN encoded in QR or fall back to default '1234'
    let correctPin = '1234';
    if (selectedCitizen.qrCodeData && selectedCitizen.qrCodeData.includes('|PIN:')) {
      correctPin = selectedCitizen.qrCodeData.split('|PIN:')[1]?.split('|')[0] || '1234';
    }

    if (pinCode !== correctPin) {
      setPinError('Code PIN de sécurité incorrect. Veuillez réessayer.');
      addSyncLog('Alerte Sécurité', `Échec d'authentification PIN pour le dossier ${selectedCitizen.idNumber}`, 'Erreur');
      return;
    }

    addSyncLog('Authentification', `Accès autorisé au dossier citoyen ${selectedCitizen.idNumber}`, 'Succès');
    
    // Unlock form for editing or viewing
    prefillForm(selectedCitizen);
    if (selectedCitizen.status === 'Validé') {
      setActiveStep('receipt'); // Keep on receipt but we can see it's validated
    } else {
      setActiveStep('edit_form');
    }
  };

  // Simulate scanning a QR Code
  const triggerMockScan = (citizen: CitizenRecord) => {
    setIsScannerOpen(false);
    setSearchId(citizen.idNumber);
    setSelectedCitizen(citizen);
    
    // Decode PIN from qr code
    let extractedPin = '';
    if (citizen.qrCodeData && citizen.qrCodeData.includes('|PIN:')) {
      extractedPin = citizen.qrCodeData.split('|PIN:')[1]?.split('|')[0] || '';
    }

    setPinCode(extractedPin || '1234');
    addSyncLog('Scan QR', `Scan QR Code de la Carte de Résident ADM pour ${citizen.fullName}`, 'Succès');
    
    // Pre-fill and verify instantly for mockup convenience
    prefillForm(citizen);
    if (citizen.status === 'Validé') {
      setReceiptTab('card');
      setActiveStep('receipt');
    } else {
      setActiveStep('edit_form');
    }
  };

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 relative min-h-[680px] flex flex-col justify-between text-slate-100 font-sans">
      
      {/* Portals Banner */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-orange-500 via-slate-100 to-emerald-500 rounded-t-2xl" />

      {/* Header */}
      <header className="border-b border-slate-800 pb-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 via-white to-emerald-600 rounded-xl flex items-center justify-center font-bold text-lg text-slate-950 shadow-md shadow-emerald-950/20 border border-slate-700">
            CI
          </div>
          <div>
            <span className="bg-orange-950/50 text-orange-400 text-[10px] tracking-widest font-extrabold uppercase px-2 py-0.5 rounded border border-orange-900/40">
              PORTAIL PUBLIC CITOYEN
            </span>
            <h2 className="text-base font-black tracking-tight text-white uppercase mt-0.5">
              ADM (Action-Développement-Modeste)
            </h2>
            <p className="text-[10px] text-slate-400">
              Plateforme numérique officielle de développement communautaire de Modeste<br/>
              Grand-Bassam - Côte d'Ivoire
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">
            {isOnline ? 'Serveur Cloud Sécurisé : En Ligne' : 'Mode Cache Local Actif'}
          </span>
        </div>
      </header>

      {/* Steps Animations / Container */}
      <div className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          
          {/* STEP 1: LANDING SCREEN */}
          {activeStep === 'landing' && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8 py-6 text-center"
              id="citizen-landing-view"
            >
              {/* Official ADM Header / Branding */}
              <div className="space-y-4 max-w-2xl mx-auto">
                <div className="hover:scale-105 transition-transform duration-300 inline-block p-1 bg-slate-800/80 rounded-2xl border border-slate-700/80 shadow-inner">
                  {getADMLogo("w-20 h-20")}
                </div>
                
                <div className="space-y-1">
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white bg-gradient-to-r from-orange-400 via-white to-emerald-400 bg-clip-text text-transparent">
                    ADM (Action-Développement-Modeste)
                  </h2>
                  <div className="text-xs sm:text-sm font-semibold text-slate-300 uppercase tracking-wider space-y-0.5">
                    <p className="text-orange-400">Plateforme numérique officielle de développement communautaire</p>
                    <p className="text-slate-200">Modeste, Commune de Grand-Bassam</p>
                    <p className="text-emerald-400">Côte d'Ivoire</p>
                  </div>
                </div>

                <div className="h-0.5 w-32 bg-gradient-to-r from-orange-500 via-slate-500 to-emerald-500 mx-auto rounded-full" />

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl mx-auto px-4">
                  Bienvenue sur le Portail Citoyen officiel de l'ADM. Ce recensement vise à enregistrer de manière sécurisée chaque habitant de Modeste afin d'accompagner le développement d'infrastructures connectées, de planifier les services de proximité et d'assurer une meilleure représentativité de notre quartier au sein de la commune de Grand-Bassam.
                </p>
              </div>

              {/* Citizen Action Bento / Buttons */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto pt-4 px-2">
                
                {/* 1. New application */}
                <button
                  onClick={() => {
                    resetForm();
                    setActiveStep('new_form');
                  }}
                  className="bg-slate-800/40 hover:bg-slate-800/80 border border-emerald-900/40 hover:border-emerald-500/60 rounded-2xl p-6 text-center transition-all group flex flex-col items-center justify-between h-64 hover:shadow-lg hover:shadow-emerald-950/20 cursor-pointer"
                  id="citizen-btn-new-application"
                >
                  <div className="w-12 h-12 bg-emerald-950/50 text-emerald-400 rounded-xl flex items-center justify-center border border-emerald-900/30 group-hover:scale-110 transition-all">
                    <UserCheck size={22} />
                  </div>
                  <div className="space-y-2 mt-4 flex-1">
                    <h4 className="text-xs font-black text-white uppercase tracking-wider group-hover:text-emerald-400 transition-colors">
                      Commencer mon recensement
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Inscrivez-vous directement en ligne en remplissant les informations de votre état civil, résidence et pièces justificatives.
                    </p>
                  </div>
                  <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-1 mt-3">
                    S'inscrire maintenant →
                  </span>
                </button>

                {/* 2. Track Dossier */}
                <button
                  onClick={() => {
                    setSearchId('');
                    setSearchError('');
                    setSelectedCitizen(null);
                    setActiveStep('search');
                  }}
                  className="bg-slate-800/40 hover:bg-slate-800/80 border border-sky-900/40 hover:border-sky-500/60 rounded-2xl p-6 text-center transition-all group flex flex-col items-center justify-between h-64 hover:shadow-lg hover:shadow-sky-950/20 cursor-pointer"
                  id="citizen-btn-track-application"
                >
                  <div className="w-12 h-12 bg-sky-950/50 text-sky-400 rounded-xl flex items-center justify-center border border-sky-900/30 group-hover:scale-110 transition-all">
                    <QrCode size={22} />
                  </div>
                  <div className="space-y-2 mt-4 flex-1">
                    <h4 className="text-xs font-black text-white uppercase tracking-wider group-hover:text-sky-400 transition-colors">
                      Vérifier l'état de mon dossier
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Saisissez votre matricule ADM ou votre numéro de téléphone pour consulter le statut de validation ou corriger des données.
                    </p>
                  </div>
                  <span className="text-[10px] text-sky-500 font-bold flex items-center gap-1 mt-3">
                    Consulter ou Modifier →
                  </span>
                </button>

                {/* 3. Contact ADM */}
                <button
                  onClick={() => {
                    setIsContactOpen(true);
                    setContactSuccess(false);
                  }}
                  className="bg-slate-800/40 hover:bg-slate-800/80 border border-orange-900/40 hover:border-orange-500/60 rounded-2xl p-6 text-center transition-all group flex flex-col items-center justify-between h-64 hover:shadow-lg hover:shadow-orange-950/20 cursor-pointer"
                  id="citizen-btn-contact-adm"
                >
                  <div className="w-12 h-12 bg-orange-950/50 text-orange-400 rounded-xl flex items-center justify-center border border-orange-900/30 group-hover:scale-110 transition-all">
                    <ClipboardCheck size={22} />
                  </div>
                  <div className="space-y-2 mt-4 flex-1">
                    <h4 className="text-xs font-black text-white uppercase tracking-wider group-hover:text-orange-400 transition-colors">
                      Contacter ADM
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Une question ? Un problème technique sur le portail ? Envoyez un message ou localisez nos bureaux d'enrôlement à Modeste.
                    </p>
                  </div>
                  <span className="text-[10px] text-orange-500 font-bold flex items-center gap-1 mt-3">
                    Demander de l'aide →
                  </span>
                </button>

              </div>

              {/* Portal Info Security Footer */}
              <div className="bg-slate-950/50 rounded-xl p-4 max-w-2xl mx-auto border border-slate-800 flex gap-3 text-left">
                <Shield className="text-amber-500 shrink-0 w-5 h-5 mt-0.5" />
                <div className="space-y-1">
                  <h5 className="text-[11px] font-bold text-white uppercase tracking-wider">Note de Sécurité Citoyenne</h5>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Les informations recueillies sont strictement confidentielles et réservées aux opérations de planification et de sécurité de la commune. Vos données personnelles sont sécurisées contre tout accès non autorisé. Le code PIN à 4 chiffres choisi lors de l'enrôlement constitue votre mot de passe d'accès unique.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 2: SEARCH APPLICATION */}
          {activeStep === 'search' && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="max-w-md mx-auto py-8 space-y-6"
            >
              <button 
                onClick={() => setActiveStep('landing')}
                className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
              >
                <ArrowLeft size={14} />
                Retour au menu principal
              </button>

              <div className="bg-slate-800 border border-slate-750 rounded-2xl p-6 space-y-6">
                <div className="text-center space-y-2">
                  <Lock className="text-sky-400 w-10 h-10 mx-auto" />
                  <h3 className="text-base font-bold text-white uppercase tracking-wider">Accès Sécurisé au Dossier</h3>
                  <p className="text-xs text-slate-400">
                    Saisissez vos identifiants de recensement pour consulter ou modifier votre fiche.
                  </p>
                </div>

                {!selectedCitizen ? (
                  /* Form to find the record */
                  <form onSubmit={handleSearchAndAccess} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Numéro d'Enregistrement National</label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Ex: ADM-GN-123456"
                          value={searchId}
                          onChange={(e) => setSearchId(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
                          id="citizen-search-id-input"
                        />
                        <Search size={14} className="absolute right-3 top-2.5 text-slate-500" />
                      </div>
                      {searchError && <p className="text-[10px] text-red-400 font-semibold">{searchError}</p>}
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-sky-600 hover:bg-sky-500 text-white text-xs uppercase font-bold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-1"
                      id="citizen-search-submit-btn"
                    >
                      Rechercher mon dossier
                    </button>

                    <div className="relative flex py-2 items-center justify-center">
                      <div className="w-1/4 border-t border-slate-700"></div>
                      <span className="mx-3 text-slate-500 text-[9px] font-bold uppercase tracking-wider">OU</span>
                      <div className="w-1/4 border-t border-slate-700"></div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsScannerOpen(true);
                      }}
                      className="w-full bg-slate-750 hover:bg-slate-700 border border-slate-700 hover:border-emerald-500/40 text-white text-xs uppercase font-bold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Camera size={14} className="text-emerald-400" />
                      <span>Scanner ma Carte de Résident</span>
                    </button>
                  </form>
                ) : (
                  /* Form to verify PIN code */
                  <form onSubmit={handleVerifyPin} className="space-y-4">
                    <div className="bg-slate-900 border border-slate-750 rounded-lg p-3 text-center space-y-1">
                      <p className="text-[11px] text-slate-400">Dossier identifié :</p>
                      <p className="text-xs font-bold text-white">{selectedCitizen.fullName}</p>
                      <p className="text-[10px] text-slate-500 font-mono">ID: {selectedCitizen.idNumber}</p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Code PIN de Sécurité (4 chiffres)</label>
                      <input
                        type="password"
                        maxLength={4}
                        placeholder="••••"
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 text-center text-lg font-black tracking-[1em] text-white focus:outline-none focus:border-sky-500"
                        id="citizen-pin-verify-input"
                        autoFocus
                      />
                      {pinError && <p className="text-[10px] text-red-400 font-semibold text-center">{pinError}</p>}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCitizen(null)}
                        className="bg-slate-700 hover:bg-slate-600 text-white text-[10px] uppercase font-bold py-2 rounded-lg transition-colors"
                      >
                        Changer d'ID
                      </button>
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] uppercase font-bold py-2 rounded-lg transition-colors"
                        id="citizen-pin-submit-btn"
                      >
                        Valider & Ouvrir
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP 3: NEW ENROLMENT FORM & STEP 5: EDIT FORM */}
          {(activeStep === 'new_form' || activeStep === 'edit_form') && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <button 
                  onClick={() => {
                    resetForm();
                    setActiveStep('landing');
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
                  type="button"
                >
                  <ArrowLeft size={14} />
                  Annuler & Retour
                </button>

                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-900 px-3 py-1 rounded-full uppercase">
                    {activeStep === 'new_form' ? 'Nouveau Formulaire' : 'Mode Modification'}
                  </span>
                </div>
              </div>

              {/* Status Bar if in edit mode */}
              {activeStep === 'edit_form' && selectedCitizen && (
                <div className={`p-4 rounded-xl flex items-center gap-3 border ${
                  selectedCitizen.status === 'Validé' 
                    ? 'bg-emerald-950/40 border-emerald-900 text-emerald-400' 
                    : selectedCitizen.status === 'Rejeté'
                    ? 'bg-rose-950/40 border-rose-900 text-rose-400'
                    : 'bg-amber-950/40 border-amber-900 text-amber-400'
                }`}>
                  <AlertTriangle size={18} className="shrink-0" />
                  <div className="text-[11px] leading-relaxed">
                    <p className="font-bold uppercase tracking-wider">État actuel du dossier : {selectedCitizen.status}</p>
                    {selectedCitizen.status === 'En attente' && (
                      <p className="text-slate-400">Vous pouvez modifier tous les champs. Dès validation par l'autorité administrative, les modifications seront définitivement verrouillées.</p>
                    )}
                    {selectedCitizen.status === 'Rejeté' && (
                      <p className="text-slate-300">
                        <strong>Motif du rejet :</strong> {selectedCitizen.observations || 'Dossier non conforme.'} Veuillez corriger les erreurs et soumettre à nouveau.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Comprehensive Civil Status Form */}
              <form 
                onSubmit={activeStep === 'new_form' ? handleNewEnrolmentSubmit : handleEditEnrolmentSubmit} 
                className="space-y-6"
                id="citizen-enrolment-form"
              >
                
                {/* 1. Identity Photo Block */}
                <div className="bg-slate-800/60 border border-slate-750 p-4 rounded-xl space-y-3">
                  <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-700/50 pb-1.5">
                    <Camera size={13} className="text-emerald-500" />
                    1. Photo Biométrique Officielle
                  </h4>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <img 
                      src={photoUrl} 
                      alt="Avatar Citoyen" 
                      className="w-16 h-16 rounded-full object-cover border-2 border-slate-700 ring-2 ring-emerald-500/30"
                      referrerPolicy="no-referrer"
                    />
                    <div className="space-y-2 text-center sm:text-left">
                      <p className="text-[10px] text-slate-400">Choisissez votre portrait administratif parmi nos presets sécurisés :</p>
                      <div className="flex flex-wrap gap-1.5 justify-center sm:justify-start">
                        {avatarPresets.map((preset, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setPhotoUrl(preset)}
                            className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-105 overflow-hidden ${
                              photoUrl === preset ? 'border-emerald-500 scale-110' : 'border-slate-700'
                            }`}
                          >
                            <img src={preset} alt="preset" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Civil Identity Inputs (First/Last names, Gender, DOB) */}
                <div className="bg-slate-800/60 border border-slate-750 p-4 rounded-xl space-y-4">
                  <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-700/50 pb-1.5">
                    <FileText size={13} className="text-emerald-500" />
                    2. État Civil & Identité
                  </h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">NOM DE FAMILLE *</label>
                      <input
                        type="text"
                        placeholder="Ex: DIALLO"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 uppercase"
                        id="citizen-field-lastname"
                      />
                      {formErrors.lastName && <p className="text-[10px] text-red-400">{formErrors.lastName}</p>}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">PRÉNOMS *</label>
                      <input
                        type="text"
                        placeholder="Ex: Mamadou Alpha"
                        value={firstNames}
                        onChange={(e) => setFirstNames(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                        id="citizen-field-firstnames"
                      />
                      {formErrors.firstNames && <p className="text-[10px] text-red-400">{formErrors.firstNames}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">GENRE *</label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-gender"
                      >
                        <option value="Masculin">Masculin</option>
                        <option value="Féminin">Féminin</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">DATE DE NAISSANCE *</label>
                      <input
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                        id="citizen-field-dob"
                      />
                      {formErrors.dateOfBirth && <p className="text-[10px] text-red-400">{formErrors.dateOfBirth}</p>}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">LIEU DE NAISSANCE *</label>
                      <input
                        type="text"
                        placeholder="Ex: Grand-Bassam"
                        value={birthPlace}
                        onChange={(e) => setBirthPlace(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                        id="citizen-field-birthplace"
                      />
                      {formErrors.birthPlace && <p className="text-[10px] text-red-400">{formErrors.birthPlace}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">NATIONALITÉ *</label>
                      <input
                        type="text"
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-nationality"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">SITUATION MATRIMONIALE *</label>
                      <select
                        value={maritalStatus}
                        onChange={(e) => setMaritalStatus(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-marital"
                      >
                        <option value="Célibataire">Célibataire</option>
                        <option value="Marié(e)">Marié(e)</option>
                        <option value="Divorcé(e)">Divorcé(e)</option>
                        <option value="Veuf/Veuve">Veuf/Veuve</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 3. Address & Socio-professional Details */}
                <div className="bg-slate-800/60 border border-slate-750 p-4 rounded-xl space-y-4">
                  <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-700/50 pb-1.5">
                    <Globe size={13} className="text-emerald-500" />
                    3. Résidence & Situation Professionnelle
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">ADRESSE DE RÉSIDENCE *</label>
                      <input
                        type="text"
                        placeholder="Exemple : Quartier Modeste, Grand-Bassam"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                        id="citizen-field-address"
                      />
                      {formErrors.address && <p className="text-[10px] text-red-400">{formErrors.address}</p>}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">DISTRICT DE RECENSEMENT *</label>
                      <select
                        value={selectedDistrict}
                        onChange={(e) => handleDistrictChange(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-district"
                      >
                        {DISTRICTS.map(d => (
                          <option key={d.name} value={d.name}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">RÉGION DE RECENSEMENT *</label>
                      <select
                        value={selectedRegion}
                        onChange={(e) => handleRegionChange(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-region"
                      >
                        {DISTRICTS.find(d => d.name === selectedDistrict)?.regions.map(r => (
                          <option key={r.name} value={r.name}>{r.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">DÉPARTEMENT DE RECENSEMENT *</label>
                      <select
                        value={selectedDepartment}
                        onChange={(e) => handleDepartmentChange(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-department"
                      >
                        {DISTRICTS.find(d => d.name === selectedDistrict)
                          ?.regions.find(r => r.name === selectedRegion)
                          ?.departments.map(dep => (
                            <option key={dep.name} value={dep.name}>{dep.name}</option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">SOUS-PRÉFECTURE DE RECENSEMENT *</label>
                      <select
                        value={selectedSubPrefecture}
                        onChange={(e) => handleSubPrefectureChange(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-subprefecture"
                      >
                        {DISTRICTS.find(d => d.name === selectedDistrict)
                          ?.regions.find(r => r.name === selectedRegion)
                          ?.departments.find(dep => dep.name === selectedDepartment)
                          ?.subPrefectures.map(sp => (
                            <option key={sp.name} value={sp.name}>{sp.name}</option>
                          ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">COMMUNE DE RECENSEMENT *</label>
                      <select
                        value={selectedCommune}
                        onChange={(e) => handleCommuneChange(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-commune"
                      >
                        {DISTRICTS.find(d => d.name === selectedDistrict)
                          ?.regions.find(r => r.name === selectedRegion)
                          ?.departments.find(dep => dep.name === selectedDepartment)
                          ?.subPrefectures.find(sp => sp.name === selectedSubPrefecture)
                          ?.communes.map(com => (
                            <option key={com.name} value={com.name}>{com.name}</option>
                          ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">QUARTIER / VILLAGE DE RECENSEMENT *</label>
                      <select
                        value={selectedQuartier}
                        onChange={(e) => setSelectedQuartier(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-quartier"
                      >
                        {DISTRICTS.find(d => d.name === selectedDistrict)
                          ?.regions.find(r => r.name === selectedRegion)
                          ?.departments.find(dep => dep.name === selectedDepartment)
                          ?.subPrefectures.find(sp => sp.name === selectedSubPrefecture)
                          ?.communes.find(com => com.name === selectedCommune)
                          ?.neighborhoods.map(q => (
                            <option key={q} value={q}>{q}</option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">PROFESSION</label>
                      <input
                        type="text"
                        placeholder="Ex: Enseignant"
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                        id="citizen-field-profession"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">NIVEAU D'ÉTUDES</label>
                      <select
                        value={educationLevel}
                        onChange={(e) => setEducationLevel(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-education"
                      >
                        <option value="Non scolarisé">Non scolarisé</option>
                        <option value="Primaire">Primaire</option>
                        <option value="Secondaire">Secondaire</option>
                        <option value="Professionnel">Professionnel</option>
                        <option value="Universitaire">Universitaire</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">ACTIVITÉ PRINCIPALE</label>
                      <input
                        type="text"
                        placeholder="Ex: Éducation, Commerce"
                        value={primaryActivity}
                        onChange={(e) => setPrimaryActivity(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                        id="citizen-field-activity"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Contact & Documents */}
                <div className="bg-slate-800/60 border border-slate-750 p-4 rounded-xl space-y-4">
                  <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-700/50 pb-1.5">
                    <UserCheck size={13} className="text-emerald-500" />
                    4. Contact & Justificatif d'Identité
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">NUMÉRO DE TÉLÉPHONE *</label>
                      <input
                        type="tel"
                        placeholder="Ex: 622 34 56 78"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
                        id="citizen-field-phone"
                      />
                      {formErrors.phone && <p className="text-[10px] text-red-400">{formErrors.phone}</p>}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">ADRESSE E-MAIL *</label>
                      <input
                        type="email"
                        placeholder="Ex: citizen@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                        id="citizen-field-email"
                      />
                      {formErrors.email && <p className="text-[10px] text-red-400">{formErrors.email}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">PIÈCE DE RÉFÉRENCE</label>
                      <select
                        value={documentType}
                        onChange={(e) => setDocumentType(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        id="citizen-field-doctype"
                      >
                        <option value="CNI">Carte Nationale d'Identité</option>
                        <option value="Passeport">Passeport Biométrique</option>
                        <option value="Extrait de Naissance">Extrait d'Acte de Naissance</option>
                        <option value="Aucun">Aucune pièce disponible</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-400">NUMÉRO DE LA PIÈCE *</label>
                      <input
                        type="text"
                        placeholder="Ex: CNI-GN-1102"
                        value={documentNumber}
                        disabled={documentType === 'Aucun'}
                        onChange={(e) => setDocumentNumber(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                        id="citizen-field-docnumber"
                      />
                      {formErrors.documentNumber && <p className="text-[10px] text-red-400">{formErrors.documentNumber}</p>}
                    </div>
                  </div>
                </div>

                {/* 5. Security & Access credentials */}
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-4">
                  <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
                    <CheckCircle2 size={13} className="text-emerald-500" />
                    5. Consentement aux communications
                  </h4>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={smsConsent}
                      onChange={(e) => setSmsConsent(e.target.checked)}
                      className="w-5 h-5 accent-emerald-500 rounded border-slate-700 bg-slate-900"
                    />
                    <span className="text-[11px] text-slate-300">
                      J'accepte de recevoir des SMS d'information et de promotion de la part d'ADM.
                    </span>
                  </label>
                </div>

                {/* 6. Security & Access credentials */}
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-4">
                  <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
                    <Lock size={13} className="text-amber-500 animate-pulse" />
                    6. Sécurité du Dossier (Code PIN Personnel)
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                    <div className="sm:col-span-2 space-y-1">
                      <p className="text-[11px] font-semibold text-white uppercase">CODE PIN SECRET À 4 CHIFFRES *</p>
                      <p className="text-[10px] text-slate-400">
                        Ce code confidentiel à 4 chiffres protégera votre demande. Vous devrez le saisir avec votre numéro d'enregistrement pour pouvoir modifier votre dossier plus tard.
                      </p>
                    </div>
                    <div className="space-y-1">
                      <input
                        type="password"
                        maxLength={4}
                        placeholder="Ex: 2026"
                        value={citizenPin}
                        onChange={(e) => setCitizenPin(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-slate-900 border border-slate-750 rounded-lg py-2 text-center text-sm font-bold tracking-[0.5em] text-white focus:outline-none focus:border-amber-500"
                        id="citizen-field-pin"
                      />
                      {formErrors.citizenPin && <p className="text-[9px] text-red-400 text-center">{formErrors.citizenPin}</p>}
                    </div>
                  </div>
                </div>

                {/* 7. CAPTCHA Anti-robot */}
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-4">
                  <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
                    <Shield size={13} className="text-emerald-500" />
                    7. Protection Anti-Robot (CAPTCHA de Sécurité)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                    <div className="sm:col-span-2 space-y-1">
                      <p className="text-[11px] font-semibold text-white uppercase">Calcul de Validation *</p>
                      <p className="text-[10px] text-slate-400">
                        Veuillez résoudre l'équation ci-contre pour valider que vous êtes un être humain.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 justify-center bg-slate-900 border border-slate-750 py-1.5 px-3 rounded-lg">
                        <span className="text-sm font-mono font-black text-emerald-400 select-none tracking-wider">
                          {captchaValue1} + {captchaValue2} =
                        </span>
                        <input
                          type="text"
                          maxLength={3}
                          placeholder="?"
                          value={captchaUserAnswer}
                          onChange={(e) => setCaptchaUserAnswer(e.target.value.replace(/\D/g, ''))}
                          className="w-12 bg-slate-950 border border-slate-700 rounded text-center text-xs font-bold text-white py-0.5 focus:outline-none focus:border-emerald-500"
                          id="citizen-field-captcha-answer"
                        />
                      </div>
                      {formErrors.captcha && <p className="text-[9px] text-red-400 text-center font-bold">{formErrors.captcha}</p>}
                    </div>
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setActiveStep('landing');
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold uppercase px-4 py-2 rounded-lg transition-all"
                  >
                    Retour
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase px-6 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-lg shadow-emerald-950/20"
                    id="citizen-form-submit-btn"
                  >
                    {successAnimation ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        Sauvegarde...
                      </>
                    ) : (
                      <>
                        <ClipboardCheck size={14} />
                        {activeStep === 'new_form' ? 'Soumettre Enregistrement' : 'Mettre à jour la demande'}
                      </>
                    )}
                  </button>
                </div>

              </form>
            </motion.div>
          )}

          {/* STEP 4: REGISTRATION RECEIPT SCREEN */}
          {activeStep === 'receipt' && selectedCitizen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6 py-4"
              id="citizen-receipt-view"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <button
                  onClick={() => {
                    resetForm();
                    setActiveStep('landing');
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
                >
                  <ArrowLeft size={14} />
                  Menu principal
                </button>
                
                <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2.5 py-1 rounded-full">
                  Imprimé le {new Date().toLocaleDateString('fr-FR')}
                </span>
              </div>

              {/* Dynamic Status Notifications */}
              {selectedCitizen.status === 'Validé' && (
                <div className="bg-emerald-950/50 border border-emerald-500/50 rounded-2xl p-5 flex items-start gap-4 shadow-lg shadow-emerald-950/20">
                  <div className="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                    <CheckCircle2 size={22} className="animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <span className="bg-emerald-900/50 text-emerald-300 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border border-emerald-800/50">
                      NOTIFICATION ADM: DOSSIER VALIDÉ
                    </span>
                    <h4 className="text-xs font-black text-white uppercase tracking-wide">
                      Félicitations ! Votre dossier de recensement a été certifié.
                    </h4>
                    <p className="text-[10px] text-slate-300 leading-relaxed">
                      L'équipe de supervision administrative de l'Action-Développement-Modeste a audité et validé votre dossier civil. Votre Identifiant Unique ADM <strong>{selectedCitizen.idNumber}</strong> est désormais actif et enregistré dans les bases sécurisées de l'État Civil de Grand-Bassam.
                    </p>
                  </div>
                </div>
              )}

              {selectedCitizen.status === 'Rejeté' && (
                <div className="bg-rose-950/50 border border-rose-500/50 rounded-2xl p-5 flex items-start gap-4 shadow-lg shadow-rose-950/20">
                  <div className="w-10 h-10 rounded-xl bg-rose-950/60 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                    <AlertTriangle size={22} className="animate-bounce" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="bg-rose-900/50 text-rose-300 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border border-rose-800/50">
                      NOTIFICATION ADM: REJET & CORRECTION TECHNIQUE
                    </span>
                    <h4 className="text-xs font-black text-white uppercase tracking-wide">
                      Votre dossier a été suspendu pour non-conformité.
                    </h4>
                    <div className="text-[10px] text-slate-300 leading-relaxed space-y-1 text-left">
                      <p>
                        <strong>Raison du rejet / Correction demandée par le superviseur :</strong>
                      </p>
                      <p className="bg-slate-900/90 text-rose-300 p-2.5 rounded-lg border border-rose-900/40 italic font-medium">
                        "{selectedCitizen.observations || "Photo floue ou document d'identité non lisible. Veuillez reprendre la photo et saisir à nouveau le numéro correct de votre CNI."}"
                      </p>
                      <p className="text-slate-400 text-[9px] pt-1">
                        👉 Veuillez cliquer sur le bouton <strong>"Modifier"</strong> en bas de page pour corriger vos données et soumettre à nouveau votre dossier.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {selectedCitizen.status !== 'Validé' && selectedCitizen.status !== 'Rejeté' && (
                <div className="bg-amber-950/50 border border-amber-500/50 rounded-2xl p-5 flex items-start gap-4 shadow-lg shadow-amber-950/20">
                  <div className="w-10 h-10 rounded-xl bg-amber-950/60 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                    <Clock size={22} className="animate-spin" style={{ animationDuration: '8s' }} />
                  </div>
                  <div className="space-y-1">
                    <span className="bg-amber-900/50 text-amber-300 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border border-amber-800/50">
                      NOTIFICATION ADM: DOSSIER EN COURS D'INSPECTION
                    </span>
                    <h4 className="text-xs font-black text-white uppercase tracking-wide">
                      Votre enrôlement est en attente d'approbation municipale.
                    </h4>
                    <p className="text-[10px] text-slate-300 leading-relaxed">
                      Votre dossier a été correctement transmis à la mairie de Grand-Bassam. Les agents de recensement et superviseurs ADM examinent actuellement vos données civiles. Vous recevrez un SMS de confirmation automatique dès que le statut de votre dossier aura changé.
                    </p>
                  </div>
                </div>
              )}

              {/* Card / Receipt Tab Switcher (Only for Validated Residents) */}
              {selectedCitizen.status === 'Validé' && (
                <div className="flex bg-slate-900 p-1.5 rounded-2xl border border-slate-800 gap-2 mb-4">
                  <button
                    onClick={() => setReceiptTab('receipt')}
                    className={`flex-1 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      receiptTab === 'receipt'
                        ? 'bg-slate-800 text-white shadow border border-slate-700'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <FileText size={16} className={receiptTab === 'receipt' ? 'text-orange-400' : ''} />
                    <span>Récépissé d'Enrôlement</span>
                  </button>
                  <button
                    onClick={() => setReceiptTab('card')}
                    className={`flex-1 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      receiptTab === 'card'
                        ? 'bg-gradient-to-r from-orange-600 to-emerald-600 text-white shadow border border-orange-500/20'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Shield size={16} className={receiptTab === 'card' ? 'text-white' : 'text-emerald-500'} />
                    <span>Carte de Résident ADM</span>
                    <span className="bg-emerald-500 text-white text-[8px] font-black tracking-tight px-1.5 py-0.5 rounded-full scale-90 uppercase animate-pulse shrink-0">
                      Nouveau
                    </span>
                  </button>
                </div>
              )}

              {receiptTab === 'receipt' || selectedCitizen.status !== 'Validé' ? (
                /* PDF Style Certificate Print Layout */
                <div className="bg-white text-slate-900 rounded-2xl p-6 border border-slate-200 shadow-xl space-y-6 relative overflow-hidden font-sans">
                  
                  {/* Certificate Background Seal */}
                  <div className="absolute inset-0 opacity-[0.03] pointer-events-none flex items-center justify-center">
                    <Shield size={300} className="text-slate-900" />
                  </div>

                  {/* Header */}
                  <div className="border-b-2 border-slate-800 pb-4 text-center space-y-1">
                    <p className="text-[10px] font-extrabold tracking-widest text-slate-500 uppercase">RÉPUBLIQUE DE CÔTE D'IVOIRE</p>
                    <h3 className="text-sm font-black tracking-wider uppercase text-slate-900">RÉCÉPISSÉ CITOYEN D'ENRÔLEMENT INDIVIDUEL ADM</h3>
                    <div className="w-16 h-1 bg-gradient-to-r from-orange-500 via-yellow-400 to-emerald-500 mx-auto rounded" />
                    <p className="text-[8px] text-slate-500 mt-1 uppercase font-mono">MATRICULE UNIQUE ADM: {selectedCitizen.idNumber}</p>
                  </div>

                  {/* Content Block */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    
                    {/* Photo & QR Code */}
                    <div className="md:col-span-1 flex flex-col items-center gap-4 border-r border-slate-100 pr-2">
                      <img 
                        src={selectedCitizen.photoUrl} 
                        alt="Biométrie" 
                        className="w-24 h-24 rounded-xl object-cover border-2 border-slate-200 shadow-sm"
                        referrerPolicy="no-referrer"
                      />
                      
                      {/* Generates dynamic barcode grid to look like secure cryptographic QR code */}
                      <div className="p-2 border border-slate-200 rounded-lg bg-white shadow-inner flex flex-col items-center gap-1.5" id="citizen-receipt-qrcode">
                        <div className="grid grid-cols-7 gap-0.5 bg-slate-950 p-1.5 rounded">
                          {Array.from({ length: 49 }).map((_, i) => {
                            const isFilled = 
                              i < 7 || i % 7 === 0 || i % 7 === 6 || i > 41 ||
                              (i + selectedCitizen.lastName.length) % 3 === 0 || 
                              (i * 3) % 4 === 1;
                            return (
                              <div 
                                key={i} 
                                className={`w-2.5 h-2.5 rounded-[1px] ${isFilled ? 'bg-slate-950' : 'bg-white'}`} 
                              />
                            );
                          })}
                        </div>
                        <span className="text-[8px] font-mono font-bold tracking-tight text-slate-500">SIGNATURE NUMÉRIQUE</span>
                      </div>
                    </div>

                    {/* Citizen Details */}
                    <div className="md:col-span-3 space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase">Nom de Famille</span>
                          <p className="font-extrabold text-slate-900 text-sm">{selectedCitizen.lastName}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-slate-400 uppercase">Prénoms</span>
                          <p className="font-bold text-slate-800 text-sm">{selectedCitizen.firstNames}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 text-[10px]">
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Sexe</span>
                          <p className="font-bold text-slate-800">{selectedCitizen.gender}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Date de Naissance</span>
                          <p className="font-bold text-slate-800 font-mono">{selectedCitizen.dateOfBirth}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Lieu de Naissance</span>
                          <p className="font-bold text-slate-800">{selectedCitizen.birthPlace}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 text-[10px] border-t border-slate-100 pt-2">
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Nationalité</span>
                          <p className="font-bold text-slate-800">{selectedCitizen.nationality}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Famille</span>
                          <p className="font-bold text-slate-800">{selectedCitizen.maritalStatus}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Région Administrative</span>
                          <p className="font-bold text-sky-700">{selectedCitizen.region}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-[10px] border-t border-slate-100 pt-2">
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Adresse Résidentielle</span>
                          <p className="font-semibold text-slate-800">{selectedCitizen.address}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Profession</span>
                          <p className="font-semibold text-slate-800">{selectedCitizen.profession || 'Sans profession'}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-[10px] border-t border-slate-100 pt-2">
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Téléphone</span>
                          <p className="font-bold text-slate-800 font-mono">{selectedCitizen.phone}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">E-mail de Contact</span>
                          <p className="font-semibold text-slate-800">{selectedCitizen.email}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-[10px] border-t border-slate-100 pt-2">
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Pièce justificative</span>
                          <p className="font-semibold text-slate-800">{selectedCitizen.documentType} ({selectedCitizen.documentNumber || 'N/A'})</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[8px] font-bold text-slate-400 uppercase">Statut du Dossier</span>
                          <span className={`inline-block font-black uppercase text-[9px] px-2 py-0.5 rounded ${
                            selectedCitizen.status === 'Validé'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : selectedCitizen.status === 'Rejeté'
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}>
                            {selectedCitizen.status}
                          </span>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Verification Notice */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[9px] text-slate-500 leading-relaxed text-center">
                    <p className="font-extrabold uppercase text-slate-700 tracking-wider">Certificat de Recensement Pré-Validé</p>
                    <p>
                      Conformément aux décrets de la République de Côte d'Ivoire, ce document fait foi d'enregistrement démographique. 
                      Il peut être présenté aux agents de contrôle équipés de l'application ADM Mobile pour vérification par scan du code QR.
                    </p>
                  </div>

                </div>
              ) : (
                <ResidentCard resident={selectedCitizen} />
              )}

              {/* SMS Communications Inbox Simulator */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-lg text-left">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                      <MessageSquare size={14} className="text-sky-400" />
                      Messagerie Citoyenne ADM SMS ({selectedCitizen.phone})
                    </h4>
                  </div>
                  <span className="text-[9px] font-mono font-bold text-slate-500 uppercase">
                    {selectedCitizen.smsConsent ? "Abonnement SMS Actif" : "Abonnement SMS Inactif"}
                  </span>
                </div>

                {selectedCitizen.smsConsent ? (
                  <div className="space-y-3">
                    <p className="text-[10px] text-slate-400">
                      Vous avez consenti à recevoir des alertes SMS de l'ADM. Voici l'historique des messages officiels envoyés à votre terminal :
                    </p>

                    <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 scrollbar-thin">
                      {/* Message 1: Status message */}
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-orange-400 tracking-wide">💬 ADM-OFFICIEL</span>
                          <span className="text-[8px] font-mono text-slate-500">Il y a un instant</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed font-mono">
                          {selectedCitizen.status === 'Validé'
                            ? `Félicitations! Votre dossier ADM de recensement matricule ${selectedCitizen.idNumber} est validé officiellement par la mairie de Grand-Bassam. Identité numérique certifiée.`
                            : selectedCitizen.status === 'Rejeté'
                            ? `ALERTE ADM: Votre dossier de recensement matricule ${selectedCitizen.idNumber} nécessite des corrections: "${selectedCitizen.observations || "Photo floue"}"`
                            : `ADM: Votre auto-recensement de Modeste a été soumis avec succès sous le matricule ${selectedCitizen.idNumber}. Dossier en attente de validation par l'administration.`
                          }
                        </p>
                      </div>

                      {/* Message 2: Weather Alert */}
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-rose-400 tracking-wide">⚠️ ALERTE SECURITE</span>
                          <span className="text-[8px] font-mono text-slate-500">Aujourd'hui à 11h24</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed font-mono">
                          GRAND-BASSAM SECURITE: Fortes vagues de surcote prévues sur le littoral de Modeste ce week-end. Baignade strictement interdite et vigilance absolue conseillée aux abords des plages.
                        </p>
                      </div>

                      {/* Message 3: Development progress */}
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-emerald-400 tracking-wide">🌱 ADM-DEVELOPPEMENT</span>
                          <span className="text-[8px] font-mono text-slate-500">Hier</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed font-mono">
                          ADM PROGRES: Les travaux d'adduction d'eau potable et de raccordement électrique démarrent ce lundi à Modeste Est. Merci de libérer les emprises publiques pour faciliter le chantier.
                        </p>
                      </div>

                      {/* Message 4: Citizen orientation */}
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-sky-400 tracking-wide">ℹ️ ADM-CIVISME</span>
                          <span className="text-[8px] font-mono text-slate-500">28 Juin 2026</span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed font-mono">
                          ADM CITOYEN: Votre voix compte pour Modeste! Rappelez à vos proches de s'enregistrer gratuitement sur le portail citoyen avant la fin de la campagne.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-900 border border-slate-850 p-4 rounded-xl text-center space-y-3">
                    <BellOff size={28} className="text-amber-500 mx-auto animate-pulse" />
                    <div className="space-y-1">
                      <h5 className="text-xs font-bold text-white uppercase tracking-wider">Restez informé en temps réel</h5>
                      <p className="text-[10px] text-slate-400 max-w-md mx-auto leading-relaxed">
                        Vous n'avez pas activé les alertes SMS. Activez l'abonnement pour recevoir instantanément les confirmations de validation administrative, alertes submersion sécurité marine, coupures d'eau et événements d'Action-Développement-Modeste.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const updated = { ...selectedCitizen, smsConsent: true };
                        setCitizens(prev => prev.map(c => c.id === selectedCitizen.id ? updated : c));
                        setSelectedCitizen(updated);
                        addSyncLog('Abonnement SMS', `Citoyen ${selectedCitizen.fullName} abonné aux alertes SMS via le portail`, 'Succès');
                      }}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-1.5 px-4 rounded-lg text-[10px] uppercase cursor-pointer tracking-wider transition-colors mx-auto block"
                    >
                      ✓ M'abonner aux alertes SMS de Modeste
                    </button>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap justify-between items-center gap-4 bg-slate-800/40 p-4 rounded-xl border border-slate-800">
                <div className="space-y-0.5">
                  <p className="text-[10px] text-slate-400">Pour modifier vos informations à l'avenir :</p>
                  <p className="text-xs font-semibold text-white">Conservez votre Matricule et votre Code PIN de Sécurité</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      alert(`Récépissé enregistré en PDF !\nMatricule: ${selectedCitizen.idNumber}\nPIN: ${citizenPin}\nConservez bien ces données pour vos futures connexions.`);
                    }}
                    className="bg-slate-700 hover:bg-slate-600 text-white text-[10px] uppercase font-bold py-2 px-3 rounded-lg flex items-center gap-1 transition-all"
                  >
                    <Download size={12} />
                    Télécharger PDF
                  </button>
                  {selectedCitizen.status !== 'Validé' && (
                    <button
                      onClick={() => {
                        prefillForm(selectedCitizen);
                        setActiveStep('edit_form');
                      }}
                      className="bg-sky-600 hover:bg-sky-500 text-white text-[10px] uppercase font-bold py-2 px-3 rounded-lg flex items-center gap-1 transition-all"
                      id="citizen-receipt-edit-btn"
                    >
                      <Edit size={12} />
                      Modifier
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* QR CAMERA SCANNER SIMULATOR MODAL */}
      <AnimatePresence>
        {isScannerOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="bg-slate-800 px-4 py-3 border-b border-slate-750 flex items-center justify-between">
                <div className="flex items-center gap-2 text-white">
                  <Camera size={16} className="text-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider">Lecteur de Code QR ADM</span>
                </div>
                <button 
                  onClick={() => setIsScannerOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Viewfinder simulation */}
              <div className="p-6 space-y-4">
                <div className="relative aspect-square max-w-[280px] mx-auto bg-slate-950 rounded-xl border-2 border-slate-800 overflow-hidden flex items-center justify-center">
                  {/* Camera view placeholders */}
                  <div className="absolute inset-4 border border-emerald-500/30 rounded-lg flex items-center justify-center">
                    <QrCode size={100} className="text-slate-850 animate-pulse" />
                  </div>

                  {/* Corner Targets */}
                  <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-emerald-500" />
                  <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-emerald-500" />
                  <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-emerald-500" />
                  <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-emerald-500" />

                  {/* Laser Scan line */}
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-500 to-transparent shadow-[0_0_8px_#10b981] animate-bounce" style={{ animationDuration: '2.5s' }} />

                  <span className="absolute bottom-4 text-[9px] font-mono text-emerald-500 bg-slate-900/80 px-2 py-0.5 rounded border border-emerald-800/50">
                    RECHERCHE DE CODE QR...
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Sélectionnez le profil citoyen à charger :</p>
                  
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                    {citizens.length > 0 ? (
                      citizens.map(cit => (
                        <button
                          key={cit.id}
                          onClick={() => triggerMockScan(cit)}
                          className="w-full text-left bg-slate-800/50 hover:bg-slate-800 border border-slate-750 rounded-lg p-2.5 flex items-center justify-between text-xs transition-all group"
                        >
                          <div>
                            <p className="font-bold text-white group-hover:text-emerald-400 transition-colors">{cit.fullName}</p>
                            <p className="text-[10px] text-slate-500 font-mono">Matricule: {cit.idNumber} | PIN d'accès: 1234</p>
                          </div>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                            cit.status === 'Validé' ? 'bg-emerald-950/40 text-emerald-400' : 'bg-amber-950/40 text-amber-400'
                          }`}>
                            {cit.status}
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="text-[10px] text-slate-500 italic text-center py-4">Aucun citoyen disponible. Créez d'abord un formulaire pour pouvoir le scanner.</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONTACT ADM MODAL */}
      <AnimatePresence>
        {isContactOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-orange-600/20 to-emerald-600/20 px-5 py-4 border-b border-slate-750 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getADMLogo("w-7 h-7")}
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">Contacter l'Administration ADM</h3>
                    <p className="text-[9px] text-slate-400">Assistance et Support Recensement Modeste</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsContactOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Form Content */}
              <div className="p-6 space-y-4 text-left">
                {contactSuccess ? (
                  <div className="text-center py-6 space-y-4">
                    <div className="w-12 h-12 bg-emerald-950/50 border border-emerald-500 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                      <Check size={24} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-white uppercase tracking-wider">Message Envoyé Avec Succès !</p>
                      <p className="text-[11px] text-slate-400 max-w-sm mx-auto leading-relaxed">
                        Votre demande d'assistance a été enregistrée. Un agent ou superviseur de l'Action-Développement-Modeste examinera votre requête et vous répondra à l'adresse <strong>{contactEmail}</strong> ou par SMS d'ici peu.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsContactOpen(false)}
                      className="bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 hover:text-white font-bold py-2 px-6 rounded-lg text-xs cursor-pointer transition-colors mx-auto block"
                    >
                      Fermer la fenêtre
                    </button>
                  </div>
                ) : (
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) {
                        alert("Veuillez remplir tous les champs obligatoires.");
                        return;
                      }
                      addSyncLog(
                        'Assistance Citoyenne',
                        `Nouveau message de ${contactName} (${contactEmail}) : [${contactSubject}] ${contactMessage.substring(0, 60)}...`,
                        'Succès'
                      );
                      setContactSuccess(true);
                      setContactMessage('');
                    }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Votre Nom Complet *</label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: Kouamé Koffi"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-750 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Votre Adresse E-mail *</label>
                        <input
                          type="email"
                          required
                          placeholder="Ex: koffi@gmail.com"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-750 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Sujet de la Demande</label>
                      <select
                        value={contactSubject}
                        onChange={(e) => setContactSubject(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-750 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="Assistance Recensement">Assistance au recensement en ligne</option>
                        <option value="Erreur Données">Correction de données erronées</option>
                        <option value="PIN perdu">Code PIN ou Matricule perdu</option>
                        <option value="Validation Dossier">Demande de validation de mon dossier</option>
                        <option value="Autre">Autre question ou suggestion</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Votre Message *</label>
                      <textarea
                        required
                        rows={4}
                        placeholder="Expliquez en détail votre besoin..."
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-750 rounded-lg p-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 resize-none"
                      />
                    </div>

                    {/* Bureau coordinates */}
                    <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 text-[10px] text-slate-400 leading-relaxed flex items-start gap-2">
                      <Globe size={14} className="text-orange-500 mt-0.5 shrink-0" />
                      <div>
                        <strong>Bureau d'enrôlement physique ADM :</strong> Carrefour Modeste, face à la pharmacie de Modeste, Grand-Bassam. Ouvert du lundi au samedi de 08h00 à 17h00. <br />
                        <strong>Téléphone :</strong> +225 07 07 12 34 56 | <strong>E-mail :</strong> support@modeste.ci
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsContactOpen(false)}
                        className="bg-slate-800 hover:bg-slate-750 border border-slate-750 text-slate-300 font-bold py-2 px-4 rounded-lg text-xs transition-colors"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="bg-gradient-to-r from-orange-600 to-emerald-600 hover:from-orange-500 hover:to-emerald-500 text-white font-bold py-2 px-5 rounded-lg text-xs transition-all shadow-md"
                      >
                        Envoyer le message
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Success Modal Overlay */}
      <AnimatePresence>
        {successAnimation && (
          <div className="absolute inset-0 z-50 bg-slate-950/90 flex flex-col items-center justify-center p-6 rounded-2xl">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="text-center space-y-4"
            >
              <div className="w-16 h-16 bg-emerald-950/60 border-2 border-emerald-500 rounded-full flex items-center justify-center mx-auto text-emerald-500 shadow-lg shadow-emerald-950/50">
                <CheckCircle2 size={36} className="animate-pulse" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Enregistrement Sécurisé</h3>
                <p className="text-xs text-slate-400">Signature cryptographique et synchronisation en cours...</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
