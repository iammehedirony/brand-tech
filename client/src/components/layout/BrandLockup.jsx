import { Link } from 'react-router-dom'
import brandSymbol from '../../assets/brand/brandtech-symbol.svg'

const VARIANTS = {
  header: {
    symbol: 'h-9 w-8 min-[641px]:h-[42px] min-[641px]:w-[37px]',
    name: 'text-[16px] tracking-[-0.35px] min-[641px]:text-[19px] min-[641px]:tracking-[-0.45px]',
    small: 'text-[6px] tracking-[1.8px] min-[641px]:text-[7px] min-[641px]:tracking-[2.3px]',
    brand: 'text-[#f3f2f2]',
    sub: 'text-[#aaa]',
  },
  footer: {
    symbol: 'h-9 w-8',
    name: 'text-[16px] tracking-[-0.3px]',
    small: 'text-[6px] tracking-[1.9px]',
    brand: 'text-[#f3f2f2]',
    sub: 'text-[#aaa]',
  },
  menu: {
    symbol: 'h-8 w-7',
    name: 'text-[13px] tracking-[-0.3px]',
    small: 'text-[5px] tracking-[1.6px]',
    brand: 'text-current',
    sub: 'text-muted',
  },
}

export default function BrandLockup({
  variant = 'header',
  className = '',
  onClick,
}) {
  const styles = VARIANTS[variant] || VARIANTS.header

  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label="BrandTech International home"
      className={`inline-flex shrink-0 items-center gap-[7px] whitespace-nowrap ${className}`}
    >
      <img
        src={brandSymbol}
        alt=""
        width="37"
        height="42"
        className={`shrink-0 object-contain ${styles.symbol}`}
        aria-hidden="true"
      />
      <span className="grid grid-cols-[auto_auto] items-baseline gap-x-[3px] leading-none">
        <span className={`font-extrabold ${styles.brand} ${styles.name}`}>BRAND</span>
        <b className={`font-extrabold text-primary ${styles.name}`}>TECH</b>
        <small
          className={`col-span-2 mt-[3px] text-center font-bold ${styles.sub} ${styles.small}`}
        >
          INTERNATIONAL
        </small>
      </span>
    </Link>
  )
}
