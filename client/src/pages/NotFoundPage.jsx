import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="bt-glass mx-auto max-w-2xl rounded-[26px] px-6 py-12 text-center md:px-10">
      <p className="bt-brand-text font-display text-7xl font-extrabold leading-none">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold">Page not found</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
        The page or product you are looking for does not exist or was removed.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:brightness-110"
      >
        Back to home
      </Link>
    </section>
  )
}
