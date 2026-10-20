export default function SectionHeading({
  title,
  eyebrow = '',
  action = null,
  className = '',
}) {
  return (
    <div className={`bt-section-heading ${className}`}>
      <div>
        {eyebrow ? <p className="bt-eyebrow">{eyebrow}</p> : null}
        <h2 className="bt-section-title">{title}</h2>
      </div>
      {action}
    </div>
  )
}
