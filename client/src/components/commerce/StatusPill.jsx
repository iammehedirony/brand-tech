import { statusTone } from '../../lib/commerce'

export default function StatusPill({ status }) {
  return (
    <span className={`bt-status-pill ${statusTone(status)}`}>
      {status || 'Unknown'}
    </span>
  )
}
