import { brandConfig } from "@/lib/config/brand";
import { cn } from "@/lib/utils/cn";

interface VestrioLogoProps {
  className?: string;
  showText?: boolean;
  size?: "sm" | "md" | "lg";
}

export function VestrioLogo({ className, showText = true, size = "md" }: VestrioLogoProps) {
  const iconSize = size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={cn(iconSize, "shrink-0")}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vestrioMarkGrad" x1="16" y1="18" x2="48" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="100%" stopColor="#2DD4BF" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#071112" />
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="14.5"
          stroke="#2DD4BF"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <path d="M16 18L29.2 46H34.8L48 18H40.6L32 37.2L23.4 18H16Z" fill="url(#vestrioMarkGrad)" />
        <circle cx="32" cy="18" r="3.5" fill="#F2F7F7" />
      </svg>
      {showText ? (
        <span className={cn("font-display font-bold tracking-tight text-[var(--fg)]", textSize)}>
          {brandConfig.name}
        </span>
      ) : null}
    </span>
  );
}
