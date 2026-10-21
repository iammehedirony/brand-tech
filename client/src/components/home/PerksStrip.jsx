import Icon from '../ui/Icon'

const PERKS = [
  ['truck', 'Nationwide delivery', 'Dhaka in 24 hours'],
  ['shield', 'Official warranty', 'Genuine products only'],
  ['headphones', 'Support', '10am to 9pm, every day'],
]

export default function PerksStrip() {
  return (
    <section className="bt-perks" aria-label="Shopping benefits">
      {PERKS.map(([icon, title, description]) => (
        <div className="bt-perk" key={title}>
          <Icon name={icon} size={30} />
          <div>
            <b>{title}</b>
            <span>{description}</span>
          </div>
        </div>
      ))}
    </section>
  )
}
