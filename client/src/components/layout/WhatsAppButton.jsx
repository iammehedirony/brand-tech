import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import Icon from '../ui/Icon'

export default function WhatsAppButton() {
  const { db } = useCatalogQuery()
  const rawNumber = db.settings?.wa || db.settings?.phone || ''
  const number = String(rawNumber).replace(/\D/g, '')

  if (!number) return null

  const message = encodeURIComponent('Hello BrandTech, I need help with an order or a product.')

  return (
    <a
      href={`https://wa.me/${number}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with BrandTech on WhatsApp"
      className="wa bt-no-print fixed bottom-[calc(150px+env(safe-area-inset-bottom,0px))] right-4 z-40 grid h-[54px] w-[54px] place-items-center rounded-full bg-brand-gradient text-white shadow-[0_10px_30px_rgba(255,106,0,0.4)] animate-pulse-ring transition hover:brightness-110 min-[761px]:bottom-[calc(76px+env(safe-area-inset-bottom,0px))]"
    >
      <Icon name="whatsapp" size={26} />
    </a>
  )
}
