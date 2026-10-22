import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import { categoryPath } from '../../data/navigation'

function brandSearch(name) {
  return `/search?q=${encodeURIComponent(name)}`
}

export default function AboutSection() {
  return (
    <section className="bt-about" aria-labelledby="about-brandtech">
      <div className="bt-shell">
        <details className="bt-about-panel" open>
          <summary className="bt-about-summary">
            <span className="bt-about-summary-copy">
              <span className="bt-eyebrow">About BrandTech</span>
              <span id="about-brandtech" className="bt-about-title">
                BrandTech International &ndash; Trusted Retail Computer Shop in
                Bangladesh
              </span>
            </span>
            <Icon name="chevron-down" size={20} className="bt-about-chevron" />
          </summary>

          <div className="bt-about-body">
            <p className="bt-about-lede">
              BrandTech International is a Dhaka-based computer shop serving
              gamers, students, professionals and businesses across Bangladesh.
              From laptops and desktop PCs to components, monitors, peripherals
              and networking gear, we focus on genuine products, clear pricing
              and dependable after-sales support.
            </p>

            <div className="bt-about-grid">
              <article>
                <h3>Best computer shop in Bangladesh</h3>
                <p>
                  Whether you are building your first PC, upgrading an office
                  setup or searching for the right accessory, BrandTech brings
                  the latest technology into one place. Our catalogue covers{' '}
                  <Link to={categoryPath('Laptop')}>laptops</Link>,{' '}
                  <Link to={categoryPath('Desktop PC')}>desktop PCs</Link>,{' '}
                  <Link to={categoryPath('Components')}>PC components</Link>,{' '}
                  <Link to={categoryPath('Monitor')}>monitors</Link>,{' '}
                  <Link to={categoryPath('Peripheral')}>peripherals</Link> and{' '}
                  <Link to={categoryPath('Networking')}>networking gear</Link>{' '}
                  from brands customers know and trust.
                </p>
                <p>
                  Every product is selected with real-world use in mind. Compare
                  specifications, check availability and order online with
                  delivery across Bangladesh.
                </p>
              </article>

              <article>
                <h3>Buy the best laptop in Bangladesh</h3>
                <p>
                  Find a laptop that fits the way you work, study or play. Choose
                  from dependable everyday machines and performance models from{' '}
                  <Link to={brandSearch('ASUS')}>ASUS</Link>,{' '}
                  <Link to={brandSearch('HP')}>HP</Link>,{' '}
                  <Link to={brandSearch('MSI')}>MSI</Link>,{' '}
                  <Link to={brandSearch('Samsung')}>Samsung</Link> and{' '}
                  <Link to={brandSearch('LG')}>LG</Link>. Whether you need long
                  battery life, a crisp display or dedicated graphics, our laptop
                  range is built around genuine products and official warranty.
                </p>
                <p>
                  Browse the full{' '}
                  <Link to={categoryPath('Laptop')}>laptop collection</Link> or
                  use search to compare models by brand, price and specification.
                </p>
              </article>

              <article>
                <h3>Desktop PC and custom build shop</h3>
                <p>
                  Build a desktop for gaming, creative work, office productivity
                  or everyday use. Shop processors from{' '}
                  <Link to={brandSearch('AMD')}>AMD</Link> and{' '}
                  <Link to={brandSearch('Intel')}>Intel</Link>, graphics cards
                  from <Link to={brandSearch('ASUS')}>ASUS</Link>,{' '}
                  <Link to={brandSearch('Gigabyte')}>Gigabyte</Link>,{' '}
                  <Link to={brandSearch('MSI')}>MSI</Link> and{' '}
                  <Link to={brandSearch('Sapphire')}>Sapphire</Link>, plus
                  cooling, cases and power supplies from{' '}
                  <Link to={brandSearch('Corsair')}>Corsair</Link>,{' '}
                  <Link to={brandSearch('Antec')}>Antec</Link> and{' '}
                  <Link to={brandSearch('DeepCool')}>DeepCool</Link>.
                </p>
                <p>
                  Explore <Link to={categoryPath('Desktop PC')}>desktop PCs</Link>{' '}
                  and <Link to={categoryPath('Components')}>components</Link> to
                  start your build, or talk to our team for help choosing
                  compatible parts.
                </p>
              </article>

              <article>
                <h3>Gaming, monitor and networking essentials</h3>
                <p>
                  Complete your setup with gaming monitors from{' '}
                  <Link to={brandSearch('Samsung')}>Samsung</Link> and{' '}
                  <Link to={brandSearch('LG')}>LG</Link>, mechanical keyboards,
                  mice and headsets from{' '}
                  <Link to={brandSearch('Logitech')}>Logitech</Link>,{' '}
                  <Link to={brandSearch('Razer')}>Razer</Link>,{' '}
                  <Link to={brandSearch('Redragon')}>Redragon</Link> and{' '}
                  <Link to={brandSearch('HyperX')}>HyperX</Link>, and reliable
                  networking from{' '}
                  <Link to={brandSearch('TP-Link')}>TP-Link</Link>.
                </p>
                <p>
                  Visit our{' '}
                  <Link to={categoryPath('Gaming')}>gaming collection</Link>,{' '}
                  <Link to={categoryPath('Monitor')}>monitor range</Link>,{' '}
                  <Link to={categoryPath('Peripheral')}>peripherals</Link> and{' '}
                  <Link to={categoryPath('Accessories')}>accessories</Link> for
                  everything you need in one place.
                </p>
              </article>
            </div>

            <div className="bt-about-note">
              <Icon name="shield" size={18} />
              <p>
                Genuine products, official warranty and support before and after
                your purchase. Need advice? Call us or message us on WhatsApp and
                our team will help you choose with confidence.
              </p>
            </div>
          </div>
        </details>
      </div>
    </section>
  )
}
