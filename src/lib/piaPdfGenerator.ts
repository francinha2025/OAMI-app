import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Elderly } from '../types';
import {
  INSTITUTION_ADDRESS,
  INSTITUTION_CNPJ,
  INSTITUTION_LOGO,
} from '../constants';
import { getProxiedImageUrl } from './imagePreload';
import {
  calculateAgeFromBirthDate,
  formatBrazilianDate,
  formatFamilyRelationshipLabel,
  formatGenderLabel,
  formatYesNo,
  MergedElderlyPiaData,
} from './elderlyPiaSync';

interface LoadedImageAsset {
  dataUrl: string;
  width: number;
  height: number;
  format: 'JPEG' | 'PNG';
}

async function loadImageForPdf(url?: string): Promise<LoadedImageAsset | null> {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    const timeout = window.setTimeout(() => resolve(null), 7000);

    img.onload = () => {
      window.clearTimeout(timeout);
      try {
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (!natW || !natH) {
          resolve(null);
          return;
        }
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(natW, natH));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(natW * scale));
        canvas.height = Math.max(1, Math.round(natH * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        resolve({
          dataUrl,
          width: canvas.width,
          height: canvas.height,
          format: 'JPEG',
        });
      } catch {
        // Fallback if canvas is tainted by CORS
        if (url.startsWith('data:image/')) {
          const isPng = url.startsWith('data:image/png');
          resolve({
            dataUrl: url,
            width: img.naturalWidth || 300,
            height: img.naturalHeight || 400,
            format: isPng ? 'PNG' : 'JPEG',
          });
        } else {
          resolve(null);
        }
      }
    };

    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve(null);
    };

    img.src = getProxiedImageUrl(url) || url;
  });
}

function drawProportionalImageInBox(
  doc: jsPDF,
  asset: LoadedImageAsset,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  padding = 0.8
) {
  const innerW = boxW - padding * 2;
  const innerH = boxH - padding * 2;
  const ratio = Math.min(innerW / asset.width, innerH / asset.height);
  const drawW = asset.width * ratio;
  const drawH = asset.height * ratio;
  const drawX = boxX + padding + (innerW - drawW) / 2;
  const drawY = boxY + padding + (innerH - drawH) / 2;
  doc.addImage(asset.dataUrl, asset.format, drawX, drawY, drawW, drawH, undefined, 'FAST');
}

function safeVal(value?: string | number | null, fallback = 'Não informado'): string {
  if (value === undefined || value === null) return fallback;
  const str = String(value).trim();
  return str.length > 0 ? str : fallback;
}

function formatEmissionDatePtBr(date: Date): string {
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

export async function generateElderlyPiaPDF(
  elderly: Elderly,
  mergedData: MergedElderlyPiaData,
  emittedBy?: string
): Promise<void> {
  const data = mergedData.resolved;
  const multi = mergedData.multidisciplinary;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2; // 186mm
  const footerReservedHeight = 16;

  // Institutional palette (O.A.M.I. Brasileira)
  const GREEN_DARK: [number, number, number] = [6, 95, 70]; // #065f46
  const GREEN_MID: [number, number, number] = [5, 150, 105]; // #059669
  const GREEN_TINT: [number, number, number] = [236, 253, 245]; // #ecfdf5
  const SLATE_LABEL_BG: [number, number, number] = [248, 250, 252]; // #f8fafc
  const SLATE_TEXT: [number, number, number] = [15, 23, 42]; // #0f172a
  const SLATE_MUTED: [number, number, number] = [71, 85, 105]; // #475569
  const BORDER_LIGHT: [number, number, number] = [203, 213, 225]; // #cbd5e1

  const [logoAsset, residentPhotoAsset] = await Promise.all([
    loadImageForPdf(INSTITUTION_LOGO),
    loadImageForPdf(data.photoUrl || elderly.photoUrl),
  ]);

  // =========================================================================
  // COVER / INSTITUTIONAL HEADER WITH TOP-RIGHT RESIDENT PHOTOGRAPH
  // =========================================================================
  const headerTop = 10;
  const headerHeight = 38;

  // Main green institutional header banner
  doc.setFillColor(...GREEN_DARK);
  doc.roundedRect(marginX, headerTop, contentWidth, headerHeight, 2.5, 2.5, 'F');

  // Subtle top accent strip
  doc.setFillColor(...GREEN_MID);
  doc.rect(marginX, headerTop + headerHeight - 2.2, contentWidth, 2.2, 'F');

  // Left: Official OAMI Logo inside crisp white badge
  const logoBoxX = marginX + 4;
  const logoBoxY = headerTop + 5;
  const logoBoxSize = 26;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(logoBoxX, logoBoxY, logoBoxSize, logoBoxSize, 2, 2, 'F');
  if (logoAsset) {
    drawProportionalImageInBox(doc, logoAsset, logoBoxX, logoBoxY, logoBoxSize, logoBoxSize, 1.2);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...GREEN_DARK);
    doc.text('OAMI', logoBoxX + logoBoxSize / 2, logoBoxY + logoBoxSize / 2 + 1.5, { align: 'center' });
  }

  // Right: Resident Photograph Frame (top-right, proportional, zero distortion)
  const photoW = 25;
  const photoH = 31;
  const photoX = marginX + contentWidth - photoW - 4;
  const photoY = headerTop + 3;

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(photoX, photoY, photoW, photoH, 1.8, 1.8, 'F');
  doc.setDrawColor(209, 250, 229);
  doc.setLineWidth(0.5);
  doc.roundedRect(photoX, photoY, photoW, photoH, 1.8, 1.8, 'S');

  if (residentPhotoAsset) {
    drawProportionalImageInBox(doc, residentPhotoAsset, photoX, photoY, photoW, photoH, 1);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...GREEN_DARK);
    const initial = (data.fullName || data.name || 'I').charAt(0).toUpperCase();
    doc.text(initial, photoX + photoW / 2, photoY + photoH / 2, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...SLATE_MUTED);
    doc.text('Sem fotografia', photoX + photoW / 2, photoY + photoH - 4, { align: 'center' });
  }

  // Center: Institution Name & PIA Title
  const centerX = logoBoxX + logoBoxSize + (photoX - (logoBoxX + logoBoxSize)) / 2;
  const centerMaxW = photoX - (logoBoxX + logoBoxSize) - 6;

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('O.A.M.I. Brasileira', centerX, headerTop + 10.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(209, 250, 229);
  doc.text('Opera Assistenza Malati Impediti', centerX, headerTop + 15.2, {
    align: 'center',
    maxWidth: centerMaxW,
  });

  doc.setDrawColor(110, 231, 183);
  doc.setLineWidth(0.3);
  doc.line(centerX - 42, headerTop + 17.5, centerX + 42, headerTop + 17.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(255, 255, 255);
  doc.text('PLANO INDIVIDUAL DE ATENDIMENTO', centerX, headerTop + 23.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(209, 250, 229);
  doc.text(`${INSTITUTION_ADDRESS}  |  CNPJ: ${INSTITUTION_CNPJ}`, centerX, headerTop + 29.2, {
    align: 'center',
    maxWidth: centerMaxW,
  });

  doc.setFontSize(6.8);
  doc.text(
    `Emissão: ${formatEmissionDatePtBr(new Date())}  •  Status do Acolhido: ${data.status === 'INATIVO' ? 'Inativo' : 'Ativo'}`,
    centerX,
    headerTop + 33.6,
    { align: 'center', maxWidth: centerMaxW }
  );

  let currentY = headerTop + headerHeight + 5;

  const ensureSpace = (neededMm: number) => {
    if (currentY + neededMm > pageHeight - footerReservedHeight) {
      doc.addPage();
      currentY = 14;
    }
  };

  const renderSectionTitle = (code: string, title: string) => {
    ensureSpace(16);
    doc.setFillColor(...GREEN_TINT);
    doc.setDrawColor(...GREEN_MID);
    doc.setLineWidth(0.3);
    doc.rect(marginX, currentY, contentWidth, 6.8, 'FD');

    doc.setFillColor(...GREEN_DARK);
    doc.rect(marginX, currentY, 8.5, 6.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(code, marginX + 4.25, currentY + 4.7, { align: 'center' });

    doc.setTextColor(...GREEN_DARK);
    doc.setFontSize(8.8);
    doc.text(title.toUpperCase(), marginX + 11, currentY + 4.7);

    currentY += 8.2;
  };

  const renderPairGridTable = (rows: [string, string, string, string][]) => {
    autoTable(doc, {
      startY: currentY,
      margin: { left: marginX, right: marginX, bottom: footerReservedHeight },
      tableWidth: contentWidth,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: { top: 2.2, right: 2.8, bottom: 2.2, left: 2.8 },
        lineColor: BORDER_LIGHT,
        lineWidth: 0.2,
        textColor: SLATE_TEXT,
        valign: 'middle',
      },
      columnStyles: {
        0: { cellWidth: 34, fillColor: SLATE_LABEL_BG, fontStyle: 'bold', textColor: SLATE_MUTED },
        1: { cellWidth: 59 },
        2: { cellWidth: 34, fillColor: SLATE_LABEL_BG, fontStyle: 'bold', textColor: SLATE_MUTED },
        3: { cellWidth: 59 },
      },
      body: rows,
    });
    currentY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY) + 3.5;
  };

  const renderFullWidthRowsTable = (rows: [string, string][]) => {
    autoTable(doc, {
      startY: currentY,
      margin: { left: marginX, right: marginX, bottom: footerReservedHeight },
      tableWidth: contentWidth,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: { top: 2.2, right: 2.8, bottom: 2.2, left: 2.8 },
        lineColor: BORDER_LIGHT,
        lineWidth: 0.2,
        textColor: SLATE_TEXT,
        valign: 'top',
      },
      columnStyles: {
        0: { cellWidth: 48, fillColor: SLATE_LABEL_BG, fontStyle: 'bold', textColor: SLATE_MUTED },
        1: { cellWidth: contentWidth - 48 },
      },
      body: rows,
    });
    currentY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY) + 3.5;
  };

  const age = calculateAgeFromBirthDate(data.birthDate);
  const ageText = age !== null ? `${age} anos` : 'Não informada';

  // =========================================================================
  // A. IDENTIFICAÇÃO DO IDOSO
  // =========================================================================
  renderSectionTitle('A', 'Identificação do Idoso');
  renderPairGridTable([
    ['Nome Completo', safeVal(data.fullName || data.name), 'Nome Social / Apelido', safeVal(data.name)],
    ['Data de Nascimento', formatBrazilianDate(data.birthDate), 'Idade (Automática)', ageText],
    ['Naturalidade', safeVal(data.naturalidade || data.naturalness), 'Sexo', formatGenderLabel(data.gender)],
    ['Estado Civil', safeVal(data.maritalStatus), 'Cor / Raça', safeVal(data.raceColor)],
    ['Escolaridade', safeVal(data.schooling), 'Última Profissão', safeVal(data.lastProfession)],
    ['RG', safeVal(data.rg), 'CPF', safeVal(data.cpf)],
    ['Certidão de Nasc.', safeVal(data.birthCertificate), 'Cartão SUS', safeVal(data.susCard)],
  ]);

  // =========================================================================
  // B. INFORMAÇÕES SOCIOECONÔMICAS
  // =========================================================================
  renderSectionTitle('B', 'Informações Socioeconômicas');
  renderPairGridTable([
    ['Escolaridade / Formação', safeVal(data.educationFormation || data.schooling), 'Renda Estimada', safeVal(data.monthlyIncome)],
    ['Imóvel Próprio?', formatYesNo(data.ownsProperty), 'Possui Empréstimos?', data.hasLoans === 'SIM' && data.loanDetails ? `Sim (${data.loanDetails})` : formatYesNo(data.hasLoans)],
  ]);
  const socioFullRows: [string, string][] = [
    ['Situação Socioeconômica', safeVal(data.socioeconomicStatus || data.incomeSource)],
  ];
  if (data.socioeconomicNotes) {
    socioFullRows.push(['Outras Info. Socioeconômicas', safeVal(data.socioeconomicNotes)]);
  }
  renderFullWidthRowsTable(socioFullRows);

  // =========================================================================
  // C. INFORMAÇÕES FAMILIARES E VÍNCULOS
  // =========================================================================
  renderSectionTitle('C', 'Informações Familiares e Vínculos');
  renderPairGridTable([
    ['Possui Filhos?', formatYesNo(data.hasChildren), 'Quantidade de Filhos', safeVal(data.childrenCount)],
    ['Relação com a Família', formatFamilyRelationshipLabel(data.familyRelationship), 'Referência Principal', safeVal(data.mainFamilyReference)],
    ['Grau de Parentesco', safeVal(data.familyKinship), 'Telefone de Contato', safeVal(data.familyPhone)],
  ]);
  renderFullWidthRowsTable([
    ['Nome dos Familiares', safeVal(data.familyMembersNames)],
    ['Endereço dos Familiares', safeVal(data.familyAddress)],
    [
      'Visitas Familiares Registradas',
      multi.familyVisitsCount > 0
        ? `${multi.familyVisitsCount} visita(s)/contato(s) registrado(s). Último registro: ${formatBrazilianDate(multi.recentFamilyVisits[0]?.date)} — ${multi.recentFamilyVisits[0]?.visitor || ''}`
        : 'Nenhuma visita registrada até o momento',
    ],
  ]);

  // =========================================================================
  // D. INFORMAÇÕES SOBRE A INSTITUCIONALIZAÇÃO
  // =========================================================================
  renderSectionTitle('D', 'Informações sobre a Institucionalização');
  renderPairGridTable([
    ['Data de Entrada', formatBrazilianDate(data.entryDate), 'Profissional Acolhimento', safeVal(data.admissionProfessional, '')],
  ]);
  renderFullWidthRowsTable([
    ['Motivo do Acolhimento', safeVal(data.admissionReason)],
    ['Histórico da Institucionalização', safeVal(data.institutionalizationHistory)],
    ['Observações Importantes', safeVal(data.institutionalizationNotes)],
  ]);

  // =========================================================================
  // E. SAÚDE E BEM-ESTAR
  // =========================================================================
  renderSectionTitle('E', 'Saúde e Bem-Estar');
  renderPairGridTable([
    ['Possui Deficiência?', formatYesNo(data.hasDisability), 'Tipo de Deficiência', safeVal(data.disabilityType)],
    ['Restrições Alimentares?', formatYesNo(data.hasDietaryRestrictions), 'Subst. Psicoativas?', data.hasPsychoactiveSubstanceHistory === 'SIM' && data.psychoactiveSubstanceDetails ? `Sim (${data.psychoactiveSubstanceDetails})` : formatYesNo(data.hasPsychoactiveSubstanceHistory)],
  ]);
  renderFullWidthRowsTable([
    ['Diagnóstico / Condições de Saúde', safeVal(data.diagnoses || data.diseases)],
    ['Restrições Alimentares / Dieta', safeVal(data.dietaryRestrictions)],
    ['Alergias', safeVal(data.allergies)],
    ['Medicamentos em Uso', safeVal(data.medications)],
    ['Limitações Físicas / Observações de Saúde', safeVal([data.physicalLimitations, data.healthNotes].filter(Boolean).join(' • '))],
  ]);

  // =========================================================================
  // F. PARTICIPAÇÃO E CONVIVÊNCIA
  // =========================================================================
  renderSectionTitle('F', 'Participação e Convivência');
  renderFullWidthRowsTable([
    ['Participação em Atividades em Grupo', safeVal(data.groupActivitiesParticipation)],
    ['Atividades de Lazer Preferidas', safeVal(data.preferredLeisureActivities)],
    ['Participação em Atividades Institucionais', safeVal(data.institutionalActivitiesParticipation)],
    ['Interesses Pessoais', safeVal(data.personalInterests)],
    ['Objetivos do Acompanhamento Social', safeVal(data.socialFollowUpObjectives)],
    ['Observações da Equipe Técnica', safeVal(data.technicalTeamObservations)],
  ]);

  // =========================================================================
  // G. IDENTIFICAÇÃO DO RESPONSÁVEL
  // =========================================================================
  renderSectionTitle('G', 'Identificação do Responsável');
  renderPairGridTable([
    ['Nome do Responsável', safeVal(data.responsibleName), 'Grau de Parentesco', safeVal(data.responsibleKinship)],
    ['CPF do Responsável', safeVal(data.responsibleCpf), 'Telefone', safeVal(data.responsiblePhone)],
  ]);
  renderFullWidthRowsTable([
    ['Endereço do Responsável', safeVal(data.responsibleAddress)],
    ['Identificação do Curador', safeVal(data.curatorIdentification)],
    ['Outros Contatos de Emergência', safeVal(data.emergencyContacts)],
  ]);

  // =========================================================================
  // H. OUTRAS INFORMAÇÕES
  // =========================================================================
  renderSectionTitle('H', 'Outras Informações');
  renderFullWidthRowsTable([
    ['Religião (Opcional)', safeVal(data.religion)],
    ['Observações Gerais', safeVal(data.observations)],
    ['Informações Complementares', safeVal(data.additionalInfo)],
  ]);

  // =========================================================================
  // I. ACOMPANHAMENTO MULTIDISCIPLINAR INTEGRADO (AUTO-SINCRONIZADO)
  // =========================================================================
  if (
    multi.initialAssessments.length > 0 ||
    multi.evolutionsAndConducts.length > 0 ||
    multi.activitiesAndWorkshops.length > 0
  ) {
    renderSectionTitle('I', 'Síntese Multidisciplinar Integrada (Avaliações, Condutas, Evoluções e Oficinas)');

    if (multi.initialAssessments.length > 0) {
      autoTable(doc, {
        startY: currentY,
        margin: { left: marginX, right: marginX, bottom: footerReservedHeight },
        tableWidth: contentWidth,
        theme: 'grid',
        head: [['Área Técnica', 'Data', 'Avaliação Inicial / Estudo Registrado', 'Profissional']],
        headStyles: { fillColor: GREEN_DARK, textColor: [255, 255, 255], fontSize: 7.6, fontStyle: 'bold' },
        styles: { fontSize: 7.5, cellPadding: 2, lineColor: BORDER_LIGHT, lineWidth: 0.2, textColor: SLATE_TEXT },
        columnStyles: {
          0: { cellWidth: 28, fontStyle: 'bold' },
          1: { cellWidth: 22 },
          2: { cellWidth: 102 },
          3: { cellWidth: 34 },
        },
        body: multi.initialAssessments.slice(0, 8).map((item) => [
          item.area,
          formatBrazilianDate(item.date, '-'),
          safeVal(item.summary, '-'),
          safeVal(item.professional, '-'),
        ]),
      });
      currentY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY) + 3;
    }

    if (multi.evolutionsAndConducts.length > 0) {
      autoTable(doc, {
        startY: currentY,
        margin: { left: marginX, right: marginX, bottom: footerReservedHeight },
        tableWidth: contentWidth,
        theme: 'grid',
        head: [['Área Técnica', 'Data', 'Evolução / Registro', 'Conduta']],
        headStyles: { fillColor: GREEN_MID, textColor: [255, 255, 255], fontSize: 7.6, fontStyle: 'bold' },
        styles: { fontSize: 7.5, cellPadding: 2, lineColor: BORDER_LIGHT, lineWidth: 0.2, textColor: SLATE_TEXT },
        columnStyles: {
          0: { cellWidth: 28, fontStyle: 'bold' },
          1: { cellWidth: 22 },
          2: { cellWidth: 84 },
          3: { cellWidth: 52 },
        },
        body: multi.evolutionsAndConducts.slice(0, 10).map((ev) => [
          ev.area,
          formatBrazilianDate(ev.date, '-'),
          safeVal(ev.description, '-'),
          safeVal(ev.conduct, '-'),
        ]),
      });
      currentY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY) + 3;
    }

    if (multi.activitiesAndWorkshops.length > 0) {
      autoTable(doc, {
        startY: currentY,
        margin: { left: marginX, right: marginX, bottom: footerReservedHeight },
        tableWidth: contentWidth,
        theme: 'grid',
        head: [['Área / Origem', 'Data', 'Atividade / Oficina', 'Detalhes / Participação']],
        headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255], fontSize: 7.6, fontStyle: 'bold' },
        styles: { fontSize: 7.5, cellPadding: 2, lineColor: BORDER_LIGHT, lineWidth: 0.2, textColor: SLATE_TEXT },
        columnStyles: {
          0: { cellWidth: 32, fontStyle: 'bold' },
          1: { cellWidth: 22 },
          2: { cellWidth: 56 },
          3: { cellWidth: 76 },
        },
        body: multi.activitiesAndWorkshops.slice(0, 8).map((act) => [
          act.area,
          formatBrazilianDate(act.date, '-'),
          safeVal(act.title, '-'),
          safeVal(act.details, '-'),
        ]),
      });
      currentY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY) + 4;
    }
  }

  // =========================================================================
  // EMISSION DATE & SIGNATURES BLOCK
  // =========================================================================
  ensureSpace(44);
  currentY += 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE_TEXT);
  doc.text(`Vitória do Mearim – MA, ${formatEmissionDatePtBr(new Date())}.`, pageWidth - marginX, currentY, {
    align: 'right',
  });

  currentY += 16;

  const sigLineWidth = 76;
  const leftSigCenter = marginX + 44;
  const rightSigCenter = pageWidth - marginX - 44;

  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.35);
  doc.line(leftSigCenter - sigLineWidth / 2, currentY, leftSigCenter + sigLineWidth / 2, currentY);
  doc.line(rightSigCenter - sigLineWidth / 2, currentY, rightSigCenter + sigLineWidth / 2, currentY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...SLATE_TEXT);
  doc.text('Responsável Legal / Curador', leftSigCenter, currentY + 4.5, { align: 'center' });
  doc.text('Profissional Técnico Responsável', rightSigCenter, currentY + 4.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...SLATE_MUTED);
  doc.text(safeVal(data.responsibleName, 'Assinatura e CPF'), leftSigCenter, currentY + 8.5, {
    align: 'center',
    maxWidth: sigLineWidth,
  });
  doc.text(
    safeVal(emittedBy || data.admissionProfessional, 'O.A.M.I. Brasileira — Equipe Técnica'),
    rightSigCenter,
    currentY + 8.5,
    { align: 'center', maxWidth: sigLineWidth }
  );

  // =========================================================================
  // INSTITUTIONAL FOOTER + PAGINATION ON EVERY PAGE
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  const residentLabel = data.fullName || data.name || 'Residente';

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const footerY = pageHeight - 9.5;
    doc.setDrawColor(...BORDER_LIGHT);
    doc.setLineWidth(0.25);
    doc.line(marginX, footerY - 3.5, pageWidth - marginX, footerY - 3.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...GREEN_DARK);
    doc.text('O.A.M.I. Brasileira', marginX, footerY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE_MUTED);
    doc.text(
      `• Plano Individual de Atendimento (PIA) — ${residentLabel}`,
      marginX + 26,
      footerY,
      { maxWidth: 120 }
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...SLATE_TEXT);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - marginX, footerY, { align: 'right' });
  }

  const safeFileName = residentLabel
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .toLowerCase();

  doc.save(`PIA_OAMI_${safeFileName || 'idoso'}_${new Date().toISOString().split('T')[0]}.pdf`);
}
