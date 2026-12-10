import { LoaderCircle, X } from 'lucide-react';

export function Loader({ label = 'Loading' }) {
  return <div className="loader-wrap"><LoaderCircle className="spin" size={24} /><span>{label}…</span></div>;
}

export function Notice({ type = 'error', children, onClose }) {
  if (!children) return null;
  return <div className={`notice notice-${type}`} role="status"><span>{children}</span>{onClose && <button className="notice-close" onClick={onClose} aria-label="Dismiss"><X size={15} /></button>}</div>;
}

export function Modal({ open, onClose, title, eyebrow, children, wide = false }) {
  if (!open) return null;
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}><section className={`modal-card ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}><button className="modal-close icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button>{eyebrow && <span className="eyebrow">{eyebrow}</span>}{title && <h2 className="modal-title">{title}</h2>}{children}</section></div>;
}

export function StatusPill({ status }) {
  const value = String(status || 'PENDING').toLowerCase();
  return <span className={`status-pill status-${value}`}>{value.replaceAll('_', ' ')}</span>;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return <div className="empty-state">{Icon && <span className="empty-icon"><Icon size={23} /></span>}<h3>{title}</h3><p>{description}</p>{action}</div>;
}
