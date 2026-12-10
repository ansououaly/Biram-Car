import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

const LOGO = {
  src: "/logo-biram-car.jpg",
  width: 1024,
  height: 682,
  alt: "Biram Car, location et vente de voiture",
} as const;

const SIZES = {
  header: {
    frame: "rounded-[1.6rem] p-1",
    image: "h-14 w-auto rounded-[1.15rem]",
  },
  panel: {
    frame: "rounded-[2rem] p-1.5",
    image: "h-auto w-52 rounded-[1.5rem]",
  },
  hero: {
    frame: "rounded-[2.25rem] p-2",
    image: "h-auto w-64 rounded-[1.7rem] sm:w-80",
  },
  sidebar: {
    frame: "w-full max-w-52 rounded-[1.8rem] p-1.5",
    image: "h-auto w-full rounded-[1.35rem]",
  },
} as const;

export type BrandLogoSize = keyof typeof SIZES;

export function BrandLogo({
  href,
  size = "panel",
  className,
  onClick,
  priority = false,
}: {
  href?: string;
  size?: BrandLogoSize;
  className?: string;
  onClick?: () => void;
  priority?: boolean;
}) {
  const frame = (
    <span
      className={cn(
        "inline-flex max-w-full overflow-hidden bg-white shadow-[0_16px_30px_-12px_rgba(1,57,178,0.62),0_8px_16px_-10px_rgba(1,114,252,0.5)] ring-1 ring-[#0139B2]/12",
        SIZES[size].frame,
      )}
    >
      <Image
        src={LOGO.src}
        alt={LOGO.alt}
        width={LOGO.width}
        height={LOGO.height}
        priority={priority}
        className={cn("block max-w-full object-contain", SIZES[size].image)}
      />
    </span>
  );

  if (!href) {
    return <span className={cn("inline-flex max-w-full", className)}>{frame}</span>;
  }

  return (
    <Link href={href} onClick={onClick} className={cn("inline-flex max-w-full shrink-0", className)}>
      {frame}
    </Link>
  );
}
