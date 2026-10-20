import { useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../ui/Icon'

export default function SearchBar({ className = '' }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [searchParams] = useSearchParams()
  const activeQuery = searchParams.get('q') || ''

  function handleSubmit(event) {
    event.preventDefault()
    const nextQuery = inputRef.current?.value.trim() || ''
    navigate(nextQuery ? `/search?q=${encodeURIComponent(nextQuery)}` : '/search')
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={`flex min-w-0 flex-1 items-stretch ${className}`}
    >
      <label htmlFor="storefront-search" className="sr-only">
        Search products
      </label>
      <input
        id="storefront-search"
        key={activeQuery}
        ref={inputRef}
        type="search"
        defaultValue={activeQuery}
        placeholder="Search laptops, GPUs, monitors..."
        autoComplete="off"
        className="h-[43px] min-w-0 flex-1 rounded-l-full border border-r-0 border-white/[0.16] bg-white/[0.09] px-5 text-sm text-white outline-none transition placeholder:text-[#9a9ca3] focus:border-primary/70 focus-visible:outline-none"
      />
      <button
        type="submit"
        aria-label="Search products"
        className="grid h-[43px] w-[54px] shrink-0 place-items-center rounded-r-full bg-brand-gradient text-white shadow-glow transition hover:brightness-110"
      >
        <Icon name="search" size={20} />
      </button>
    </form>
  )
}
