import logoLight from "@/assets/viralpeak-logo-light.png";
import logoDark from "@/assets/viralpeak-logo-dark.png";

interface LogoProps {
  className?: string;
  /** Force a single variant (e.g. dark logo on a permanently dark surface). */
  variant?: "auto" | "light" | "dark";
  alt?: string;
}

/**
 * ViralPeak brand logo. Auto-swaps between light/dark variants based on the
 * `dark` class on the <html> element. Use `variant` to force one.
 */
const Logo = ({ className = "h-8 w-auto", variant = "auto", alt = "ViralPeak" }: LogoProps) => {
  if (variant === "light") {
    return <img src={logoLight} alt={alt} className={className} draggable={false} />;
  }
  if (variant === "dark") {
    return <img src={logoDark} alt={alt} className={className} draggable={false} />;
  }
  return (
    <>
      <img src={logoLight} alt={alt} className={`${className} block dark:hidden`} draggable={false} />
      <img src={logoDark} alt={alt} className={`${className} hidden dark:block`} draggable={false} />
    </>
  );
};

export default Logo;