import { createMemberClient } from "./client";
import { prepareImageForUpload } from "@/lib/images/prepare-upload";
import { MEMBER_DOCUMENT_BUCKET, MEMBER_PAYMENT_BUCKET, MEMBER_PHOTO_BUCKET } from "@/lib/types/members";

/**
 * Browser-direct uploads for members, into their own folder of the member
 * buckets (`<user id>/…`), which is the only place the storage policies of
 * migration 0024 let them write. Same reason as lib/supabase/upload.ts for not
 * going through a Server Action: its 1 MB body cap.
 */

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** A phone photo before shrinking; what is stored is far smaller. */
const MAX_PICKED_BYTES = 25 * 1024 * 1024;

const extension: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

type Lang = "bn" | "en";
export type MemberUpload = { ok: true; path: string; url: string } | { ok: false; error: string };

const errors = {
  type: { bn: "JPG, PNG বা WebP ছবি দিন।", en: "Choose a JPG, PNG or WebP image." },
  typeOrPdf: { bn: "ছবি (JPG, PNG, WebP) বা PDF দিন।", en: "Choose an image (JPG, PNG, WebP) or a PDF." },
  big: { bn: "ফাইলটি অনেক বড়।", en: "The file is too large." },
  failed: { bn: "আপলোড হয়নি। আবার চেষ্টা করুন।", en: "The upload failed. Please try again." },
  signedOut: { bn: "আপনি লগইন করা নেই।", en: "You are not signed in." },
};

async function upload(bucket: string, original: File, maxEdge: number, allowPdf: boolean, lang: Lang): Promise<MemberUpload> {
  const isPdf = original.type === "application/pdf";
  if (!IMAGE_TYPES.includes(original.type) && !(allowPdf && isPdf)) {
    return { ok: false, error: (allowPdf ? errors.typeOrPdf : errors.type)[lang] };
  }
  if (original.size > MAX_PICKED_BYTES) return { ok: false, error: errors.big[lang] };

  const supabase = createMemberClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: errors.signedOut[lang] };

  const file = isPdf ? original : await prepareImageForUpload(original, maxEdge);
  // The buckets' own limits: 3 MB for photos, 5 MB for payment proof and documents.
  if (file.size > (bucket === MEMBER_PHOTO_BUCKET ? 3 : 5) * 1024 * 1024) {
    return { ok: false, error: errors.big[lang] };
  }

  const path = `${user.id}/${crypto.randomUUID()}.${extension[file.type] ?? "bin"}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) {
    console.error("[member upload]", error.message);
    return { ok: false, error: errors.failed[lang] };
  }

  return { ok: true, path, url: supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl };
}

/** The card photo: public, so the card and its check page can show it. */
export const uploadMemberPhoto = (file: File, lang: Lang) =>
  upload(MEMBER_PHOTO_BUCKET, file, 900, false, lang);

/** Checked before anything is created, so a bad file fails before sign-up. */
export function checkMemberFile(file: File, allowPdf: boolean, lang: Lang): string | null {
  const isPdf = file.type === "application/pdf";
  if (!IMAGE_TYPES.includes(file.type) && !(allowPdf && isPdf)) return (allowPdf ? errors.typeOrPdf : errors.type)[lang];
  if (file.size > MAX_PICKED_BYTES || (isPdf && file.size > 5 * 1024 * 1024)) return errors.big[lang];
  return null;
}

/** NID, passport or birth certificate: private; only the member and admins can open it. */
export const uploadIdDocument = (file: File, lang: Lang) =>
  upload(MEMBER_DOCUMENT_BUCKET, file, 2000, true, lang);

/** Payment proof: private; only the member and admins can open it. */
export const uploadPaymentProof = (file: File, lang: Lang) =>
  upload(MEMBER_PAYMENT_BUCKET, file, 1800, true, lang);
