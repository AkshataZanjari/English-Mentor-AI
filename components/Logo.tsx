import { APP_NAME } from "@/lib/brand";

interface LogoProps {
  size?: number;
  showText?: boolean;
  className?: string;
}

export function Logo({ size = 32, showText = true, className = "" }: LogoProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#6C63C7" />
        <path
          d="M10 10H22C23.1046 10 24 10.8954 24 12V20C24 21.1046 23.1046 22 22 22H16L12 25V22H10C8.89543 22 8 21.1046 8 20V12C8 10.8954 8.89543 10 10 10Z"
          fill="white"
        />
        <path
          d="M13 16L15.5 18.5L19 13.5"
          stroke="#6C63C7"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <span className="font-semibold text-foreground" style={{ fontSize: `${size * 0.6}px` }}>
          {APP_NAME}
        </span>
      )}
    </div>
  );
}
