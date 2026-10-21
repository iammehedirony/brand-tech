import { useEffect, useId, useRef } from 'react'
import Icon from '../ui/Icon'

export default function DeleteConfirmModal({
  title = 'Delete item?',
  name,
  itemLabel = 'item',
  busy = false,
  onCancel,
  onConfirm,
}) {
  const titleId = useId()
  const cancelRef = useRef(null)

  useEffect(() => {
    cancelRef.current?.focus()

    function keydown(event) {
      if (event.key === 'Escape' && !busy) onCancel()
    }

    document.addEventListener('keydown', keydown)
    return () => document.removeEventListener('keydown', keydown)
  }, [busy, onCancel])

  return (
    <div
      className="bt-adm-modal-wrap"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel()
      }}
    >
      <div
        className="bt-adm-modal bt-adm-confirm"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="bt-adm-modal-head">
          <span className="bt-adm-confirm-icon">
            <Icon name="trash" size={16} />
          </span>
          <div>
            <h2 id={titleId}>{title}</h2>
            <small>This action cannot be undone.</small>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            disabled={busy}
          >
            <Icon name="x" size={15} />
          </button>
        </header>

        <div className="bt-adm-confirm-body">
          <p>
            Are you sure you want to delete <b>{name}</b>?
          </p>
          <p className="bt-adm-confirm-note">
            The {itemLabel} will be permanently removed from the store.
          </p>
        </div>

        <footer className="bt-adm-modal-foot">
          <button
            ref={cancelRef}
            className="bt-adm-btn lt"
            type="button"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            className="bt-adm-btn d"
            type="button"
            onClick={onConfirm}
            disabled={busy}
          >
            <Icon name="trash" size={13} />
            {busy ? 'Deleting...' : `Delete ${itemLabel}`}
          </button>
        </footer>
      </div>
    </div>
  )
}
