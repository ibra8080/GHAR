import { Resend } from 'resend';
import { generateInvoice, canIssueReceipt } from '@/lib/generateInvoice';
import { getProjects } from '@/sanity/lib/queries';

type Donor = Parameters<typeof generateInvoice>[0] & { project?: string };

// donors.project holds an id ("general", "zakat" or a Sanity slug) - turn it into a readable title.
async function resolveProjectTitle(project: string, lang: string): Promise<string> {
  if (!project) return '';
  if (project === 'general') return lang === 'de' ? 'Allgemeine Spende' : 'General donation';
  if (project === 'zakat') return 'Zakat';
  try {
    const projects: { id: string; title: string; titleDe?: string }[] = await getProjects();
    const found = projects.find((p) => p.id === project);
    if (!found) return '';
    return lang === 'de' ? found.titleDe || found.title : found.title;
  } catch {
    return '';
  }
}

// Server only. Official receipt PDFs are attached only when attachReceipt is true (default: false).
// Webhooks send the plain confirmation email; the admin sends the receipt manually.
export async function sendDonationEmail(donor: Donor, lang: 'de' | 'en', attachReceipt = false) {
  const { name, email, amount } = donor;
  const projectTitle = await resolveProjectTitle(donor.project || '', lang);
  const hasReceipt = attachReceipt && canIssueReceipt(donor);
  const attachments: { filename: string; content: Buffer }[] = [];
  let receiptNo = '';

  if (hasReceipt) {
    // Official receipt (German) + courtesy translation (English)
    const de = generateInvoice(donor, 'de');
    const en = generateInvoice(donor, 'en');
    receiptNo = de.receiptNo;
    attachments.push(
      { filename: `Zuwendungsbestaetigung-${receiptNo}.pdf`, content: Buffer.from(de.doc.output('arraybuffer')) },
      { filename: `Donation-Receipt-${receiptNo}-EN-translation.pdf`, content: Buffer.from(en.doc.output('arraybuffer')) }
    );
  }

  const subject = hasReceipt
    ? (lang === 'de' ? `Ihre Zuwendungsbestätigung – ${receiptNo}` : `Your Donation Receipt – ${receiptNo}`)
    : (lang === 'de' ? 'Vielen Dank für Ihre Spende' : 'Thank you for your donation');

  const greeting = lang === 'de' ? `Sehr geehrte/r ${name},` : `Dear ${name},`;

  let body: string;
  if (hasReceipt) {
    body = lang === 'de'
      ? `vielen Dank für Ihre großzügige Spende in Höhe von €${amount} an die German Humanitarian Relief Organization e.V. Im Anhang finden Sie Ihre offizielle Zuwendungsbestätigung (deutsche Fassung, steuerlich gültig) sowie eine englische Übersetzung nur zur Information. Bei Fragen stehen wir Ihnen gerne zur Verfügung.`
      : `Thank you for your generous donation of €${amount} to German Humanitarian Relief Organization e.V. Attached is your official donation receipt (German version, valid for tax purposes) together with an English courtesy translation for information only. If you have any questions, please do not hesitate to contact us.`;
  } else {
    body = lang === 'de'
      ? `vielen Dank für Ihre großzügige Spende in Höhe von €${amount} an die German Humanitarian Relief Organization e.V. Wir bestätigen den Eingang Ihrer Spende.\n\nFalls Sie eine Zuwendungsbestätigung für das Finanzamt benötigen, antworten Sie bitte auf diese E-Mail und teilen Sie uns Ihre vollständige Anschrift mit.`
      : `Thank you for your generous donation of €${amount} to German Humanitarian Relief Organization e.V. We confirm that your donation has been received.\n\nIf you need an official tax donation receipt, please reply to this email with your full postal address.`;
  }

  // The project is confirmed here in the email only - NEVER inside the official receipt PDF.
  const projectLine = projectTitle
    ? (lang === 'de'
        ? `\n\nIhre Spende wurde für das Projekt „${projectTitle}“ eingegangen. Diese Angabe dient nur Ihrer Information und ist nicht Teil der Zuwendungsbestätigung.`
        : `\n\nYour donation was received for the project "${projectTitle}". This information is for your reference only and is not part of the official donation receipt.`)
    : '';

  const closing = lang === 'de'
    ? `Mit freundlichen Grüßen,\nGerman Humanitarian Relief Organization e.V.\ninfo@ghar-ngo.com`
    : `Kind regards,\nGerman Humanitarian Relief Organization e.V.\ninfo@ghar-ngo.com`;

  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: 'GHAR Organization <info@ghar-ngo.com>',
    to: email,
    subject,
    text: `${greeting}\n\n${body}${projectLine}\n\n${closing}`,
    ...(attachments.length ? { attachments } : {}),
  });
  if (error) throw new Error(error.message);
}
