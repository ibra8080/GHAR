// Applicants with this specialty also answer the medical questions
export const MEDICAL_SPECIALTY = "Medical / Healthcare";

// Link to the form from a job ad, with the medical specialty already chosen
export const volunteerFormLink = (locale: string, medical: boolean) =>
  `/${locale}/volunteer${medical ? "?specialty=medical" : ""}#apply`;
