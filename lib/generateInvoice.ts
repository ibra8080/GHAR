import jsPDF from 'jspdf';
import { logoBase64 } from './logoBase64';

type Donor = {
  id: string;
  name: string;
  email: string;
  amount: number;
  donation_type: string;
  project: string;
  payment_method: string;
  status: string;
  created_at: string;
  wants_receipt?: boolean | null;
  address?: string | null;
};

const ORG = {
  name: 'German Humanitarian Relief Organization e.V.',
  address: 'Kulenkampffallee 193, 28213 Bremen',
  steuernummer: '60/147/03398',
  finanzamt: 'Finanzamt Bremen',
  freistellung: '10.03.2026',
  signatory: 'Eman Saad',
};

// Wording follows the official model (Muster 034122) as approved by the
// Steuerberater. DO NOT edit these texts or add a project name here:
// any change may make the receipt "modified from the model".
const PURPOSES_DE =
  'mildtätiger Zwecke, der Hilfe für politisch, rassistisch oder religiös Verfolgte, für Flüchtlinge, Vertriebene, Kriegsopfer, Kriegshinterbliebene, Kriegsbeschädigte und Kriegsgefangene, Zivilbeschädigte und Behinderte sowie Hilfe für Opfer von Straftaten (§ 52 Abs. 2 Satz 1 Nr. 10 AO), der Volks- und Berufsbildung (§ 52 Abs. 2 Satz 1 Nr. 7 AO) und der Entwicklungszusammenarbeit (§ 52 Abs. 2 Satz 1 Nr. 15 AO)';

const TEXTS = {
  de: {
    invoiceNo: 'Belegnummer',
    title: 'Bestätigung über Geldzuwendungen',
    subtitle:
      'im Sinne des § 10b des Einkommensteuergesetzes an eine der in § 5 Abs. 1 Nr. 9 des Körperschaftsteuergesetzes bezeichneten Körperschaften, Personenvereinigungen oder Vermögensmassen',
    donor: 'Name und Anschrift des Zuwendenden:',
    amountFigures: 'Betrag der Zuwendung – in Ziffern:',
    amountWords: '– in Buchstaben:',
    date: 'Tag der Zuwendung:',
    waiver: 'Es handelt sich um den Verzicht auf Erstattung von Aufwendungen:',
    yes: 'Ja',
    no: 'Nein',
    confirm: `Es wird bestätigt, dass die Zuwendung nur zur Förderung ${PURPOSES_DE} verwendet wird.`,
    finanzamt:
      `Die Einhaltung der satzungsmäßigen Voraussetzungen nach den §§ 51, 59, 60 und 61 AO wurde vom ${ORG.finanzamt}, StNr. ${ORG.steuernummer}, mit Bescheid vom ${ORG.freistellung} nach § 60a AO gesondert festgestellt. Wir fördern nach unserer Satzung mildtätige Zwecke, die Hilfe für politisch, rassistisch oder religiös Verfolgte, für Flüchtlinge, Vertriebene, Kriegsopfer, Kriegshinterbliebene, Kriegsbeschädigte und Kriegsgefangene, Zivilbeschädigte und Behinderte sowie Hilfe für Opfer von Straftaten (§ 52 Abs. 2 Satz 1 Nr. 10 AO), die Volks- und Berufsbildung (§ 52 Abs. 2 Satz 1 Nr. 7 AO) und die Entwicklungszusammenarbeit (§ 52 Abs. 2 Satz 1 Nr. 15 AO).`,
    place: 'Bremen, den',
    signatureLabel: '(Ort, Datum und Unterschrift des Zuwendungsempfängers)',
    role: 'Vorstand',
    noteTitle: 'Hinweis:',
    notes: [
      'Wer vorsätzlich oder grob fahrlässig eine unrichtige Zuwendungsbestätigung erstellt oder veranlasst, dass Zuwendungen nicht zu den in der Zuwendungsbestätigung angegebenen steuerbegünstigten Zwecken verwendet werden, haftet für die entgangene Steuer (§ 10b Abs. 4 EStG, § 9 Abs. 3 KStG, § 9 Nr. 5 GewStG).',
      'Diese Bestätigung wird nicht als Nachweis für die steuerliche Berücksichtigung der Zuwendung anerkannt, wenn das Datum des Freistellungsbescheides länger als 5 Jahre bzw. das Datum der Feststellung der Einhaltung der satzungsmäßigen Voraussetzungen nach § 60a Abs. 1 AO länger als 3 Jahre seit Ausstellung des Bescheides zurückliegt (§ 63 Abs. 5 AO).',
    ],
    translationNote: '',
    euro: 'EUR',
  },
  en: {
    invoiceNo: 'Receipt no.',
    title: 'Confirmation of Monetary Donations',
    subtitle:
      'pursuant to § 10b of the Income Tax Act, to a corporation, association or estate named in § 5(1) no. 9 of the Corporate Income Tax Act',
    donor: 'Name and address of the donor:',
    amountFigures: 'Amount of the donation – in figures:',
    amountWords: '– in words:',
    date: 'Date of the donation:',
    waiver: 'This donation is a waiver of reimbursement of expenses:',
    yes: 'Yes',
    no: 'No',
    confirm:
      'It is confirmed that the donation will be used only to promote charitable purposes, aid for politically, racially or religiously persecuted persons, refugees, displaced persons, war victims, war survivors, war-disabled persons and prisoners of war, civilian victims, persons with disabilities and aid for victims of crime (§ 52(2) sentence 1 no. 10 AO), general and vocational education (no. 7) and development cooperation (no. 15).',
    finanzamt:
      `The ${ORG.finanzamt} (tax no. ${ORG.steuernummer}) determined by notice dated ${ORG.freistellung} under § 60a AO that our articles of association meet the requirements of §§ 51, 59, 60 and 61 AO. According to our articles of association, we promote charitable purposes, aid for politically, racially or religiously persecuted persons, refugees, displaced persons, war victims, war survivors, war-disabled persons and prisoners of war, civilian victims, persons with disabilities and aid for victims of crime (§ 52(2) sentence 1 no. 10 AO), general and vocational education (no. 7) and development cooperation (no. 15).`,
    place: 'Bremen,',
    signatureLabel: '(Place, date and signature of the recipient)',
    role: 'Vorstand',
    noteTitle: 'Note:',
    notes: [
      'Anyone who intentionally or through gross negligence issues an incorrect donation receipt, or causes donations not to be used for the tax-privileged purposes stated, is liable for the lost tax (§ 10b(4) EStG, § 9(3) KStG, § 9 no. 5 GewStG).',
      'This confirmation is not accepted as proof for tax purposes if the date of the determination of compliance with the statutory requirements under § 60a(1) AO is more than 3 years past (§ 63(5) AO).',
    ],
    translationNote:
      'Courtesy translation for information only. Only the German version is valid as a donation receipt for tax purposes.',
    euro: 'EUR',
  },
};

function amountToWords(amount: number, lang: 'de' | 'en'): string {
  const ones = lang === 'de'
    ? ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun',
       'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn',
       'siebzehn', 'achtzehn', 'neunzehn']
    : ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
       'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
       'seventeen', 'eighteen', 'nineteen'];

  const tens = lang === 'de'
    ? ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig']
    : ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  const hundreds = lang === 'de' ? 'hundert' : 'hundred';
  const thousand = lang === 'de' ? 'tausend' : 'thousand';
  const and = lang === 'de' ? 'und' : 'and';
  const currency = lang === 'de' ? 'Euro' : 'Euros';
  const cents = lang === 'de' ? 'Cent' : 'cents';

  function convertBelow1000(n: number): string {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    if (n < 100) {
      const ten = Math.floor(n / 10);
      const one = n % 10;
      return one === 0 ? tens[ten] : (lang === 'de' ? `${ones[one]}${and}${tens[ten]}` : `${tens[ten]}-${ones[one]}`);
    }
    const h = Math.floor(n / 100);
    const rest = n % 100;
    const hundredStr = lang === 'de' ? `${ones[h]}${hundreds}` : `${ones[h]} ${hundreds}`;
    return rest === 0 ? hundredStr : `${hundredStr} ${and} ${convertBelow1000(rest)}`;
  }

  const euros = Math.floor(amount);
  const centVal = Math.round((amount - euros) * 100);

  let result = '';
  if (euros >= 1000) {
    const t = Math.floor(euros / 1000);
    const r = euros % 1000;
    result = lang === 'de'
      ? `${convertBelow1000(t)}${thousand}${r > 0 ? convertBelow1000(r) : ''}`
      : `${convertBelow1000(t)} ${thousand}${r > 0 ? ` ${convertBelow1000(r)}` : ''}`;
  } else {
    result = convertBelow1000(euros);
  }

  let final = `${result} ${currency}`;
  if (centVal > 0) {
    final += ` ${and} ${convertBelow1000(centVal)} ${cents}`;
  }

  return final.charAt(0).toUpperCase() + final.slice(1);
}

function generateReceiptNumber(donorId: string, date: string): string {
  const year = new Date(date).getFullYear();
  const shortId = donorId.slice(0, 8).toUpperCase();
  return `GHAR-${year}-${shortId}`;
}

// Official receipt requires the donor's full address (form field "Name und Anschrift").
export function canIssueReceipt(donor: Donor): boolean {
  return !!(donor.wants_receipt && donor.address && donor.address.trim());
}

function donorAddressLines(donor: Donor): string[] {
  if (!donor.address) return [];
  return donor.address.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
}

export function generateInvoice(donor: Donor, lang: 'de' | 'en') {
  const t = TEXTS[lang];
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const receiptNo = generateReceiptNumber(donor.id, donor.created_at);
  const donationDate = new Date(donor.created_at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const issueDate = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const primary: [number, number, number] = [26, 111, 160];
  const dark: [number, number, number] = [30, 30, 30];
  const gray: [number, number, number] = [100, 100, 100];
  const L = 15;
  const W = 180;

  // ─── HEADER: logo left, org data right ─────────────────
  doc.addImage(logoBase64, 'PNG', L, 8, 40, 20);
  doc.setTextColor(...dark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(ORG.name, 195, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(ORG.address, 195, 19.5, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.text(`${t.invoiceNo}: `, 195 - doc.getTextWidth(receiptNo), 25, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(receiptNo, 195, 25, { align: 'right' });

  doc.setDrawColor(...primary);
  doc.setLineWidth(0.5);
  doc.line(L, 32, 195, 32);

  // ─── TITLE ─────────────────────────────────────────────
  let y = 42;
  doc.setTextColor(...primary);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(t.title, 105, y, { align: 'center' });
  y += 6;
  doc.setTextColor(...dark);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  const sub = doc.splitTextToSize(t.subtitle, 170);
  doc.text(sub, 105, y, { align: 'center' });
  y += sub.length * 4 + 6;

  // ─── DONOR ─────────────────────────────────────────────
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(t.donor, L, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  const donorLines = [donor.name, ...donorAddressLines(donor)];
  donorLines.forEach((line) => {
    doc.text(line, L, y);
    y += 5;
  });
  y += 3;

  // ─── AMOUNT / DATE ─────────────────────────────────────
  const amountStr = donor.amount.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const labelValue = (label: string, value: string) => {
    doc.setFont('helvetica', 'bold');
    const w = doc.getTextWidth(label);
    doc.text(label, L, y);
    doc.setFont('helvetica', 'normal');
    doc.text(value, L + w + 2, y);
    y += 6;
  };
  labelValue(t.amountFigures, `${amountStr} ${t.euro}`);
  labelValue(t.amountWords, amountToWords(donor.amount, lang));
  labelValue(t.date, donationDate);
  y += 3;

  // ─── WAIVER CHECKBOXES (Nein pre-marked) ───────────────
  doc.setFontSize(9.5);
  doc.text(t.waiver, L, y);
  let x = L + doc.getTextWidth(t.waiver) + 5;
  const box = (bx: number, checked: boolean, label: string, bold: boolean) => {
    doc.setDrawColor(...dark);
    doc.setLineWidth(0.25);
    doc.rect(bx, y - 3, 3.2, 3.2);
    if (checked) {
      doc.setLineWidth(0.4);
      doc.line(bx + 0.5, y - 2.5, bx + 2.7, y - 0.3);
      doc.line(bx + 2.7, y - 2.5, bx + 0.5, y - 0.3);
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.text(label, bx + 5, y);
    return bx + 5 + doc.getTextWidth(label) + 5;
  };
  x = box(x, false, t.yes, true);
  box(x, true, t.no, true);
  y += 8;

  // ─── LEGAL PARAGRAPHS ──────────────────────────────────
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const p1 = doc.splitTextToSize(t.confirm, W);
  doc.text(p1, L, y);
  y += p1.length * 4 + 4;
  const p2 = doc.splitTextToSize(t.finanzamt, W);
  doc.text(p2, L, y);
  y += p2.length * 4 + 8;

  // ─── PLACE / DATE / SIGNATURE ──────────────────────────
  doc.text(`${t.place} ${issueDate}`, L, y);
  y += 16; // space for handwritten / electronic signature
  doc.setDrawColor(...gray);
  doc.setLineWidth(0.3);
  doc.line(L, y, L + 85, y);
  y += 4;
  doc.setFontSize(7.5);
  doc.setTextColor(...gray);
  doc.text(t.signatureLabel, L, y);
  y += 5;
  doc.setFontSize(9.5);
  doc.setTextColor(...dark);
  doc.text(`${ORG.signatory}, ${t.role}`, L, y);
  y += 8;

  // ─── NOTE ──────────────────────────────────────────────
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.2);
  doc.line(L, y, 195, y);
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(t.noteTitle, L, y);
  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  t.notes.forEach((n) => {
    const lines = doc.splitTextToSize(n, W);
    doc.text(lines, L, y);
    y += lines.length * 3.6 + 2;
  });

  if (t.translationNote) {
    y += 2;
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(...primary);
    doc.text(doc.splitTextToSize(t.translationNote, W), L, y);
  }

  return { doc, receiptNo };
}
