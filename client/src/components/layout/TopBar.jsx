import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'

export default function TopBar() {
  const { db } = useCatalogQuery()
  const settings = db.settings || {}

  return (
    <div className="bt-no-print bg-black/40 text-xs text-[#cfcfcf]">
      <div className="bt-shell flex flex-wrap justify-between gap-3 py-1.5">
        <div>{settings.notice || 'Free delivery across Bangladesh'}</div>
        <div className="hidden sm:block">Official warranty on every product</div>
      </div>
    </div>
  )
}
