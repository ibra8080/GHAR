import { generateInvoice, canIssueReceipt } from '@/lib/generateInvoice';

type Donor = Parameters<typeof generateInvoice>[0] & { project?: string };

// Official receipt only when the donor asked for it AND gave an address.
// Otherwise the donor just gets a plain confirmation email (no PDF).
export function buildDonationEmailForm(donor: Donor, lang: 'de' | 'en') {
  const formData = new FormData();
  formData.append('email', donor.email);
  formData.append('name', donor.name);
  formData.append('lang', lang);
  formData.append('amount', donor.amount.toString());
  formData.append('project', donor.project || '');
  if (canIssueReceipt(donor)) {
    const de = generateInvoice(donor, 'de');
    const en = generateInvoice(donor, 'en');
    formData.append('pdf', de.doc.output('blob'), `Zuwendungsbestaetigung-${de.receiptNo}.pdf`);
    formData.append('pdfEn', en.doc.output('blob'), `Donation-Receipt-${en.receiptNo}.pdf`);
    formData.append('receiptNo', de.receiptNo);
  }
  return formData;
}
