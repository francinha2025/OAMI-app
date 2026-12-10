import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db } from '../firebase';
import {
  Elderly,
  EvolutionRecord,
  FamilyEngagement,
  Medication,
  NursingEvolution,
  NursingPatient,
  NutritionAnthropometry,
  NutritionEvolution,
  NutritionMealPlan,
  NutritionPatient,
  PedagogyActivity,
  PedagogyEvolution,
  PedagogyIndividualPlan,
  PedagogyInitialAssessment,
  PedagogyLifeHistory,
  PedagogyPatient,
  PedagogySocialParticipation,
  PhysioAssessment,
  PhysioEvolution,
  PhysioPatient,
  PIA,
  PsychActivity,
  PsychEmotionalMonitoring,
  PsychEvolution,
  PsychFamilyBond,
  PsychInitialAssessment,
  PsychInterventionPlan,
  PsychPatient,
  SocialEvolution,
  SocialFamilyTie,
  SocialFamilyVisit,
  SocialLegalSituation,
  SocialPatient,
  SocialReferral,
  SocialRiskSituation,
  SocialStudy,
  Workshop,
} from '../types';

export interface MultidisciplinaryAssessmentItem {
  area: string;
  date: string;
  summary: string;
  professional?: string;
}

export interface MultidisciplinaryEvolutionItem {
  area: string;
  date: string;
  title?: string;
  description: string;
  conduct?: string;
  professional?: string;
}

export interface MultidisciplinaryActivityItem {
  area: string;
  date: string;
  title: string;
  details: string;
}

export interface MultidisciplinarySummary {
  initialAssessments: MultidisciplinaryAssessmentItem[];
  evolutionsAndConducts: MultidisciplinaryEvolutionItem[];
  activitiesAndWorkshops: MultidisciplinaryActivityItem[];
  activeMedications: {
    name: string;
    dosage?: string;
    schedule?: string;
    route?: string;
  }[];
  familyVisitsCount: number;
  recentFamilyVisits: {
    date: string;
    visitor: string;
    kinship?: string;
    notes?: string;
  }[];
  plansAndObjectives: {
    area: string;
    date: string;
    objectives: string;
    actions?: string;
  }[];
  areaRecords: {
    nursing?: NursingPatient | null;
    physio?: PhysioPatient | null;
    psych?: PsychPatient | null;
    pedagogy?: PedagogyPatient | null;
    social?: SocialPatient | null;
    nutrition?: NutritionPatient | null;
  };
  stats: {
    totalEvolutions: number;
    totalAssessments: number;
    totalActivities: number;
    totalMedications: number;
    totalVisits: number;
    areasWithData: string[];
  };
}

export interface MergedElderlyPiaData {
  resolved: Elderly;
  autoDetectedFields: Partial<Elderly>;
  fieldSources: Record<string, string>;
  multidisciplinary: MultidisciplinarySummary;
  syncedAt: string;
}

export function calculateAgeFromBirthDate(birthDate?: string | null): number | null {
  if (!birthDate) return null;
  try {
    const cleanStr = String(birthDate).trim();
    if (!cleanStr) return null;
    const birth = new Date(cleanStr.includes('T') ? cleanStr : `${cleanStr}T00:00:00`);
    if (isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age >= 0 ? age : null;
  } catch {
    return null;
  }
}

export function formatBrazilianDate(dateStr?: string | null, fallback = 'Não informado'): string {
  if (!dateStr) return fallback;
  const trimmed = String(dateStr).trim();
  if (!trimmed) return fallback;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return trimmed;
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const d = new Date(trimmed);
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }
  return trimmed;
}

export function formatGenderLabel(gender?: string): string {
  if (gender === 'M') return 'Masculino';
  if (gender === 'F') return 'Feminino';
  if (gender === 'OUTRO') return 'Outro';
  return 'Não informado';
}

export function formatYesNo(value?: string): string {
  if (value === 'SIM') return 'Sim';
  if (value === 'NAO') return 'Não';
  return 'Não informado';
}

export function formatFamilyRelationshipLabel(value?: string): string {
  switch (value) {
    case 'PROXIMA':
      return 'Próxima';
    case 'DISTANTE':
      return 'Distante';
    case 'FRAGILIZADA':
      return 'Fragilizada';
    case 'INEXISTENTE':
      return 'Inexistente';
    default:
      return value ? value : 'Não informado';
  }
}

function formatMaritalStatusFromSocial(raw?: SocialPatient['maritalStatus']): string {
  switch (raw) {
    case 'SOLTEIRO':
      return 'Solteiro(a)';
    case 'CASADO':
      return 'Casado(a)';
    case 'DIVORCIADO':
      return 'Divorciado(a) / Separado(a)';
    case 'VIUVO':
      return 'Viúvo(a)';
    case 'OUTRO':
      return 'Outro';
    default:
      return '';
  }
}

function normalizeText(value?: string | null): string {
  if (!value) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function uniqueJoined(values: (string | undefined | null)[], separator = '; '): string {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    if (!raw) continue;
    const trimmed = String(raw).trim();
    if (!trimmed) continue;
    const key = normalizeText(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result.join(separator);
}

interface RawProfessionalSnapshot {
  fetchedAt: number;
  pias: PIA[];
  evolutions: EvolutionRecord[];
  workshops: Workshop[];
  familyEngagements: FamilyEngagement[];
  nursingPatients: NursingPatient[];
  medications: Medication[];
  nursingEvolutions: NursingEvolution[];
  physioPatients: PhysioPatient[];
  physioAssessments: PhysioAssessment[];
  physioEvolutions: PhysioEvolution[];
  psychPatients: PsychPatient[];
  psychInitialAssessments: PsychInitialAssessment[];
  psychEvolutions: PsychEvolution[];
  psychFamilyBonds: PsychFamilyBond[];
  psychActivities: PsychActivity[];
  psychInterventionPlans: PsychInterventionPlan[];
  psychEmotionalMonitorings: PsychEmotionalMonitoring[];
  pedagogyPatients: PedagogyPatient[];
  pedagogyInitialAssessments: PedagogyInitialAssessment[];
  pedagogyEvolutions: PedagogyEvolution[];
  pedagogyActivities: PedagogyActivity[];
  pedagogySocialParticipations: PedagogySocialParticipation[];
  pedagogyIndividualPlans: PedagogyIndividualPlan[];
  pedagogyLifeHistories: PedagogyLifeHistory[];
  socialPatients: SocialPatient[];
  socialFamilyTies: SocialFamilyTie[];
  socialLegalSituations: SocialLegalSituation[];
  socialStudies: SocialStudy[];
  socialEvolutions: SocialEvolution[];
  socialFamilyVisits: SocialFamilyVisit[];
  socialReferrals: SocialReferral[];
  socialRiskSituations: SocialRiskSituation[];
  nutritionPatients: NutritionPatient[];
  nutritionEvolutions: NutritionEvolution[];
  nutritionMealPlans: NutritionMealPlan[];
  nutritionAnthropometries: NutritionAnthropometry[];
}

const CACHE_TTL_MS = 60_000;
let cachedSnapshot: RawProfessionalSnapshot | null = null;

async function safeFetchCollection<T>(collectionName: string, maxDocs = 300): Promise<T[]> {
  try {
    const snap = await getDocs(query(collection(db, collectionName), limit(maxDocs)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) })) as T[];
  } catch (err) {
    console.warn(`[PIA Sync] Could not read collection "${collectionName}":`, err);
    return [];
  }
}

async function getProfessionalSnapshot(forceRefresh = false): Promise<RawProfessionalSnapshot> {
  if (!forceRefresh && cachedSnapshot && Date.now() - cachedSnapshot.fetchedAt < CACHE_TTL_MS) {
    return cachedSnapshot;
  }

  const [
    pias,
    evolutions,
    workshops,
    familyEngagements,
    nursingPatients,
    medications,
    nursingEvolutions,
    physioPatients,
    physioAssessments,
    physioEvolutions,
    psychPatients,
    psychInitialAssessments,
    psychEvolutions,
    psychFamilyBonds,
    psychActivities,
    psychInterventionPlans,
    psychEmotionalMonitorings,
    pedagogyPatients,
    pedagogyInitialAssessments,
    pedagogyEvolutions,
    pedagogyActivities,
    pedagogySocialParticipations,
    pedagogyIndividualPlans,
    pedagogyLifeHistories,
    socialPatients,
    socialFamilyTies,
    socialLegalSituations,
    socialStudies,
    socialEvolutions,
    socialFamilyVisits,
    socialReferrals,
    socialRiskSituations,
    nutritionPatients,
    nutritionEvolutions,
    nutritionMealPlans,
    nutritionAnthropometries,
  ] = await Promise.all([
    safeFetchCollection<PIA>('pias', 250),
    safeFetchCollection<EvolutionRecord>('evolutions', 400),
    safeFetchCollection<Workshop>('workshops', 250),
    safeFetchCollection<FamilyEngagement>('familyEngagements', 250),
    safeFetchCollection<NursingPatient>('nursingPatients', 200),
    safeFetchCollection<Medication>('medications', 400),
    safeFetchCollection<NursingEvolution>('nursingEvolutions', 400),
    safeFetchCollection<PhysioPatient>('physioPatients', 200),
    safeFetchCollection<PhysioAssessment>('physioAssessments', 250),
    safeFetchCollection<PhysioEvolution>('physioEvolutions', 400),
    safeFetchCollection<PsychPatient>('psychPatients', 200),
    safeFetchCollection<PsychInitialAssessment>('psychInitialAssessments', 250),
    safeFetchCollection<PsychEvolution>('psychEvolutions', 400),
    safeFetchCollection<PsychFamilyBond>('psychFamilyBonds', 250),
    safeFetchCollection<PsychActivity>('psychActivities', 250),
    safeFetchCollection<PsychInterventionPlan>('psychInterventionPlans', 250),
    safeFetchCollection<PsychEmotionalMonitoring>('psychEmotionalMonitorings', 250),
    safeFetchCollection<PedagogyPatient>('pedagogyPatients', 200),
    safeFetchCollection<PedagogyInitialAssessment>('pedagogyInitialAssessments', 250),
    safeFetchCollection<PedagogyEvolution>('pedagogyEvolutions', 400),
    safeFetchCollection<PedagogyActivity>('pedagogyActivities', 250),
    safeFetchCollection<PedagogySocialParticipation>('pedagogySocialParticipations', 250),
    safeFetchCollection<PedagogyIndividualPlan>('pedagogyIndividualPlans', 250),
    safeFetchCollection<PedagogyLifeHistory>('pedagogyLifeHistories', 250),
    safeFetchCollection<SocialPatient>('socialPatients', 200),
    safeFetchCollection<SocialFamilyTie>('socialFamilyTies', 250),
    safeFetchCollection<SocialLegalSituation>('socialLegalSituations', 250),
    safeFetchCollection<SocialStudy>('socialStudies', 250),
    safeFetchCollection<SocialEvolution>('socialEvolutions', 400),
    safeFetchCollection<SocialFamilyVisit>('socialFamilyVisits', 300),
    safeFetchCollection<SocialReferral>('socialReferrals', 250),
    safeFetchCollection<SocialRiskSituation>('socialRiskSituations', 250),
    safeFetchCollection<NutritionPatient>('nutritionPatients', 200),
    safeFetchCollection<NutritionEvolution>('nutritionEvolutions', 400),
    safeFetchCollection<NutritionMealPlan>('nutritionMealPlans', 250),
    safeFetchCollection<NutritionAnthropometry>('nutritionAnthropometries', 250),
  ]);

  cachedSnapshot = {
    fetchedAt: Date.now(),
    pias,
    evolutions,
    workshops,
    familyEngagements,
    nursingPatients,
    medications,
    nursingEvolutions,
    physioPatients,
    physioAssessments,
    physioEvolutions,
    psychPatients,
    psychInitialAssessments,
    psychEvolutions,
    psychFamilyBonds,
    psychActivities,
    psychInterventionPlans,
    psychEmotionalMonitorings,
    pedagogyPatients,
    pedagogyInitialAssessments,
    pedagogyEvolutions,
    pedagogyActivities,
    pedagogySocialParticipations,
    pedagogyIndividualPlans,
    pedagogyLifeHistories,
    socialPatients,
    socialFamilyTies,
    socialLegalSituations,
    socialStudies,
    socialEvolutions,
    socialFamilyVisits,
    socialReferrals,
    socialRiskSituations,
    nutritionPatients,
    nutritionEvolutions,
    nutritionMealPlans,
    nutritionAnthropometries,
  };

  return cachedSnapshot;
}

export function invalidatePiaSyncCache(): void {
  cachedSnapshot = null;
}

function matchesElderlyName(candidateName: string | undefined, elderly: Elderly): boolean {
  const normCandidate = normalizeText(candidateName);
  if (!normCandidate || normCandidate.length < 3) return false;
  const normShort = normalizeText(elderly.name);
  const normFull = normalizeText(elderly.fullName);
  if (normShort && (normCandidate === normShort || normCandidate.includes(normShort) || normShort.includes(normCandidate))) {
    return true;
  }
  if (normFull && (normCandidate === normFull || normCandidate.includes(normFull) || normFull.includes(normCandidate))) {
    return true;
  }
  return false;
}

function findSpecialtyPatient<T extends { id: string; elderlyId?: string; name?: string }>(
  list: T[],
  elderly: Elderly
): T | null {
  const byId = list.find((item) => item.elderlyId === elderly.id || item.id === elderly.id);
  if (byId) return byId;
  return list.find((item) => matchesElderlyName(item.name, elderly)) || null;
}

function mapBondQualityToFamilyRelationship(
  raw?: string
): 'PROXIMA' | 'DISTANTE' | 'FRAGILIZADA' | 'INEXISTENTE' | '' {
  const norm = normalizeText(raw);
  if (!norm) return '';
  if (norm.includes('fortal') || norm.includes('alto') || norm.includes('proxim') || norm.includes('boa') || norm.includes('presente')) {
    return 'PROXIMA';
  }
  if (norm.includes('fragil') || norm.includes('conflit') || norm.includes('moderad') || norm.includes('medio') || norm.includes('regular')) {
    return 'FRAGILIZADA';
  }
  if (norm.includes('dist') || norm.includes('baixo') || norm.includes('raro')) {
    return 'DISTANTE';
  }
  if (norm.includes('inexist') || norm.includes('rompid') || norm.includes('nenhum') || norm.includes('ausente')) {
    return 'INEXISTENTE';
  }
  return '';
}

function mapRoleLabel(role?: string): string {
  const map: Record<string, string> = {
    ENFERMEIRA: 'Enfermagem',
    TECNICO_ENFERMAGEM: 'Técnico de Enfermagem',
    FISIOTERAPEUTA: 'Fisioterapia',
    PSICOLOGA: 'Psicologia',
    PEDAGOGA: 'Pedagogia',
    ASSISTENTE_SOCIAL: 'Serviço Social',
    NUTRICIONISTA: 'Nutrição',
    COORDENADORA: 'Coordenação',
    PRESIDENTE: 'Presidência',
    CUIDADORA: 'Cuidadoras',
  };
  return (role && map[role]) || role || 'Equipe Multidisciplinar';
}

export async function fetchAndAggregateElderlyProfessionalData(
  elderly: Elderly,
  options?: { forceRefresh?: boolean }
): Promise<MergedElderlyPiaData> {
  const snap = await getProfessionalSnapshot(Boolean(options?.forceRefresh));

  const nursing = findSpecialtyPatient(snap.nursingPatients, elderly);
  const physio = findSpecialtyPatient(snap.physioPatients, elderly);
  const psych = findSpecialtyPatient(snap.psychPatients, elderly);
  const pedagogy = findSpecialtyPatient(snap.pedagogyPatients, elderly);
  const social = findSpecialtyPatient(snap.socialPatients, elderly);
  const nutrition = findSpecialtyPatient(snap.nutritionPatients, elderly);

  const candidateIds = new Set<string>(
    [
      elderly.id,
      nursing?.id,
      physio?.id,
      psych?.id,
      pedagogy?.id,
      social?.id,
      nutrition?.id,
    ].filter((id): id is string => Boolean(id))
  );

  const matchesSingleOrMany = (patientId?: string, patientIds?: string[], targetName?: string) =>
    Boolean(
      (patientId && candidateIds.has(patientId)) ||
        (patientIds && patientIds.some((id) => candidateIds.has(id))) ||
        matchesElderlyName(targetName, elderly)
    );

  // Filter every professional collection for this specific resident
  const residentPias = snap.pias
    .filter((p) => candidateIds.has(p.elderlyId))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const latestPia = residentPias[0] || null;

  const generalEvolutions = snap.evolutions.filter((e) => candidateIds.has(e.elderlyId));
  const residentMeds = snap.medications.filter((m) => candidateIds.has(m.patientId));
  const nursingEvs = snap.nursingEvolutions.filter((e) => candidateIds.has(e.patientId));

  const physioAssesses = snap.physioAssessments.filter((a) =>
    matchesSingleOrMany(a.patientId, a.patientIds)
  );
  const physioEvs = snap.physioEvolutions.filter((e) =>
    matchesSingleOrMany(e.patientId, e.patientIds)
  );

  const psychAssesses = snap.psychInitialAssessments.filter((a) =>
    matchesSingleOrMany(a.patientId, undefined, a.targetName)
  );
  const psychEvs = snap.psychEvolutions.filter((e) =>
    matchesSingleOrMany(e.patientId, e.patientIds, e.targetName)
  );
  const psychBonds = snap.psychFamilyBonds.filter((b) =>
    matchesSingleOrMany(b.patientId, b.patientIds, b.targetName)
  );
  const psychActs = snap.psychActivities.filter(
    (a) =>
      (a.patientIds || []).some((pid) => candidateIds.has(pid)) ||
      (a.participants || []).some((p) => candidateIds.has(p) || matchesElderlyName(p, elderly))
  );
  const psychPlans = snap.psychInterventionPlans.filter((p) =>
    matchesSingleOrMany(p.patientId, p.patientIds)
  );
  const psychEmotionals = snap.psychEmotionalMonitorings.filter((m) =>
    matchesSingleOrMany(m.patientId, m.patientIds, m.targetName)
  );

  const pedAssesses = snap.pedagogyInitialAssessments.filter((a) => candidateIds.has(a.patientId));
  const pedEvs = snap.pedagogyEvolutions.filter((e) => candidateIds.has(e.patientId));
  const pedActs = snap.pedagogyActivities.filter((a) =>
    (a.participants || []).some((p) => candidateIds.has(p) || matchesElderlyName(p, elderly))
  );
  const pedParticipations = snap.pedagogySocialParticipations.filter((p) =>
    candidateIds.has(p.patientId)
  );
  const pedPlans = snap.pedagogyIndividualPlans.filter((p) => candidateIds.has(p.patientId));
  const pedHistories = snap.pedagogyLifeHistories.filter((h) => candidateIds.has(h.patientId));

  const socTies = snap.socialFamilyTies.filter((t) =>
    matchesSingleOrMany(t.patientId, t.patientIds)
  );
  const socLegal = snap.socialLegalSituations.filter((l) =>
    matchesSingleOrMany(l.patientId, l.patientIds)
  );
  const socStudies = snap.socialStudies.filter((s) =>
    matchesSingleOrMany(s.patientId, s.patientIds)
  );
  const socEvs = snap.socialEvolutions.filter((e) =>
    matchesSingleOrMany(e.patientId, e.patientIds)
  );
  const socVisits = snap.socialFamilyVisits.filter((v) =>
    matchesSingleOrMany(v.patientId, v.patientIds)
  );
  const socReferrals = snap.socialReferrals.filter((r) =>
    matchesSingleOrMany(r.patientId, r.patientIds)
  );
  const socRisks = snap.socialRiskSituations.filter((r) =>
    matchesSingleOrMany(r.patientId, r.patientIds)
  );

  const nutEvs = snap.nutritionEvolutions.filter((e) =>
    matchesSingleOrMany(e.patientId, e.patientIds)
  );
  const nutPlans = snap.nutritionMealPlans.filter((p) =>
    matchesSingleOrMany(p.patientId, p.patientIds)
  );
  const nutAnthros = snap.nutritionAnthropometries.filter((a) =>
    matchesSingleOrMany(a.patientId, a.patientIds)
  );

  const famEngagements = snap.familyEngagements.filter((f) => candidateIds.has(f.elderlyId));

  const residentWorkshops = snap.workshops.filter((w) =>
    (w.participants || []).some((part) => candidateIds.has(part) || matchesElderlyName(part, elderly))
  );

  // Build resolved fields with priority: saved elderly field > aggregated professional tabs
  const resolved: Elderly = { ...elderly };
  const autoDetectedFields: Partial<Elderly> = {};
  const fieldSources: Record<string, string> = {};

  const applyIfBlank = <K extends keyof Elderly>(
    key: K,
    candidateValue: Elderly[K] | undefined | null,
    sourceLabel: string
  ) => {
    const current = resolved[key];
    const hasCurrent =
      current !== undefined &&
      current !== null &&
      String(current).trim() !== '';

    const hasCandidate =
      candidateValue !== undefined &&
      candidateValue !== null &&
      String(candidateValue).trim() !== '';

    if (!hasCurrent && hasCandidate) {
      resolved[key] = candidateValue as Elderly[K];
      autoDetectedFields[key] = candidateValue as Elderly[K];
      fieldSources[String(key)] = sourceLabel;
    }
  };

  // --- A. IDENTIFICAÇÃO ---
  applyIfBlank('naturalidade', social?.naturalness, 'Serviço Social');
  applyIfBlank('maritalStatus', formatMaritalStatusFromSocial(social?.maritalStatus), 'Serviço Social');
  applyIfBlank('schooling', pedagogy?.schooling || social?.schooling, 'Pedagogia / Serviço Social');
  applyIfBlank('lastProfession', pedagogy?.previousProfession || social?.previousProfession, 'Pedagogia / Serviço Social');
  applyIfBlank('address', social?.address, 'Serviço Social');
  applyIfBlank('phone', social?.phone || physio?.phone, 'Serviço Social / Fisioterapia');
  applyIfBlank('entryDate', psych?.entryDate, 'Psicologia');

  // --- B. INFORMAÇÕES SOCIOECONÔMICAS ---
  applyIfBlank(
    'educationFormation',
    uniqueJoined([
      pedagogy?.schooling,
      pedagogy?.literacyLevel ? `Nível: ${pedagogy.literacyLevel.replace(/_/g, ' ')}` : '',
      social?.schooling,
    ]),
    'Pedagogia'
  );

  const latestStudy = [...socStudies].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];

  const benefitItems: string[] = [];
  if (latestPia?.hasBPC) benefitItems.push('BPC/LOAS');
  if (latestPia?.hasPension) benefitItems.push('Aposentadoria / Pensão');
  if (social?.benefits && social.benefits.length > 0) {
    const realBenefits = social.benefits.filter((b) => b !== 'NENHUM');
    if (realBenefits.length > 0) benefitItems.push(...realBenefits);
  }
  if (latestStudy?.socialConditions) benefitItems.push(latestStudy.socialConditions);

  applyIfBlank('socioeconomicStatus', uniqueJoined(benefitItems), 'Serviço Social / PIA');

  if (latestPia && typeof latestPia.hasProperty === 'boolean') {
    applyIfBlank('ownsProperty', latestPia.hasProperty ? 'SIM' : 'NAO', 'PIA');
  }
  if (typeof social?.hasLoans === 'boolean') {
    applyIfBlank('hasLoans', social.hasLoans ? 'SIM' : 'NAO', 'Serviço Social');
  } else if (latestPia && typeof latestPia.hasLoans === 'boolean') {
    applyIfBlank('hasLoans', latestPia.hasLoans ? 'SIM' : 'NAO', 'PIA');
  }
  applyIfBlank('loanDetails', social?.loanDetails || latestPia?.loanDetails, 'Serviço Social / PIA');

  applyIfBlank(
    'incomeSource',
    uniqueJoined([
      social?.benefits?.filter((b) => b !== 'NENHUM').join(', '),
      social?.benefitStatus && social.benefitStatus !== 'NAO_POSSUI'
        ? `Situação: ${social.benefitStatus}`
        : '',
      latestPia?.hasBPC ? 'BPC' : '',
      latestPia?.hasPension ? 'Aposentadoria/Pensão' : '',
    ]),
    'Serviço Social'
  );

  const detectedIncome = social?.income || latestPia?.monthlyIncome;
  if (detectedIncome && detectedIncome > 0) {
    applyIfBlank(
      'monthlyIncome',
      detectedIncome.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      'Serviço Social / PIA'
    );
  }

  applyIfBlank(
    'socioeconomicNotes',
    uniqueJoined([
      social?.inssMonitoring ? `Acompanhamento INSS: ${social.inssMonitoring}` : '',
      social?.isFamilyComplementing
        ? `Complementação familiar: ${social.familyComplementDetails || 'Sim'}`
        : '',
      latestStudy?.socialConditions,
    ]),
    'Serviço Social'
  );

  // --- C. INFORMAÇÕES FAMILIARES E VÍNCULOS ---
  const latestSocialTie = [...socTies].sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  )[0];
  const latestPsychBond = [...psychBonds].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];

  const familyMemberEntries = [
    ...(latestSocialTie?.members || []).map((m) => `${m.name}${m.kinship ? ` (${m.kinship})` : ''}`),
    ...(socVisits.slice(0, 3).map((v) => `${v.visitorName}${v.kinship ? ` (${v.kinship})` : ''}`)),
  ];
  applyIfBlank('familyMembersNames', uniqueJoined(familyMemberEntries, ', '), 'Serviço Social');

  const kinshipEntries = [
    ...(latestSocialTie?.members || []).map((m) => m.kinship),
    ...(socVisits.slice(0, 3).map((v) => v.kinship)),
  ];
  applyIfBlank('familyKinship', uniqueJoined(kinshipEntries, ', '), 'Serviço Social');

  const familyPhoneEntries = [
    ...(latestSocialTie?.members || []).map((m) => m.phone),
    social?.responsiblePhone,
    nursing?.familyContact,
    psych?.familyContact,
  ];
  applyIfBlank('familyPhone', uniqueJoined(familyPhoneEntries, ' / '), 'Serviço Social / Enfermagem');
  applyIfBlank('familyAddress', social?.address, 'Serviço Social');

  const mainMember =
    latestSocialTie?.members?.find((m) => m.isMainContact) || latestSocialTie?.members?.[0];
  const derivedRelationship =
    mapBondQualityToFamilyRelationship(mainMember?.relationshipQuality) ||
    mapBondQualityToFamilyRelationship(latestPsychBond?.familyRelationship) ||
    mapBondQualityToFamilyRelationship(latestPia?.familyInvolvement) ||
    (latestSocialTie && !latestSocialTie.hasFamily ? 'INEXISTENTE' : '');
  if (derivedRelationship) {
    applyIfBlank('familyRelationship', derivedRelationship, 'Serviço Social / Psicologia');
  }

  applyIfBlank(
    'mainFamilyReference',
    uniqueJoined([
      mainMember ? `${mainMember.name}${mainMember.kinship ? ` (${mainMember.kinship})` : ''}` : '',
      social?.responsibleName,
      nursing?.familyContact,
      psych?.familyContact,
    ]),
    'Serviço Social / Psicologia'
  );

  const childMembers = (latestSocialTie?.members || []).filter((m) =>
    normalizeText(m.kinship).includes('filh')
  );
  if (childMembers.length > 0) {
    applyIfBlank('hasChildren', 'SIM', 'Serviço Social');
    applyIfBlank('childrenCount', String(childMembers.length), 'Serviço Social');
  }

  // --- D. INFORMAÇÕES SOBRE A INSTITUCIONALIZAÇÃO ---
  const latestPsychAssess = [...psychAssesses].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  )[0];
  const latestPedHistory = pedHistories[0];
  const latestRisk = [...socRisks].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];

  applyIfBlank(
    'admissionProfessional',
    uniqueJoined([
      latestStudy?.registeredBy,
      latestPia?.responsible,
      latestPsychAssess?.registeredBy,
    ]),
    'Serviço Social / Psicologia'
  );
  applyIfBlank(
    'admissionReason',
    uniqueJoined([
      latestStudy?.institutionalizationReason,
      latestRisk?.description ? `Situação de risco (${latestRisk.type}): ${latestRisk.description}` : '',
    ]),
    'Serviço Social'
  );
  applyIfBlank(
    'institutionalizationHistory',
    uniqueJoined(
      [
        psych?.lifeHistory,
        latestStudy?.lifeHistory,
        latestPedHistory?.memories,
        latestPedHistory?.stories,
      ],
      '\n'
    ),
    'Psicologia / Serviço Social / Pedagogia'
  );
  applyIfBlank(
    'institutionalizationNotes',
    uniqueJoined([
      latestStudy?.technicalOpinion,
      latestPsychAssess?.adaptationLevel ? `Adaptação institucional: ${latestPsychAssess.adaptationLevel}` : '',
      latestPsychAssess?.observations,
      latestStudy?.supportNetwork ? `Rede de apoio: ${latestStudy.supportNetwork}` : '',
    ]),
    'Serviço Social / Psicologia'
  );

  // --- E. SAÚDE E BEM-ESTAR ---
  const latestPhysioAssess = [...physioAssesses].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  )[0];
  const latestNutPlan = [...nutPlans].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const latestNutAnthro = [...nutAnthros].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  )[0];

  applyIfBlank(
    'diagnoses',
    uniqueJoined([
      nursing?.diagnosis,
      physio?.diagnosis,
      latestPhysioAssess?.medicalDiagnosis,
      latestPhysioAssess?.functionalDiagnosis,
      latestPia?.healthStatus,
    ]),
    'Enfermagem / Fisioterapia'
  );
  applyIfBlank(
    'diseases',
    uniqueJoined([
      nursing?.comorbidities,
      nutrition?.comorbidities,
      nursing?.diagnosis,
    ]),
    'Enfermagem / Nutrição'
  );
  applyIfBlank(
    'allergies',
    uniqueJoined([
      nursing?.allergies,
      nutrition?.allergies?.join(', '),
    ]),
    'Enfermagem / Nutrição'
  );
  applyIfBlank(
    'physicalLimitations',
    uniqueJoined([
      physio?.observations,
      latestPhysioAssess?.motionLimitation,
      latestPhysioAssess?.mobilityLevel ? `Mobilidade: ${latestPhysioAssess.mobilityLevel}` : '',
      nursing?.isBedridden ? 'Acamado(a)' : '',
      nursing?.careDegree ? `Grau de cuidado: ${nursing.careDegree.replace('_', ' ')}` : '',
      latestPia?.mobilityStatus,
    ]),
    'Fisioterapia / Enfermagem'
  );

  const activeMedsFormatted = residentMeds
    .filter((m) => m.status !== 'SUSPENSO')
    .map(
      (m) =>
        `${m.name}${m.dosage ? ` (${m.dosage})` : ''}${
          m.times && m.times.length > 0
            ? ` - ${m.times.join(', ')}`
            : m.frequency
            ? ` - ${m.frequency}`
            : ''
        }`
    );
  applyIfBlank(
    'medications',
    uniqueJoined([...activeMedsFormatted, latestPhysioAssess?.currentMedications, latestPia?.medications], '; '),
    'Enfermagem'
  );

  const dietaryRestrictionsText = uniqueJoined([
    nutrition?.dietType && nutrition.dietType !== 'LIVRE' ? `Dieta: ${nutrition.dietType}` : '',
    nutrition?.consistency && nutrition.consistency !== 'NORMAL' ? `Consistência: ${nutrition.consistency}` : '',
    nutrition?.intolerances?.length ? `Intolerâncias: ${nutrition.intolerances.join(', ')}` : '',
    nutrition?.allergies?.length ? `Alergias alimentares: ${nutrition.allergies.join(', ')}` : '',
    latestNutPlan?.recommendations ? `Recomendações: ${latestNutPlan.recommendations}` : '',
  ]);
  if (dietaryRestrictionsText) {
    applyIfBlank('hasDietaryRestrictions', 'SIM', 'Nutrição');
    applyIfBlank('dietaryRestrictions', dietaryRestrictionsText, 'Nutrição');
  }

  const disabilityHints = uniqueJoined([
    pedagogy?.cognitiveLimitations,
    latestPhysioAssess?.motionLimitation,
  ]);
  if (disabilityHints) {
    applyIfBlank('disabilityType', disabilityHints, 'Pedagogia / Fisioterapia');
  }

  applyIfBlank(
    'healthNotes',
    uniqueJoined([
      nursing?.riskLevel ? `Nível de risco (Enfermagem): ${nursing.riskLevel}` : '',
      nursing?.fallRisk ? `Risco de queda: ${nursing.fallRisk}` : '',
      latestNutAnthro?.nutritionalStatus ? `Estado nutricional: ${latestNutAnthro.nutritionalStatus}` : '',
      latestPhysioAssess?.treatmentPlan ? `Plano Fisioterapia: ${latestPhysioAssess.treatmentPlan}` : '',
    ]),
    'Equipe de Saúde'
  );

  // --- F. PARTICIPAÇÃO E CONVIVÊNCIA ---
  const latestPedPlan = [...pedPlans].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const latestPsychPlan = [...psychPlans].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  )[0];

  const groupActsSummary = uniqueJoined([
    ...psychActs.slice(0, 4).map((a) => `${a.title} (${formatBrazilianDate(a.date)})`),
    ...pedActs.slice(0, 4).map((a) => `${a.title} (${formatBrazilianDate(a.date)})`),
    pedagogy?.routinePreference ? `Preferência de rotina: ${pedagogy.routinePreference}` : '',
  ]);
  applyIfBlank('groupActivitiesParticipation', groupActsSummary, 'Psicologia / Pedagogia');

  applyIfBlank(
    'preferredLeisureActivities',
    uniqueJoined([
      pedagogy?.favoriteActivities?.join(', '),
      pedagogy?.interests?.join(', '),
    ]),
    'Pedagogia'
  );

  const instActsSummary = uniqueJoined([
    ...residentWorkshops.slice(0, 5).map((w) => `${w.title} (${formatBrazilianDate(w.date)})`),
    ...pedParticipations
      .slice(0, 4)
      .map((p) => `Interação ${p.interactionLevel} (${formatBrazilianDate(p.date)})`),
  ]);
  applyIfBlank('institutionalActivitiesParticipation', instActsSummary, 'Oficinas / Pedagogia');

  applyIfBlank(
    'personalInterests',
    uniqueJoined([
      pedagogy?.interests?.join(', '),
      pedagogy?.favoriteActivities?.join(', '),
    ]),
    'Pedagogia'
  );

  applyIfBlank(
    'socialFollowUpObjectives',
    uniqueJoined([
      latestPia?.objectives,
      latestPsychPlan?.objectives,
      latestPedPlan?.objectives,
      latestPhysioAssess?.treatmentObjectives,
    ]),
    'PIA / Psicologia / Pedagogia / Fisioterapia'
  );

  const latestEvNotes = [
    ...nursingEvs.slice(0, 1).map((e) => `Enfermagem (${formatBrazilianDate(e.date)}): ${e.content}`),
    ...physioEvs.slice(0, 1).map((e) => `Fisioterapia (${formatBrazilianDate(e.date)}): ${e.evolution || e.procedures}`),
    ...psychEvs.slice(0, 1).map((e) => `Psicologia (${formatBrazilianDate(e.date)}): ${e.intervention || e.observation}`),
    ...pedEvs.slice(0, 1).map((e) => `Pedagogia (${formatBrazilianDate(e.date)}): ${e.activityTitle} — ${e.response || e.observations}`),
    ...socEvs.slice(0, 1).map((e) => `Serviço Social (${formatBrazilianDate(e.date)}): ${e.conduct || e.observation}`),
    ...nutEvs.slice(0, 1).map((e) => `Nutrição (${formatBrazilianDate(e.date)}): ${e.conduct || e.observations}`),
  ];
  applyIfBlank('technicalTeamObservations', uniqueJoined(latestEvNotes, '\n'), 'Evoluções Multidisciplinares');

  // --- G. IDENTIFICAÇÃO DO RESPONSÁVEL ---
  const latestLegal = [...socLegal].sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  )[0];

  applyIfBlank(
    'responsibleName',
    social?.responsibleName || mainMember?.name || latestLegal?.curatorName,
    'Serviço Social'
  );
  applyIfBlank(
    'responsibleKinship',
    mainMember?.kinship || (latestLegal?.hasCurator ? 'Curador(a)' : ''),
    'Serviço Social'
  );
  applyIfBlank(
    'responsiblePhone',
    social?.responsiblePhone || mainMember?.phone || nursing?.familyContact,
    'Serviço Social / Enfermagem'
  );
  applyIfBlank('responsibleAddress', social?.address, 'Serviço Social');
  applyIfBlank(
    'curatorIdentification',
    latestLegal?.hasCurator
      ? uniqueJoined([
          latestLegal.curatorName ? `Curador(a): ${latestLegal.curatorName}` : 'Possui curatela',
          latestLegal.processNumber ? `Processo: ${latestLegal.processNumber}` : '',
          latestLegal.comarca ? `Comarca: ${latestLegal.comarca}` : '',
          latestLegal.observations,
        ])
      : '',
    'Serviço Social'
  );
  applyIfBlank(
    'emergencyContacts',
    uniqueJoined([
      social?.responsibleName && social?.responsiblePhone
        ? `${social.responsibleName} - ${social.responsiblePhone}`
        : '',
      ...(latestSocialTie?.members || [])
        .filter((m) => m.phone)
        .map((m) => `${m.name} (${m.kinship}): ${m.phone}`),
      nursing?.familyContact,
    ]),
    'Serviço Social / Enfermagem'
  );

  // --- H. OUTRAS INFORMAÇÕES ---
  applyIfBlank('observations', latestPia?.observations || latestPsychAssess?.observations, 'PIA / Psicologia');
  applyIfBlank(
    'additionalInfo',
    uniqueJoined([
      socReferrals.length > 0
        ? `Encaminhamentos sociais: ${socReferrals
            .slice(0, 3)
            .map((r) => `${r.destination} (${r.status})`)
            .join(', ')}`
        : '',
      latestNutPlan?.recommendations ? `Recomendações nutricionais: ${latestNutPlan.recommendations}` : '',
    ]),
    'Serviço Social / Nutrição'
  );

  // --- BUILD MULTIDISCIPLINARY CONSOLIDATION FOR PIA ---
  const initialAssessments: MultidisciplinaryAssessmentItem[] = [];

  physioAssesses.forEach((a) => {
    initialAssessments.push({
      area: 'Fisioterapia',
      date: a.date,
      summary: uniqueJoined([
        a.complaint ? `Queixa: ${a.complaint}` : '',
        a.mobilityLevel ? `Mobilidade: ${a.mobilityLevel}` : '',
        a.motionLimitation ? `Limitação: ${a.motionLimitation}` : '',
        a.treatmentPlan ? `Plano: ${a.treatmentPlan}` : '',
      ]),
    });
  });

  psychAssesses.forEach((a) => {
    initialAssessments.push({
      area: 'Psicologia',
      date: a.date,
      summary: uniqueJoined([
        a.emotionalState ? `Estado emocional: ${a.emotionalState}` : '',
        a.cognition ? `Cognição: ${a.cognition}` : '',
        a.adaptationLevel ? `Adaptação: ${a.adaptationLevel}` : '',
        a.observations,
      ]),
      professional: a.registeredBy,
    });
  });

  pedAssesses.forEach((a) => {
    initialAssessments.push({
      area: 'Pedagogia',
      date: a.date,
      summary: uniqueJoined([
        `Memória: ${a.memory.replace(/_/g, ' ')}`,
        `Atenção: ${a.attention.replace(/_/g, ' ')}`,
        `Linguagem: ${a.language.replace(/_/g, ' ')}`,
        a.observations,
      ]),
      professional: a.registeredBy,
    });
  });

  socStudies.forEach((s) => {
    initialAssessments.push({
      area: 'Serviço Social',
      date: s.date,
      summary: uniqueJoined([
        s.institutionalizationReason ? `Motivo: ${s.institutionalizationReason}` : '',
        s.technicalOpinion ? `Parecer: ${s.technicalOpinion}` : '',
      ]),
      professional: s.registeredBy,
    });
  });

  nutAnthros.forEach((n) => {
    initialAssessments.push({
      area: 'Nutrição',
      date: n.date,
      summary: uniqueJoined([
        n.weight ? `Peso: ${n.weight} kg` : '',
        n.bmi ? `IMC: ${n.bmi.toFixed(1)} (${n.nutritionalStatus})` : '',
        n.observations,
      ]),
      professional: n.registeredBy,
    });
  });

  initialAssessments.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const evolutionsAndConducts: MultidisciplinaryEvolutionItem[] = [];

  generalEvolutions.forEach((e) => {
    evolutionsAndConducts.push({
      area: mapRoleLabel(e.professionalRole),
      date: e.date,
      title: `Evolução (${e.type})`,
      description: e.content,
    });
  });

  nursingEvs.forEach((e) => {
    evolutionsAndConducts.push({
      area: 'Enfermagem',
      date: e.date,
      title: e.time ? `Enfermagem (${e.time})` : 'Enfermagem',
      description: e.content,
      professional: e.registeredBy,
    });
  });

  physioEvs.forEach((e) => {
    evolutionsAndConducts.push({
      area: 'Fisioterapia',
      date: e.date,
      title: e.painLevel !== undefined ? `Dor: ${e.painLevel}/10` : 'Evolução Fisioterapêutica',
      description: uniqueJoined([e.evolution, e.observations]),
      conduct: e.procedures,
      professional: e.registeredBy,
    });
  });

  psychEvs.forEach((e) => {
    evolutionsAndConducts.push({
      area: 'Psicologia',
      date: e.date,
      title: 'Evolução Psicológica',
      description: e.observation,
      conduct: e.intervention,
      professional: e.registeredBy,
    });
  });

  psychEmotionals.forEach((m) => {
    evolutionsAndConducts.push({
      area: 'Psicologia',
      date: m.date,
      title: `Monitoramento Emocional (${m.wellBeing})`,
      description: uniqueJoined([
        `Bem-estar: ${m.wellBeing}`,
        m.anxiety !== 'NENHUM' ? `Ansiedade: ${m.anxiety}` : '',
        m.sadness !== 'NENHUM' ? `Tristeza: ${m.sadness}` : '',
        m.observations,
      ]),
      professional: m.registeredBy,
    });
  });

  pedEvs.forEach((e) => {
    evolutionsAndConducts.push({
      area: 'Pedagogia',
      date: e.date,
      title: e.activityTitle || 'Evolução Pedagógica',
      description: uniqueJoined([`Participação: ${e.participation}`, e.response, e.observations]),
      professional: e.registeredBy,
    });
  });

  socEvs.forEach((e) => {
    evolutionsAndConducts.push({
      area: 'Serviço Social',
      date: e.date,
      title: e.serviceType || 'Evolução Social',
      description: e.observation,
      conduct: e.conduct || e.textPlan,
      professional: e.registeredBy,
    });
  });

  nutEvs.forEach((e) => {
    evolutionsAndConducts.push({
      area: 'Nutrição',
      date: e.date,
      title: `Aceitação alimentar: ${e.acceptance}`,
      description: uniqueJoined([`Hidratação: ${e.hydrationLevel}`, e.observations]),
      conduct: e.conduct,
      professional: e.registeredBy,
    });
  });

  evolutionsAndConducts.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const activitiesAndWorkshops: MultidisciplinaryActivityItem[] = [];

  residentWorkshops.forEach((w) => {
    activitiesAndWorkshops.push({
      area: w.type === 'CAPACITACAO' ? 'Capacitação' : 'Oficinas',
      date: w.date,
      title: w.title,
      details: w.description || w.what || '',
    });
  });

  psychActs.forEach((a) => {
    activitiesAndWorkshops.push({
      area: `Psicologia (${a.type})`,
      date: a.date,
      title: a.title,
      details: a.description || '',
    });
  });

  pedActs.forEach((a) => {
    activitiesAndWorkshops.push({
      area: `Pedagogia (${a.type})`,
      date: a.date,
      title: a.title,
      details: a.description || '',
    });
  });

  pedParticipations.forEach((p) => {
    activitiesAndWorkshops.push({
      area: 'Pedagogia (Convivência)',
      date: p.date,
      title: `Participação Social — Nível ${p.interactionLevel}`,
      details: uniqueJoined([
        p.isCommunicative ? 'Comunicativo(a)' : '',
        p.isIsolated ? 'Tendência ao isolamento' : '',
        p.observations,
      ]),
    });
  });

  activitiesAndWorkshops.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const plansAndObjectives: MultidisciplinarySummary['plansAndObjectives'] = [];
  if (latestPia) {
    plansAndObjectives.push({
      area: 'PIA Institucional',
      date: latestPia.date,
      objectives: latestPia.objectives || '',
      actions: latestPia.actions || '',
    });
  }
  psychPlans.slice(0, 2).forEach((p) => {
    plansAndObjectives.push({
      area: 'Psicologia',
      date: p.date,
      objectives: p.objectives,
      actions: p.strategies,
    });
  });
  pedPlans.slice(0, 2).forEach((p) => {
    plansAndObjectives.push({
      area: 'Pedagogia',
      date: p.date,
      objectives: p.objectives,
      actions: uniqueJoined([p.indicatedActivities?.join(', '), p.strategies]),
    });
  });
  nutPlans.slice(0, 1).forEach((p) => {
    plansAndObjectives.push({
      area: 'Nutrição',
      date: p.date,
      objectives: 'Plano Alimentar Individual',
      actions: p.recommendations || '',
    });
  });

  const recentFamilyVisits = [
    ...socVisits.map((v) => ({
      date: v.date,
      visitor: v.visitorName,
      kinship: v.kinship,
      notes: v.observations,
    })),
    ...famEngagements.map((f) => ({
      date: f.date,
      visitor: f.type.replace(/_/g, ' '),
      kinship: 'Acompanhamento Familiar',
      notes: f.summary,
    })),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const areasWithData = Array.from(
    new Set([
      ...(nursing || nursingEvs.length || residentMeds.length ? ['Enfermagem'] : []),
      ...(physio || physioAssesses.length || physioEvs.length ? ['Fisioterapia'] : []),
      ...(psych || psychAssesses.length || psychEvs.length || psychActs.length ? ['Psicologia'] : []),
      ...(pedagogy || pedAssesses.length || pedEvs.length || pedActs.length ? ['Pedagogia'] : []),
      ...(social || socStudies.length || socEvs.length || socVisits.length ? ['Serviço Social'] : []),
      ...(nutrition || nutEvs.length || nutPlans.length || nutAnthros.length ? ['Nutrição'] : []),
      ...(residentWorkshops.length ? ['Oficinas'] : []),
    ])
  );

  return {
    resolved,
    autoDetectedFields,
    fieldSources,
    multidisciplinary: {
      initialAssessments,
      evolutionsAndConducts,
      activitiesAndWorkshops,
      activeMedications: residentMeds
        .filter((m) => m.status !== 'SUSPENSO')
        .map((m) => ({
          name: m.name,
          dosage: m.dosage,
          schedule: m.times?.length ? m.times.join(', ') : m.frequency,
          route: m.route,
        })),
      familyVisitsCount: recentFamilyVisits.length,
      recentFamilyVisits,
      plansAndObjectives,
      areaRecords: {
        nursing,
        physio,
        psych,
        pedagogy,
        social,
        nutrition,
      },
      stats: {
        totalEvolutions: evolutionsAndConducts.length,
        totalAssessments: initialAssessments.length,
        totalActivities: activitiesAndWorkshops.length,
        totalMedications: residentMeds.filter((m) => m.status !== 'SUSPENSO').length,
        totalVisits: recentFamilyVisits.length,
        areasWithData,
      },
    },
    syncedAt: new Date().toISOString(),
  };
}
