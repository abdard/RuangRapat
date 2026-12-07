import React from "react";

interface LogoRRProps {
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

const sizeMap = {
  sm: "h-8 w-8",
  md: "h-9 w-9",
  lg: "h-11 w-11",
};

export function LogoRR({ showWordmark = true, size = "md" }: LogoRRProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${sizeMap[size]} shrink-0`}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="14" fill="#0F172A" />
        <path
          d="M13 46V18H24.5C28.9 18 31.8 20.6 31.8 24.8C31.8 28.2 29.8 30.5 26.6 31.3L32.4 46H26.4L21.3 32.2H18.4V46H13ZM18.4 27.6H23.7C25.6 27.6 26.7 26.6 26.7 24.9C26.7 23.2 25.6 22.3 23.7 22.3H18.4V27.6Z"
          fill="#FFFFFF"
        />
        <path
          d="M35.5 46V18H47C51.4 18 54.3 20.6 54.3 24.8C54.3 28.2 52.3 30.5 49.1 31.3L54.9 46H48.9L43.8 32.2H40.9V46H35.5ZM40.9 27.6H46.2C48.1 27.6 49.2 26.6 49.2 24.9C49.2 23.2 48.1 22.3 46.2 22.3H40.9V27.6Z"
          fill="#60A5FA"
        />
        <rect x="13" y="50" width="38" height="3.5" rx="1.75" fill="#1D4ED8" />
      </svg>
      {showWordmark && (
        <span className="text-lg font-bold tracking-tight text-slate-900">
          RUANGRAPAT
        </span>
      )}
    </div>
  );
}
