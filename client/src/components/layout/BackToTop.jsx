import { useEffect, useState } from 'react'
import Icon from '../ui/Icon'

export default function BackToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    function handleScroll() {
      setVisible(window.scrollY > 600)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  function scrollToTop() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      tabIndex={visible ? 0 : -1}
      className={`btt bt-no-print fixed bottom-[calc(84px+env(safe-area-inset-bottom,0px))] left-4 z-40 grid h-[46px] w-[46px] place-items-center rounded-full border border-white/15 bg-[rgba(22,22,26,0.85)] text-white shadow-lg backdrop-blur-[10px] transition-all duration-200 hover:border-primary hover:text-primary min-[761px]:bottom-[calc(20px+env(safe-area-inset-bottom,0px))] ${
        visible
          ? 'visible translate-y-0 opacity-100'
          : 'invisible pointer-events-none translate-y-2.5 opacity-0'
      }`}
    >
      <Icon name="arrow-up" size={20} />
    </button>
  )
}
