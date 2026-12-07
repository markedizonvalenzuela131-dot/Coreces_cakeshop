interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <img
      src="/corecescake-logo.png"
      alt=""
      aria-hidden="true"
      decoding="async"
      className={`block aspect-square rounded-full object-cover ${className}`}
    />
  );
}
