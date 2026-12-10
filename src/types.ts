export type Role = 
  | 'PRESIDENTE' 
  | 'COORDENADORA' 
  | 'ASSISTENTE_SOCIAL' 
  | 'PSICOLOGA' 
  | 'PEDAGOGA' 
  | 'ENFERMEIRA' 
  | 'TECNICO_ENFERMAGEM'
  | 'FISIOTERAPEUTA'
  | 'NUTRICIONISTA'
  | 'FABRICANTE_FRALDAS'
  | 'PROJETISTA'
  | 'AUXILIAR_ADMINISTRATIVO'
  | 'ADMIN'
  | 'TESOUREIRA'
  | 'CUIDADORA';

export interface GalleryItem {
  id: string;
  url: string;
  date: string;
  patientId?: string;
  patientName?: string;
  professionalId: string;
  professionalName: string;
  professionalRole: Role;
  activityType: string;
  description?: string;
  category: 'MULTIDISCIPLINAR' | 'OFICINA' | 'REUNIAO' | 'OUTROS';
}

export interface User {
  id: string;
  name: string;
  role: Role;
  email?: string;
  password?: string;
  photoUrl?: string;
  registrationNumber?: string;
}

export interface Donor {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: 'DOADOR' | 'SOCIO_MENSAL';
  amount?: number;
  status: 'ATIVO' | 'INATIVO';
  startDate: string;
}

export interface DiaperDonation {
  id: string;
  beneficiaryId: string;
  beneficiaryName: string;
  date: string;
  quantity: number;
  size: 'TAMANHO_UNICO';
  observations?: string;
  registeredBy: string;
  createdAt?: string;
}

export interface DiaperBeneficiary {
  id: string;
  name: string;
  phone: string;
  address: string;
  document?: string; // CPF or other
  rg?: string;
  birthDate?: string;
  gender?: 'M' | 'F' | 'OUTRO';
  observations?: string;
  familyContact?: string;
  diaperSize?: 'P' | 'M' | 'G' | 'GG' | 'XG' | 'XXG';
  needsEvolution: boolean; // For multi-team accompaniment
  evolutions?: {
    date: string;
    description: string;
    professional: string;
  }[];
  registrationDate: string;
  status: 'ATIVO' | 'INATIVO';
}

export interface DiaperStock {
  id: string;
  quantity: number;
  lastUpdate: string;
  updatedBy: string;
}

export interface DiaperProductionLog {
  id: string;
  date: string;
  quantity: number;
  type: 'PRODUCTION' | 'STOCK_OUT';
  registeredBy: string;
  observations?: string;
}

export interface DiaperRawProduction {
  id: string;
  date: string;
  quantity: number;
  operator: string;
  shift: 'MANHA' | 'TARDE' | 'INTEGRAL';
  observations?: string;
  createdAt: string;
}

export interface DiaperWIPProcessing {
  id: string;
  date: string;
  quantityIn: number;
  quantityOut: number;
  wasteAmount: number;
  wasteReason?: string;
  operator: string;
  observations?: string;
  createdAt: string;
}

export interface DiaperFinalPacking {
  id: string;
  date: string;
  quantityPackaged: number;
  packageType: 'INFANTIL' | 'GERIATRICA' | 'TAMANHO_UNICO';
  batchNumber: string;
  operator: string;
  observations?: string;
  createdAt: string;
}

export interface DiaperProductionGoal {
  id: string;
  month: string; // format YYYY-MM
  targetQuantity: number;
  notes?: string;
  updatedAt: string;
}

export interface FinancialDocument {
  id: string;
  date: string;
  description: string;
  type: 'NOTA_FISCAL' | 'RECIBO' | 'OUTRO';
  imageUrl: string;
  amount?: number;
}

export interface Elderly {
  id: string;
  name: string;
  fullName?: string;
  cpf?: string;
  birthCertificate?: string;
  naturalidade?: string;
  naturalness?: string;
  lastProfession?: string;
  birthDate: string;
  gender?: 'M' | 'F' | 'OUTRO';
  entryDate: string;
  status: 'ATIVO' | 'INATIVO';
  photoUrl?: string;

  // A. Identificação complementar
  maritalStatus?: string;
  raceColor?: string;

  // Shared Fields
  rg?: string;
  susCard?: string;
  address?: string;
  phone?: string;
  responsibleName?: string;
  responsiblePhone?: string;

  // B. Informações Socioeconômicas
  educationFormation?: string;
  socioeconomicStatus?: string;
  ownsProperty?: 'SIM' | 'NAO' | '';
  hasLoans?: 'SIM' | 'NAO' | '';
  loanDetails?: string;
  incomeSource?: string;
  monthlyIncome?: string;
  socioeconomicNotes?: string;

  // C. Informações Familiares e Vínculos
  hasChildren?: 'SIM' | 'NAO' | '';
  childrenCount?: string;
  familyMembersNames?: string;
  familyKinship?: string;
  familyPhone?: string;
  familyAddress?: string;
  familyRelationship?: 'PROXIMA' | 'DISTANTE' | 'FRAGILIZADA' | 'INEXISTENTE' | '';
  mainFamilyReference?: string;

  // D. Informações sobre a Institucionalização
  admissionProfessional?: string;
  admissionReason?: string;
  institutionalizationHistory?: string;
  institutionalizationNotes?: string;

  // E. Saúde e Bem-Estar (Shared Nursing/Physio/Nutrition + PIA)
  diseases?: string;
  medications?: string;
  allergies?: string;
  diagnoses?: string;
  physicalLimitations?: string;
  hasDisability?: 'SIM' | 'NAO' | '';
  disabilityType?: string;
  hasDietaryRestrictions?: 'SIM' | 'NAO' | '';
  dietaryRestrictions?: string;
  hasPsychoactiveSubstanceHistory?: 'SIM' | 'NAO' | '';
  psychoactiveSubstanceDetails?: string;
  healthNotes?: string;

  // F. Participação e Convivência
  groupActivitiesParticipation?: string;
  preferredLeisureActivities?: string;
  institutionalActivitiesParticipation?: string;
  personalInterests?: string;
  socialFollowUpObjectives?: string;
  technicalTeamObservations?: string;

  // G. Identificação do Responsável
  responsibleKinship?: string;
  responsibleCpf?: string;
  responsibleAddress?: string;
  curatorIdentification?: string;
  emergencyContacts?: string;

  // Shared Education/Social (primarily Pedagogy/Social)
  schooling?: string;
  literacyLevel?: 'ALFABETIZADO' | 'ANALFABETO' | 'ALFABETIZADO_FUNCIONAL';

  // H. Outras Informações
  religion?: string;
  observations?: string;
  additionalInfo?: string;

  // Sync metadata
  lastProfessionalSyncAt?: string;
  updatedAt?: string;
}

export interface PIA {
  id: string;
  elderlyId: string;
  date: string;
  responsible: string;
  status: 'EM_ANDAMENTO' | 'CONCLUIDO' | 'REVISAR';
  
  // Social & Financial
  hasBPC: boolean;
  hasPension: boolean;
  hasLoans: boolean;
  loanDetails?: string;
  hasProperty: boolean;
  monthlyIncome: number;
  
  // Family
  familyInvolvement: 'ALTO' | 'MEDIO' | 'BAIXO' | 'NENHUM';
  familyObservations: string;
  
  // Health & Well-being
  healthStatus: string;
  medications: string;
  mobilityStatus: string;
  
  // Objectives & Actions
  objectives: string;
  actions: string;
  observations: string;
}

export interface EvolutionRecord {
  id: string;
  elderlyId: string;
  professionalId: string;
  professionalRole: Role;
  date: string;
  content: string;
  type: 'INDIVIDUAL' | 'GRUPO' | 'VISITA_DOMICILIAR';
}

export interface FinancialRecord {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'RECEITA' | 'DESPESA';
  category: string;
  // Stock Integration
  originModule?: 'STOCK' | string;
  stockMovementId?: string;
  stockProductId?: string;
  stockProductName?: string;
  stockQuantity?: number;
  supplier?: string;
  invoiceNumber?: string;
  createdAt?: string;
  createdBy?: string;
}

export interface InstitutionalInfo {
  mission: string;
  vision: string;
  values: string;
  history: string;
}

export interface AttachedDocument {
  id?: string;
  name: string;
  type: string;
  base64?: string;
  size?: string;
  sizeBytes?: number;
  isChunked?: boolean;
  chunkCount?: number;
  uploadedAt?: string;
  url?: string;
}

export interface Workshop {
  id: string;
  title: string;
  date: string;
  description: string;
  participants: string[];
  type: 'OFICINA' | 'CAPACITACAO' | 'ACAO_MES';
  // 5W2H fields
  what: string;
  why: string;
  where: string;
  when: string;
  who: string;
  how: string;
  howMuch: string;
  registeredBy?: string;
  professionalId?: string;
  coWorkers?: string[];
  photos?: string[];
  documents?: AttachedDocument[];
}

export interface AdminReminder {
  id?: string;
  category: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export interface CommunityElderly {
  id: string;
  name: string;
  age: number;
  birthDate: string;
  address: string;
  phone: string;
  healthConditions: string;
  medications: string;
  interests: string[];
  livingSituation: string;
  emergencyContact: string;
  registeredAt: string;
}

export interface Caregiver {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  experience: string;
  trainingInterests: string[];
  registeredAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  type: 'COMPROMISSO' | 'FERIADO' | 'REUNIAO' | 'OFICINA' | 'ROTINA';
  description?: string;
  time?: string;
  location?: string;
}

export interface Volunteer {
  id: string;
  name: string;
  cpf: string;
  address: string;
  type: 'VOLUNTARIO' | 'ESTAGIARIO';
  startDate: string;
  activities: string;
  status: 'ATIVO' | 'INATIVO';
  createdAt: string;
}

export interface Professional {
  id: string;
  name: string;
  role: Role;
  registrationNumber: string;
  cpf?: string;
  phone: string;
  email: string;
  address: string;
  admissionDate: string;
  status: 'ATIVO' | 'INATIVO';
  observations?: string;
  createdAt: string;
  sector?: string;
  photoUrl?: string;
  permissions?: string[];
  uid?: string;
  perfil?: string;
  setor?: string;
  permissões?: string[];
  cargo?: string;
}

export interface ProfessionalEvaluation {
  id: string;
  professionalId: string;
  professionalName: string;
  professionalRole: string;
  evaluatorId: string;
  evaluatorName: string;
  date: string;
  attendance: number;               // 1-5 scale
  teamwork: number;                 // 1-5 scale
  competence: number;               // 1-5 scale
  proactivity: number;              // 1-5 scale
  relationshipWithElderly: number;  // 1-5 scale
  comments: string;
  recommendations: string;
  createdAt: string;
}

export interface FamilyEngagement {
  id: string;
  elderlyId: string;
  date: string;
  type: 'VISITA' | 'REUNIAO' | 'CONTATO_TELEFONICO';
  summary: string;
}

export interface PhysioPatient {
  id: string;
  elderlyId?: string;
  name: string;
  age: number;
  diagnosis: string;
  phone: string;
  photoUrl?: string;
  observations: string;
  category: 'ORTOPEDIA' | 'NEUROLOGICO' | 'IDOSOS' | 'OUTRO';
  photos?: string[];
  createdAt: string;
}

export interface PhysioAssessment {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  complaint: string;
  hda?: string; // História da Doença Atual
  hpp?: string; // História Patológica Pregressa
  complementaryExams?: string;
  currentMedications?: string;
  vitals?: {
    heartRate?: number;
    respRate?: number;
    bloodPressure?: string;
  };
  inspectionPalpation?: string;
  specificTests?: string;
  medicalDiagnosis?: string;
  functionalDiagnosis?: string; // Diagnóstico Cinético Funcional
  treatmentObjectives?: string;
  treatmentPlan?: string;
  painScale: number;
  motionLimitation: string;
  physicalTests: string;
  fallRisk?: 'BAIXO' | 'MEDIO' | 'ALTO';
  mobilityLevel?: string;
  independenceADLs?: string;
  medicalHistory?: string;
  photos?: string[];
}

export interface PhysioEvolution {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  procedures: string;
  evolution: string;
  observations: string;
  painLevel?: number;
  photos?: string[];
  coWorkers?: string[];
  registeredBy?: string;
}

export interface PhysioExercise {
  id: string;
  title: string;
  description: string;
  category: 'ALONGAMENTO' | 'FORTALECIMENTO' | 'REABILITACAO' | 'OUTRO';
  videoUrl?: string;
  imageUrl?: string;
  photos?: string[];
}

export interface PhysioAppointment {
  id: string;
  patientId: string;
  date: string;
  time: string;
  status: 'ATENDIDO' | 'FALTOU' | 'PENDENTE';
  observations?: string;
  photos?: string[];
}

export interface NursingPatient {
  id: string;
  elderlyId?: string;
  name: string;
  age: number;
  diagnosis: string;
  comorbidities: string;
  allergies: string;
  familyContact: string;
  riskLevel: 'BAIXO' | 'MEDIO' | 'ALTO';
  isBedridden: boolean;
  fallRisk: 'BAIXO' | 'MEDIO' | 'ALTO';
  careDegree: 'GRAU_1' | 'GRAU_2' | 'GRAU_3';
  photoUrl?: string;
  createdAt: string;
}

export interface Medication {
  id: string;
  patientId: string;
  name: string;
  dosage: string;
  route: 'ORAL' | 'IV' | 'IM' | 'SUBCUTANEA' | 'TOPICA' | 'OUTRA';
  frequency: string;
  times: string[];
  status: 'ATIVO' | 'SUSPENSO';
  type: 'CONTINUA' | 'CONTROLADA' | 'PONTUAL';
  startDate: string;
  endDate?: string;
  period?: string;
  registeredBy?: string;
  prescriber?: string;
}

export interface MedicationAdministration {
  id: string;
  patientId: string;
  medicationId: string;
  scheduledTime: string;
  administeredTime?: string;
  status: 'PENDENTE' | 'ADMINISTRADO' | 'RECUSADO' | 'ATRASADO';
  administeredBy?: string;
  observations?: string;
  date: string;
}

export interface VitalSigns {
  id: string;
  patientId: string;
  date: string;
  time: string;
  systolicBP: number;
  diastolicBP: number;
  heartRate: number;
  temperature: number;
  saturation: number;
  respiratoryRate?: number;
  bloodGlucose?: number;
  registeredBy: string;
}

export interface DressingRecord {
  id: string;
  patientId: string;
  date: string;
  woundType: string;
  location: string;
  aspect: string;
  conduct: string;
  nextChangeDate: string;
  registeredBy: string;
  photoUrl?: string;
  photos?: string[];
}

export interface NursingEvolution {
  id: string;
  patientId: string;
  date: string;
  time: string;
  content: string;
  registeredBy: string;
  photos?: string[];
  coWorkers?: string[];
}

export interface IncidentRecord {
  id: string;
  patientId: string;
  date: string;
  time: string;
  type: 'QUEDA' | 'FEBRE' | 'MAL_ESTAR' | 'INTERNACAO' | 'OUTRO';
  description: string;
  conduct: string;
  registeredBy: string;
  photos?: string[];
}

export interface ShiftSchedule {
  id: string;
  date: string;
  shift: 'MANHA' | 'TARDE' | 'NOITE';
  professionals: string[];
  staffMemberIds?: string[];
  observations?: string;
  activities: string;
}

export interface CaregiverShiftReport {
  id: string;
  date: string; // YYYY-MM-DD
  shift: 'MANHA' | 'TARDE' | 'NOITE' | '24_HORAS';
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  caregiverId: string;
  caregiverName: string;
  caregiverEmail: string;
  teamMembers: Array<{
    id?: string;
    name: string;
    role?: string;
  }>;
  status: 'TRANQUILO' | 'COM_OCORRENCIAS' | 'INTERCORRENCIA';
  generalNotes: string;
  audioTranscript?: string;
  photoTranscript?: string;
  residentNotes: Array<{
    elderlyId: string;
    elderlyName: string;
    statusTags: string[];
    observation: string;
  }>;
  hasIncidents: boolean;
  incidents: Array<{
    elderlyId: string;
    elderlyName: string;
    time?: string;
    description: string;
    actionTaken: string;
    notifiedPeople: string[];
  }>;
  diapersUsed: Array<{
    elderlyId: string;
    elderlyName: string;
    size: string;
    quantity: number;
    time?: string;
  }>;
  totalDiapersCount: number;
  isDraft: boolean;
  createdAt: string;
  createdByUserId: string;
  createdByName: string;
  createdByEmail: string;
  finishedAt?: string;
  updatedAt?: string;
  updatedByUserId?: string;
  updatedByName?: string;
  changeLog?: Array<{
    timestamp: string;
    userId: string;
    userName: string;
    action: string;
    details?: string;
  }>;
}

export type StaffRole = 'CUIDADOR' | 'SERVICO_GERAIS' | 'COZINHEIRA' | 'VIGIA';

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  cpf?: string;
  phone?: string;
  email?: string;
  address?: string;
  admissionDate?: string;
  status: 'ATIVO' | 'INATIVO';
  observations?: string;
  createdAt: string;
}

export interface AVDRecord {
  id: string;
  patientId: string;
  date: string;
  feeding: 'INDEPENDENTE' | 'ASSISTIDA' | 'DEPENDENTE';
  hygiene: 'INDEPENDENTE' | 'ASSISTIDA' | 'DEPENDENTE';
  dressing: 'INDEPENDENTE' | 'ASSISTIDA' | 'DEPENDENTE';
  mobility: 'INDEPENDENTE' | 'ASSISTIDA' | 'DEPENDENTE';
  sleep: 'BOM' | 'AGITADO' | 'INSÔNIA';
  observations?: string;
  registeredBy: string;
}

export interface DiaperChangeRecord {
  id: string;
  patientId: string;
  date: string;
  time: string;
  aspect: 'NORMAL' | 'ALTERADO';
  observations?: string;
  registeredBy: string;
}

export interface PsychPatient {
  id: string;
  elderlyId?: string;
  name: string;
  age: number;
  entryDate: string;
  familyContact: string;
  lifeHistory: string;
  hasVisits: boolean;
  photoUrl?: string;
  createdAt: string;
}

export interface PsychInitialAssessment {
  id: string;
  patientId: string;
  targetName?: string;
  targetType?: string;
  date: string;
  emotionalState: string;
  cognition: 'ORIENTADO' | 'DESORIENTADO';
  mood: string;
  adaptationLevel: string;
  observations: string;
  registeredBy: string;
}

export interface PsychEvolution {
  id: string;
  patientId: string;
  patientIds?: string[];
  targetName?: string;
  targetType?: string;
  date: string;
  time: string;
  observation: string;
  intervention: string;
  registeredBy: string;
  photos?: string[];
  coWorkers?: string[];
}

export interface PsychAppointment {
  id: string;
  patientId: string;
  patientIds?: string[];
  targetName?: string;
  targetType?: string;
  date: string;
  time: string;
  type: 'INDIVIDUAL' | 'GRUPO' | 'RODA_CONVERSA';
  status: 'REALIZADO' | 'FALTOU' | 'PENDENTE';
  observations?: string;
  registeredBy: string;
}

export interface PsychEmotionalMonitoring {
  id: string;
  patientId: string;
  patientIds?: string[];
  targetName?: string;
  targetType?: string;
  date: string;
  sadness: 'LEVE' | 'MODERADO' | 'INTENSO' | 'NENHUM';
  anxiety: 'LEVE' | 'MODERADO' | 'INTENSO' | 'NENHUM';
  loneliness: 'LEVE' | 'MODERADO' | 'INTENSO' | 'NENHUM';
  irritability: 'LEVE' | 'MODERADO' | 'INTENSO' | 'NENHUM';
  wellBeing: 'FELIZ' | 'NEUTRO' | 'TRISTE';
  observations?: string;
  registeredBy: string;
}

export interface PsychFamilyBond {
  id: string;
  patientId: string;
  patientIds?: string[];
  targetName?: string;
  targetType?: string;
  date: string;
  receivesVisits: boolean;
  frequency: string;
  familyRelationship: string;
  observations?: string;
  registeredBy: string;
}

export interface PsychActivity {
  id: string;
  date: string;
  title: string;
  type: 'OFICINA' | 'DINAMICA' | 'GRUPO';
  description: string;
  participants: string[]; // patientIds
  patientIds?: string[];
  registeredBy: string;
  photos?: string[];
  coWorkers?: string[];
}

export interface PsychCognitionAssessment {
  id: string;
  patientId: string;
  patientIds?: string[];
  targetName?: string;
  targetType?: string;
  date: string;
  memory: 'PRESERVADO' | 'COMPROMETIDO';
  attention: 'PRESERVADO' | 'COMPROMETIDO';
  orientation: 'PRESERVADO' | 'COMPROMETIDO';
  observations?: string;
  registeredBy: string;
}

export interface PsychInterventionPlan {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  objectives: string;
  strategies: string;
  followUp: string;
  registeredBy: string;
}

export interface PedagogyPatient {
  id: string;
  elderlyId?: string;
  name: string;
  age: number;
  schooling: string;
  previousProfession: string;
  interests: string[];
  cognitiveLimitations: string;
  literacyLevel: 'ALFABETIZADO' | 'ANALFABETO' | 'ALFABETIZADO_FUNCIONAL';
  cognitiveLevel: 'ALTO' | 'MEDIO' | 'BAIXO';
  favoriteActivities: string[];
  routinePreference: 'GRUPO' | 'SOZINHO' | 'MISTO';
  photoUrl?: string;
  createdAt: string;
}

export interface PedagogyInitialAssessment {
  id: string;
  patientId: string;
  date: string;
  memory: 'PRESERVADO' | 'LEVE_COMPROMETIMENTO' | 'COMPROMETIDO';
  attention: 'PRESERVADO' | 'LEVE_COMPROMETIMENTO' | 'COMPROMETIDO';
  language: 'PRESERVADO' | 'LEVE_COMPROMETIMENTO' | 'COMPROMETIDO';
  comprehension: 'PRESERVADO' | 'LEVE_COMPROMETIMENTO' | 'COMPROMETIDO';
  orientation: 'PRESERVADO' | 'LEVE_COMPROMETIMENTO' | 'COMPROMETIDO';
  praxis: 'PRESERVADO' | 'LEVE_COMPROMETIMENTO' | 'COMPROMETIDO';
  gnosis: 'PRESERVADO' | 'LEVE_COMPROMETIMENTO' | 'COMPROMETIDO';
  observations: string;
  registeredBy: string;
}

export interface PedagogyEvolution {
  id: string;
  patientId: string;
  date: string;
  time?: string;
  activityTitle: string;
  participation: 'ATIVO' | 'PASSIVO' | 'RECUSOU';
  response: string;
  observations: string;
  registeredBy: string;
  photos?: string[];
  coWorkers?: string[];
}

export interface PedagogyActivity {
  id: string;
  date: string;
  time: string;
  title: string;
  type: 'MEMORIA' | 'PINTURA' | 'MUSICA' | 'JOGOS' | 'LEITURA' | 'OUTRO';
  description: string;
  participants: string[]; // patientIds
  registeredBy: string;
  photos?: string[];
  coWorkers?: string[];
}

export interface PedagogyStimulationTracking {
  id: string;
  patientId: string;
  date: string;
  time?: string;
  memoryScore: number; // 0-10
  attentionScore: number; // 0-10
  reasoningScore: number; // 0-10
  languageScore: number; // 0-10
  observations: string;
  registeredBy: string;
}

export interface PedagogySocialParticipation {
  id: string;
  patientId: string;
  date: string;
  time?: string;
  interactionLevel: 'ALTO' | 'MEDIO' | 'BAIXO';
  isIsolated: boolean;
  isCommunicative: boolean;
  observations: string;
  registeredBy: string;
}

export interface PedagogyIndividualPlan {
  id: string;
  patientId: string;
  date: string;
  time?: string;
  objectives: string;
  indicatedActivities: string[];
  strategies: string;
  registeredBy: string;
}

export interface PedagogyLifeHistory {
  id: string;
  patientId: string;
  memories: string;
  photos: string[]; // URLs
  stories: string;
  timelineEvents: { date: string; event: string }[];
  registeredBy: string;
}

export interface SocialPatient {
  id: string;
  elderlyId?: string;
  name: string;
  birthDate: string;
  naturalness: string;
  maritalStatus: 'SOLTEIRO' | 'CASADO' | 'DIVORCIADO' | 'VIUVO' | 'OUTRO';
  schooling: string;
  previousProfession: string;
  income: number;
  benefits: ('BPC' | 'APOSENTADORIA' | 'OUTRO' | 'NENHUM')[];
  benefitStatus: 'ATIVO' | 'SUSPENSO' | 'NAO_POSSUI';
  inssMonitoring?: string;
  cadUnicoUpdateDate?: string;
  hasLoans?: boolean;
  loanDetails?: string;
  isFamilyComplementing?: boolean;
  familyComplementDetails?: string;
  address?: string;
  phone?: string;
  responsibleName?: string;
  responsiblePhone?: string;
  photoUrl?: string;
  createdAt: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  kinship: string;
  phone: string;
  isMainContact: boolean;
  visitFrequency: 'SEMANAL' | 'QUINZENAL' | 'MENSAL' | 'RARO' | 'INEXISTENTE';
  relationshipQuality: 'BOA' | 'REGULAR' | 'DISTANTE' | 'ROMPIDA';
}

export interface SocialFamilyTie {
  id: string;
  patientId: string;
  patientIds?: string[];
  hasFamily: boolean;
  members: FamilyMember[];
  observations: string;
  abandonmentRisk: boolean;
  registeredBy: string;
  updatedAt: string;
}

export interface SocialDocumentation {
  id: string;
  patientId: string;
  patientIds?: string[];
  rg: 'COMPLETO' | 'PENDENTE' | 'INEXISTENTE';
  cpf: 'COMPLETO' | 'PENDENTE' | 'INEXISTENTE';
  sus: 'COMPLETO' | 'PENDENTE' | 'INEXISTENTE';
  birthCertificate: 'COMPLETO' | 'PENDENTE' | 'INEXISTENTE';
  addressProof: 'COMPLETO' | 'PENDENTE' | 'INEXISTENTE';
  observations?: string;
  updatedAt: string;
}

export interface SocialLegalSituation {
  id: string;
  patientId: string;
  patientIds?: string[];
  hasCurator: boolean;
  curatorName?: string;
  isInterdicted: boolean;
  processNumber?: string;
  comarca?: string;
  situationStatus: 'REGULAR' | 'EM_ANDAMENTO' | 'PENDENTE';
  observations?: string;
  updatedAt: string;
}

export interface SocialStudy {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  lifeHistory: string;
  socialConditions: string;
  institutionalizationReason: string;
  supportNetwork: string;
  technicalOpinion: string;
  registeredBy: string;
}

export interface SocialEvolution {
  id: string;
  patientId?: string;
  patientIds?: string[];
  date: string;
  serviceType: string;
  observation: string;
  textPlan?: string;
  conduct: string;
  registeredBy: string;
  photos?: string[];
  coWorkers?: string[];
}

export interface SocialReferral {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  destination: 'CRAS' | 'CREAS' | 'INSS' | 'DEFENSORIA' | 'SAUDE' | 'OUTRO';
  description: string;
  status: 'CONCLUIDO' | 'EM_ANDAMENTO' | 'NAO_REALIZADO';
  observations?: string;
  registeredBy: string;
}

export interface SocialFamilyVisit {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  visitorName: string;
  kinship: string;
  observations: string;
  registeredBy: string;
}

export interface SocialRiskSituation {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  type: 'ABANDONO' | 'NEGLIGENCIA' | 'VIOLACAO_DIREITOS' | 'OUTRO';
  description: string;
  severity: 'BAIXA' | 'MEDIA' | 'ALTA';
  status: 'IDENTIFICADO' | 'EM_ACOMPANHAMENTO' | 'RESOLVIDO';
  registeredBy: string;
}

export interface NutritionPatient {
  id: string;
  elderlyId?: string;
  name: string;
  age: number;
  dietType: 'LIVRE' | 'BRANDA' | 'PASTOSA' | 'LIQUIDA' | 'ENTERAL' | 'DIABETICA' | 'HIPOSSODICA';
  consistency: 'NORMAL' | 'ESPESSADA' | 'RESTRITA';
  comorbidities?: string;
  allergies: string[];
  intolerances: string[];
  riskLevel: 'BAIXO' | 'MEDIO' | 'ALTO';
  photoUrl?: string;
  createdAt: string;
}

export interface NutritionEvolution {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  time?: string;
  acceptance: 'BOA' | 'REGULAR' | 'RUIM';
  hydrationLevel: 'BOM' | 'MODERADO' | 'BAIXO';
  weight?: number;
  height?: number;
  bmi?: number;
  observations: string;
  conduct: string;
  registeredBy: string;
  photos?: string[];
  coWorkers?: string[];
}

export interface NutritionAnthropometry {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  weight: number;
  height: number;
  armCircumference?: number;
  calfCircumference?: number;
  bmi: number;
  nutritionalStatus: 'EUTROFICO' | 'DESNUTRIDO' | 'SOBREPESO' | 'OBESO';
  observations?: string;
  registeredBy: string;
}

export interface NutritionMealPlan {
  id: string;
  patientId: string;
  patientIds?: string[];
  date: string;
  breakfast: string;
  morningSnack?: string;
  lunch: string;
  afternoonSnack: string;
  dinner: string;
  supper?: string;
  recommendations: string;
  registeredBy: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'SCHEDULE' | 'INCIDENT' | 'SYSTEM' | 'URGENTE';
  date: string; // ISO string
  read: boolean;
  targetRole?: Role | 'ALL';
  professionalName?: string;
  link?: string;
  targetUserId?: string;
  targetEmail?: string;
  usuarioId?: string;
  atividadeId?: string;
  tipo?: string;
  rotaDestino?: string;
  mensagem?: string;
  data?: string;
  lida?: boolean;
}

export interface PresidencySupportDocument {
  id: string;
  title: string;
  category: 'ATA' | 'OFICIO' | 'MINUTA' | 'REGIMENTO' | 'OUTRO';
  date: string;
  description: string;
  url?: string;
  attachmentName?: string;
  attachmentSize?: string;
  attachmentId?: string;
  attachmentChunked?: boolean;
  attachmentChunkCount?: number;
  status: 'EM_ELABORACAO' | 'APROVADO' | 'ARQUIVADO';
  author: string;
  createdAt: string;
}

export interface InstitutionalSupportRecord {
  id: string;
  title: string;
  type: 'OFICIO_RECEBIDO' | 'OFICIO_EXPEDIDO' | 'CONTATO_EXTERNO' | 'PARCERIA';
  recipientSender: string;
  date: string;
  description: string;
  status: 'PENDENTE' | 'RESPONDIDO' | 'CONCLUIDO' | 'ATIVO';
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentSize?: string;
  attachmentId?: string;
  attachmentChunked?: boolean;
  attachmentChunkCount?: number;
  createdAt: string;
}

export interface TreasuryReceipt {
  id: string;
  receiptNumber: string;
  date: string;
  amount: number;
  paymentMethod: string;
  category: string;
  description: string;
  payerName: string;
  cpf?: string;
  registeredBy: string;
  observations?: string;
  createdAt: string;
  status: 'ATIVO' | 'CANCELADO';
  cancelReason?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  donorId?: string;
  donationType?: 'EVENTUAL' | 'RECORRENTE' | 'EMPRESA' | 'PESSOA_FISICA' | 'OUTRA';
  finality?: string;
  // Material / Physical Donations
  donationKind?: 'FINANCIAL' | 'MATERIAL';
  materialCategory?: 'ALIMENTOS' | 'LIMPEZA' | 'HIGIENE' | 'MOVEIS' | 'ELETROS' | 'OUTROS';
  itemDetails?: string;
  quantityOrVolume?: string;
  itemCondition?: string;
  estimatedValue?: number;
  destination?: string;
}

export interface TreasuryExpense {
  id: string;
  date: string;
  amount: number;
  category: string;
  favored: string;
  paymentMethod: string;
  description: string;
  receiptUrl?: string;
  registeredBy: string;
  createdAt: string;
  status: 'ATIVO' | 'CANCELADO';
  cancelReason?: string;
  cancelledAt?: string;
  cancelledBy?: string;
}

export interface TreasuryTransaction {
  id: string;
  type: 'RECEITA' | 'DESPESA';
  receiptId?: string;
  receiptNumber?: string;
  date: string;
  amount: number;
  paymentMethod: string;
  category: string;
  description: string;
  payerOrFavored: string;
  cpf?: string;
  receiptUrl?: string;
  registeredBy: string;
  createdAt: string;
  status: 'ATIVO' | 'CANCELADO';
  cancelReason?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  observations?: string;
  donorId?: string;
  donationType?: 'EVENTUAL' | 'RECORRENTE' | 'EMPRESA' | 'PESSOA_FISICA' | 'OUTRA';
  finality?: string;
  isDonation?: boolean;
  originModule?: string;
  // Material / Physical Donations
  donationKind?: 'FINANCIAL' | 'MATERIAL';
  materialCategory?: 'ALIMENTOS' | 'LIMPEZA' | 'HIGIENE' | 'MOVEIS' | 'ELETROS' | 'OUTROS';
  itemDetails?: string;
  quantityOrVolume?: string;
  itemCondition?: string;
  estimatedValue?: number;
  destination?: string;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  action: string;
  module: string;
  description: string;
  userId?: string;
  userName?: string;
  details?: any;
}

export interface StockProduct {
  id: string;
  name: string;
  category: string;
  code: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  location: string;
  supplier: string;
  unitPrice?: number;
  expirationDate?: string;
  batchNumber?: string;
  notes?: string;
  status: 'ATIVO' | 'INATIVO';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  type: 'ENTRADA' | 'SAIDA';
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  supplier?: string;
  destination?: string;
  reason?: string;
  responsible: string;
  notes?: string;
  date: string;
  timestamp: string;
  // Stock Entry details
  origin?: 'COMPRA' | 'DOACAO';
  unitPrice?: number;
  totalPrice?: number;
  invoiceNumber?: string;
  donorName?: string;
  estimatedValue?: number;
  updatedAt?: string;
  updatedBy?: string;
  // Legacy fields (deprecated)
  deductFromTreasury?: boolean;
  financialTransactionId?: string;
}

export interface ElderlyDiaperUsage {
  id?: string;
  elderlyId: string;
  elderlyName: string;
  usesDiapers: boolean;
  diapersPerDay: number;
  size?: string;
  notes?: string;
  lastLoggedDate?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface DiaperConsumptionLog {
  id: string;
  elderlyId: string;
  elderlyName: string;
  date: string; // YYYY-MM-DD
  quantity: number;
  usesDiapers: boolean;
  notes?: string;
  createdAt: string;
  createdBy: string;
}

export interface DiaperStockEntry {
  id: string;
  date: string; // YYYY-MM-DD
  quantity: number; // units
  origin: string; // e.g. 'DOACAO', 'PRODUCAO_EXTRA', 'INVENTARIO'
  notes?: string;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface DiaperStockPanelConfig {
  id?: string;
  panelTitle?: string;
  panelSubtitle?: string;
  diapersPerPackage?: number;
  diaperSizeLabel?: string;
  factoryPackagedOverride?: number | null;
  manualEntriesOverride?: number | null;
  elderlyConsumptionOverride?: number | null;
  donationsGivenOverride?: number | null;
  dailyDemandOverride?: number | null;
  monthlyGoalOverride?: number | null;
  stockBalanceAdjustment?: number;
  safetyDaysThreshold?: number;
  safetyMinUnits?: number;
  customStatusMessage?: string;
  pinnedAsShortcut?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}



