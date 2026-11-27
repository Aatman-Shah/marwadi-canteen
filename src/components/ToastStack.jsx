import { useNotifications } from '../context/NotificationContext.jsx'
import Icon from './Icon.jsx'

const ICONS = {
  success: 'check',
  warning: 'bell',
  order: 'cart',
  info: 'bell',
  error: 'close',
}

export default function ToastStack() {
  const { toasts, dismiss } = useNotifications()
  if (!toasts.length) return null

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className={`toast toast-${toast.tone}`} key={toast.id}>
          <div className="toast-icon"><Icon name={ICONS[toast.tone] || 'bell'} size={18} /></div>
          <div className="toast-text">
            <strong>{toast.title}</strong>
            <span>{toast.message}</span>
          </div>
          <button className="toast-close" aria-label="Dismiss notification" onClick={() => dismiss(toast.id)}>
            <Icon name="close" size={15} />
          </button>
        </div>
      ))}
    </div>
  )
}
