export const CV_BUCKET = "volunteer-cvs";
export const CV_MAX_BYTES = 10 * 1024 * 1024;

// Accepted files. The storage bucket allows the same types.
export const CV_TYPES = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
};
export type CvType = keyof typeof CV_TYPES;
export const isCvType = (value: unknown): value is CvType => typeof value === "string" && Object.hasOwn(CV_TYPES, value);

const NEW_CV = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(pdf|docx|doc)$/;

export const isNewCvPath = (value: string) => NEW_CV.test(value);

// volunteers.cv_url holds the file name. Applications from before the bucket became private hold
// the old public link instead, so the file name is taken out of it.
export function storedCvPath(cvUrl: string | null | undefined): string | null {
  if (!cvUrl) return null;
  if (isNewCvPath(cvUrl)) return cvUrl;
  const marker = `/storage/v1/object/public/${CV_BUCKET}/`;
  const start = cvUrl.indexOf(marker);
  if (start === -1) return null;
  try {
    return decodeURIComponent(cvUrl.slice(start + marker.length)) || null;
  } catch {
    return null;
  }
}
