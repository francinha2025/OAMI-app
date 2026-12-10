import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Save,
  Upload,
  X,
} from 'lucide-react';
import { Elderly } from '../types';
import {
  calculateAgeFromBirthDate,
  fetchAndAggregateElderlyProfessionalData,
} from '../lib/elderlyPiaSync';

interface ElderlyCompleteFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialElderly?: Elderly | null;
  defaultProfessionalName?: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<Elderly>) => Promise<void>;
  onCompressImage: (base64: string) => Promise<string>;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

type SectionKey = 'ALL' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';

const SECTION_TABS: { key: SectionKey; label: string }[] = [
  { key: 'ALL', label: 'Todos' },
  { key: 'A', label: 'A. Identificação' },
  { key: 'B', label: 'B. Socioeconômico' },
  { key: 'C', label: 'C. Família' },
  { key: 'D', label: 'D. Institucionalização' },
  { key: 'E', label: 'E. Saúde' },
  { key: 'F', label: 'F. Convivência' },
  { key: 'G', label: 'G. Responsável' },
  { key: 'H', label: 'H. Outras' },
];

const createEmptyForm = (defaultProfessionalName?: string): Partial<Elderly> => ({
  // A. Identificação
  name: '',
  fullName: '',
  birthDate: '',
  naturalidade: '',
  gender: 'F',
  maritalStatus: '',
  raceColor: '',
  schooling: '',
  literacyLevel: 'ALFABETIZADO',
  lastProfession: '',
  rg: '',
  cpf: '',
  birthCertificate: '',
  susCard: '',
  photoUrl: '',
  address: '',
  phone: '',
  status: 'ATIVO',

  // B. Socioeconômicas
  educationFormation: '',
  socioeconomicStatus: '',
  ownsProperty: '',
  hasLoans: '',
  loanDetails: '',
  incomeSource: '',
  monthlyIncome: '',
  socioeconomicNotes: '',

  // C. Familiares
  hasChildren: '',
  childrenCount: '',
  familyMembersNames: '',
  familyKinship: '',
  familyPhone: '',
  familyAddress: '',
  familyRelationship: '',
  mainFamilyReference: '',

  // D. Institucionalização
  entryDate: new Date().toISOString().split('T')[0],
  admissionProfessional: defaultProfessionalName || '',
  admissionReason: '',
  institutionalizationHistory: '',
  institutionalizationNotes: '',

  // E. Saúde e Bem-Estar
  diagnoses: '',
  diseases: '',
  hasDisability: '',
  disabilityType: '',
  hasDietaryRestrictions: '',
  dietaryRestrictions: '',
  allergies: '',
  medications: '',
  physicalLimitations: '',
  hasPsychoactiveSubstanceHistory: '',
  psychoactiveSubstanceDetails: '',
  healthNotes: '',

  // F. Participação e Convivência
  groupActivitiesParticipation: '',
  preferredLeisureActivities: '',
  institutionalActivitiesParticipation: '',
  personalInterests: '',
  socialFollowUpObjectives: '',
  technicalTeamObservations: '',

  // G. Responsável
  responsibleName: '',
  responsibleKinship: '',
  responsibleCpf: '',
  responsiblePhone: '',
  responsibleAddress: '',
  curatorIdentification: '',
  emergencyContacts: '',

  // H. Outras
  religion: '',
  observations: '',
  additionalInfo: '',
});

const inputClass =
  'w-full px-3.5 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 text-sm text-gray-800 dark:text-white transition-colors';

const labelClass = 'block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5';

export const ElderlyCompleteFormModal: React.FC<ElderlyCompleteFormModalProps> = ({
  isOpen,
  mode,
  initialElderly,
  defaultProfessionalName,
  loading,
  onClose,
  onSubmit,
  onCompressImage,
  showToast,
}) => {
  const [formData, setFormData] = useState<Partial<Elderly>>(() =>
    createEmptyForm(defaultProfessionalName)
  );
  const [activeSection, setActiveSection] = useState<SectionKey>('ALL');
  const [syncing, setSyncing] = useState(false);
  const [syncSummary, setSyncSummary] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveSection('ALL');
    setSyncSummary(null);

    if (mode === 'edit' && initialElderly) {
      const base = createEmptyForm(defaultProfessionalName);
      setFormData({
        ...base,
        ...initialElderly,
        naturalidade: initialElderly.naturalidade || initialElderly.naturalness || '',
        gender: initialElderly.gender || 'F',
        status: initialElderly.status || 'ATIVO',
        literacyLevel: initialElderly.literacyLevel || 'ALFABETIZADO',
      });
    } else {
      setFormData(createEmptyForm(defaultProfessionalName));
    }
  }, [isOpen, mode, initialElderly, defaultProfessionalName]);

  const computedAge = useMemo(
    () => calculateAgeFromBirthDate(formData.birthDate),
    [formData.birthDate]
  );

  if (!isOpen) return null;

  const setField = <K extends keyof Elderly>(key: K, value: Elderly[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      const compressed = await onCompressImage(base64);
      setField('photoUrl', compressed);
    } catch (err) {
      console.error('Erro ao processar foto do acolhido:', err);
      showToast('Erro ao processar a fotografia selecionada.', 'error');
    }
  };

  const handleSyncFromProfessionals = async () => {
    if (!initialElderly) return;
    setSyncing(true);
    try {
      const merged = await fetchAndAggregateElderlyProfessionalData(
        { ...initialElderly, ...formData } as Elderly,
        { forceRefresh: true }
      );
      const detectedKeys = Object.keys(merged.autoDetectedFields) as (keyof Elderly)[];
      if (detectedKeys.length === 0) {
        setSyncSummary('Todos os campos disponíveis nas abas das profissionais já estão preenchidos.');
        showToast('Cadastro já está sincronizado com as abas profissionais.');
      } else {
        setFormData((prev) => ({
          ...prev,
          ...merged.autoDetectedFields,
          lastProfessionalSyncAt: merged.syncedAt,
        }));
        const areas = merged.multidisciplinary.stats.areasWithData.join(', ');
        setSyncSummary(
          `${detectedKeys.length} campo(s) preenchido(s) automaticamente a partir de: ${areas || 'abas profissionais'}. Clique em Salvar para confirmar.`
        );
        showToast(`${detectedKeys.length} campo(s) atualizado(s) das abas profissionais!`);
      }
    } catch (err) {
      console.error('Erro ao sincronizar dados das profissionais:', err);
      showToast('Não foi possível sincronizar os dados das profissionais.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const displayName = (formData.name || '').trim() || (formData.fullName || '').trim();
    if (!displayName) {
      showToast('Informe o nome completo ou apelido do idoso.', 'error');
      return;
    }
    if (!formData.birthDate) {
      showToast('Informe a data de nascimento do idoso.', 'error');
      return;
    }

    await onSubmit({
      ...formData,
      name: displayName,
      fullName: (formData.fullName || '').trim() || displayName,
    });
  };

  const showBlock = (block: SectionKey) => activeSection === 'ALL' || activeSection === block;

  return (
    <div
      className="fixed inset-0 bg-black/55 backdrop-blur-sm z-[70] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-emerald-800 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-lg sm:text-xl font-bold tracking-tight">
              {mode === 'edit' ? 'Cadastro Individual Completo do Idoso' : 'Novo Acolhido — Cadastro Completo'}
            </h3>
            <p className="text-xs text-emerald-100 mt-0.5">
              Dados pessoais, socioeconômicos, familiares, de saúde e PIA integrados — O.A.M.I. Brasileira
            </p>
          </div>
          <div className="flex items-center gap-2">
            {mode === 'edit' && initialElderly && (
              <button
                type="button"
                onClick={handleSyncFromProfessionals}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
                {syncing ? 'Sincronizando...' : 'Puxar Dados das Profissionais'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 hover:bg-white/15 rounded-xl transition-colors"
              aria-label="Fechar"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Section Filter Bar */}
        <div className="px-6 py-2.5 bg-gray-50 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-800 flex items-center gap-1.5 overflow-x-auto scrollbar-hide shrink-0">
          {SECTION_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveSection(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeSection === tab.key
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {syncSummary && (
          <div className="px-6 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-900 flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-200 shrink-0">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
              {syncSummary}
            </span>
            <button
              type="button"
              onClick={() => setSyncSummary(null)}
              className="text-emerald-700 dark:text-emerald-300 hover:underline font-semibold shrink-0"
            >
              Dispensar
            </button>
          </div>
        )}

        {/* Scrollable Form Body */}
        <form id="elderly-complete-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          {/* BLOCO A — IDENTIFICAÇÃO DO IDOSO */}
          {showBlock('A') && (
            <section className="space-y-5">
              <div className="pb-2 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                  A. Identificação do Idoso
                </h4>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  A fotografia salva aqui é usada automaticamente no PIA
                </span>
              </div>

              <div className="flex flex-col md:flex-row gap-6 items-start">
                {/* Resident Photo */}
                <div className="flex flex-col items-center shrink-0">
                  <div className="relative group">
                    <div className="w-32 h-40 bg-gray-50 dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 flex items-center justify-center">
                      {formData.photoUrl ? (
                        <img
                          src={formData.photoUrl}
                          alt="Fotografia do idoso"
                          className="w-full h-full object-contain bg-white dark:bg-gray-900"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-gray-400 dark:text-gray-500 p-2 text-center">
                          <Camera size={28} />
                          <span className="text-[11px] font-semibold mt-1.5">Fotografia 3x4</span>
                        </div>
                      )}
                    </div>
                    <label className="absolute inset-0 cursor-pointer flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl">
                      <span className="flex flex-col items-center text-white text-xs font-semibold gap-1">
                        <Upload size={20} />
                        Alterar foto
                      </span>
                      <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                    </label>
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setField('photoUrl', '')}
                        className="absolute -top-2 -right-2 p-1.5 bg-red-600 text-white rounded-full shadow hover:bg-red-700 transition-colors"
                        title="Remover fotografia"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2 text-center max-w-[136px]">
                    Clique na imagem para enviar ou atualizar
                  </p>
                </div>

                {/* Main Identification Grid */}
                <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Nome Completo *</label>
                    <input
                      type="text"
                      placeholder="Nome completo conforme documento"
                      className={inputClass}
                      value={formData.fullName || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData((prev) => ({
                          ...prev,
                          fullName: val,
                          name: prev.name || val.split(' ').slice(0, 2).join(' '),
                        }));
                      }}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Nome Curto / Apelido *</label>
                    <input
                      type="text"
                      placeholder="Ex: Dona Maria"
                      className={inputClass}
                      value={formData.name || ''}
                      onChange={(e) => setField('name', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Data de Nascimento *</label>
                    <input
                      type="date"
                      className={inputClass}
                      value={formData.birthDate || ''}
                      onChange={(e) => setField('birthDate', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Idade (Calculada Automaticamente)</label>
                    <div className="w-full px-3.5 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-sm font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                      {computedAge !== null ? `${computedAge} anos` : 'Informe a data de nascimento'}
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} className="text-emerald-600" />
                        Naturalidade (Cidade/UF)
                      </span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Vitória do Mearim/MA"
                      className={inputClass}
                      value={formData.naturalidade || ''}
                      onChange={(e) => setField('naturalidade', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Sexo</label>
                    <select
                      className={inputClass}
                      value={formData.gender || 'F'}
                      onChange={(e) => setField('gender', e.target.value as 'M' | 'F' | 'OUTRO')}
                    >
                      <option value="F">Feminino</option>
                      <option value="M">Masculino</option>
                      <option value="OUTRO">Outro</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Estado Civil</label>
                    <select
                      className={inputClass}
                      value={formData.maritalStatus || ''}
                      onChange={(e) => setField('maritalStatus', e.target.value)}
                    >
                      <option value="">Selecionar...</option>
                      <option value="Solteiro(a)">Solteiro(a)</option>
                      <option value="Casado(a)">Casado(a)</option>
                      <option value="Viúvo(a)">Viúvo(a)</option>
                      <option value="Divorciado(a) / Separado(a)">Divorciado(a) / Separado(a)</option>
                      <option value="União Estável">União Estável</option>
                      <option value="Não informado">Não informado</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Cor / Raça</label>
                    <select
                      className={inputClass}
                      value={formData.raceColor || ''}
                      onChange={(e) => setField('raceColor', e.target.value)}
                    >
                      <option value="">Selecionar...</option>
                      <option value="Branca">Branca</option>
                      <option value="Preta">Preta</option>
                      <option value="Parda">Parda</option>
                      <option value="Amarela">Amarela</option>
                      <option value="Indígena">Indígena</option>
                      <option value="Não declarada">Não declarada</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Escolaridade</label>
                    <input
                      type="text"
                      placeholder="Ex: Ensino Fundamental Incompleto"
                      className={inputClass}
                      value={formData.schooling || ''}
                      onChange={(e) => setField('schooling', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Última Profissão</label>
                    <input
                      type="text"
                      placeholder="Ex: Lavrador(a), Dona de casa"
                      className={inputClass}
                      value={formData.lastProfession || ''}
                      onChange={(e) => setField('lastProfession', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Status Institucional</label>
                    <select
                      className={inputClass}
                      value={formData.status || 'ATIVO'}
                      onChange={(e) => setField('status', e.target.value as 'ATIVO' | 'INATIVO')}
                    >
                      <option value="ATIVO">Ativo</option>
                      <option value="INATIVO">Inativo</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>RG</label>
                    <input
                      type="text"
                      placeholder="Número do RG"
                      className={inputClass}
                      value={formData.rg || ''}
                      onChange={(e) => setField('rg', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>CPF</label>
                    <input
                      type="text"
                      placeholder="000.000.000-00"
                      className={inputClass}
                      value={formData.cpf || ''}
                      onChange={(e) => setField('cpf', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Cartão SUS</label>
                    <input
                      type="text"
                      placeholder="Número do Cartão SUS"
                      className={inputClass}
                      value={formData.susCard || ''}
                      onChange={(e) => setField('susCard', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Certidão de Nascimento</label>
                    <input
                      type="text"
                      placeholder="Nº / Livro / Folha"
                      className={inputClass}
                      value={formData.birthCertificate || ''}
                      onChange={(e) => setField('birthCertificate', e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Endereço Anterior / de Origem</label>
                    <input
                      type="text"
                      placeholder="Rua, Número, Bairro, Cidade/UF"
                      className={inputClass}
                      value={formData.address || ''}
                      onChange={(e) => setField('address', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* BLOCO B — INFORMAÇÕES SOCIOECONÔMICAS */}
          {showBlock('B') && (
            <section className="space-y-4">
              <div className="pb-2 border-b border-gray-200 dark:border-gray-800">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                  B. Informações Socioeconômicas
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Grau de Escolaridade / Formação</label>
                  <input
                    type="text"
                    placeholder="Ex: Alfabetizado, Fundamental, Curso Técnico"
                    className={inputClass}
                    value={formData.educationFormation || ''}
                    onChange={(e) => setField('educationFormation', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Nível de Alfabetização</label>
                  <select
                    className={inputClass}
                    value={formData.literacyLevel || 'ALFABETIZADO'}
                    onChange={(e) =>
                      setField(
                        'literacyLevel',
                        e.target.value as 'ALFABETIZADO' | 'ANALFABETO' | 'ALFABETIZADO_FUNCIONAL'
                      )
                    }
                  >
                    <option value="ALFABETIZADO">Alfabetizado</option>
                    <option value="ALFABETIZADO_FUNCIONAL">Alfabetizado Funcional</option>
                    <option value="ANALFABETO">Analfabeto</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Situação Socioeconômica (BPC, Aposentadoria, Pensão, Outros)</label>
                  <input
                    type="text"
                    placeholder="Ex: BPC/LOAS, Aposentadoria Rural, Pensão"
                    className={inputClass}
                    value={formData.socioeconomicStatus || ''}
                    onChange={(e) => setField('socioeconomicStatus', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Possui Imóvel Próprio?</label>
                  <select
                    className={inputClass}
                    value={formData.ownsProperty || ''}
                    onChange={(e) => setField('ownsProperty', e.target.value as 'SIM' | 'NAO' | '')}
                  >
                    <option value="">Não informado</option>
                    <option value="SIM">Sim</option>
                    <option value="NAO">Não</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Possui Empréstimos?</label>
                  <select
                    className={inputClass}
                    value={formData.hasLoans || ''}
                    onChange={(e) => setField('hasLoans', e.target.value as 'SIM' | 'NAO' | '')}
                  >
                    <option value="">Não informado</option>
                    <option value="SIM">Sim</option>
                    <option value="NAO">Não</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Detalhes de Empréstimos (se houver)</label>
                  <input
                    type="text"
                    placeholder="Banco, valor ou situação consignada"
                    className={inputClass}
                    value={formData.loanDetails || ''}
                    onChange={(e) => setField('loanDetails', e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Fonte de Renda</label>
                  <input
                    type="text"
                    placeholder="Ex: Benefício Previdenciário INSS, BPC, Sem renda"
                    className={inputClass}
                    value={formData.incomeSource || ''}
                    onChange={(e) => setField('incomeSource', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Renda Mensal Estimada</label>
                  <input
                    type="text"
                    placeholder="Ex: R$ 1.412,00"
                    className={inputClass}
                    value={formData.monthlyIncome || ''}
                    onChange={(e) => setField('monthlyIncome', e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelClass}>Outras Informações Socioeconômicas</label>
                  <textarea
                    rows={2}
                    placeholder="Situação previdenciária, cartão bancário, moradia anterior, vulnerabilidades..."
                    className={inputClass}
                    value={formData.socioeconomicNotes || ''}
                    onChange={(e) => setField('socioeconomicNotes', e.target.value)}
                  />
                </div>
              </div>
            </section>
          )}

          {/* BLOCO C — INFORMAÇÕES FAMILIARES E VÍNCULOS */}
          {showBlock('C') && (
            <section className="space-y-4">
              <div className="pb-2 border-b border-gray-200 dark:border-gray-800">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                  C. Informações Familiares e Vínculos
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Possui Filhos?</label>
                  <select
                    className={inputClass}
                    value={formData.hasChildren || ''}
                    onChange={(e) => setField('hasChildren', e.target.value as 'SIM' | 'NAO' | '')}
                  >
                    <option value="">Não informado</option>
                    <option value="SIM">Sim</option>
                    <option value="NAO">Não</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Quantidade de Filhos</label>
                  <input
                    type="text"
                    placeholder="Ex: 3"
                    className={inputClass}
                    value={formData.childrenCount || ''}
                    onChange={(e) => setField('childrenCount', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Relação com a Família</label>
                  <select
                    className={inputClass}
                    value={formData.familyRelationship || ''}
                    onChange={(e) =>
                      setField(
                        'familyRelationship',
                        e.target.value as 'PROXIMA' | 'DISTANTE' | 'FRAGILIZADA' | 'INEXISTENTE' | ''
                      )
                    }
                  >
                    <option value="">Selecionar...</option>
                    <option value="PROXIMA">Próxima</option>
                    <option value="DISTANTE">Distante</option>
                    <option value="FRAGILIZADA">Fragilizada</option>
                    <option value="INEXISTENTE">Inexistente</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Nome dos Familiares</label>
                  <input
                    type="text"
                    placeholder="Ex: João Silva (filho), Ana Maria (irmã)"
                    className={inputClass}
                    value={formData.familyMembersNames || ''}
                    onChange={(e) => setField('familyMembersNames', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Grau de Parentesco</label>
                  <input
                    type="text"
                    placeholder="Ex: Filho(a), Irmão(ã), Sobrinho(a)"
                    className={inputClass}
                    value={formData.familyKinship || ''}
                    onChange={(e) => setField('familyKinship', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Telefone para Contato (Família)</label>
                  <input
                    type="tel"
                    placeholder="(00) 00000-0000"
                    className={inputClass}
                    value={formData.familyPhone || ''}
                    onChange={(e) => setField('familyPhone', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Referência Familiar Principal</label>
                  <input
                    type="text"
                    placeholder="Nome e vínculo da principal pessoa de referência"
                    className={inputClass}
                    value={formData.mainFamilyReference || ''}
                    onChange={(e) => setField('mainFamilyReference', e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelClass}>Endereço dos Familiares</label>
                  <input
                    type="text"
                    placeholder="Endereço completo da família de referência"
                    className={inputClass}
                    value={formData.familyAddress || ''}
                    onChange={(e) => setField('familyAddress', e.target.value)}
                  />
                </div>
              </div>
            </section>
          )}

          {/* BLOCO D — INFORMAÇÕES SOBRE A INSTITUCIONALIZAÇÃO */}
          {showBlock('D') && (
            <section className="space-y-4">
              <div className="pb-2 border-b border-gray-200 dark:border-gray-800">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                  D. Informações sobre a Institucionalização
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Data de Entrada na Instituição</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={formData.entryDate || ''}
                    onChange={(e) => setField('entryDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Profissional Responsável pelo Acolhimento</label>
                  <input
                    type="text"
                    placeholder="Nome e cargo do profissional"
                    className={inputClass}
                    value={formData.admissionProfessional || ''}
                    onChange={(e) => setField('admissionProfessional', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Motivo do Acolhimento</label>
                  <textarea
                    rows={2}
                    placeholder="Descreva o motivo principal do ingresso na O.A.M.I."
                    className={inputClass}
                    value={formData.admissionReason || ''}
                    onChange={(e) => setField('admissionReason', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Histórico da Institucionalização</label>
                  <textarea
                    rows={3}
                    placeholder="Contexto prévio, encaminhamento (CRAS, CREAS, Ministério Público, família), adaptação..."
                    className={inputClass}
                    value={formData.institutionalizationHistory || ''}
                    onChange={(e) => setField('institutionalizationHistory', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Observações Importantes</label>
                  <textarea
                    rows={2}
                    placeholder="Anotações relevantes sobre o acolhimento e rotina institucional"
                    className={inputClass}
                    value={formData.institutionalizationNotes || ''}
                    onChange={(e) => setField('institutionalizationNotes', e.target.value)}
                  />
                </div>
              </div>
            </section>
          )}

          {/* BLOCO E — SAÚDE E BEM-ESTAR */}
          {showBlock('E') && (
            <section className="space-y-4">
              <div className="pb-2 border-b border-gray-200 dark:border-gray-800">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                  E. Saúde e Bem-Estar
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelClass}>Diagnóstico ou Condições de Saúde</label>
                  <textarea
                    rows={2}
                    placeholder="Diagnósticos médicos, hipertensão, diabetes, demências, sequelas..."
                    className={inputClass}
                    value={formData.diagnoses || ''}
                    onChange={(e) => setField('diagnoses', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Possui Deficiência?</label>
                  <select
                    className={inputClass}
                    value={formData.hasDisability || ''}
                    onChange={(e) => setField('hasDisability', e.target.value as 'SIM' | 'NAO' | '')}
                  >
                    <option value="">Não informado</option>
                    <option value="SIM">Sim</option>
                    <option value="NAO">Não</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Tipo de Deficiência</label>
                  <input
                    type="text"
                    placeholder="Física, visual, auditiva, intelectual ou múltipla"
                    className={inputClass}
                    value={formData.disabilityType || ''}
                    onChange={(e) => setField('disabilityType', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Possui Restrições Alimentares?</label>
                  <select
                    className={inputClass}
                    value={formData.hasDietaryRestrictions || ''}
                    onChange={(e) =>
                      setField('hasDietaryRestrictions', e.target.value as 'SIM' | 'NAO' | '')
                    }
                  >
                    <option value="">Não informado</option>
                    <option value="SIM">Sim</option>
                    <option value="NAO">Não</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Quais Restrições Alimentares?</label>
                  <input
                    type="text"
                    placeholder="Ex: Dieta hipossódica, sem açúcar, pastosa, alergia à lactose"
                    className={inputClass}
                    value={formData.dietaryRestrictions || ''}
                    onChange={(e) => setField('dietaryRestrictions', e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Doenças / Comorbidades</label>
                  <input
                    type="text"
                    placeholder="Comorbidades acompanhadas pela enfermagem"
                    className={inputClass}
                    value={formData.diseases || ''}
                    onChange={(e) => setField('diseases', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Alergias</label>
                  <input
                    type="text"
                    placeholder="Medicamentosas ou alimentares"
                    className={inputClass}
                    value={formData.allergies || ''}
                    onChange={(e) => setField('allergies', e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelClass}>Medicamentos em Uso</label>
                  <textarea
                    rows={2}
                    placeholder="Lista de medicações contínuas, dosagens e horários"
                    className={inputClass}
                    value={formData.medications || ''}
                    onChange={(e) => setField('medications', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Histórico / Uso de Substâncias Psicoativas?</label>
                  <select
                    className={inputClass}
                    value={formData.hasPsychoactiveSubstanceHistory || ''}
                    onChange={(e) =>
                      setField(
                        'hasPsychoactiveSubstanceHistory',
                        e.target.value as 'SIM' | 'NAO' | ''
                      )
                    }
                  >
                    <option value="">Não informado</option>
                    <option value="SIM">Sim</option>
                    <option value="NAO">Não</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Detalhes sobre Substâncias Psicoativas (se aplicável)</label>
                  <input
                    type="text"
                    placeholder="Ex: Tabagismo prévio, etilismo, acompanhamento"
                    className={inputClass}
                    value={formData.psychoactiveSubstanceDetails || ''}
                    onChange={(e) => setField('psychoactiveSubstanceDetails', e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelClass}>Limitações Físicas e Outras Observações sobre Saúde e Bem-Estar</label>
                  <textarea
                    rows={2}
                    placeholder="Mobilidade, grau de dependência, risco de quedas, cuidados especiais..."
                    className={inputClass}
                    value={formData.healthNotes || formData.physicalLimitations || ''}
                    onChange={(e) => setField('healthNotes', e.target.value)}
                  />
                </div>
              </div>
            </section>
          )}

          {/* BLOCO F — PARTICIPAÇÃO E CONVIVÊNCIA */}
          {showBlock('F') && (
            <section className="space-y-4">
              <div className="pb-2 border-b border-gray-200 dark:border-gray-800">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                  F. Participação e Convivência
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Participação em Atividades em Grupo</label>
                  <textarea
                    rows={2}
                    placeholder="Rodas de conversa, dinâmicas psicológicas, atividades coletivas"
                    className={inputClass}
                    value={formData.groupActivitiesParticipation || ''}
                    onChange={(e) => setField('groupActivitiesParticipation', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Atividades de Lazer Preferidas</label>
                  <textarea
                    rows={2}
                    placeholder="Música, artesanato, jogos, leitura, jardinagem, passeios..."
                    className={inputClass}
                    value={formData.preferredLeisureActivities || ''}
                    onChange={(e) => setField('preferredLeisureActivities', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Participação nas Atividades Institucionais</label>
                  <textarea
                    rows={2}
                    placeholder="Oficinas, datas comemorativas, eventos da O.A.M.I."
                    className={inputClass}
                    value={formData.institutionalActivitiesParticipation || ''}
                    onChange={(e) =>
                      setField('institutionalActivitiesParticipation', e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className={labelClass}>Interesses Pessoais</label>
                  <textarea
                    rows={2}
                    placeholder="Preferências pessoais, habilidades, temas de interesse"
                    className={inputClass}
                    value={formData.personalInterests || ''}
                    onChange={(e) => setField('personalInterests', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Objetivos do Acompanhamento Social</label>
                  <textarea
                    rows={2}
                    placeholder="Metas do PIA, fortalecimento de vínculos, autonomia, garantia de direitos..."
                    className={inputClass}
                    value={formData.socialFollowUpObjectives || ''}
                    onChange={(e) => setField('socialFollowUpObjectives', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Observações da Equipe Técnica</label>
                  <textarea
                    rows={3}
                    placeholder="Síntese de condutas e observações multidisciplinares"
                    className={inputClass}
                    value={formData.technicalTeamObservations || ''}
                    onChange={(e) => setField('technicalTeamObservations', e.target.value)}
                  />
                </div>
              </div>
            </section>
          )}

          {/* BLOCO G — IDENTIFICAÇÃO DO RESPONSÁVEL */}
          {showBlock('G') && (
            <section className="space-y-4">
              <div className="pb-2 border-b border-gray-200 dark:border-gray-800">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                  G. Identificação do Responsável
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Nome Completo do Responsável</label>
                  <input
                    type="text"
                    placeholder="Nome completo do responsável legal"
                    className={inputClass}
                    value={formData.responsibleName || ''}
                    onChange={(e) => setField('responsibleName', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Grau de Parentesco</label>
                  <input
                    type="text"
                    placeholder="Ex: Filho(a), Curador(a), Sobrinho(a)"
                    className={inputClass}
                    value={formData.responsibleKinship || ''}
                    onChange={(e) => setField('responsibleKinship', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>CPF do Responsável</label>
                  <input
                    type="text"
                    placeholder="000.000.000-00"
                    className={inputClass}
                    value={formData.responsibleCpf || ''}
                    onChange={(e) => setField('responsibleCpf', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Telefone do Responsável</label>
                  <input
                    type="tel"
                    placeholder="(00) 00000-0000"
                    className={inputClass}
                    value={formData.responsiblePhone || ''}
                    onChange={(e) => setField('responsiblePhone', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelClass}>Endereço do Responsável</label>
                  <input
                    type="text"
                    placeholder="Rua, Número, Bairro, Cidade/UF"
                    className={inputClass}
                    value={formData.responsibleAddress || ''}
                    onChange={(e) => setField('responsibleAddress', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelClass}>Identificação do Curador (quando houver)</label>
                  <input
                    type="text"
                    placeholder="Nome do curador, nº do processo judicial e observações"
                    className={inputClass}
                    value={formData.curatorIdentification || ''}
                    onChange={(e) => setField('curatorIdentification', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelClass}>Outros Contatos de Emergência</label>
                  <input
                    type="text"
                    placeholder="Nome, parentesco e telefone de contatos alternativos"
                    className={inputClass}
                    value={formData.emergencyContacts || ''}
                    onChange={(e) => setField('emergencyContacts', e.target.value)}
                  />
                </div>
              </div>
            </section>
          )}

          {/* BLOCO H — OUTRAS INFORMAÇÕES */}
          {showBlock('H') && (
            <section className="space-y-4">
              <div className="pb-2 border-b border-gray-200 dark:border-gray-800">
                <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400 tracking-wide">
                  H. Outras Informações
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Religião (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Ex: Católica, Evangélica, Espírita, Nenhuma"
                    className={inputClass}
                    value={formData.religion || ''}
                    onChange={(e) => setField('religion', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Observações Gerais</label>
                  <textarea
                    rows={2}
                    placeholder="Observações gerais sobre o residente"
                    className={inputClass}
                    value={formData.observations || ''}
                    onChange={(e) => setField('observations', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Informações Complementares Relevantes</label>
                  <textarea
                    rows={2}
                    placeholder="Outras informações importantes para o acompanhamento e PIA"
                    className={inputClass}
                    value={formData.additionalInfo || ''}
                    onChange={(e) => setField('additionalInfo', e.target.value)}
                  />
                </div>
              </div>
            </section>
          )}
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/70 border-t border-gray-200 dark:border-gray-800 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="elderly-complete-form"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors disabled:opacity-50"
          >
            <Save size={16} />
            <span translate="no">
              {loading ? 'Salvando...' : mode === 'edit' ? 'Salvar Cadastro Completo' : 'Cadastrar Acolhido'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
