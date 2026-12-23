/** Rules for files that may go into the medical locker. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"] as const;
export const ACCEPT_ATTRIBUTE = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

const ACCEPTED_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"];

type UploadCandidate = { name: string; type: string; size: number };

/** Returns a message when the file cannot be uploaded, or null when it can. */
export function validateUpload(file: UploadCandidate): string | null {
  const extension = file.name.includes(".") ? (file.name.split(".").pop() ?? "").toLowerCase() : "";
  const extensionOk = (ACCEPTED_EXTENSIONS as readonly string[]).includes(extension);
  const typeOk = file.type === "" || ACCEPTED_MIME_TYPES.includes(file.type);
  if (!extensionOk || !typeOk) return "Only PDF, JPG, JPEG and PNG files can be uploaded.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) return "This file is larger than 10 MB.";
  return null;
}

/** The file type to store when the browser did not report one. */
export function mimeTypeFor(name: string, reported: string): string {
  if (reported) return reported;
  const extension = (name.split(".").pop() ?? "").toLowerCase();
  if (extension === "pdf") return "application/pdf";
  if (extension === "png") return "image/png";
  return "image/jpeg";
}
