import { Link } from 'react-router-dom';
import brandLogo from '@/assets/swiggy2gatherlogo.png';

interface BrandLogoProps {
  subtitle?: string;
  to?: string;
  width?: number;
  height?: number;
  className?: string;
}

export function BrandLogo({
  subtitle,
  to = '/',
  width,
  height,
  className,
}: BrandLogoProps) {
  return (
    <Link to={to} className={`brand-mark${className ? ` ${className}` : ''}`}>
      <img
        className="brand-mark__image"
        src={brandLogo}
        alt="Swiggy 2gather"
        style={{ width, height }}
      />
      {subtitle && <span className="brand-mark__sub">{subtitle}</span>}
    </Link>
  );
}
