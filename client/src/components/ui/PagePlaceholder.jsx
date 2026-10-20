import { Link } from 'react-router-dom'
import Icon from './Icon'

export default function PagePlaceholder({
  eyebrow,
  title,
  description,
  icon = 'grid',
  children,
}) {
  return (
    <section className="bt-glass mx-auto max-w-3xl rounded-[26px] px-6 py-10 text-center md:px-10 md:py-14">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-primary">
        <Icon name={icon} size={28} />
      </span>
      {eyebrow ? (
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
        {title}
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted">{description}</p>
      {children ? <div className="mt-6">{children}</div> : null}
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
      >
        Back to store
      </Link>
    </section>
  )
}
