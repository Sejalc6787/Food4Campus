import Image from "next/image";

type BrandLogoProps = {
  src: string;
  alt: string;
  size?: number;
  variant?: "mark" | "horizontal";
  className?: string;
  priority?: boolean;
};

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
