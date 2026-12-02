'use client';

// Coco Schedule brand mark (calendar with a check), see apps/frontend/public/logo.svg
export const Logo = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="60"
      height="60"
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="Coco Schedule"
      className="mt-[8px] min-w-[60px] min-h-[60px]"
    >
      <rect width="64" height="64" rx="14" fill="#2f6b4f" />
      <rect x="13" y="17" width="38" height="34" rx="6" fill="#fbf8f3" />
      <rect x="13" y="17" width="38" height="9" rx="4" fill="#c9973f" />
      <rect x="21" y="12" width="4" height="10" rx="2" fill="#fbf8f3" />
      <rect x="39" y="12" width="4" height="10" rx="2" fill="#fbf8f3" />
      <path
        d="M23 39.5l6 6 12-13"
        fill="none"
        stroke="#2f6b4f"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
