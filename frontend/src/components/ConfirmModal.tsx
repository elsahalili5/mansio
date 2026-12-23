import { Modal } from './Modal'
import { Button } from '#/components/Button'

interface ConfirmModalProps {
  message: string
  onConfirm: () => void
  onClose: () => void
  confirmLabel?: string
  isLoading?: boolean
  error?: string | null
}

export function ConfirmModal({
  message,
  onConfirm,
  onClose,
  confirmLabel = 'Confirm',
  isLoading,
  error,
}: ConfirmModalProps) {
  return (
    <Modal title="Confirm" onClose={onClose} maxWidth="max-w-sm">
      <p className="text-sm text-mansio-mocha mb-4">{message}</p>
      {error && <p className="text-xs text-red-500 mb-4">{error}</p>}
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button onClick={onConfirm} disabled={isLoading}>
          {isLoading ? 'Processing…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}