import jsPDF from 'jspdf';
import { logoBase64 } from './logoBase64';

// Donation notice ("Spenden-Eingangsbestätigung") - confirms that a donation was received.
// Works in the browser (admin download) and on the server (e-mail attachment).

export type NoticeDonor = {
  id: string;
  name: string;
  amount: number;
  created_at: string;
};

const ORG = {
  name: 'German Humanitarian Relief Organization e.V.',
  address: 'Kulenkampffallee 193, 28213 Bremen',
  taxNo: '60/147/03398',
};

const TEXTS = {
  de: {
    title: 'Spenden-Eingangsbestätigung',
    greeting: (n: string) => `Liebe(r) ${n},`,
    thanks: 'vielen Dank, Ihre Spende ist bei uns eingegangen.',
    keep: 'Bitte bewahren Sie diese Nachricht auf.',
    amount: 'Betrag der Spende',
    date: 'Datum der Spende',
    ref: 'Referenznummer',
    project: 'Spendenprojekt',
    recipient: 'Empfänger',
    recipientValue: `${ORG.name}, ${ORG.address}, StNr. ${ORG.taxNo}`,
    p1: 'Die Einhaltung der satzungsmäßigen Voraussetzungen nach den §§ 51, 59, 60 und 61 AO wurde vom Finanzamt Bremen, StNr. 60/147/03398, mit Bescheid vom 10.03.2026 nach § 60a AO gesondert festgestellt.',
    p2: 'Wir fördern nach unserer Satzung mildtätige Zwecke, die Hilfe für politisch, rassistisch oder religiös Verfolgte, für Flüchtlinge, Vertriebene, Kriegsopfer, Kriegshinterbliebene, Kriegsbeschädigte und Kriegsgefangene, Zivilbeschädigte und Behinderte sowie Hilfe für Opfer von Straftaten (§ 52 Abs. 2 Satz 1 Nr. 10 AO), die Volks- und Berufsbildung (§ 52 Abs. 2 Satz 1 Nr. 7 AO) und die Entwicklungszusammenarbeit (§ 52 Abs. 2 Satz 1 Nr. 15 AO). Es wird bestätigt, dass Ihre Zuwendung nur zur Förderung dieser Zwecke verwendet wird.',
    closing: 'Mit freundlichen Grüßen,',
    taxNoLabel: 'StNr.',
    numberLocale: 'de-DE',
  },
  en: {
    title: 'Confirmation of Receipt of Your Donation',
    greeting: (n: string) => `Dear ${n},`,
    thanks: 'Thank you, your donation has been received.',
    keep: 'Please keep this message for your records.',
    amount: 'Amount of the donation',
    date: 'Date of the donation',
    ref: 'Reference number',
    project: 'Donation project',
    recipient: 'Recipient',
    recipientValue: `${ORG.name}, ${ORG.address}, tax no. ${ORG.taxNo}`,
    p1: 'By notice dated 10.03.2026, the Finanzamt Bremen (tax no. 60/147/03398) separately determined under § 60a AO that our articles of association meet the requirements of §§ 51, 59, 60 and 61 AO.',
    p2: 'According to our articles of association, we promote charitable purposes, aid for politically, racially or religiously persecuted persons, refugees, displaced persons, war victims, war survivors, war-disabled persons and prisoners of war, civilian victims, persons with disabilities and aid for victims of crime (§ 52(2) sentence 1 no. 10 AO), general and vocational education (§ 52(2) sentence 1 no. 7 AO) and development cooperation (§ 52(2) sentence 1 no. 15 AO). It is confirmed that your contribution will be used only to promote these purposes.',
    closing: 'Kind regards,',
    taxNoLabel: 'Tax no.',
    numberLocale: 'en-GB',
  },
};

export function generateNoticeNumber(donorId: string, date: string): string {
  const year = new Date(date).getFullYear();
  return `GHAR-${year}-${donorId.slice(0, 8).toUpperCase()}`;
}

export function generateNotice(donor: NoticeDonor, lang: 'de' | 'en', projectTitle: string) {
  const t = TEXTS[lang];
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const refNo = generateNoticeNumber(donor.id, donor.created_at);
  const donationDate = new Date(donor.created_at).toLocaleDateString('de-DE', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin',
  });
  const amountStr = `${donor.amount.toLocaleString(t.numberLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} EUR`;

  const primary: [number, number, number] = [26, 111, 160];
  const dark: [number, number, number] = [30, 30, 30];
  const gray: [number, number, number] = [100, 100, 100];
  const L = 15;
  const R = 195;
  const W = 180;

  // Header
  doc.addImage(logoBase64, 'PNG', L, 8, 40, 20);
  doc.setTextColor(...dark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(ORG.name, R, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(ORG.address, R, 19.5, { align: 'right' });
  doc.text('info@ghar-ngo.com  ·  www.ghar-ngo.com', R, 25, { align: 'right' });
  doc.setDrawColor(...primary);
  doc.setLineWidth(0.5);
  doc.line(L, 32, R, 32);

  // Title
  let y = 46;
  doc.setTextColor(...primary);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(t.title, L, y);
  doc.setLineWidth(1.2);
  doc.line(L, y + 3, L + 22, y + 3);

  // Greeting
  y += 16;
  doc.setTextColor(...dark);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(t.greeting(donor.name), L, y);
  y += 8;
  doc.text(t.thanks, L, y);
  y += 6;
  doc.text(t.keep, L, y);

  // Details card
  y += 10;
  const rows: [string, string][] = [
    [t.amount, amountStr],
    [t.date, donationDate],
    [t.ref, refNo],
    [t.project, projectTitle],
    [t.recipient, t.recipientValue],
  ];
  const labelX = L + 6;
  const valueX = L + 58;
  const valueW = W - 58 - 6;
  doc.setFontSize(9.5);
  const heights = rows.map(([, v]) => Math.max(7, doc.splitTextToSize(v || '-', valueW).length * 4.6 + 2.4));
  const cardH = heights.reduce((a, b) => a + b, 0) + 8;
  doc.setFillColor(244, 248, 251);
  doc.setDrawColor(215, 226, 235);
  doc.setLineWidth(0.3);
  doc.roundedRect(L, y, W, cardH, 2, 2, 'FD');
  doc.setFillColor(...primary);
  doc.rect(L, y, 1.4, cardH, 'F');
  let ry = y + 9;
  rows.forEach(([label, value], i) => {
    doc.setTextColor(...gray);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(label, labelX, ry);
    doc.setTextColor(...dark);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', i === 0 ? 'bold' : 'normal');
    doc.text(doc.splitTextToSize(value || '-', valueW), valueX, ry);
    ry += heights[i];
  });
  y += cardH + 10;

  // Legal paragraphs
  doc.setTextColor(...dark);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const p1 = doc.splitTextToSize(t.p1, W);
  doc.text(p1, L, y, { lineHeightFactor: 1.35 });
  y += p1.length * 4.5 + 5;
  const p2 = doc.splitTextToSize(t.p2, W);
  doc.text(p2, L, y, { lineHeightFactor: 1.35 });
  y += p2.length * 4.5 + 12;

  // Closing
  doc.setFontSize(10.5);
  doc.text(t.closing, L, y);
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.text(ORG.name, L, y);

  // Footer
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.line(L, 279, R, 279);
  doc.setTextColor(...gray);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`${ORG.name}  ·  ${ORG.address}  ·  ${t.taxNoLabel} ${ORG.taxNo}`, 105, 284, { align: 'center' });

  return { doc, refNo };
}
