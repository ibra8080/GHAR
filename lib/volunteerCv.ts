export const CV_BUCKET = "volunteer-cvs";
export const CV_MAX_BYTES = 10 * 1024 * 1024;

const NEW_CV = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.pdf$/;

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
