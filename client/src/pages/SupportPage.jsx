import { useParams } from 'react-router-dom'
import PagePlaceholder from '../components/ui/PagePlaceholder'

const PAGES = {
  'return-policy': {
    title: 'Return policy',
    description:
      'The return policy content will be loaded from the CMS pages collection in a later phase.',
    icon: 'shield',
  },
  'warranty-policy': {
    title: 'Warranty policy',
    description:
      'Warranty terms and claim instructions will be loaded from the managed content pages.',
    icon: 'shield',
  },
  faq: {
    title: 'Frequently asked questions',
    description:
      'Managed FAQ entries will be rendered here with accessible accordion controls.',
    icon: 'mail',
  },
  showrooms: {
    title: 'Showrooms',
    description:
      'Showroom locations, opening hours and contact details will be loaded from the CMS showroom collection.',
    icon: 'map-pin',
  },
}

export default function SupportPage() {
  const params = useParams()
  const key = (params['*'] || '').replace(/^\/+|\/+$/g, '')
  const page = PAGES[key]

  return (
    <PagePlaceholder
      eyebrow="Customer support"
      title={page?.title || 'Support'}
      description={
        page?.description ||
        'Support content will be connected to the CMS pages and help tools in a later phase.'
      }
      icon={page?.icon || 'headphones'}
    />
  )
}
