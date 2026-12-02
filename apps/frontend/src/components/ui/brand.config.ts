// Coco Schedule brand settings. Override at build time with the
// NEXT_PUBLIC_* variables if the URLs change.
export const BRAND_NAME = 'Coco Schedule';
export const BRAND_SITE_URL =
  process.env.NEXT_PUBLIC_BRAND_SITE_URL || 'https://schedule.infifnisoftware.ro';
export const TERMS_URL =
  process.env.NEXT_PUBLIC_TERMS_URL || `${BRAND_SITE_URL}/terms.html`;
export const PRIVACY_URL =
  process.env.NEXT_PUBLIC_PRIVACY_URL || `${BRAND_SITE_URL}/privacy.html`;
export const SOURCE_CODE_URL =
  process.env.NEXT_PUBLIC_SOURCE_CODE_URL ||
  'https://github.com/infifni/coco-schedule';
