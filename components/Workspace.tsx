'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';

export interface WorkspaceCtxValue {
  actionsEl: HTMLElement | null;
  statusEl: HTMLElement | null;
}

/**
 * Tool pages follow the reference site's full-height workspace: a tool header
 * with global actions, two resizable-by-CSS editor panels, an operations rail
 * on the right and a status strip at the bottom. Actions and status are
 * rendered through portals so each tool keeps owning its own state while the
 * chrome stays shared.
 */
export const WorkspaceContext = createContext<WorkspaceCtxValue>({ actionsEl: null, statusEl: null });

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

export function WorkspaceActions({ children }: { children: ReactNode }) {
  const { actionsEl } = useWorkspace();
  if (!actionsEl) return null;
  return createPortal(children, actionsEl);
}

export function WorkspaceStatus({ children }: { children: ReactNode }) {
  const { statusEl } = useWorkspace();
  if (!statusEl) return null;
  return createPortal(children, statusEl);
}

export function WsPanel({
  title,
  meta,
  tools,
  children,
  className = '',
  bodyClassName = '',
}: {
  title: string;
  meta?: ReactNode;
  tools?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={'ws-panel ' + className}>
      <header className="ws-panel-head">
        <h2 className="label ws-panel-title">{title}</h2>
        {meta !== undefined && <span className="ws-panel-meta">{meta}</span>}
        {tools && <div className="ws-panel-tools">{tools}</div>}
      </header>
      <div className={'ws-editor ' + bodyClassName}>{children}</div>
    </section>
  );
}

export function WsAside({ children, label = 'Operations' }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <div className="ws-sheet-bar">
        <button
          className="ws-sheet-btn"
          type="button"
          aria-expanded={open}
          aria-controls="ws-ops-sheet"
          onClick={() => setOpen(true)}
        >
          <Icon name="layers" size={16} />
          <span>{label}</span>
        </button>
      </div>
      {open && <div className="ws-sheet-scrim" onClick={() => setOpen(false)} />}
      <aside className="ws-aside" id="ws-ops-sheet" data-open={open} aria-label={label}>
        <div className="ws-sheet-head">
          <span>{label}</span>
          <button className="ws-icon-btn" type="button" aria-label="Close" onClick={() => setOpen(false)}>
            <Icon name="close" size={16} />
          </button>
        </div>
        {children}
      </aside>
    </>
  );
}

export function WsSection({ title, extra, children }: { title?: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="ws-sec">
      {(title || extra) && (
        <div className="ws-sec-head">
          {title && <h3 className="label">{title}</h3>}
          {extra && <span className="ws-sec-extra">{extra}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export function WsSwitch({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <div className="ws-switch-row">
      <button type="button" className="ws-switch-copy" disabled={disabled} onClick={() => onChange(!checked)}>
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </button>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className="ws-switch"
        data-on={checked}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

export function WsEmpty({ icon = 'layers', title, body }: { icon?: string; title: string; body?: string }) {
  return (
    <div className="ws-empty">
      <span className="ws-empty-icon"><Icon name={icon} size={22} /></span>
      <strong>{title}</strong>
      {body && <p>{body}</p>}
    </div>
  );
}
