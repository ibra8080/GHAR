import { Resend } from 'resend';
import { generateNotice } from '@/lib/generateNotice';
import { getProjects } from '@/sanity/lib/queries';

type Donor = Parameters<typeof generateNotice>[0] & { email: string; project?: string };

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

// Server only. The donation notice PDFs (German + English) are attached only when attachNotice is true (default: false).
// Webhooks send the plain confirmation email; the admin sends the email with the notice PDFs.
export async function sendDonationEmail(donor: Donor, lang: 'de' | 'en', attachNotice = false) {
  const { name, email, amount } = donor;
  const projectTitle = await resolveProjectTitle(donor.project || '', lang);
  const hasNotice = attachNotice;
  const attachments: { filename: string; content: Buffer }[] = [];
  let refNo = '';

  if (hasNotice) {
    const [titleDe, titleEn] = await Promise.all([
      resolveProjectTitle(donor.project || '', 'de'),
      resolveProjectTitle(donor.project || '', 'en'),
    ]);
    const de = generateNotice(donor, 'de', titleDe);
    const en = generateNotice(donor, 'en', titleEn);
    refNo = de.refNo;
    attachments.push(
      { filename: `Spenden-Eingangsbestaetigung-${refNo}.pdf`, content: Buffer.from(de.doc.output('arraybuffer')) },
      { filename: `Donation-Confirmation-${refNo}-EN.pdf`, content: Buffer.from(en.doc.output('arraybuffer')) }
    );
  }

  const subject = hasNotice
    ? (lang === 'de' ? `Ihre Spenden-Eingangsbestätigung – ${refNo}` : `Your Confirmation of Receipt – ${refNo}`)
    : (lang === 'de' ? 'Vielen Dank für Ihre Spende' : 'Thank you for your donation');

  const greeting = lang === 'de' ? `Sehr geehrte/r ${name},` : `Dear ${name},`;

  let body: string;
  if (hasNotice) {
    body = lang === 'de'
      ? `vielen Dank für Ihre großzügige Spende in Höhe von €${amount} an die German Humanitarian Relief Organization e.V. Im Anhang finden Sie Ihre Spenden-Eingangsbestätigung. Bei Fragen stehen wir Ihnen gerne zur Verfügung.`
      : `Thank you for your generous donation of €${amount} to German Humanitarian Relief Organization e.V. Attached is your confirmation of receipt. If you have any questions, please do not hesitate to contact us.`;
  } else {
    body = lang === 'de'
      ? `vielen Dank für Ihre großzügige Spende in Höhe von €${amount} an die German Humanitarian Relief Organization e.V. Wir bestätigen den Eingang Ihrer Spende.\n\nFalls Sie eine Zuwendungsbestätigung für das Finanzamt benötigen, antworten Sie bitte auf diese E-Mail und teilen Sie uns Ihre vollständige Anschrift mit.`
      : `Thank you for your generous donation of €${amount} to German Humanitarian Relief Organization e.V. We confirm that your donation has been received.\n\nIf you need an official tax donation receipt, please reply to this email with your full postal address.`;
  }

  // The plain confirmation email explains that the project is not part of a tax receipt;
  // the email with the notice PDFs just names the project.
  const projectLine = projectTitle
    ? (hasNotice
        ? (lang === 'de'
            ? `\n\nIhre Spende wurde für das Projekt „${projectTitle}“ eingegangen.`
            : `\n\nYour donation was received for the project "${projectTitle}".`)
        : (lang === 'de'
            ? `\n\nIhre Spende wurde für das Projekt „${projectTitle}“ eingegangen. Diese Angabe dient nur Ihrer Information und ist nicht Teil der Zuwendungsbestätigung.`
            : `\n\nYour donation was received for the project "${projectTitle}". This information is for your reference only and is not part of the official donation receipt.`))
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
