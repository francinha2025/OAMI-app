import React, { useState } from 'react';
import {
  Edit2,
  FileDown,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import { Elderly } from '../types';
import {
  INSTITUTION_ADDRESS,
  INSTITUTION_CNPJ,
  INSTITUTION_LOGO,
} from '../constants';
import {
  calculateAgeFromBirthDate,
  formatBrazilianDate,
  formatFamilyRelationshipLabel,
  formatGenderLabel,
  formatYesNo,
  MergedElderlyPiaData,
} from '../lib/elderlyPiaSync';
import { generateElderlyPiaPDF } from '../lib/piaPdfGenerator';

interface ElderlyPiaModalProps {
  isOpen: boolean;
  elderly: Elderly | null;
  mergedData: MergedElderlyPiaData | null;
  loadingSync: boolean;
  emittedBy?: string;
  onClose: () => void;
  onRefreshSync: () => Promise<void>;
  onEditResident: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

function showVal(v?: string | number | null, fallback = 'Não informado'): string {
  if (v === undefined || v === null) return fallback;
  const s = String(v).trim();
  return s.length > 0 ? s : fallback;
}

function formatLongDatePtBr(date: Date): string {
  const months = [
    'janeiro',
    'fevereiro',
    'março',
    'abril',
    'maio',
    'junho',
    'julho',
    'agosto',
    'setembro',
    'outubro',
    'novembro',
    'dezembro',
  ];
  return `${String(date.getDate()).padStart(2, '0')} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
}

export const ElderlyPiaModal: React.FC<ElderlyPiaModalProps> = ({
  isOpen,
  elderly,
  mergedData,
  loadingSync,
  emittedBy,
  onClose,
  onRefreshSync,
  onEditResident,
  showToast,
}) => {
  const [generatingPdf, setGeneratingPdf] = useState(false);

  if (!isOpen || !elderly) return null;

  const data: Elderly = mergedData?.resolved || elderly;
  const multi = mergedData?.multidisciplinary;
  const age = calculateAgeFromBirthDate(data.birthDate);
  const photoUrl = data.photoUrl || elderly.photoUrl;
  const residentName = data.fullName || data.name || 'Residente';
  const todayFormatted = formatLongDatePtBr(new Date());

  const handleDownloadPdf = async () => {
    if (!mergedData) return;
    setGeneratingPdf(true);
    try {
      await generateElderlyPiaPDF(elderly, mergedData, emittedBy);
      showToast('PIA gerado e salvo em PDF com sucesso!');
    } catch (err) {
      console.error('Erro ao gerar PDF do PIA:', err);
      showToast('Erro ao gerar o PDF do PIA.', 'error');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    document.body.classList.add('printing-pia-document');
    const cleanup = () => {
      document.body.classList.remove('printing-pia-document');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  };

  return (
    <div
      className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[80] flex flex-col items-center justify-start p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      {/* Top Action Toolbar (Hidden on Print) */}
      <div
        className="no-print w-full max-w-[210mm] mb-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg sticky top-2 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
            PIA — {residentName}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Documento institucional A4 pronto para impressão ou exportação em PDF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefreshSync}
            disabled={loadingSync}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
            title="Atualizar automaticamente com os dados das abas das profissionais"
          >
            <RefreshCw size={14} className={loadingSync ? 'animate-spin' : ''} />
            {loadingSync ? 'Atualizando...' : 'Sincronizar Profissionais'}
          </button>

          <button
            type="button"
            onClick={onEditResident}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Edit2 size={14} />
            Editar Dados
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Printer size={14} />
            Imprimir PIA
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={generatingPdf || !mergedData}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <FileDown size={14} />
            {generatingPdf ? 'Gerando PDF...' : 'Salvar em PDF'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
            aria-label="Fechar pré-visualização"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* A4 Institutional Document Sheet */}
      <div
        className="pia-print-sheet w-full max-w-[210mm] bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-5 mb-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Institutional Green Header with Logo (Left) and Resident Photo (Top-Right) */}
        <header className="bg-emerald-900 text-white rounded-xl p-4 sm:p-5 border-b-4 border-emerald-500 flex flex-col sm:flex-row items-center justify-between gap-4 pia-print-avoid-break">
          {/* OAMI Official Logo */}
          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-white rounded-lg p-1.5 flex items-center justify-center shrink-0">
            <img
              src={INSTITUTION_LOGO}
              alt="Logomarca O.A.M.I. Brasileira"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Center Institution Identity & Document Title */}
          <div className="flex-1 text-center space-y-1">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
              O.A.M.I. Brasileira
            </h1>
            <p className="text-xs text-emerald-100">
              Obra de Assistência a Mendigos e Idosos Brasileira
            </p>
            <div className="w-44 h-px bg-emerald-400/70 mx-auto my-1.5" />
            <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase">
              PLANO INDIVIDUAL DE ATENDIMENTO
            </h2>
            <p className="text-[11px] text-emerald-100/90 leading-snug">
              {INSTITUTION_ADDRESS} · CNPJ: {INSTITUTION_CNPJ}
            </p>
            <p className="text-[11px] text-emerald-200 font-medium">
              Emissão: {todayFormatted} · Status: {data.status === 'INATIVO' ? 'Inativo' : 'Ativo'}
            </p>
          </div>

          {/* Top-Right Resident Photograph (Automatic from existing profile, proportional, no distortion) */}
          <div className="w-24 h-32 bg-white rounded-lg p-1 border border-emerald-200 flex items-center justify-center shrink-0 overflow-hidden">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={`Fotografia de ${residentName}`}
                className="w-full h-full object-contain bg-white"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full bg-slate-50 flex flex-col items-center justify-center text-slate-400 text-center p-1">
                <span className="text-2xl font-bold text-emerald-800">
                  {residentName.charAt(0).toUpperCase()}
                </span>
                <span className="text-[10px] mt-1">Sem foto</span>
              </div>
            )}
          </div>
        </header>

        {/* Loading indicator if syncing */}
        {loadingSync && (
          <div className="no-print text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2 flex items-center gap-2">
            <RefreshCw size={13} className="animate-spin" />
            Consolidando informações das abas profissionais (Enfermagem, Fisioterapia, Psicologia, Pedagogia, Serviço Social, Nutrição e Oficinas)...
          </div>
        )}

        {/* A. IDENTIFICAÇÃO DO IDOSO */}
        <section className="pia-print-avoid-break">
          <SectionBar code="A" title="Identificação do Idoso" />
          <table className="w-full border-collapse text-xs mt-1.5">
            <tbody>
              <PairRow l1="Nome Completo" v1={showVal(data.fullName || data.name)} l2="Nome Social / Apelido" v2={showVal(data.name)} />
              <PairRow l1="Data de Nascimento" v1={formatBrazilianDate(data.birthDate)} l2="Idade (Automática)" v2={age !== null ? `${age} anos` : 'Não informada'} />
              <PairRow l1="Naturalidade" v1={showVal(data.naturalidade || data.naturalness)} l2="Sexo" v2={formatGenderLabel(data.gender)} />
              <PairRow l1="Estado Civil" v1={showVal(data.maritalStatus)} l2="Cor / Raça" v2={showVal(data.raceColor)} />
              <PairRow l1="Escolaridade" v1={showVal(data.schooling)} l2="Última Profissão" v2={showVal(data.lastProfession)} />
              <PairRow l1="RG" v1={showVal(data.rg)} l2="CPF" v2={showVal(data.cpf)} />
              <PairRow l1="Certidão de Nascimento" v1={showVal(data.birthCertificate)} l2="Cartão SUS" v2={showVal(data.susCard)} />
            </tbody>
          </table>
        </section>

        {/* B. INFORMAÇÕES SOCIOECONÔMICAS */}
        <section className="pia-print-avoid-break">
          <SectionBar code="B" title="Informações Socioeconômicas" />
          <table className="w-full border-collapse text-xs mt-1.5">
            <tbody>
              <PairRow
                l1="Escolaridade / Formação"
                v1={showVal(data.educationFormation || data.schooling)}
                l2="Situação Socioeconômica"
                v2={showVal(data.socioeconomicStatus)}
              />
              <PairRow
                l1="Imóvel Próprio?"
                v1={formatYesNo(data.ownsProperty)}
                l2="Possui Empréstimos?"
                v2={data.hasLoans === 'SIM' && data.loanDetails ? `Sim (${data.loanDetails})` : formatYesNo(data.hasLoans)}
              />
              <PairRow
                l1="Fonte de Renda"
                v1={showVal(data.incomeSource)}
                l2="Renda Estimada"
                v2={showVal(data.monthlyIncome)}
              />
              <FullRow label="Outras Informações Socioeconômicas" value={showVal(data.socioeconomicNotes)} />
            </tbody>
          </table>
        </section>

        {/* C. INFORMAÇÕES FAMILIARES E VÍNCULOS */}
        <section className="pia-print-avoid-break">
          <SectionBar code="C" title="Informações Familiares e Vínculos" />
          <table className="w-full border-collapse text-xs mt-1.5">
            <tbody>
              <PairRow l1="Possui Filhos?" v1={formatYesNo(data.hasChildren)} l2="Quantidade de Filhos" v2={showVal(data.childrenCount)} />
              <PairRow
                l1="Relação com a Família"
                v1={formatFamilyRelationshipLabel(data.familyRelationship)}
                l2="Referência Principal"
                v2={showVal(data.mainFamilyReference)}
              />
              <PairRow l1="Grau de Parentesco" v1={showVal(data.familyKinship)} l2="Telefone de Contato" v2={showVal(data.familyPhone)} />
              <FullRow label="Nome dos Familiares" value={showVal(data.familyMembersNames)} />
              <FullRow label="Endereço dos Familiares" value={showVal(data.familyAddress)} />
              <FullRow
                label="Histórico de Visitas Familiares"
                value={
                  multi && multi.familyVisitsCount > 0
                    ? `${multi.familyVisitsCount} visita(s)/contato(s) registrado(s). Último: ${formatBrazilianDate(multi.recentFamilyVisits[0]?.date)} — ${multi.recentFamilyVisits[0]?.visitor || ''}`
                    : 'Nenhuma visita registrada até o momento'
                }
              />
            </tbody>
          </table>
        </section>

        {/* D. INFORMAÇÕES SOBRE A INSTITUCIONALIZAÇÃO */}
        <section className="pia-print-avoid-break">
          <SectionBar code="D" title="Informações sobre a Institucionalização" />
          <table className="w-full border-collapse text-xs mt-1.5">
            <tbody>
              <PairRow
                l1="Data de Entrada"
                v1={formatBrazilianDate(data.entryDate)}
                l2="Profissional do Acolhimento"
                v2={showVal(data.admissionProfessional)}
              />
              <FullRow label="Motivo do Acolhimento" value={showVal(data.admissionReason)} />
              <FullRow label="Histórico da Institucionalização" value={showVal(data.institutionalizationHistory)} />
              <FullRow label="Observações Importantes" value={showVal(data.institutionalizationNotes)} />
            </tbody>
          </table>
        </section>

        {/* E. SAÚDE E BEM-ESTAR */}
        <section className="pia-print-avoid-break">
          <SectionBar code="E" title="Saúde e Bem-Estar" />
          <table className="w-full border-collapse text-xs mt-1.5">
            <tbody>
              <PairRow l1="Possui Deficiência?" v1={formatYesNo(data.hasDisability)} l2="Tipo de Deficiência" v2={showVal(data.disabilityType)} />
              <PairRow
                l1="Restrições Alimentares?"
                v1={formatYesNo(data.hasDietaryRestrictions)}
                l2="Substâncias Psicoativas?"
                v2={
                  data.hasPsychoactiveSubstanceHistory === 'SIM' && data.psychoactiveSubstanceDetails
                    ? `Sim (${data.psychoactiveSubstanceDetails})`
                    : formatYesNo(data.hasPsychoactiveSubstanceHistory)
                }
              />
              <FullRow label="Diagnóstico / Condições de Saúde" value={showVal(data.diagnoses || data.diseases)} />
              <FullRow label="Quais Restrições Alimentares / Dieta" value={showVal(data.dietaryRestrictions)} />
              <FullRow label="Alergias" value={showVal(data.allergies)} />
              <FullRow label="Medicamentos em Uso" value={showVal(data.medications)} />
              <FullRow
                label="Limitações Físicas / Observações de Saúde"
                value={showVal([data.physicalLimitations, data.healthNotes].filter(Boolean).join(' • '))}
              />
            </tbody>
          </table>
        </section>

        {/* F. PARTICIPAÇÃO E CONVIVÊNCIA */}
        <section className="pia-print-avoid-break">
          <SectionBar code="F" title="Participação e Convivência" />
          <table className="w-full border-collapse text-xs mt-1.5">
            <tbody>
              <FullRow label="Participação em Atividades em Grupo" value={showVal(data.groupActivitiesParticipation)} />
              <FullRow label="Atividades de Lazer Preferidas" value={showVal(data.preferredLeisureActivities)} />
              <FullRow label="Participação nas Atividades Institucionais" value={showVal(data.institutionalActivitiesParticipation)} />
              <FullRow label="Interesses Pessoais" value={showVal(data.personalInterests)} />
              <FullRow label="Objetivos do Acompanhamento Social" value={showVal(data.socialFollowUpObjectives)} />
              <FullRow label="Observações da Equipe Técnica" value={showVal(data.technicalTeamObservations)} />
            </tbody>
          </table>
        </section>

        {/* G. IDENTIFICAÇÃO DO RESPONSÁVEL */}
        <section className="pia-print-avoid-break">
          <SectionBar code="G" title="Identificação do Responsável" />
          <table className="w-full border-collapse text-xs mt-1.5">
            <tbody>
              <PairRow l1="Nome do Responsável" v1={showVal(data.responsibleName)} l2="Grau de Parentesco" v2={showVal(data.responsibleKinship)} />
              <PairRow l1="CPF do Responsável" v1={showVal(data.responsibleCpf)} l2="Telefone" v2={showVal(data.responsiblePhone)} />
              <FullRow label="Endereço do Responsável" value={showVal(data.responsibleAddress)} />
              <FullRow label="Identificação do Curador" value={showVal(data.curatorIdentification)} />
              <FullRow label="Outros Contatos de Emergência" value={showVal(data.emergencyContacts)} />
            </tbody>
          </table>
        </section>

        {/* H. OUTRAS INFORMAÇÕES */}
        <section className="pia-print-avoid-break">
          <SectionBar code="H" title="Outras Informações" />
          <table className="w-full border-collapse text-xs mt-1.5">
            <tbody>
              <FullRow label="Religião (Opcional)" value={showVal(data.religion)} />
              <FullRow label="Observações Gerais" value={showVal(data.observations)} />
              <FullRow label="Informações Complementares" value={showVal(data.additionalInfo)} />
            </tbody>
          </table>
        </section>

        {/* I. SÍNTESE MULTIDISCIPLINAR INTEGRADA */}
        {multi &&
          (multi.initialAssessments.length > 0 ||
            multi.evolutionsAndConducts.length > 0 ||
            multi.activitiesAndWorkshops.length > 0) && (
            <section className="space-y-3">
              <SectionBar
                code="I"
                title="Síntese Multidisciplinar Integrada (Avaliações, Condutas, Evoluções e Oficinas)"
              />

              {multi.initialAssessments.length > 0 && (
                <div className="pia-print-avoid-break">
                  <p className="text-[11px] font-bold text-emerald-900 uppercase tracking-wide mb-1">
                    Avaliações Iniciais e Estudos Técnicos
                  </p>
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-emerald-900 text-white text-left">
                        <th className="border border-slate-300 px-2 py-1.5 w-28">Área</th>
                        <th className="border border-slate-300 px-2 py-1.5 w-20">Data</th>
                        <th className="border border-slate-300 px-2 py-1.5">Resumo Registrado</th>
                        <th className="border border-slate-300 px-2 py-1.5 w-32">Profissional</th>
                      </tr>
                    </thead>
                    <tbody>
                      {multi.initialAssessments.slice(0, 8).map((item, idx) => (
                        <tr key={idx} className="even:bg-slate-50">
                          <td className="border border-slate-300 px-2 py-1.5 font-semibold">{item.area}</td>
                          <td className="border border-slate-300 px-2 py-1.5 tabular-nums">{formatBrazilianDate(item.date, '-')}</td>
                          <td className="border border-slate-300 px-2 py-1.5">{showVal(item.summary, '-')}</td>
                          <td className="border border-slate-300 px-2 py-1.5">{showVal(item.professional, '-')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {multi.evolutionsAndConducts.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold text-emerald-900 uppercase tracking-wide mb-1">
                    Evoluções Recentes e Condutas Técnicas
                  </p>
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-emerald-700 text-white text-left">
                        <th className="border border-slate-300 px-2 py-1.5 w-28">Área</th>
                        <th className="border border-slate-300 px-2 py-1.5 w-20">Data</th>
                        <th className="border border-slate-300 px-2 py-1.5">Evolução / Descrição</th>
                        <th className="border border-slate-300 px-2 py-1.5 w-44">Conduta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {multi.evolutionsAndConducts.slice(0, 10).map((ev, idx) => (
                        <tr key={idx} className="even:bg-slate-50">
                          <td className="border border-slate-300 px-2 py-1.5 font-semibold">{ev.area}</td>
                          <td className="border border-slate-300 px-2 py-1.5 tabular-nums">{formatBrazilianDate(ev.date, '-')}</td>
                          <td className="border border-slate-300 px-2 py-1.5">{showVal(ev.description, '-')}</td>
                          <td className="border border-slate-300 px-2 py-1.5">{showVal(ev.conduct, '-')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {multi.activitiesAndWorkshops.length > 0 && (
                <div className="pia-print-avoid-break">
                  <p className="text-[11px] font-bold text-emerald-900 uppercase tracking-wide mb-1">
                    Atividades e Oficinas Participadas
                  </p>
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-teal-800 text-white text-left">
                        <th className="border border-slate-300 px-2 py-1.5 w-32">Origem / Área</th>
                        <th className="border border-slate-300 px-2 py-1.5 w-20">Data</th>
                        <th className="border border-slate-300 px-2 py-1.5 w-48">Atividade / Oficina</th>
                        <th className="border border-slate-300 px-2 py-1.5">Detalhes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {multi.activitiesAndWorkshops.slice(0, 8).map((act, idx) => (
                        <tr key={idx} className="even:bg-slate-50">
                          <td className="border border-slate-300 px-2 py-1.5 font-semibold">{act.area}</td>
                          <td className="border border-slate-300 px-2 py-1.5 tabular-nums">{formatBrazilianDate(act.date, '-')}</td>
                          <td className="border border-slate-300 px-2 py-1.5 font-medium">{showVal(act.title, '-')}</td>
                          <td className="border border-slate-300 px-2 py-1.5">{showVal(act.details, '-')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

        {/* Emission Date & Dual Signature Section */}
        <div className="pt-6 space-y-10 pia-print-avoid-break">
          <p className="text-xs text-right text-slate-700">
            Vitória do Mearim – MA, {todayFormatted}.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 pt-4">
            <div className="text-center">
              <div className="border-t border-slate-500 pt-2 mx-4">
                <p className="text-xs font-bold text-slate-900">Responsável Legal / Curador</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {showVal(data.responsibleName, 'Assinatura e CPF')}
                </p>
              </div>
            </div>
            <div className="text-center">
              <div className="border-t border-slate-500 pt-2 mx-4">
                <p className="text-xs font-bold text-slate-900">Profissional Técnico Responsável</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {showVal(emittedBy || data.admissionProfessional, 'O.A.M.I. Brasileira — Equipe Técnica')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Institutional Document Footer */}
        <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
          <span>
            <strong className="text-emerald-900">O.A.M.I. Brasileira</strong> · Plano Individual de Atendimento (PIA) — {residentName}
          </span>
          <span className="tabular-nums">Documento Oficial · A4</span>
        </div>
      </div>
    </div>
  );
};

const SectionBar: React.FC<{ code: string; title: string }> = ({ code, title }) => (
  <div className="flex items-center border border-emerald-600/50 bg-emerald-50 overflow-hidden rounded-sm">
    <span className="bg-emerald-900 text-white text-xs font-bold px-2.5 py-1.5 shrink-0">
      {code}
    </span>
    <h3 className="text-xs font-bold text-emerald-950 uppercase tracking-wide px-3 py-1.5">
      {title}
    </h3>
  </div>
);

const PairRow: React.FC<{ l1: string; v1: string; l2: string; v2: string }> = ({
  l1,
  v1,
  l2,
  v2,
}) => (
  <tr>
    <td className="border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-600 w-[18%]">
      {l1}
    </td>
    <td className="border border-slate-300 px-2.5 py-1.5 text-slate-900 w-[32%]">{v1}</td>
    <td className="border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-600 w-[18%]">
      {l2}
    </td>
    <td className="border border-slate-300 px-2.5 py-1.5 text-slate-900 w-[32%]">{v2}</td>
  </tr>
);

const FullRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <tr>
    <td className="border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-600 w-[26%] align-top">
      {label}
    </td>
    <td className="border border-slate-300 px-2.5 py-1.5 text-slate-900 whitespace-pre-line" colSpan={3}>
      {value}
    </td>
  </tr>
);
