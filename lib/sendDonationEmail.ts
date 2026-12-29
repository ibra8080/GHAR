import { Resend } from 'resend';
import { generateNotice } from '@/lib/generateNotice';
import { getProjects } from '@/sanity/lib/queries';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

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

// Private bucket (supabase/06_donation_notices.sql). A copy of every notice that was sent, never deleted by the code.
const NOTICE_BUCKET = 'donation-notices';

// Saves exactly the PDF that was e-mailed as <year>/<reference no.>/<DE|EN>-<date>-<time>.pdf (Berlin time).
// Returns false instead of throwing: the e-mail has already gone out when this runs.
async function archiveNotice(refNo: string, lang: 'de' | 'en', pdf: Buffer): Promise<boolean> {
  try {
    const stamp = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).format(new Date()); // 2026-12-29 14:50:03
    const [date, time] = stamp.split(' ');
    const path = `${date.slice(0, 4)}/${refNo}/${lang.toUpperCase()}-${date}-${time.replace(/:/g, '')}.pdf`;
    const { error } = await getSupabaseAdmin().storage
      .from(NOTICE_BUCKET)
      .upload(path, pdf, { contentType: 'application/pdf', upsert: false });
    if (error) throw error;
    return true;
  } catch (err) {
    console.error('Notice e-mailed, but the copy was not saved:', refNo, err);
    return false;
  }
}

// Server only. The donation notice PDF (in the chosen language) is attached only when attachNotice is true (default: false).
// Webhooks send the plain confirmation email; the admin sends the email with the notice PDF.
export async function sendDonationEmail(donor: Donor, lang: 'de' | 'en', attachNotice = false): Promise<{ archived: boolean }> {
  const { name, email } = donor;
  const amount = Number(donor.amount).toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const projectTitle = await resolveProjectTitle(donor.project || '', lang);
  const hasNotice = attachNotice;
  const attachments: { filename: string; content: Buffer }[] = [];
  let refNo = '';

  if (hasNotice) {
    // One PDF, in the language the admin chose.
    const { doc, refNo: ref } = generateNotice(donor, lang, projectTitle);
    refNo = ref;
    attachments.push({
      filename: lang === 'de' ? `Spenden-Eingangsbestaetigung-${refNo}.pdf` : `Donation-Confirmation-${refNo}.pdf`,
      content: Buffer.from(doc.output('arraybuffer')),
    });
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
    // Same text as the notice email, without the sentence about the attachment.
    body = lang === 'de'
      ? `vielen Dank für Ihre großzügige Spende in Höhe von €${amount} an die German Humanitarian Relief Organization e.V. Bei Fragen stehen wir Ihnen gerne zur Verfügung.`
      : `Thank you for your generous donation of €${amount} to German Humanitarian Relief Organization e.V. If you have any questions, please do not hesitate to contact us.`;
  }

  // Same project line with or without the notice PDFs.
  const projectLine = projectTitle
    ? (lang === 'de'
        ? `\n\nIhre Spende wurde für das Projekt „${projectTitle}“ eingegangen.`
        : `\n\nYour donation was received for the project "${projectTitle}".`)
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

  // Only the notice emails are archived; the plain confirmation has no PDF.
  const archived = hasNotice && attachments.length ? await archiveNotice(refNo, lang, attachments[0].content) : true;
  return { archived };
}
