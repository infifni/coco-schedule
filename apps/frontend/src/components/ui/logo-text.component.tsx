import React from 'react';

// Coco Schedule mark + name. The name uses currentColor, so it follows the
// light/dark theme like the original Coco Schedule wordmark did.
export const LogoTextComponent = () => {
  return (
    <svg
      width="190"
      height="33"
      viewBox="0 0 190 33"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Coco Schedule"
    >
      <g transform="translate(0 0.5) scale(0.5)">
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
      </g>
      <text
        x="40"
        y="23"
        fill="currentColor"
        fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        fontSize="19"
        fontWeight="700"
        letterSpacing="-0.3"
      >
        Coco Schedule
      </text>
    </svg>
  );
};
