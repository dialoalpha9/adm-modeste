export type UserRole = 'Administrateur' | 'Superviseur' | 'Agent';

export interface SimulatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  status: 'Actif' | 'Inactif';
  lastSeen: string;
}

export interface SimulatedSession {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  device: 'Android (Device)' | 'Web (Chrome)' | 'Web (Firefox)';
  ipAddress: string;
  loginTime: string;
  isActive: boolean;
}

export interface CitizenRecord {
  id: string;
  lastName: string;         // Nom
  firstNames: string;       // Prénoms
  fullName: string;         // Nom complet (derived/stored for compatibility)
  gender: string;           // Sexe
  dateOfBirth: string;      // Date de naissance
  birthPlace: string;       // Lieu de naissance
  nationality: string;      // Nationalité
  maritalStatus: string;    // Situation matrimoniale
  address: string;          // Lieu d'habitation
  profession: string;       // Profession
  educationLevel: string;   // Niveau d'étude
  primaryActivity: string;  // Activité principale
  phone: string;            // Téléphone
  email: string;            // Email
  documentType: string;     // Type de pièce
  documentNumber: string;   // Numéro de pièce
  photoUrl: string;         // Photo
  registrationDate: string; // Date d'enregistrement
  registrarAgent: string;   // Agent recenseur
  status: 'En attente' | 'Validé' | 'Rejeté'; // Statut
  observations: string;     // Observations
  idNumber: string;         // Unique registration number
  region: string;           // Region (Modeste, Grand-Bassam, etc. Map of neighborhood)
  qrCodeData: string;       // QR payload
  syncStatus: 'synced' | 'pending';
  createdAt: string;
  // New production-ready fields for Côte d'Ivoire location & SMS Module:
  country: string;          // Côte d'Ivoire
  district?: string;        // District (e.g. Comoé)
  department?: string;      // Département (e.g. Grand-Bassam)
  subPrefecture?: string;   // Sous-préfecture (e.g. Grand-Bassam)
  city: string;             // Grand-Bassam, Abidjan, etc.
  neighborhood: string;     // Modeste, Quartier France, etc.
  smsConsent: boolean;      // ADM SMS communications opt-in checkbox
  durationOfResidence?: string; // Durée de résidence
  phoneSecondary?: string;   // Téléphone secondaire
  documentExpiry?: string;   // Date d'expiration de la pièce
  docPhotoRecto?: string;    // Photo recto de la pièce
  docPhotoVerso?: string;    // Photo verso de la pièce
  registrationTime?: string; // Heure d'enregistrement
  isDeleted?: boolean;      // Soft delete
  deletedAt?: string;       // Timestamp for soft delete
}

export type SmsCampaignType = 
  | 'Informations ADM' 
  | 'Promotions ADM' 
  | 'Événements' 
  | 'Sensibilisation' 
  | 'Alertes importantes' 
  | 'Messages personnalisés';

export type SmsCampaignStatus = 'Envoyé' | 'Planifié' | 'En cours' | 'Échec';

export interface SmsRecipient {
  citizenId: string;
  phone: string;
  fullName: string;
  status: 'envoyé' | 'livré' | 'échec';
}

export interface SmsCampaign {
  id: string;
  title: string;
  message: string;
  type: SmsCampaignType;
  filterCriteria: {
    country?: string;
    city?: string;
    neighborhood?: string;
    gender?: string;
    profession?: string;
    ageRange?: string; // e.g., 'all', '18-35', '36-60', '60+'
  };
  scheduledAt?: string; // ISO date-time if scheduled, or undefined if sent immediately
  status: SmsCampaignStatus;
  sentAt: string;
  recipientCount: number;
  recipients: SmsRecipient[];
}

export interface SmsGatewayConfig {
  providerName: string; // e.g., 'Orange CI', 'MTN CI', 'Moov CI', 'Twilio', 'Custom API Gateway'
  apiEndpoint: string;
  apiKey: string;
  senderId: string;
  status: 'Actif' | 'Inactif';
}


export interface SyncLog {
  id: string;
  timestamp: string;
  action: string;
  details: string;
  status: 'Succès' | 'En attente' | 'Erreur';
}

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  code?: string;
  explanation?: string;
}
