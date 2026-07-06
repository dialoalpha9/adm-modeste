import React, { useState, useEffect, useRef } from 'react';
import { 
  User, MapPin, Phone, Info, Check, ArrowRight, ArrowLeft, 
  Camera, Upload, FileText, CheckCircle2, ShieldAlert, Sparkles, 
  Printer, Download, Share2, Mail, Smartphone, RefreshCw, Eye, Calendar
} from 'lucide-react';
import { CitizenRecord, SyncLog } from '../types';
import { findHierarchyByNeighborhood, DEFAULT_NEIGHBORHOOD } from '../data/locations';
import { motion, AnimatePresence } from 'motion/react';

interface CensusFormProps {
  citizens: CitizenRecord[];
  onSave: (record: CitizenRecord) => void;
  isOnline: boolean;
  addSyncLog: (action: string, details: string, status: 'Succès' | 'En attente' | 'Erreur') => void;
  onCancel: () => void;
  loggedInAgentName: string;
}

export const CensusForm: React.FC<CensusFormProps> = ({
  citizens,
  onSave,
  isOnline,
  addSyncLog,
  onCancel,
  loggedInAgentName
}) => {
  // Current Active Step (1 to 5)
  const [step, setStep] = useState<number>(1);
  const [successRecord, setSuccessRecord] = useState<CitizenRecord | null>(null);

  // ═══════════════════════
  // STATE FIELDS
  // ═══════════════════════
  
  // Step 1: Identity
  const [lastName, setLastName] = useState('');
  const [firstNames, setFirstNames] = useState('');
  const [gender, setGender] = useState('Masculin');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [nationality, setNationality] = useState('Ivoirienne');
  const [maritalStatus, setMaritalStatus] = useState('Célibataire');
  const [photoUrl, setPhotoUrl] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop');

  // Step 2: Residence
  const [country, setCountry] = useState("Côte d'Ivoire");
  const [neighborhood, setNeighborhood] = useState(DEFAULT_NEIGHBORHOOD); // Default Modeste
  const [address, setAddress] = useState('');
  const [durationOfResidence, setDurationOfResidence] = useState('');

  // Step 3: Personal Information
  const [profession, setProfession] = useState('');
  const [educationLevel, setEducationLevel] = useState('Universitaire');
  const [primaryActivity, setPrimaryActivity] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneSecondary, setPhoneSecondary] = useState('');
  const [email, setEmail] = useState('');

  // Step 4: Identity Document
  const [documentType, setDocumentType] = useState('CNI');
  const [documentNumber, setDocumentNumber] = useState('');
  const [documentExpiry, setDocumentExpiry] = useState('');
  const [docPhotoRecto, setDocPhotoRecto] = useState('https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=400&h=250&fit=crop');
  const [docPhotoVerso, setDocPhotoVerso] = useState('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=250&fit=crop');

  // Step 5: Validation & Consent
  const [signatureConfirmed, setSignatureConfirmed] = useState(false);

  // Simulation Camera States
  const [cameraActive, setCameraActive] = useState<null | 'profile' | 'recto' | 'verso'>(null);
  const [cameraLoading, setCameraLoading] = useState(false);

  // Duplication Warnings
  const [duplicateWarning, setDuplicateWarning] = useState<{
    record: CitizenRecord;
    reason: 'phone' | 'document';
  } | null>(null);

  // Step Validation Errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ═══════════════════════
  // PRESET ASSETS & AVATARS
  // ═══════════════════════
  const photoPresets = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop', // Woman
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop', // Man 1
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&h=200&fit=crop', // Woman Professional
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop', // Man 2
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop', // Woman 2
    'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop'  // Man 3
  ];

  const documentPresets = [
    'https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=400&h=250&fit=crop', // Card Front
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=250&fit=crop', // Card Back
    'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400&h=250&fit=crop'  // Alternate paper
  ];

  // List of neighborhoods supported in Côte d'Ivoire (from locations)
  const availableNeighborhoods = [
    "Modeste", "Quartier France", "Impérial", "Moossou", "Azuretti", "Rosiers", "Anani",
    "Riviera 3", "Angré", "II Plateaux", "Palmeraie", "M'Pouto",
    "Centre des Affaires", "Ran", "Chardy", "Houphouët-Boigny",
    "Zone 4", "Biétry", "Anoumabo", "Aliodan",
    "Maroc", "Toits Rouges", "Niangon", "Siporex",
    "Assabou", "220 Logements", "Morofé", "Dioulabougou",
    "N'Gattakro", "Ahougnansou", "Koko", "Nimbo"
  ];

  // Compute location hierarchy on selected neighborhood
  const hierarchy = findHierarchyByNeighborhood(neighborhood);

  // ═══════════════════════
  // AUTO-SAVE DRAFT LOGIC
  // ═══════════════════════
  // Load draft on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem('adm_census_draft_v3');
    if (savedDraft) {
      try {
        const draft = JSON.parse(savedDraft);
        if (window.confirm("Un brouillon de recensement non finalisé a été trouvé. Voulez-vous restaurer ces données ?")) {
          setLastName(draft.lastName || '');
          setFirstNames(draft.firstNames || '');
          setGender(draft.gender || 'Masculin');
          setDateOfBirth(draft.dateOfBirth || '');
          setBirthPlace(draft.birthPlace || '');
          setNationality(draft.nationality || 'Ivoirienne');
          setMaritalStatus(draft.maritalStatus || 'Célibataire');
          setPhotoUrl(draft.photoUrl || photoPresets[0]);
          
          setCountry(draft.country || "Côte d'Ivoire");
          setNeighborhood(draft.neighborhood || DEFAULT_NEIGHBORHOOD);
          setAddress(draft.address || '');
          setDurationOfResidence(draft.durationOfResidence || '');

          setProfession(draft.profession || '');
          setEducationLevel(draft.educationLevel || 'Universitaire');
          setPrimaryActivity(draft.primaryActivity || '');
          setPhone(draft.phone || '');
          setPhoneSecondary(draft.phoneSecondary || '');
          setEmail(draft.email || '');

          setDocumentType(draft.documentType || 'CNI');
          setDocumentNumber(draft.documentNumber || '');
          setDocumentExpiry(draft.documentExpiry || '');
          setDocPhotoRecto(draft.docPhotoRecto || documentPresets[0]);
          setDocPhotoVerso(draft.docPhotoVerso || documentPresets[1]);
          
          setStep(draft.step || 1);
          addSyncLog('Draft', 'Brouillon de recensement restauré avec succès', 'Succès');
        } else {
          localStorage.removeItem('adm_census_draft_v3');
        }
      } catch (err) {
        console.error("Failed to parse draft v3", err);
      }
    }
  }, []);

  // Sync draft to LocalStorage when fields modify
  useEffect(() => {
    // Only save draft if there is substantial data entered
    if (lastName || firstNames || phone || documentNumber || address) {
      const draft = {
        lastName, firstNames, gender, dateOfBirth, birthPlace, nationality, maritalStatus, photoUrl,
        country, neighborhood, address, durationOfResidence,
        profession, educationLevel, primaryActivity, phone, phoneSecondary, email,
        documentType, documentNumber, documentExpiry, docPhotoRecto, docPhotoVerso,
        step
      };
      localStorage.setItem('adm_census_draft_v3', JSON.stringify(draft));
    }
  }, [
    lastName, firstNames, gender, dateOfBirth, birthPlace, nationality, maritalStatus, photoUrl,
    country, neighborhood, address, durationOfResidence,
    profession, educationLevel, primaryActivity, phone, phoneSecondary, email,
    documentType, documentNumber, documentExpiry, docPhotoRecto, docPhotoVerso,
    step
  ]);

  // ═══════════════════════
  // DUPLICATE & SEARCH DETECTOR
  // ═══════════════════════
  useEffect(() => {
    if (!phone) {
      setDuplicateWarning(null);
      return;
    }
    // Search for existing citizen by phone
    const cleanPhone = phone.trim().replace(/\s+/g, '');
    const found = citizens.find(c => c.phone.trim().replace(/\s+/g, '') === cleanPhone);
    if (found) {
      setDuplicateWarning({ record: found, reason: 'phone' });
    } else {
      // Search by document number
      if (documentNumber) {
        const cleanDoc = documentNumber.trim().toUpperCase();
        const foundDoc = citizens.find(c => c.documentNumber.trim().toUpperCase() === cleanDoc);
        if (foundDoc) {
          setDuplicateWarning({ record: foundDoc, reason: 'document' });
        } else {
          setDuplicateWarning(null);
        }
      } else {
        setDuplicateWarning(null);
      }
    }
  }, [phone, documentNumber, citizens]);

  // Load selected duplicate profile into form
  const handleLoadExistingProfile = (record: CitizenRecord) => {
    if (window.confirm(`Voulez-vous pré-remplir le formulaire avec les données existantes de ${record.lastName} ${record.firstNames} ?`)) {
      setLastName(record.lastName);
      setFirstNames(record.firstNames);
      setGender(record.gender);
      setDateOfBirth(record.dateOfBirth);
      setBirthPlace(record.birthPlace);
      setNationality(record.nationality);
      setMaritalStatus(record.maritalStatus);
      setPhotoUrl(record.photoUrl);
      
      setCountry(record.country);
      setNeighborhood(record.neighborhood);
      setAddress(record.address);
      setDurationOfResidence(record.durationOfResidence || '');

      setProfession(record.profession);
      setEducationLevel(record.educationLevel);
      setPrimaryActivity(record.primaryActivity);
      setPhone(record.phone);
      setPhoneSecondary(record.phoneSecondary || '');
      setEmail(record.email || '');

      setDocumentType(record.documentType);
      setDocumentNumber(record.documentNumber);
      setDocumentExpiry(record.documentExpiry || '');
      setDocPhotoRecto(record.docPhotoRecto || documentPresets[0]);
      setDocPhotoVerso(record.docPhotoVerso || documentPresets[1]);
      
      setDuplicateWarning(null);
      addSyncLog('Recherche automatique', `Données du citoyen ID ${record.idNumber} importées dans le formulaire`, 'Succès');
    }
  };

  // ═══════════════════════
  // BIOMETRIC CAMERA SIMULATION
  // ═══════════════════════
  const triggerCameraSnapper = (target: 'profile' | 'recto' | 'verso') => {
    setCameraActive(target);
    setCameraLoading(true);
    setTimeout(() => {
      setCameraLoading(false);
      // Select preset based on target
      if (target === 'profile') {
        const randomPortrait = photoPresets[Math.floor(Math.random() * photoPresets.length)];
        setPhotoUrl(randomPortrait);
      } else if (target === 'recto') {
        setDocPhotoRecto(documentPresets[0]);
      } else {
        setDocPhotoVerso(documentPresets[1]);
      }
      addSyncLog('Biométrie', `Capture photo simulée avec succès pour le champ : ${target}`, 'Succès');
    }, 2200);
  };

  // ═══════════════════════
  // VALIDATE STEPS
  // ═══════════════════════
  const validateStep = (currentStep: number): boolean => {
    const errs: Record<string, string> = {};
    
    if (currentStep === 1) {
      if (!lastName.trim()) errs.lastName = "Le nom de famille est obligatoire.";
      if (!firstNames.trim()) errs.firstNames = "Le prénom est obligatoire.";
      if (!dateOfBirth) errs.dateOfBirth = "La date de naissance est requise.";
      if (!birthPlace.trim()) errs.birthPlace = "Le lieu de naissance est requis.";
      if (!nationality.trim()) errs.nationality = "La nationalité est obligatoire.";
    }
    
    if (currentStep === 2) {
      if (!address.trim()) errs.address = "L'adresse complète de résidence est obligatoire.";
      if (!durationOfResidence.trim()) errs.durationOfResidence = "La durée de résidence est requise.";
    }

    if (currentStep === 3) {
      if (!profession.trim()) errs.profession = "La profession est requise.";
      if (!primaryActivity.trim()) errs.primaryActivity = "L'activité principale est requise.";
      if (!phone.trim()) errs.phone = "Le téléphone principal est obligatoire.";
      
      // Basic Email regex check if entered
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errs.email = "Format de l'adresse e-mail invalide.";
      }
    }

    if (currentStep === 4) {
      if (!documentNumber.trim()) errs.documentNumber = "Le numéro de la pièce d'identité est requis.";
    }

    if (currentStep === 5) {
      if (!signatureConfirmed) errs.signature = "Veuillez cocher la confirmation de la signature tactile.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNextStep = () => {
    if (validateStep(step)) {
      setStep(prev => Math.min(prev + 1, 5));
    }
  };

  const handlePrevStep = () => {
    setErrors({});
    setStep(prev => Math.max(prev - 1, 1));
  };

  // ═══════════════════════
  // SUBMIT VALIDATION
  // ═══════════════════════
  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(5)) return;

    if (duplicateWarning) {
      alert(`Doublon détecté: ${duplicateWarning.reason === 'phone' ? 'Ce numéro de téléphone est déjà utilisé.' : 'Ce numéro de pièce est déjà utilisé.'}`);
      return;
    }

    // Auto-generate Unique ADM registration number
    const random6Digits = Math.floor(100000 + Math.random() * 900000);
    const idNumber = `ADM-CI-${random6Digits}`;

    // Timestamps
    const now = new Date();
    const registrationDate = now.toISOString().split('T')[0];
    const registrationTime = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    // Generate dynamic QR code payload
    const qrPayload = `ADM-SECURE|ID:${idNumber}|NOM:${lastName.toUpperCase()}|PRENOMS:${firstNames}|PHONE:${phone}|COMMUNE:${hierarchy.commune}|QUARTIER:${neighborhood}`;

    const finalRecord: CitizenRecord = {
      id: `cit-${Date.now()}`,
      lastName: lastName.toUpperCase(),
      firstNames,
      fullName: `${lastName.toUpperCase()} ${firstNames}`,
      gender,
      dateOfBirth,
      birthPlace,
      nationality,
      maritalStatus,
      address,
      durationOfResidence,
      profession,
      educationLevel,
      primaryActivity,
      phone,
      phoneSecondary,
      email,
      documentType,
      documentNumber: documentNumber.toUpperCase(),
      documentExpiry,
      docPhotoRecto,
      docPhotoVerso,
      photoUrl,
      registrationDate,
      registrationTime,
      registrarAgent: loggedInAgentName || 'Agent de Terrain ADM',
      status: 'En attente', // Set status defaults to 'En attente'
      observations: 'Recensement complet par agent mobile.',
      idNumber,
      region: hierarchy.region,
      country: "Côte d'Ivoire",
      district: hierarchy.district,
      department: hierarchy.department,
      subPrefecture: hierarchy.subPrefecture,
      city: hierarchy.commune,
      neighborhood: neighborhood,
      smsConsent: true,
      qrCodeData: qrPayload,
      syncStatus: isOnline ? 'synced' : 'pending',
      createdAt: now.toISOString()
    };

    // Save Record
    onSave(finalRecord);
    setSuccessRecord(finalRecord);

    // Clear Draft on success
    localStorage.removeItem('adm_census_draft_v3');

    // Add Sync Logs
    if (isOnline) {
      addSyncLog(
        'Enrôlement En Ligne', 
        `Citoyen ${finalRecord.fullName} enregistré et synchronisé avec Firestore (ID unique: ${idNumber})`, 
        'Succès'
      );
    } else {
      addSyncLog(
        'Enrôlement Hors-Ligne', 
        `Citoyen ${finalRecord.fullName} sauvegardé localement en cache (ID unique: ${idNumber}). Synchro automatique activée.`, 
        'En attente'
      );
    }
  };

  // Reset form to start a new census
  const handleResetForm = () => {
    setLastName('');
    setFirstNames('');
    setGender('Masculin');
    setDateOfBirth('');
    setBirthPlace('');
    setNationality('Ivoirienne');
    setMaritalStatus('Célibataire');
    setPhotoUrl(photoPresets[0]);
    setNeighborhood(DEFAULT_NEIGHBORHOOD);
    setAddress('');
    setDurationOfResidence('');
    setProfession('');
    setEducationLevel('Universitaire');
    setPrimaryActivity('');
    setPhone('');
    setPhoneSecondary('');
    setEmail('');
    setDocumentType('CNI');
    setDocumentNumber('');
    setDocumentExpiry('');
    setDocPhotoRecto(documentPresets[0]);
    setDocPhotoVerso(documentPresets[1]);
    setSignatureConfirmed(false);
    setStep(1);
    setSuccessRecord(null);
    setErrors({});
    setDuplicateWarning(null);
  };

  // ═══════════════════════
  // SHARE / PRINT ACTIONS
  // ═══════════════════════
  const handlePrintReceipt = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow || !successRecord) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Reçu de Recensement ADM - ${successRecord.idNumber}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; color: #333; line-height: 1.5; }
            .receipt { max-width: 600px; margin: 0 auto; border: 2px solid #ddd; border-radius: 12px; padding: 30px; background: #fff; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
            .header { text-align: center; border-bottom: 3px double #FF9900; padding-bottom: 20px; margin-bottom: 20px; position: relative; }
            .tricolor { height: 8px; display: flex; position: absolute; top: -30px; left: -30px; right: -30px; border-radius: 10px 10px 0 0; overflow: hidden; }
            .stripe-o { width: 33.33%; bg-color: #F97316; background: #F97316; }
            .stripe-w { width: 33.33%; bg-color: #fff; background: #fff; }
            .stripe-g { width: 33.33%; bg-color: #22C55E; background: #22C55E; }
            .title { font-size: 18px; font-weight: bold; margin: 5px 0; color: #111; letter-spacing: 1px; }
            .sub { font-size: 11px; text-transform: uppercase; color: #666; font-weight: bold; margin-bottom: 10px; }
            .badge { font-size: 20px; font-weight: 800; color: #FF9900; background: #FFF4E6; border: 1px solid #FFE0B2; padding: 10px; border-radius: 8px; margin: 15px 0; display: inline-block; font-family: monospace; letter-spacing: 1px; }
            .meta-grid { display: grid; grid-template-cols: 1fr 1fr; gap: 15px; margin-top: 20px; }
            .meta-item { border-bottom: 1px solid #f0f0f0; padding-bottom: 8px; }
            .label { font-size: 10px; color: #888; font-weight: bold; text-transform: uppercase; }
            .val { font-size: 13px; font-weight: 600; color: #222; }
            .footer { margin-top: 35px; border-top: 1px solid #eee; padding-top: 20px; display: flex; align-items: center; justify-content: space-between; }
            .qr-placeholder { border: 1px solid #eee; padding: 8px; border-radius: 8px; text-align: center; width: 120px; height: 120px; }
            .stamp { border: 3px solid #22C55E; color: #22C55E; padding: 6px 12px; font-weight: 900; text-transform: uppercase; border-radius: 6px; transform: rotate(-8deg); display: inline-block; font-size: 11px; letter-spacing: 2px; }
            @media print {
              body { padding: 0; background: none; }
              .receipt { box-shadow: none; border: 1px solid #ccc; max-width: 100%; }
            }
          </style>
        </head>
        <body onload="window.print()">
          <div class="receipt">
            <div class="header">
              <div class="tricolor">
                <div class="stripe-o"></div>
                <div class="stripe-w"></div>
                <div class="stripe-g"></div>
              </div>
              <div class="title">RÉPUBLIQUE DE CÔTE D'IVOIRE</div>
              <div class="sub">Recensement National • Action-Développement-Modeste (ADM)</div>
              <div class="badge">N° ENREGISTREMENT : ${successRecord.idNumber}</div>
            </div>
            
            <div style="display: flex; gap: 20px; align-items: center; margin-bottom: 20px; background: #fafafa; padding: 15px; border-radius: 8px;">
              <img src="${successRecord.photoUrl}" style="width: 90px; height: 90px; border-radius: 50%; object-fit: cover; border: 2px solid #FF9900;" />
              <div>
                <div style="font-size: 16px; font-weight: bold; text-transform: uppercase; color: #111;">${successRecord.lastName} ${successRecord.firstNames}</div>
                <div style="font-size: 12px; color: #555;">Nationalité: ${successRecord.nationality}</div>
                <div style="font-size: 12px; color: #555;">Né(e) le: ${successRecord.dateOfBirth} à ${successRecord.birthPlace}</div>
              </div>
            </div>

            <div class="meta-grid">
              <div class="meta-item">
                <div class="label">Sexe</div>
                <div class="val">${successRecord.gender}</div>
              </div>
              <div class="meta-item">
                <div class="label">Situation matrimoniale</div>
                <div class="val">${successRecord.maritalStatus}</div>
              </div>
              <div class="meta-item">
                <div class="label">Quartier de Résidence</div>
                <div class="val">${successRecord.neighborhood} (Modeste)</div>
              </div>
              <div class="meta-item">
                <div class="label">Adresse Complète</div>
                <div class="val">${successRecord.address}</div>
              </div>
              <div class="meta-item">
                <div class="label">Durée de résidence</div>
                <div class="val">${successRecord.durationOfResidence}</div>
              </div>
              <div class="meta-item">
                <div class="label">Profession</div>
                <div class="val">${successRecord.profession}</div>
              </div>
              <div class="meta-item">
                <div class="label">Téléphone Principal</div>
                <div class="val">${successRecord.phone}</div>
              </div>
              <div class="meta-item">
                <div class="label">Pièce d'Identité</div>
                <div class="val">${successRecord.documentType} - n° ${successRecord.documentNumber}</div>
              </div>
              <div class="meta-item">
                <div class="label">Date d'Enregistrement</div>
                <div class="val">${successRecord.registrationDate} à ${successRecord.registrationTime || '08:00'}</div>
              </div>
              <div class="meta-item">
                <div class="label">Agent Recenseur</div>
                <div class="val">${successRecord.registrarAgent}</div>
              </div>
            </div>

            <div class="footer">
              <div>
                <div class="stamp">ADM - HOMOLOGUÉ</div>
                <div style="font-size: 8px; color: #aaa; margin-top: 5px; font-family: monospace;">SIGNATURE EN LIGNE INTÉGRÉE</div>
              </div>
              
              <div class="qr-placeholder">
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(successRecord.qrCodeData)}" style="width: 100px; height: 100px;" />
                <div style="font-size: 7px; color: #999; font-family: monospace; margin-top: 2px;">SCAN POUR VÉRIFIER</div>
              </div>
            </div>
            
            <div style="font-size: 8px; color: #999; text-align: center; margin-top: 25px; font-family: monospace;">
              Document certifié par l'infrastructure nationale sécurisée de la République de Côte d'Ivoire. Chiffrement ID: ${successRecord.id}
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    addSyncLog('Impression', `Impression lancée pour le reçu #${successRecord.idNumber}`, 'Succès');
  };

  const handleShareWhatsApp = () => {
    if (!successRecord) return;
    const text = `*RÉPUBLIQUE DE CÔTE D'IVOIRE - REÇU DE RECENSEMENT ADM*\n\nFélicitations! Votre recensement citoyen a été enregistré avec succès.\n\n👤 *Habitant:* ${successRecord.lastName} ${successRecord.firstNames}\n🆔 *Identifiant Unique ADM:* ${successRecord.idNumber}\n📍 *Quartier:* ${successRecord.neighborhood} (Modeste)\n📞 *Téléphone:* ${successRecord.phone}\n🕒 *Date d'enregistrement:* ${successRecord.registrationDate} à ${successRecord.registrationTime || '08:00'}\n\n_Conservez précieusement ce reçu officiel._`;
    const encodedText = encodeURIComponent(text);
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${successRecord.phone.replace(/\+/g, '')}&text=${encodedText}`;
    window.open(whatsappUrl, '_blank');
    addSyncLog('Partage', `Partage WhatsApp initié pour le citoyen ${successRecord.fullName}`, 'Succès');
  };

  const handleSendEmailSimulation = () => {
    if (!successRecord) return;
    if (!successRecord.email) {
      alert("Aucune adresse e-mail n'a été fournie pour cet habitant.");
      return;
    }
    alert(`📧 [Simulation] Le reçu officiel de recensement ADM a été généré et envoyé à l'adresse suivante : ${successRecord.email}`);
    addSyncLog('E-mail', `Reçu envoyé par e-mail à ${successRecord.email}`, 'Succès');
  };

  const handleDownloadReceipt = () => {
    if (!successRecord) return;
    
    // Create simple printable text file or HTML download
    const receiptText = `
==================================================
        REPUBLIQUE DE COTE D'IVOIRE
        RECENSEMENT DES HABITANTS - ADM
==================================================

Identifiant Unique ADM : ${successRecord.idNumber}
Date d'enregistrement  : ${successRecord.registrationDate} à ${successRecord.registrationTime || '08:00'}
Agent Recenseur        : ${successRecord.registrarAgent}
Statut du dossier      : ${successRecord.status} (En attente de validation finale)

------------------ IDENTITE ----------------------
Nom                    : ${successRecord.lastName}
Prénoms                : ${successRecord.firstNames}
Sexe                   : ${successRecord.gender}
Date de naissance      : ${successRecord.dateOfBirth}
Lieu de naissance      : ${successRecord.birthPlace}
Nationalité            : ${successRecord.nationality}
Situation matrimoniale : ${successRecord.maritalStatus}

------------------ RESIDENCE ---------------------
Pays                   : ${successRecord.country}
Région                 : ${successRecord.region}
Département            : ${successRecord.department}
Commune                : ${successRecord.city}
Quartier               : ${successRecord.neighborhood} (Modeste Grand-Bassam)
Adresse complète       : ${successRecord.address}
Durée de résidence     : ${successRecord.durationOfResidence}

------------- INFORMATIONS PERSONNELLES ----------
Profession             : ${successRecord.profession}
Niveau d'études        : ${successRecord.educationLevel}
Activité principale    : ${successRecord.primaryActivity}
Téléphone principal    : ${successRecord.phone}
Téléphone secondaire   : ${successRecord.phoneSecondary || 'N/A'}
Adresse e-mail         : ${successRecord.email || 'N/A'}

---------------- PIECE D'IDENTITE ----------------
Type de pièce          : ${successRecord.documentType}
Numéro de pièce        : ${successRecord.documentNumber}
Date d'expiration      : ${successRecord.documentExpiry || 'N/A'}

==================================================
   AGENCE DE DEVELOPPEMENT DE MODESTE (ADM)
   Document officiel certifié. Chiffrement ID: ${successRecord.id}
==================================================
`;
    const element = document.createElement("a");
    const file = new Blob([receiptText], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `Recu_ADM_${successRecord.idNumber}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    addSyncLog('Téléchargement', `Fichier reçu .txt téléchargé pour le dossier #${successRecord.idNumber}`, 'Succès');
  };

  // ═══════════════════════
  // RENDER COMPONENT
  // ═══════════════════════
  return (
    <div className="w-full">
      {successRecord ? (
        // ═══════════════════════
        // SUCCESS RECEIPT VIEW (REÇU)
        // ═══════════════════════
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative"
        >
          {/* Header Tricolor strip */}
          <div className="absolute top-0 left-0 right-0 h-1.5 flex shrink-0">
            <div className="w-1/3 bg-[#F97316]" />
            <div className="w-1/3 bg-white" />
            <div className="w-1/3 bg-[#22C55E]" />
          </div>

          <div className="p-6 md:p-8 space-y-6">
            <div className="text-center space-y-2 pb-4 border-b border-slate-800">
              <span className="text-[10px] tracking-widest font-mono text-orange-500 uppercase font-black">RÉPUBLIQUE DE CÔTE D'IVOIRE</span>
              <h2 className="text-xl md:text-2xl font-black text-white">REÇU OFFICIEL ADM</h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Ce reçu atteste de l'inscription biométrique conforme de l'habitant au programme de Recensement Action-Développement-Modeste.
              </p>
            </div>

            {/* Receipt Document */}
            <div className="bg-slate-950 border border-slate-850 rounded-2xl p-6 relative overflow-hidden space-y-6">
              
              {/* Badge Number */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/40 p-4 rounded-xl border border-slate-800/60">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">Identifiant Unique ADM</span>
                  <div className="text-lg font-black text-sky-400 font-mono tracking-widest">{successRecord.idNumber}</div>
                </div>
                <div className="px-3 py-1.5 rounded-full text-xs font-mono font-bold bg-amber-950/50 border border-amber-900/60 text-amber-400">
                  STATUT : EN ATTENTE
                </div>
              </div>

              {/* Citizen Details Summary */}
              <div className="flex flex-col sm:flex-row gap-6 items-center border-b border-slate-900 pb-6">
                <img 
                  src={successRecord.photoUrl} 
                  alt="" 
                  className="w-24 h-24 rounded-full object-cover border-2 border-orange-500/80 p-0.5 shadow-lg shrink-0" 
                />
                <div className="text-center sm:text-left space-y-1">
                  <h3 className="text-lg font-extrabold text-white uppercase tracking-tight">{successRecord.lastName} {successRecord.firstNames}</h3>
                  <p className="text-xs text-slate-400">Né(e) le <strong className="text-slate-200">{successRecord.dateOfBirth}</strong> à <strong className="text-slate-200">{successRecord.birthPlace}</strong></p>
                  <p className="text-xs text-slate-400">Nationalité: <strong className="text-slate-200">{successRecord.nationality}</strong> | Sexe: <strong className="text-slate-200">{successRecord.gender}</strong></p>
                </div>
              </div>

              {/* Metadata details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-3">
                  <div className="space-y-0.5">
                    <span className="text-slate-500 text-[10px] uppercase font-mono">Quartier & Commune</span>
                    <p className="text-slate-200 font-semibold">{successRecord.neighborhood} (Modeste), Grand-Bassam</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 text-[10px] uppercase font-mono">Adresse complète</span>
                    <p className="text-slate-200 font-semibold">{successRecord.address}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 text-[10px] uppercase font-mono">Durée de résidence</span>
                    <p className="text-slate-200 font-semibold">{successRecord.durationOfResidence}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-0.5">
                    <span className="text-slate-500 text-[10px] uppercase font-mono">Téléphone principal</span>
                    <p className="text-slate-200 font-mono font-bold">{successRecord.phone}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 text-[10px] uppercase font-mono">Pièce présentée</span>
                    <p className="text-slate-200 font-semibold uppercase">{successRecord.documentType} - N° {successRecord.documentNumber}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 text-[10px] uppercase font-mono">Date de Recensement</span>
                    <p className="text-slate-200 font-semibold">{successRecord.registrationDate} à {successRecord.registrationTime || '08:00'}</p>
                  </div>
                </div>
              </div>

              {/* Bottom Stamp and QR Code */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-6 border-t border-slate-900">
                <div className="text-center sm:text-left space-y-1">
                  <span className="border-2 border-emerald-500 text-emerald-400 font-black text-xs tracking-widest px-3 py-1 rounded rotate-[-4deg] inline-block uppercase shadow-lg shadow-emerald-500/5">
                    ADM ENRÔLÉ
                  </span>
                  <p className="text-[10px] font-mono text-slate-500 mt-2 block">Agent Recenseur: {successRecord.registrarAgent}</p>
                </div>
                
                {/* Real QR Code using api.qrserver */}
                <div className="p-2 bg-white rounded-xl shadow-lg border border-slate-800 shrink-0">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(successRecord.qrCodeData)}`} 
                    alt="Code QR de sécurité" 
                    className="w-24 h-24"
                  />
                </div>
              </div>

            </div>

            {/* Receipt Actions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                onClick={handlePrintReceipt}
                className="flex flex-col items-center justify-center p-3.5 bg-slate-850 hover:bg-slate-800 text-slate-200 rounded-xl border border-slate-700 transition-all text-xs font-bold gap-1.5 cursor-pointer hover:border-orange-500"
              >
                <Printer size={18} className="text-orange-500" />
                Imprimer
              </button>

              <button
                onClick={handleDownloadReceipt}
                className="flex flex-col items-center justify-center p-3.5 bg-slate-850 hover:bg-slate-800 text-slate-200 rounded-xl border border-slate-700 transition-all text-xs font-bold gap-1.5 cursor-pointer hover:border-emerald-500"
              >
                <Download size={18} className="text-emerald-400" />
                Télécharger
              </button>

              <button
                onClick={handleShareWhatsApp}
                className="flex flex-col items-center justify-center p-3.5 bg-slate-850 hover:bg-slate-800 text-slate-200 rounded-xl border border-slate-700 transition-all text-xs font-bold gap-1.5 cursor-pointer hover:border-green-500"
              >
                <Share2 size={18} className="text-green-500" />
                WhatsApp
              </button>

              <button
                onClick={handleSendEmailSimulation}
                className="flex flex-col items-center justify-center p-3.5 bg-slate-850 hover:bg-slate-800 text-slate-200 rounded-xl border border-slate-700 transition-all text-xs font-bold gap-1.5 cursor-pointer hover:border-sky-500 disabled:opacity-50"
                disabled={!successRecord.email}
              >
                <Mail size={18} className="text-sky-400" />
                Par E-mail
              </button>
            </div>

            {/* Back button */}
            <div className="pt-2 border-t border-slate-800">
              <button
                onClick={handleResetForm}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs tracking-wider uppercase rounded-xl transition-all shadow-lg shadow-emerald-600/10 cursor-pointer"
              >
                Recenser un autre habitant
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        // ═══════════════════════
        // MULTI-STEP CENSUS FORM
        // ═══════════════════════
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative">
          
          {/* Top Tricolor Strip */}
          <div className="absolute top-0 left-0 right-0 h-1.5 flex shrink-0">
            <div className="w-1/3 bg-[#F97316]" />
            <div className="w-1/3 bg-white" />
            <div className="w-1/3 bg-[#22C55E]" />
          </div>

          {/* Form Header */}
          <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <span className="p-1.5 bg-orange-950/50 border border-orange-900/40 text-orange-400 rounded-lg">
                  <User size={16} />
                </span>
                Recensement des habitants
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Saisissez rigoureusement les informations d'identité civile et de localisation physique.
              </p>
            </div>

            {/* Draft status or cancel */}
            <button
              onClick={onCancel}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl border border-slate-700 text-xs font-bold transition-all cursor-pointer self-start"
            >
              Fermer le recensement
            </button>
          </div>

          {/* ═══════════════════════
              PROGRESS BAR (STEPS)
              ═══════════════════════ */}
          <div className="px-6 py-4 bg-slate-950/40 border-b border-slate-800/80">
            <div className="max-w-xl mx-auto flex items-center justify-between relative">
              
              {/* Connecting line background */}
              <div className="absolute left-4 right-4 top-1/2 h-0.5 bg-slate-800 -translate-y-1/2 z-0" />
              {/* Connecting line filled */}
              <div 
                className="absolute left-4 top-1/2 h-0.5 bg-emerald-500 -translate-y-1/2 z-0 transition-all duration-300"
                style={{ width: `${((step - 1) / 4) * 92}%` }}
              />

              {[1, 2, 3, 4, 5].map((s) => {
                const isActive = step === s;
                const isCompleted = step > s;
                
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      // Allow going backwards anytime, or forwards if current step is validated
                      if (s < step) {
                        setStep(s);
                      } else if (s > step) {
                        // Validate sequentially
                        let valid = true;
                        for (let check = step; check < s; check++) {
                          if (!validateStep(check)) {
                            valid = false;
                            break;
                          }
                        }
                        if (valid) setStep(s);
                      }
                    }}
                    className="relative z-10 flex flex-col items-center group cursor-pointer"
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border transition-all ${
                      isCompleted 
                        ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-500/15' 
                        : isActive 
                        ? 'bg-orange-500 border-orange-400 text-white ring-4 ring-orange-950/80 font-black' 
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-300'
                    }`}>
                      {isCompleted ? <Check size={14} className="stroke-[3]" /> : s}
                    </div>
                    <span className={`text-[9px] font-bold mt-1.5 uppercase tracking-wider hidden sm:block ${
                      isActive ? 'text-orange-400 font-extrabold' : isCompleted ? 'text-emerald-400' : 'text-slate-500'
                    }`}>
                      {s === 1 && 'Identité'}
                      {s === 2 && 'Résidence'}
                      {s === 3 && 'Informations'}
                      {s === 4 && 'Pièce'}
                      {s === 5 && 'Validation'}
                    </span>
                  </button>
                );
              })}

            </div>
          </div>

          {/* Active Error Warnings */}
          {Object.keys(errors).length > 0 && (
            <div className="mx-6 mt-6 bg-rose-950/40 border border-rose-800/40 p-4 rounded-2xl flex items-start gap-3 text-rose-400 text-xs">
              <ShieldAlert size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Informations incomplètes ou erronées :</p>
                <ul className="list-disc list-inside mt-1 font-mono text-[10px] text-rose-300">
                  {Object.values(errors).map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Duplication Warning Indicator */}
          {duplicateWarning && (
            <div className="mx-6 mt-6 bg-amber-950/40 border border-amber-900/50 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
              <div className="flex items-start gap-3">
                <ShieldAlert size={18} className="text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-300">⚠️ DOUBLON DÉTECTÉ (Recherche Automatique)</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Un habitant avec le même {duplicateWarning.reason === 'phone' ? 'numéro de téléphone' : 'numéro de pièce d\'identité'} ({duplicateWarning.reason === 'phone' ? phone : documentNumber}) est déjà enregistré sous l'identifiant <strong className="text-amber-400">{duplicateWarning.record.idNumber}</strong> ({duplicateWarning.record.lastName} {duplicateWarning.record.firstNames}).
                  </p>
                </div>
              </div>
              
              <button
                type="button"
                onClick={() => handleLoadExistingProfile(duplicateWarning.record)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl transition-all shadow-md shrink-0 cursor-pointer"
              >
                Charger sa fiche
              </button>
            </div>
          )}

          {/* Camera Simulated Viewfinder Overlay */}
          {cameraActive && (
            <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
              <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden p-6 text-center space-y-6 shadow-2xl relative">
                <div className="text-xs font-mono text-emerald-400 uppercase tracking-widest flex items-center justify-center gap-1.5">
                  <RefreshCw size={13} className="animate-spin" />
                  Biométrie Mobile ADM Active...
                </div>
                
                <div className="aspect-[4/3] rounded-2xl bg-slate-950 border border-slate-850 flex items-center justify-center relative overflow-hidden">
                  {cameraLoading ? (
                    <div className="space-y-3">
                      <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
                      <span className="text-[10px] text-slate-400 font-mono">CALIBRATION CAPTEUR EN COURS...</span>
                    </div>
                  ) : (
                    <div className="text-slate-600 flex flex-col items-center">
                      <Camera size={36} className="text-slate-700 animate-pulse" />
                      <span className="text-xs font-mono uppercase mt-2">CAPTEUR PRÊT</span>
                    </div>
                  )}
                  {/* Grid scanner lines */}
                  <div className="absolute inset-x-0 top-1/2 h-0.5 bg-emerald-500/30 animate-pulse" />
                  <div className="absolute inset-y-0 left-1/2 w-0.5 bg-emerald-500/30 animate-pulse" />
                </div>
                
                <div>
                  <p className="text-xs text-slate-400">Positionnez le visage ou la pièce bien au centre de l'écran.</p>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setCameraActive(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold border border-slate-700 cursor-pointer"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Form Content Wrapper */}
          <form onSubmit={handleFinalSubmit} className="p-6 space-y-6">
            
            <AnimatePresence mode="wait">
              
              {/* ═══════════════════════
                  STEP 1: IDENTITY
                  ═══════════════════════ */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-800 pb-3">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <span className="text-orange-500 font-black">ÉTAPE 1 :</span> IDENTITÉ CIVILE & BIOMÉTRIE
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">Saisissez les informations de base de l'habitant.</p>
                  </div>

                  {/* Photo Section */}
                  <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-850 space-y-4">
                    <span className="text-xs text-slate-300 font-bold block">Photo faciale officielle (Recommandé)</span>
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                      <img 
                        src={photoUrl} 
                        alt="Profil" 
                        className="w-24 h-24 rounded-full object-cover border-2 border-emerald-500 p-0.5 shadow-lg shrink-0" 
                      />
                      
                      <div className="space-y-3 flex-1 w-full">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => triggerCameraSnapper('profile')}
                            className="bg-slate-850 hover:bg-slate-850 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer hover:border-orange-500"
                          >
                            <Camera size={14} className="text-orange-500" />
                            Simuler Photo Appareil
                          </button>
                          
                          <label className="bg-slate-850 hover:bg-slate-800 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer hover:border-emerald-500">
                            <Upload size={14} className="text-emerald-400" />
                            Galerie Image
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const url = URL.createObjectURL(file);
                                  setPhotoUrl(url);
                                  addSyncLog('Biométrie', 'Photo importée depuis la galerie locale', 'Succès');
                                }
                              }}
                            />
                          </label>
                        </div>
                        
                        <div>
                          <span className="block text-[10px] text-slate-500 uppercase font-mono tracking-wider mb-2">Ou choisissez un portrait type :</span>
                          <div className="flex gap-2 overflow-x-auto pb-1">
                            {photoPresets.map((preset, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setPhotoUrl(preset)}
                                className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                                  photoUrl === preset ? 'border-orange-500 scale-105' : 'border-slate-800 hover:border-slate-600'
                                }`}
                              >
                                <img src={preset} alt="" className="w-full h-full object-cover" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Form fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Nom de famille <span className="text-orange-500">*</span></label>
                      <input 
                        type="text" 
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none uppercase font-semibold"
                        placeholder="KOUADIO"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Prénoms <span className="text-orange-500">*</span></label>
                      <input 
                        type="text" 
                        value={firstNames}
                        onChange={(e) => setFirstNames(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none font-semibold"
                        placeholder="Jean Kouamé"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 block font-bold">Sexe <span className="text-orange-500">*</span></label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-slate-200 rounded-xl p-3 text-xs focus:outline-none cursor-pointer"
                      >
                        <option value="Masculin">Masculin</option>
                        <option value="Féminin">Féminin</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 block font-bold">Date de naissance <span className="text-orange-500">*</span></label>
                      <input 
                        type="date" 
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-slate-200 rounded-xl p-3 text-xs focus:outline-none"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 block font-bold">Lieu de naissance <span className="text-orange-500">*</span></label>
                      <input 
                        type="text" 
                        value={birthPlace}
                        onChange={(e) => setBirthPlace(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none"
                        placeholder="Abidjan Plateau"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 block font-bold">Nationalité <span className="text-orange-500">*</span></label>
                      <input 
                        type="text" 
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none"
                        placeholder="Ivoirienne"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 block font-bold">Situation matrimoniale <span className="text-orange-500">*</span></label>
                      <select
                        value={maritalStatus}
                        onChange={(e) => setMaritalStatus(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-slate-200 rounded-xl p-3 text-xs focus:outline-none cursor-pointer"
                      >
                        <option value="Célibataire">Célibataire</option>
                        <option value="Marié(e)">Marié(e)</option>
                        <option value="Divorcé(e)">Divorcé(e)</option>
                        <option value="Veuf/Veuve">Veuf/Veuve</option>
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ═══════════════════════
                  STEP 2: RESIDENCE
                  ═══════════════════════ */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-800 pb-3">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <span className="text-orange-500 font-black">ÉTAPE 2 :</span> ADRESSE DE RÉSIDENCE
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">Saisissez l'adresse physique exacte de l'habitant.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Pays</label>
                      <input 
                        type="text" 
                        value={country}
                        disabled
                        className="w-full bg-slate-950 border border-slate-800 text-slate-500 rounded-xl p-3 text-xs focus:outline-none cursor-not-allowed font-semibold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Quartier <span className="text-orange-500">*</span></label>
                      <select
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-slate-200 rounded-xl p-3 text-xs focus:outline-none cursor-pointer"
                      >
                        {availableNeighborhoods.map(n => (
                          <option key={n} value={n}>{n} {n === 'Modeste' ? '(Par défaut)' : ''}</option>
                        ))}
                      </select>
                    </div>

                    {/* Auto-computed administrative hierarchy details */}
                    <div className="sm:col-span-2 bg-slate-950/40 border border-slate-850 p-4 rounded-xl">
                      <div className="text-[10px] uppercase tracking-wider font-mono text-emerald-400 mb-3 font-bold">
                        Hiérarchie Administrative de Côte d'Ivoire (Auto-calculée)
                      </div>
                      
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                        <div>
                          <span className="text-slate-500 block text-[10px]">District :</span>
                          <span className="text-slate-300 font-semibold">{hierarchy.district}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Région :</span>
                          <span className="text-slate-300 font-semibold">{hierarchy.region}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Département :</span>
                          <span className="text-slate-300 font-semibold">{hierarchy.department}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Commune :</span>
                          <span className="text-slate-300 font-semibold">{hierarchy.commune}</span>
                        </div>
                      </div>
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Adresse Complète (Détails, Rue, Villa, Porte...) <span className="text-orange-500">*</span></label>
                      <input 
                        type="text" 
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none"
                        placeholder="Modeste face école primaire, Villa n° 14"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Durée de résidence dans ce quartier <span className="text-orange-500">*</span></label>
                      <input 
                        type="text" 
                        value={durationOfResidence}
                        onChange={(e) => setDurationOfResidence(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none"
                        placeholder="Ex: 5 ans, Depuis la naissance..."
                        required
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ═══════════════════════
                  STEP 3: PERSONAL INFO
                  ═══════════════════════ */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-800 pb-3">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <span className="text-orange-500 font-black">ÉTAPE 3 :</span> SITUATION PROFESSIONNELLE & CONTACTS
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">Renseignez les coordonnées et informations socioprofessionnelles.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Profession de l'habitant <span className="text-orange-500">*</span></label>
                      <input 
                        type="text" 
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none"
                        placeholder="Enseignant, Commerçant, Cultivateur..."
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Niveau d'études <span className="text-orange-500">*</span></label>
                      <select
                        value={educationLevel}
                        onChange={(e) => setEducationLevel(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-slate-200 rounded-xl p-3 text-xs focus:outline-none cursor-pointer"
                      >
                        <option value="Aucun">Aucun</option>
                        <option value="Primaire">Primaire</option>
                        <option value="Secondaire">Secondaire (Collège/Lycée)</option>
                        <option value="Universitaire">Universitaire (Supérieur)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Activité principale génératrice de revenus <span className="text-orange-500">*</span></label>
                      <input 
                        type="text" 
                        value={primaryActivity}
                        onChange={(e) => setPrimaryActivity(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none"
                        placeholder="Vente de fruits et légumes, Élevage..."
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Téléphone principal <span className="text-orange-500">*</span></label>
                      <input 
                        type="tel" 
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none font-mono"
                        placeholder="+225 0707000000"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Téléphone secondaire (facultatif)</label>
                      <input 
                        type="tel" 
                        value={phoneSecondary}
                        onChange={(e) => setPhoneSecondary(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none font-mono"
                        placeholder="+225 0101000000"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Adresse e-mail (facultatif)</label>
                      <input 
                        type="email" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none font-mono"
                        placeholder="nom@exemple.com"
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ═══════════════════════
                  STEP 4: IDENTITY DOCUMENT
                  ═══════════════════════ */}
              {step === 4 && (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-800 pb-3">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <span className="text-orange-500 font-black">ÉTAPE 4 :</span> PIÈCE D'IDENTITÉ CIVILE
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">Saisissez les références de la pièce d'identité officielle présentée.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 block font-bold">Type de pièce d'identité <span className="text-orange-500">*</span></label>
                      <select
                        value={documentType}
                        onChange={(e) => setDocumentType(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-slate-200 rounded-xl p-3 text-xs focus:outline-none cursor-pointer"
                      >
                        <option value="CNI">Carte Nationale d'Identité (CNI)</option>
                        <option value="Passeport">Passeport</option>
                        <option value="Extrait de Naissance">Extrait de Naissance</option>
                        <option value="Attestation d'Identité">Attestation d'Identité</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs text-slate-400 font-bold block">Numéro de la pièce <span className="text-orange-500">*</span></label>
                      <input 
                        type="text" 
                        value={documentNumber}
                        onChange={(e) => setDocumentNumber(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-white rounded-xl p-3 text-xs focus:outline-none font-mono uppercase"
                        placeholder="CI-00124890"
                        required
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs text-slate-400 font-bold block">Date d'expiration (facultatif)</label>
                      <input 
                        type="date" 
                        value={documentExpiry}
                        onChange={(e) => setDocumentExpiry(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-slate-200 rounded-xl p-3 text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Document Photos (Recto & Verso) */}
                  <div className="space-y-4">
                    <span className="text-xs text-slate-300 font-bold block">Numérisation de la pièce d'identité</span>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Photo Recto */}
                      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850 text-center space-y-3">
                        <span className="text-[10px] uppercase font-mono text-slate-400 block font-bold">Photo Recto (Face)</span>
                        <div className="aspect-[1.6/1] w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-900/55 relative flex items-center justify-center">
                          <img src={docPhotoRecto} alt="Recto" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex gap-2 justify-center">
                          <button
                            type="button"
                            onClick={() => triggerCameraSnapper('recto')}
                            className="bg-slate-850 hover:bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-[10px] text-slate-200 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Camera size={11} className="text-orange-500" /> Appareil
                          </button>
                          
                          <label className="bg-slate-850 hover:bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-[10px] text-slate-200 font-bold flex items-center gap-1 cursor-pointer">
                            <Upload size={11} className="text-emerald-400" /> Galerie
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setDocPhotoRecto(URL.createObjectURL(file));
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      {/* Photo Verso */}
                      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850 text-center space-y-3">
                        <span className="text-[10px] uppercase font-mono text-slate-400 block font-bold">Photo Verso (Dos)</span>
                        <div className="aspect-[1.6/1] w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-900/55 relative flex items-center justify-center">
                          <img src={docPhotoVerso} alt="Verso" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex gap-2 justify-center">
                          <button
                            type="button"
                            onClick={() => triggerCameraSnapper('verso')}
                            className="bg-slate-850 hover:bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-[10px] text-slate-200 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Camera size={11} className="text-orange-500" /> Appareil
                          </button>
                          
                          <label className="bg-slate-850 hover:bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-[10px] text-slate-200 font-bold flex items-center gap-1 cursor-pointer">
                            <Upload size={11} className="text-emerald-400" /> Galerie
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setDocPhotoVerso(URL.createObjectURL(file));
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ═══════════════════════
                  STEP 5: VALIDATION & SUMMARY
                  ═══════════════════════ */}
              {step === 5 && (
                <motion.div
                  key="step-5"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div className="border-b border-slate-800 pb-3">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <span className="text-orange-500 font-black">ÉTAPE 5 :</span> RÉCAPITULATIF & SOUMISSION
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">Vérifiez scrupuleusement l'exactitude des informations saisies avant enregistrement.</p>
                  </div>

                  {/* Complete Recap Categories */}
                  <div className="space-y-4">
                    
                    {/* Part 1: Identity */}
                    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-850">
                      <div className="flex justify-between items-center border-b border-slate-900 pb-2 mb-3">
                        <span className="text-xs font-bold text-white uppercase flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                          1. Identité Civile
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="text-[10px] text-orange-400 font-bold hover:underline cursor-pointer"
                        >
                          Modifier
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-4 items-center">
                        <img src={photoUrl} alt="Face" className="w-14 h-14 rounded-full object-cover border border-slate-800" />
                        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs flex-1 w-full">
                          <div>
                            <span className="text-slate-500 text-[10px]">NOM & PRÉNOMS :</span>
                            <p className="text-slate-200 font-semibold uppercase">{lastName} {firstNames}</p>
                          </div>
                          <div>
                            <span className="text-slate-500 text-[10px]">SEXE :</span>
                            <p className="text-slate-200 font-semibold">{gender}</p>
                          </div>
                          <div>
                            <span className="text-slate-500 text-[10px]">NÉ(E) LE :</span>
                            <p className="text-slate-200 font-semibold">{dateOfBirth} à {birthPlace}</p>
                          </div>
                          <div>
                            <span className="text-slate-500 text-[10px]">NATIONALITÉ :</span>
                            <p className="text-slate-200 font-semibold">{nationality}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Part 2: Residence */}
                    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-850">
                      <div className="flex justify-between items-center border-b border-slate-900 pb-2 mb-3">
                        <span className="text-xs font-bold text-white uppercase flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          2. Résidence administrative
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-[10px] text-orange-400 font-bold hover:underline cursor-pointer"
                        >
                          Modifier
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                        <div>
                          <span className="text-slate-500 text-[10px]">DISTRICT & REGION :</span>
                          <p className="text-slate-300 font-semibold leading-tight">{hierarchy.district}, {hierarchy.region}</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px]">COMMUNE & QUARTIER :</span>
                          <p className="text-slate-300 font-semibold leading-tight">{hierarchy.commune} ({neighborhood})</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px]">ADRESSE COMPLÈTE :</span>
                          <p className="text-slate-300 font-semibold leading-tight">{address}</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px]">DURÉE DE RÉSIDENCE :</span>
                          <p className="text-slate-300 font-semibold leading-tight">{durationOfResidence}</p>
                        </div>
                      </div>
                    </div>

                    {/* Part 3: Personal info */}
                    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-850">
                      <div className="flex justify-between items-center border-b border-slate-900 pb-2 mb-3">
                        <span className="text-xs font-bold text-white uppercase flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                          3. Informations SocioProfessionnelles
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="text-[10px] text-orange-400 font-bold hover:underline cursor-pointer"
                        >
                          Modifier
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                        <div>
                          <span className="text-slate-500 text-[10px]">PROFESSION :</span>
                          <p className="text-slate-300 font-semibold">{profession}</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px]">NIVEAU D'ÉTUDES :</span>
                          <p className="text-slate-300 font-semibold">{educationLevel}</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px]">TÉLÉPHONE PRINCIPAL :</span>
                          <p className="text-slate-300 font-semibold font-mono">{phone}</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px]">E-MAIL :</span>
                          <p className="text-slate-300 font-semibold truncate">{email || 'Néant'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Part 4: Document */}
                    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-850">
                      <div className="flex justify-between items-center border-b border-slate-900 pb-2 mb-3">
                        <span className="text-xs font-bold text-white uppercase flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          4. Pièce d'Identité
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(4)}
                          className="text-[10px] text-orange-400 font-bold hover:underline cursor-pointer"
                        >
                          Modifier
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                        <div>
                          <span className="text-slate-500 text-[10px]">TYPE DE PIÈCE :</span>
                          <p className="text-slate-300 font-semibold uppercase">{documentType}</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px]">NUMÉRO DE PIÈCE :</span>
                          <p className="text-slate-300 font-semibold font-mono uppercase">{documentNumber}</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px]">DATE D'EXPIRATION :</span>
                          <p className="text-slate-300 font-semibold">{documentExpiry || 'Néant'}</p>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* Declarant Tactile Signature Checkbox */}
                  <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={signatureConfirmed}
                        onChange={(e) => setSignatureConfirmed(e.target.checked)}
                        className="w-5 h-5 accent-emerald-500 rounded border-slate-700 bg-slate-900 mt-0.5 shrink-0 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <span className="text-xs font-extrabold text-slate-200 block">Signature biométrique tactile du déclarant (Requis)</span>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Le citoyen certifie par sa signature tactile que toutes les déclarations ci-dessus sont fidèles à la réalité administrative et civile de sa situation en Côte d'Ivoire.
                        </p>
                      </div>
                    </label>
                  </div>
                </motion.div>
              )}

            </AnimatePresence>

            {/* Form Controls & Footer */}
            <div className="pt-6 border-t border-slate-800 flex items-center justify-between gap-4">
              
              {/* Back button */}
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-5 py-3.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl border border-slate-750 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft size={14} />
                  Retour
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="px-5 py-3.5 bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-800 text-xs font-bold transition-all cursor-pointer"
                >
                  Effacer
                </button>
              )}

              {/* Next/Submit Button */}
              {step < 5 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-extrabold tracking-wider uppercase transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-600/10"
                >
                  Étape Suivante
                  <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-8 py-3.5 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-black tracking-wider uppercase transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-orange-600/15"
                >
                  <CheckCircle2 size={15} />
                  Valider & Enregistrer ({isOnline ? 'En ligne' : 'En cache local'})
                </button>
              )}

            </div>

          </form>

        </div>
      )}
    </div>
  );
};
