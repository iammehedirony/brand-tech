import { Outlet } from 'react-router-dom'
import AboutSection from './AboutSection'
import BackToTop from './BackToTop'
import Footer from './Footer'
import Header from './Header'
import MobileNav from './MobileNav'
import PrimaryNav from './PrimaryNav'
import ScrollToTop from './ScrollToTop'
import TopBar from './TopBar'
import WhatsAppButton from './WhatsAppButton'

export default function StorefrontLayout() {
  return (
    <div className="flex min-h-screen flex-col pb-[72px] min-[761px]:pb-0">
      <a
        href="#main-content"
        className="sr-only z-[100] rounded-full bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <ScrollToTop />
      <TopBar />

      <div className="sticky top-0 z-50">
        <Header />
        <PrimaryNav />
      </div>

      <main id="main-content" className="bt-shell w-full flex-1 pb-8 pt-4 md:pt-5">
        <Outlet />
      </main>

      <AboutSection />
      <Footer />
      <MobileNav />
      <WhatsAppButton />
      <BackToTop />
    </div>
  )
}
