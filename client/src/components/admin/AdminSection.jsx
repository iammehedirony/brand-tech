import { Link, useParams } from 'react-router-dom'
import { ADMIN_NAV, moduleLabel } from '../../lib/admin'
import Icon from '../ui/Icon'
import AdminCollection from './AdminCollection'
import AdminDashboard from './AdminDashboard'
import { AdminInventory, AdminPayments } from './AdminPages'

const SPECIAL = {
  dashboard: AdminDashboard,
  inventory: AdminInventory,
  payments: AdminPayments,
}

const KNOWN = new Set(ADMIN_NAV.flatMap((group) => group.items.map(([key]) => key)))

export default function AdminSection() {
  const { section = 'dashboard' } = useParams()

  if (!KNOWN.has(section)) {
    return (
      <div className="bt-adm-denied">
        <Icon name="alert" size={36} />
        <h2>Module not found</h2>
        <p>{moduleLabel(section)} is not an admin module. Open the dashboard or choose a module from the sidebar.</p>
        <Link className="bt-adm-btn" to="/admin">Open dashboard</Link>
      </div>
    )
  }

  const Special = SPECIAL[section]
  if (Special) return <Special />
  return <AdminCollection section={section} />
}
