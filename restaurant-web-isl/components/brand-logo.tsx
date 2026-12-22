import Image from "next/image";

type BrandLogoProps = {
  src: string;
  alt: string;
  size?: number;
  variant?: "mark" | "horizontal";
  className?: string;
  priority?: boolean;
};

type Food4CampusLogoProps = {
  theme?: "light" | "dark";
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeMap = {
  sm: { icon: 32, text: "text-lg", gap: "gap-2.5" },
  md: { icon: 40, text: "text-xl", gap: "gap-3" },
  lg: { icon: 48, text: "text-[28px] sm:text-[32px]", gap: "gap-3.5" },
};

/**
 * Scalable vector Food4Campus emblem + wordmark matching the official brand concept
 * (chef hat + graduation cap + spoon/fork smile) for crisp rendering on light & dark surfaces.
 */
export function Food4CampusLogo({
  theme = "light",
  showWordmark = true,
  size = "md",
  className = "",
}: Food4CampusLogoProps) {
  const dims = sizeMap[size];
  const isDark = theme === "dark";

  return (
    <span className={`inline-flex items-center select-none ${dims.gap} ${className}`}>
      <svg
        width={dims.icon}
        height={dims.icon}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Chef hat */}
        <path
          d="M19 31C14.8 30.2 12 26.6 12.6 22.4C13.1 18.6 16.5 15.9 20.3 16.3C22.2 12.4 26.5 10 31.2 10.4C35.8 10.8 39.7 13.8 41.1 18.1C44.7 17.8 48 20.4 48.5 24C49 27.7 46.5 31.1 42.9 31.8"
          stroke={isDark ? "#FFFFFF" : "#E6392A"}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Accent sparkles */}
        <path
          d="M52 13L55.5 9.5M54.5 19.5L59 18.5"
          stroke="#FF8A3D"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Graduation cap */}
        <path
          d="M30.5 29L14 35.8L30.5 42.6L47 35.8L30.5 29Z"
          fill={isDark ? "#FFD2B8" : "#101B4D"}
        />
        <path
          d="M21 39.2V45.2C21 46.7 25.2 48.5 30.5 48.5C35.8 48.5 40 46.7 40 45.2V39.2"
          stroke={isDark ? "#FFD2B8" : "#101B4D"}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M44 37.2V44.2"
          stroke="#FF8A3D"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Spoon & fork smile */}
        <path
          d="M14 51.5C21.5 57.2 39.5 57.2 48 50.5"
          stroke="#FF8A3D"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <ellipse
          cx="12.5"
          cy="49.5"
          rx="3.4"
          ry="2.3"
          transform="rotate(-24 12.5 49.5)"
          fill="#FF8A3D"
        />
        <path
          d="M48 50.5L52.5 46.5M49.5 46L51.5 44M52 48.5L54 46.5"
          stroke="#FF8A3D"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <span className={`font-extrabold tracking-tight leading-none ${dims.text}`}>
          <span className={isDark ? "text-white" : "text-[#101B4D]"}>Food</span>
          <span className="text-[#FF8A3D]">4</span>
          <span className={isDark ? "text-white" : "text-[#101B4D]"}>Campus</span>
        </span>
      )}
    </span>
  );
}

export function BrandLogo({
  src,
  alt,
  size = 40,
  variant = "mark",
  className = "",
  priority = false,
}: BrandLogoProps) {
  if (variant === "horizontal") {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white px-2.5 py-1 ${className}`}
        style={{ height: size }}
      >
        <Image
          src={src}
          alt={alt}
          width={Math.round(size * 3.2)}
          height={size}
          priority={priority}
          className="h-full w-auto object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden rounded-xl bg-white ${className}`}
      style={{ width: size, height: size }}
    >
      <Image
        src={src}
        alt={alt}
        width={size}
        height={size}
        priority={priority}
        className="h-full w-full object-contain"
      />
    </span>
  );
}
