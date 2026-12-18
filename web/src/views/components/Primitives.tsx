import type { ButtonHTMLAttributes, ComponentPropsWithRef, ReactNode } from "react";
import type { Contact } from "../../models/chat";
import Icon from "./Icon";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand" aria-label="Jyochat">
      <span className="brand-mark"><span>J</span></span>
      {!compact && <strong>Jyochat</strong>}
    </div>
  );
}

export function Button({
  variant = "ghost",
  icon,
  children,
  className = "",
  label,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "icon";
  icon?: ReactNode;
  label?: string;
}) {
  return (
    <button className={`button button-${variant} ${className}`} aria-label={label} {...props}>
      {icon}
      {children}
    </button>
  );
}

export function Input({
  icon,
  endAdornment,
  className = "",
  ...props
}: ComponentPropsWithRef<"input"> & { icon?: ReactNode; endAdornment?: ReactNode }) {
  return (
    <label className={`input-shell ${className}`}>
      {icon}
      <input {...props} />
      {endAdornment}
    </label>
  );
}

export function Avatar({ contact, size = "md" }: { contact: Contact; size?: "sm" | "md" | "lg" | "xl" }) {
  return (
    <span className={`avatar avatar-${size} avatar-${contact.color}`} aria-label={`${contact.name}, ${contact.presence}`}>
      {contact.avatarUrl ? <img src={contact.avatarUrl} alt="" /> : contact.initials}
      {contact.presence !== "offline" && <span className={`presence presence-${contact.presence}`} />}
    </span>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button className={`toggle ${checked ? "is-on" : ""}`} role="switch" aria-checked={checked} aria-label={label} onClick={onChange}>
      <span />
    </button>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name="chat" size="lg" /></span>
      <strong>{title}</strong>
      <p>{body}</p>
    </div>
  );
}
