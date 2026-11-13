import { Button } from '../Button/Button'
import { Modal } from '../Modal/Modal'
import { answerConfirm, useConfirmStore } from './confirm'

/** Renders the dialog for `confirm()`. Mounted once by the app shell. */
export function ConfirmHost() {
  const request = useConfirmStore((s) => s.queue[0])
  if (!request) return null
  const danger = request.tone === 'danger'
  const answer = (ok: boolean) => answerConfirm(request.id, ok)
  return (
    <Modal
      // A new key per request so focus handling restarts for queued questions.
      key={request.id}
      open
      size="sm"
      onClose={() => answer(false)}
      title={request.title}
      hideClose
      footer={
        <>
          <Button onClick={() => answer(false)} data-autofocus={danger ? '' : undefined}>
            {request.cancelLabel ?? 'Cancel'}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={() => answer(true)}
            data-autofocus={danger ? undefined : ''}
          >
            {request.confirmLabel ?? 'OK'}
          </Button>
        </>
      }
    >
      {request.message}
    </Modal>
  )
}
