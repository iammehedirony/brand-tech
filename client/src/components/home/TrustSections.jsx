import { useEffect, useRef } from 'react'
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'
import Icon from '../ui/Icon'
import { formatNumber } from '../../lib/format'

const WHY_ITEMS = [
  [
    'shield',
    'Genuine products',
    'Original products with the manufacturer or distributor warranty.',
  ],
  [
    'truck',
    'Delivery across Bangladesh',
    'Reliable delivery from the moment you place your order.',
  ],
  [
    'user',
    'Real support',
    'Talk to us by phone or WhatsApp before and after you buy.',
  ],
]

const STATS = [
  { value: 5000, suffix: '+', label: 'Happy customers' },
  { value: 12000, suffix: '+', label: 'Orders delivered' },
  { value: 22, suffix: '', label: 'Trusted brands' },
]

function CountUp({ value, suffix, start }) {
  const reduceMotion = useReducedMotion()
  const motionValue = useMotionValue(0)
  const spring = useSpring(motionValue, {
    stiffness: 55,
    damping: 18,
    mass: 0.9,
  })
  const text = useTransform(
    spring,
    (latest) => `${formatNumber(Math.round(latest))}${suffix}`,
  )

  useEffect(() => {
    if (!start) return
    if (reduceMotion) spring.jump(value)
    else motionValue.set(value)
  }, [motionValue, reduceMotion, spring, start, value])

  return (
    <motion.b aria-label={`${formatNumber(value)}${suffix}`}>
      {text}
    </motion.b>
  )
}

export default function TrustSections({ products = [] }) {
  const statsRef = useRef(null)
  const statsInView = useInView(statsRef, { once: true, amount: 0.35 })
  const reduceMotion = useReducedMotion()

  const stats = [
    STATS[0],
    STATS[1],
    { value: products.length, suffix: '', label: 'Products in store' },
    STATS[2],
  ]

  return (
    <>
      <section
        ref={statsRef}
        className="bt-stats"
        aria-label="Store statistics"
      >
        {stats.map((stat, index) => (
          <motion.div
            className="bt-stat"
            key={stat.label}
            initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.97 }}
            animate={
              statsInView || reduceMotion
                ? { opacity: 1, y: 0, scale: 1 }
                : undefined
            }
            transition={{
              duration: 0.55,
              delay: reduceMotion ? 0 : index * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <CountUp
              value={stat.value}
              suffix={stat.suffix}
              start={statsInView}
            />
            <span>{stat.label}</span>
          </motion.div>
        ))}
      </section>

      <section>
        <div className="bt-section-heading">
          <h2 className="bt-section-title">Why choose us</h2>
        </div>
        <div className="bt-why-grid">
          {WHY_ITEMS.map(([icon, title, description]) => (
            <div className="bt-why-card" key={title}>
              <Icon name={icon} size={24} />
              <b>{title}</b>
              <span>{description}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
