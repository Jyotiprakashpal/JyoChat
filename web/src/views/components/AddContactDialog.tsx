import { useEffect, useId, useRef, useState } from "react";
import type { ChatController } from "../../controllers/useChatController";
import Icon from "./Icon";
import { Button, Input } from "./Primitives";
import type { Contact } from "../../models/chat";

export default function AddContactDialog({ onClose, onSave, initialContact, onUpdate }: {
  onClose: () => void;
  onSave: ChatController["saveContact"];
  initialContact?: Contact;
  onUpdate?: ChatController["updateContact"];
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [name, setName] = useState(initialContact?.name || "");
  const [email, setEmail] = useState(initialContact?.email || "");
  const [error, setError] = useState<ReturnType<ChatController["saveContact"]> | ReturnType<NonNullable<ChatController["updateContact"]>>>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog?.showModal();
    nameRef.current?.focus();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  const inputClass = "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-500";
  return (
    <dialog ref={dialogRef} aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[min(440px,calc(100vw_-_2rem))] overflow-y-auto rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 text-[var(--ink)] shadow-[var(--shadow)] backdrop:bg-slate-950/50 sm:p-6">
      <header className="flex items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-xl font-semibold">{initialContact ? "Edit contact" : "Add contact"}</h2>
        <Button type="button" className="size-11 shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500" icon={<Icon name="close" />} label="Close add contact" onClick={onClose} />
      </header>
      <p id={`${id}-help`} className="mt-1 text-sm text-[var(--ink-soft)]">Save a Gmail address and we’ll check whether they use JyoChat.</p>
      <form className="mt-5 grid gap-4" noValidate onSubmit={(event) => {
        event.preventDefault();
        const issue = initialContact && onUpdate ? onUpdate(initialContact.id, name, email) : onSave(name, email);
        setError(issue);
        if (!issue) onClose();
        else (issue.field === "name" ? nameRef : emailRef).current?.focus();
      }}>
        <div className="grid gap-1.5 text-sm">
          <label htmlFor={`${id}-name`} className="font-semibold">Full name</label>
          <Input id={`${id}-name`} className={inputClass} ref={nameRef} placeholder="e.g. Alex Morgan" value={name} maxLength={60} required
            aria-invalid={error?.field === "name"} aria-describedby={error?.field === "name" ? `${id}-error` : undefined}
            onChange={(event) => { setName(event.target.value); if (error?.field === "name") setError(null); }} />
        </div>
        <div className="grid gap-1.5 text-sm">
          <label htmlFor={`${id}-email`} className="font-semibold">Email address</label>
          <Input id={`${id}-email`} className={inputClass} ref={emailRef} type="email" autoCapitalize="none" spellCheck={false} placeholder="e.g. alex@example.com" value={email} maxLength={254} required
            aria-invalid={error?.field === "email"} aria-describedby={error?.field === "email" ? `${id}-error` : undefined}
            onChange={(event) => { setEmail(event.target.value); if (error?.field === "email") setError(null); }} />
        </div>
        {error && <p id={`${id}-error`} role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{error.message}</p>}
        <footer className="flex flex-wrap justify-end gap-2 border-t border-[var(--line)] pt-4">
          <Button type="button" className="px-3 text-sm focus-visible:outline-2 focus-visible:outline-indigo-500" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" className="text-sm focus-visible:outline-2 focus-visible:outline-indigo-500" icon={<Icon name="check" size="sm" />}>{initialContact ? "Save changes" : "Save contact"}</Button>
        </footer>
      </form>
    </dialog>
  );
}
