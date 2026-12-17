import { Brand } from "../components/Primitives";
import Icon from "../components/Icon";

// MVC View: presents controller-owned authentication synchronization progress.
export default function SyncingPage({ progress, label }: { progress: number; label: string }) {
  return (
    <main className="sync-shell" aria-live="polite" aria-busy="true">
      <div className="sync-orb sync-orb-one" />
      <div className="sync-orb sync-orb-two" />
      <header className="sync-brand"><Brand /></header>

      <section className="sync-card">
        <div className="sync-visual">
          <span className="sync-ring sync-ring-outer" />
          <span className="sync-ring sync-ring-inner" />
          <span className="sync-logo"><Icon name="chat" size="lg" /></span>
          <span className="sync-message sync-message-one"><i /><i /></span>
          <span className="sync-message sync-message-two"><i /><i /></span>
        </div>

        <small>Welcome back</small>
        <h1>Your conversations are<br />coming together.</h1>
        <p>{label}</p>

        <div className="sync-progress">
          <span><i style={{ width: `${progress}%` }} /></span>
          <small>{progress}%</small>
        </div>

        <div className="sync-statuses">
          <span className={progress >= 12 ? "is-complete" : ""}><Icon name="check" size="sm" />Secure session</span>
          <span className={progress >= 42 ? "is-complete" : ""}><Icon name="check" size="sm" />Messages</span>
          <span className={progress >= 74 ? "is-complete" : ""}><Icon name="check" size="sm" />Contacts</span>
        </div>
      </section>

      <footer className="sync-footer"><Icon name="lock" size="sm" /> End-to-end private</footer>
    </main>
  );
}
