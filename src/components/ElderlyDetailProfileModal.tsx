import React, { useState } from 'react';
import {
  Activity,
  Cake,
  Calendar,
  CheckCircle2,
  Edit2,
  FileText,
  MapPin,
  Printer,
  RefreshCw,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Elderly, PIA } from '../types';
import {
  calculateAgeFromBirthDate,
  formatBrazilianDate,
  formatFamilyRelationshipLabel,
  formatGenderLabel,
  formatYesNo,
  MergedElderlyPiaData,
} from '../lib/elderlyPiaSync';

interface ElderlyDetailProfileModalProps {
  elderly: Elderly | null;
  mergedData: MergedElderlyPiaData | null;
  loadingSync: boolean;
  savingSync: boolean;
  pias: PIA[];
  onClose: () => void;
  onEdit: (elderly: Elderly) => void;
  onDelete: (id: string) => void;
  onOpenPia: () => void;
  onRefreshSync: () => Promise<void>;
  onPersistAutoSyncedFields: () => Promise<void>;
}

function getAgeRangeLabel(age: number | null): string {
  if (age === null) return 'Idade não informada';
  if (age < 22) return 'Menor de 22 anos';
  if (age <= 59) return '22 a 59 anos';
  if (age <= 79) return '60 a 79 anos';
  return '80 anos ou mais';
}

function displayText(v?: string | number | null, fallback = 'Não informado'): string {
  if (v === undefined || v === null) return fallback;
  const s = String(v).trim();
  return s.length > 0 ? s : fallback;
}

export const ElderlyDetailProfileModal: React.FC<ElderlyDetailProfileModalProps> = ({
  elderly,
  mergedData,
  loadingSync,
  savingSync,
  pias,
  onClose,
  onEdit,
  onDelete,
  onOpenPia,
  onRefreshSync,
  onPersistAutoSyncedFields,
}) => {
  const [activeTab, setActiveTab] = useState<'cadastro' | 'multidisciplinar'>('cadastro');

  if (!elderly) return null;

  const data: Elderly = mergedData?.resolved || elderly;
  const sources = mergedData?.fieldSources || {};
  const multi = mergedData?.multidisciplinary;
  const autoDetectedCount = mergedData ? Object.keys(mergedData.autoDetectedFields).length : 0;

  const age = calculateAgeFromBirthDate(data.birthDate);
  const ageRangeLabel = getAgeRangeLabel(age);
  const residentPias = (pias || [])
    .filter((p) => p.elderlyId === elderly.id)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return (
    <div
      className="fixed inset-0 bg-black/55 backdrop-blur-sm z-[60] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Resident Header */}
        <div className="p-5 sm:p-6 border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4 sm:gap-5 min-w-0">
              {/* Proportional Resident Photo */}
              <div className="w-20 h-24 sm:w-24 sm:h-28 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center overflow-hidden shrink-0">
                {elderly.photoUrl ? (
                  <img
                    src={elderly.photoUrl}
                    alt={elderly.fullName || elderly.name}
                    className="w-full h-full object-contain bg-white dark:bg-gray-900"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                    {(elderly.fullName || elderly.name || 'I').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white leading-tight">
                    {data.fullName || data.name}
                  </h2>
                </div>
                {data.name && data.fullName && data.name !== data.fullName && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Chamado(a) de: <strong className="text-gray-700 dark:text-gray-300">{data.name}</strong>
                  </p>
                )}

                {/* Clean Unboxed Metadata Row */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5 text-xs text-gray-600 dark:text-gray-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={13} className="text-gray-400" />
                    Nasc.: <strong className="tabular-nums">{formatBrazilianDate(data.birthDate)}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Cake size={13} className="text-gray-400" />
                    <strong className="tabular-nums">{age !== null ? `${age} anos` : 'Idade N/I'}</strong>
                    <span className="text-gray-400">·</span>
                    <span>{ageRangeLabel}</span>
                  </span>
                  {(data.naturalidade || data.naturalness) && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={13} className="text-emerald-600 dark:text-emerald-400" />
                      Natural de: <strong>{data.naturalidade || data.naturalness}</strong>
                    </span>
                  )}
                  {data.cpf && (
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Shield size={13} className="text-gray-400" />
                      CPF: <strong>{data.cpf}</strong>
                    </span>
                  )}
                  <span className="text-gray-400">·</span>
                  <span className={data.status === 'ATIVO' ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'font-semibold text-gray-500'}>
                    Status: {data.status === 'ATIVO' ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="self-end sm:self-start p-2 hover:bg-gray-200/70 dark:hover:bg-gray-800 rounded-xl transition-colors text-gray-500"
              aria-label="Fechar ficha do idoso"
            >
              <X size={20} />
            </button>
          </div>

          {/* Primary Actions Bar */}
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenPia}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold tracking-wide shadow-sm transition-colors whitespace-nowrap"
              >
                <Printer size={15} />
                GERAR / IMPRIMIR PIA
              </button>

              <button
                type="button"
                onClick={() => onEdit(data)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Edit2 size={14} />
                Editar Cadastro Completo
              </button>

              <button
                type="button"
                onClick={onRefreshSync}
                disabled={loadingSync}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
                title="Reverificar dados nas abas das profissionais"
              >
                <RefreshCw size={14} className={loadingSync ? 'animate-spin' : ''} />
                {loadingSync ? 'Sincronizando...' : 'Atualizar das Profissionais'}
              </button>

              <button
                type="button"
                onClick={() => onDelete(elderly.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Trash2 size={14} />
                Excluir
              </button>
            </div>

            {/* View Switcher Tabs */}
            <div className="flex items-center gap-1 p-1 bg-gray-200/70 dark:bg-gray-800 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('cadastro')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'cadastro'
                    ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Cadastro Completo (A–H)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('multidisciplinar')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'multidisciplinar'
                    ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Registros das Profissionais ({multi ? multi.stats.totalEvolutions + multi.stats.totalAssessments + multi.stats.totalActivities : 0})
              </button>
            </div>
          </div>
        </div>

        {/* Auto-sync notification strip when professional tabs provide additional fields */}
        {autoDetectedCount > 0 && (
          <div className="px-6 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-900 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-200 shrink-0">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                <strong>{autoDetectedCount} informação(ões)</strong> encontrada(s) automaticamente nas abas das profissionais ({multi?.stats.areasWithData.join(', ')}) e já exibida(s) no perfil e no PIA.
              </span>
            </span>
            <button
              type="button"
              onClick={onPersistAutoSyncedFields}
              disabled={savingSync}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {savingSync ? 'Gravando...' : 'Gravar no Cadastro'}
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {activeTab === 'cadastro' ? (
            <div className="space-y-6">
              {/* Quick Multidisciplinary Summary Line */}
              {multi && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pb-2">
                  <MetricCell label="Áreas Integradas" value={String(multi.stats.areasWithData.length)} />
                  <MetricCell label="Avaliações Iniciais" value={String(multi.stats.totalAssessments)} />
                  <MetricCell label="Evoluções / Condutas" value={String(multi.stats.totalEvolutions)} />
                  <MetricCell label="Atividades / Oficinas" value={String(multi.stats.totalActivities)} />
                  <MetricCell label="Visitas Familiares" value={String(multi.stats.totalVisits)} />
                </div>
              )}

              {/* A. IDENTIFICAÇÃO DO IDOSO */}
              <InfoBlock code="A" title="Identificação do Idoso">
                <InfoField label="Nome Completo" value={displayText(data.fullName || data.name)} />
                <InfoField label="Data de Nascimento" value={formatBrazilianDate(data.birthDate)} />
                <InfoField label="Idade (Automática)" value={age !== null ? `${age} anos (${ageRangeLabel})` : 'Não informada'} />
                <InfoField label="Naturalidade" value={displayText(data.naturalidade || data.naturalness)} />
                <InfoField label="Sexo" value={formatGenderLabel(data.gender)} />
                <InfoField label="Estado Civil" value={displayText(data.maritalStatus)} source={sources.maritalStatus} />
                <InfoField label="Cor / Raça" value={displayText(data.raceColor)} />
                <InfoField label="Escolaridade" value={displayText(data.schooling)} source={sources.schooling} />
                <InfoField label="Última Profissão" value={displayText(data.lastProfession)} source={sources.lastProfession} />
                <InfoField label="RG" value={displayText(data.rg)} source={sources.rg} />
                <InfoField label="CPF" value={displayText(data.cpf)} source={sources.cpf} />
                <InfoField label="Certidão de Nascimento" value={displayText(data.birthCertificate)} />
                <InfoField label="Cartão SUS" value={displayText(data.susCard)} source={sources.susCard} />
                <InfoField label="Endereço de Origem" value={displayText(data.address)} source={sources.address} fullWidth />
              </InfoBlock>

              {/* B. INFORMAÇÕES SOCIOECONÔMICAS */}
              <InfoBlock code="B" title="Informações Socioeconômicas">
                <InfoField label="Escolaridade / Formação" value={displayText(data.educationFormation || data.schooling)} source={sources.educationFormation} />
                <InfoField label="Situação Socioeconômica" value={displayText(data.socioeconomicStatus)} source={sources.socioeconomicStatus} />
                <InfoField label="Possui Imóvel Próprio?" value={formatYesNo(data.ownsProperty)} source={sources.ownsProperty} />
                <InfoField
                  label="Possui Empréstimos?"
                  value={data.hasLoans === 'SIM' && data.loanDetails ? `Sim — ${data.loanDetails}` : formatYesNo(data.hasLoans)}
                  source={sources.hasLoans}
                />
                <InfoField label="Fonte de Renda" value={displayText(data.incomeSource)} source={sources.incomeSource} />
                <InfoField label="Renda Estimada" value={displayText(data.monthlyIncome)} source={sources.monthlyIncome} />
                <InfoField label="Outras Informações Socioeconômicas" value={displayText(data.socioeconomicNotes)} source={sources.socioeconomicNotes} fullWidth />
              </InfoBlock>

              {/* C. INFORMAÇÕES FAMILIARES E VÍNCULOS */}
              <InfoBlock code="C" title="Informações Familiares e Vínculos">
                <InfoField label="Possui Filhos?" value={formatYesNo(data.hasChildren)} source={sources.hasChildren} />
                <InfoField label="Quantidade de Filhos" value={displayText(data.childrenCount)} source={sources.childrenCount} />
                <InfoField label="Relação com a Família" value={formatFamilyRelationshipLabel(data.familyRelationship)} source={sources.familyRelationship} />
                <InfoField label="Referência Familiar Principal" value={displayText(data.mainFamilyReference)} source={sources.mainFamilyReference} />
                <InfoField label="Grau de Parentesco" value={displayText(data.familyKinship)} source={sources.familyKinship} />
                <InfoField label="Telefone para Contato" value={displayText(data.familyPhone)} source={sources.familyPhone} />
                <InfoField label="Nome dos Familiares" value={displayText(data.familyMembersNames)} source={sources.familyMembersNames} fullWidth />
                <InfoField label="Endereço dos Familiares" value={displayText(data.familyAddress)} source={sources.familyAddress} fullWidth />
              </InfoBlock>

              {/* D. INFORMAÇÕES SOBRE A INSTITUCIONALIZAÇÃO */}
              <InfoBlock code="D" title="Informações sobre a Institucionalização">
                <InfoField label="Data de Entrada" value={formatBrazilianDate(data.entryDate)} source={sources.entryDate} />
                <InfoField label="Profissional Responsável pelo Acolhimento" value={displayText(data.admissionProfessional)} source={sources.admissionProfessional} />
                <InfoField label="Motivo do Acolhimento" value={displayText(data.admissionReason)} source={sources.admissionReason} fullWidth />
                <InfoField label="Histórico da Institucionalização" value={displayText(data.institutionalizationHistory)} source={sources.institutionalizationHistory} fullWidth />
                <InfoField label="Observações Importantes" value={displayText(data.institutionalizationNotes)} source={sources.institutionalizationNotes} fullWidth />
              </InfoBlock>

              {/* E. SAÚDE E BEM-ESTAR */}
              <InfoBlock code="E" title="Saúde e Bem-Estar">
                <InfoField label="Diagnóstico / Condições de Saúde" value={displayText(data.diagnoses || data.diseases)} source={sources.diagnoses || sources.diseases} fullWidth />
                <InfoField label="Possui Deficiência?" value={formatYesNo(data.hasDisability)} />
                <InfoField label="Tipo de Deficiência" value={displayText(data.disabilityType)} source={sources.disabilityType} />
                <InfoField label="Possui Restrições Alimentares?" value={formatYesNo(data.hasDietaryRestrictions)} source={sources.hasDietaryRestrictions} />
                <InfoField label="Quais Restrições Alimentares?" value={displayText(data.dietaryRestrictions)} source={sources.dietaryRestrictions} />
                <InfoField label="Alergias" value={displayText(data.allergies)} source={sources.allergies} />
                <InfoField
                  label="Substâncias Psicoativas?"
                  value={
                    data.hasPsychoactiveSubstanceHistory === 'SIM' && data.psychoactiveSubstanceDetails
                      ? `Sim — ${data.psychoactiveSubstanceDetails}`
                      : formatYesNo(data.hasPsychoactiveSubstanceHistory)
                  }
                />
                <InfoField label="Medicamentos em Uso" value={displayText(data.medications)} source={sources.medications} fullWidth />
                <InfoField
                  label="Limitações Físicas / Outras Observações de Saúde"
                  value={displayText([data.physicalLimitations, data.healthNotes].filter(Boolean).join(' • '))}
                  source={sources.healthNotes || sources.physicalLimitations}
                  fullWidth
                />
              </InfoBlock>

              {/* F. PARTICIPAÇÃO E CONVIVÊNCIA */}
              <InfoBlock code="F" title="Participação e Convivência">
                <InfoField label="Participação em Atividades em Grupo" value={displayText(data.groupActivitiesParticipation)} source={sources.groupActivitiesParticipation} fullWidth />
                <InfoField label="Atividades de Lazer Preferidas" value={displayText(data.preferredLeisureActivities)} source={sources.preferredLeisureActivities} fullWidth />
                <InfoField label="Participação nas Atividades Institucionais" value={displayText(data.institutionalActivitiesParticipation)} source={sources.institutionalActivitiesParticipation} fullWidth />
                <InfoField label="Interesses Pessoais" value={displayText(data.personalInterests)} source={sources.personalInterests} fullWidth />
                <InfoField label="Objetivos do Acompanhamento Social" value={displayText(data.socialFollowUpObjectives)} source={sources.socialFollowUpObjectives} fullWidth />
                <InfoField label="Observações da Equipe Técnica" value={displayText(data.technicalTeamObservations)} source={sources.technicalTeamObservations} fullWidth />
              </InfoBlock>

              {/* G. IDENTIFICAÇÃO DO RESPONSÁVEL */}
              <InfoBlock code="G" title="Identificação do Responsável">
                <InfoField label="Nome Completo do Responsável" value={displayText(data.responsibleName)} source={sources.responsibleName} />
                <InfoField label="Grau de Parentesco" value={displayText(data.responsibleKinship)} source={sources.responsibleKinship} />
                <InfoField label="CPF do Responsável" value={displayText(data.responsibleCpf)} />
                <InfoField label="Telefone" value={displayText(data.responsiblePhone)} source={sources.responsiblePhone} />
                <InfoField label="Endereço do Responsável" value={displayText(data.responsibleAddress)} source={sources.responsibleAddress} fullWidth />
                <InfoField label="Identificação do Curador" value={displayText(data.curatorIdentification)} source={sources.curatorIdentification} fullWidth />
                <InfoField label="Outros Contatos de Emergência" value={displayText(data.emergencyContacts)} source={sources.emergencyContacts} fullWidth />
              </InfoBlock>

              {/* H. OUTRAS INFORMAÇÕES */}
              <InfoBlock code="H" title="Outras Informações">
                <InfoField label="Religião (Opcional)" value={displayText(data.religion)} />
                <InfoField label="Observações Gerais" value={displayText(data.observations)} source={sources.observations} fullWidth />
                <InfoField label="Informações Complementares Relevantes" value={displayText(data.additionalInfo)} source={sources.additionalInfo} fullWidth />
              </InfoBlock>
            </div>
          ) : (
            <div className="space-y-6">
              {loadingSync && !multi && (
                <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                  Carregando registros das abas profissionais...
                </div>
              )}

              {multi && (
                <>
                  {/* Avaliações Iniciais */}
                  <section className="space-y-3">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-200 dark:border-gray-800 pb-2">
                      <Activity size={16} className="text-emerald-600" />
                      Avaliações Iniciais e Estudos Sociais ({multi.initialAssessments.length})
                    </h3>
                    {multi.initialAssessments.length === 0 ? (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Nenhuma avaliação inicial registrada para este acolhido nas abas técnicas.
                      </p>
                    ) : (
                      <div className="divide-y divide-gray-200 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                        {multi.initialAssessments.map((item, i) => (
                          <div key={i} className="p-3.5 bg-white dark:bg-gray-900 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2 text-gray-500 dark:text-gray-400">
                              <strong className="text-emerald-700 dark:text-emerald-400">{item.area}</strong>
                              <span className="tabular-nums">
                                {formatBrazilianDate(item.date)}
                                {item.professional ? ` · ${item.professional}` : ''}
                              </span>
                            </div>
                            <p className="text-gray-800 dark:text-gray-200 leading-relaxed">{item.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Evoluções e Condutas */}
                  <section className="space-y-3">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-200 dark:border-gray-800 pb-2">
                      <FileText size={16} className="text-emerald-600" />
                      Evoluções Profissionais e Condutas ({multi.evolutionsAndConducts.length})
                    </h3>
                    {multi.evolutionsAndConducts.length === 0 ? (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Nenhuma evolução profissional registrada até o momento.
                      </p>
                    ) : (
                      <div className="divide-y divide-gray-200 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                        {multi.evolutionsAndConducts.slice(0, 20).map((ev, i) => (
                          <div key={i} className="p-3.5 bg-white dark:bg-gray-900 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2 text-gray-500 dark:text-gray-400">
                              <span>
                                <strong className="text-emerald-700 dark:text-emerald-400">{ev.area}</strong>
                                {ev.title ? ` · ${ev.title}` : ''}
                              </span>
                              <span className="tabular-nums">
                                {formatBrazilianDate(ev.date)}
                                {ev.professional ? ` · ${ev.professional}` : ''}
                              </span>
                            </div>
                            <p className="text-gray-800 dark:text-gray-200 leading-relaxed">{ev.description}</p>
                            {ev.conduct && (
                              <p className="text-gray-600 dark:text-gray-400">
                                <strong>Conduta:</strong> {ev.conduct}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Atividades e Oficinas */}
                  <section className="space-y-3">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b border-gray-200 dark:border-gray-800 pb-2">
                      <Users size={16} className="text-emerald-600" />
                      Atividades e Oficinas Participadas ({multi.activitiesAndWorkshops.length})
                    </h3>
                    {multi.activitiesAndWorkshops.length === 0 ? (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Nenhuma atividade ou oficina vinculada a este residente ainda.
                      </p>
                    ) : (
                      <div className="divide-y divide-gray-200 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                        {multi.activitiesAndWorkshops.slice(0, 15).map((act, i) => (
                          <div key={i} className="p-3.5 bg-white dark:bg-gray-900 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2 text-gray-500 dark:text-gray-400">
                              <strong className="text-gray-900 dark:text-white">{act.title}</strong>
                              <span className="tabular-nums">
                                {act.area} · {formatBrazilianDate(act.date)}
                              </span>
                            </div>
                            {act.details && (
                              <p className="text-gray-700 dark:text-gray-300">{act.details}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* PIAs anteriores registrados na aba de PIA */}
                  {residentPias.length > 0 && (
                    <section className="space-y-3">
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-800 pb-2">
                        Registros Históricos de PIA ({residentPias.length})
                      </h3>
                      <div className="divide-y divide-gray-200 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                        {residentPias.slice(0, 5).map((pia) => (
                          <div key={pia.id} className="p-3.5 bg-white dark:bg-gray-900 text-xs space-y-1">
                            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400">
                              <strong className="text-emerald-700 dark:text-emerald-400">
                                Responsável: {pia.responsible || 'Não informado'}
                              </strong>
                              <span className="tabular-nums">
                                {formatBrazilianDate(pia.date)} · {pia.status}
                              </span>
                            </div>
                            {pia.objectives && (
                              <p className="text-gray-800 dark:text-gray-200">
                                <strong>Objetivos:</strong> {pia.objectives}
                              </p>
                            )}
                            {pia.actions && (
                              <p className="text-gray-700 dark:text-gray-300">
                                <strong>Ações:</strong> {pia.actions}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MetricCell: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800 rounded-xl">
    <p className="text-[11px] text-gray-500 dark:text-gray-400">{label}</p>
    <p className="text-lg font-bold text-gray-900 dark:text-white tabular-nums mt-0.5">{value}</p>
  </div>
);

const InfoBlock: React.FC<{ code: string; title: string; children: React.ReactNode }> = ({
  code,
  title,
  children,
}) => (
  <section className="border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
    <div className="px-4 py-2.5 bg-emerald-50/80 dark:bg-emerald-950/30 border-b border-gray-200 dark:border-gray-800 flex items-center gap-2.5">
      <span className="text-xs font-bold text-white bg-emerald-800 px-2 py-0.5 rounded">
        {code}
      </span>
      <h3 className="text-xs font-bold text-emerald-950 dark:text-emerald-300 uppercase tracking-wide">
        {title}
      </h3>
    </div>
    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 bg-white dark:bg-gray-900">
      {children}
    </div>
  </section>
);

const InfoField: React.FC<{
  label: string;
  value: string;
  source?: string;
  fullWidth?: boolean;
}> = ({ label, value, source, fullWidth }) => (
  <div className={fullWidth ? 'sm:col-span-2 lg:col-span-3' : ''}>
    <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
      {label}
      {source && (
        <span className="text-emerald-700 dark:text-emerald-400 font-normal"> · via {source}</span>
      )}
    </p>
    <p className="text-sm text-gray-900 dark:text-gray-100 mt-0.5 whitespace-pre-line break-words">
      {value}
    </p>
  </div>
);
