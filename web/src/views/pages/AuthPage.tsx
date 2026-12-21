import { useEffect, useRef, useState } from "react";
import type { AuthController } from "../../controllers/useAuthController";
import { Brand, Button, Input } from "../components/Primitives";
import Icon from "../components/Icon";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
          renderButton: (element: HTMLElement, options: { theme: string; size: string; width: number; text: string }) => void;
        };
      };
    };
  }
}

// MVC View: renders authentication state and delegates all behavior to its controller.
export default function AuthPage({ controller }: { controller: AuthController }) {
  const { error, fields, isSubmitting, mode, notice, changeMode, googleSignIn, submit, updateField } = controller;
  const [showPassword, setShowPassword] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const isRegister = mode === "register";
  const isForgot = mode === "forgot";
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

  useEffect(() => {
    if (isForgot || !googleClientId || !googleButtonRef.current) return;
    const host = googleButtonRef.current;
    let resizeObserver: ResizeObserver | undefined;
    let resizeHandler: (() => void) | undefined;

    const render = () => {
      if (!window.google) return;
      const width = Math.max(1, Math.min(360, Math.floor(host.getBoundingClientRect().width)));
      host.replaceChildren();
      window.google.accounts.id.initialize({ client_id: googleClientId, callback: (response) => { void googleSignIn(response.credential); } });
      window.google.accounts.id.renderButton(host, { theme: "outline", size: "large", width, text: "continue_with" });
    };

    const observeSize = () => {
      render();
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(render);
        resizeObserver.observe(host);
      } else {
        resizeHandler = render;
        window.addEventListener("resize", resizeHandler);
      }
    };

    if (window.google) observeSize();
    else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = observeSize;
      document.head.appendChild(script);
    }

    return () => {
      resizeObserver?.disconnect();
      if (resizeHandler) window.removeEventListener("resize", resizeHandler);
    };
  }, [googleClientId, googleSignIn, isForgot]);

  return (
    <main className="auth-shell">
      <section className="auth-story">
        <div className="auth-aurora auth-aurora-one" />
        <div className="auth-aurora auth-aurora-two" />
        <div className="auth-orbit auth-orbit-one" />
        <div className="auth-orbit auth-orbit-two" />
        <header className="auth-brand">
          <Brand />
          <span className="secure-pill"><span className="secure-dot" /><Icon name="lock" size="sm" /> Private by design</span>
        </header>

        <div className="auth-story-content">
          <span className="story-kicker"><span /> A more thoughtful messenger</span>
          <h1>Closer conversations,<br /><em>beautifully simple.</em></h1>
          <p>Share moments, make plans, and stay close to the people who matter—without the noise.</p>

          <div className="floating-chat floating-chat-one">
            <span className="mini-avatar mini-avatar-violet">MT</span>
            <span><strong>Maya</strong><small>Are we still on for coffee?</small></span>
            <time>Now</time>
          </div>
          <div className="floating-chat floating-chat-two">
            <span className="mini-avatar mini-avatar-green">PD</span>
            <span><strong>Product Design</strong><small>3 people are typing…</small></span>
            <span className="floating-badge">4</span>
          </div>

          <div className="auth-proof">
            <div className="proof-avatars"><span>SR</span><span>LC</span><span>NW</span><span>+</span></div>
            <span><strong>Loved by close-knit teams</strong><small>Fast, focused, and always in sync.</small></span>
          </div>
        </div>
        <footer className="auth-story-footer"><span>© 2025 Jyochat</span><span><b>256-bit encrypted</b> · Privacy · Terms</span></footer>
      </section>

      <section className="auth-form-panel">
        <div className="form-panel-glow" />
        <div className="auth-mobile-brand">
          <Brand />
          <span>Private conversations.<br />Beautifully simple.</span>
        </div>
        {!isForgot && (
          <div className="auth-mobile-nav" aria-label="Authentication options">
            <Button className={mode === "login" ? "is-active" : ""} onClick={() => changeMode("login")}>Sign in</Button>
            <Button className={mode === "register" ? "is-active" : ""} onClick={() => changeMode("register")}>Create account</Button>
          </div>
        )}
        <div className="auth-card">
          <div className="auth-card-topline"><span /><small>Secure access</small><span /></div>
          <div className="auth-heading">
            <span className="auth-icon"><Icon name={isForgot ? "lock" : isRegister ? "user" : "chat"} size="lg" /></span>
            <small>{isForgot ? "Account recovery" : isRegister ? "Join Jyochat" : "Welcome back"}</small>
            <h2>{isForgot ? "Reset your password" : isRegister ? "Create your account" : "Sign in to Jyochat"}</h2>
            <p>
              {isForgot
                ? "Enter your email and we’ll send you a secure reset link."
                : isRegister
                  ? "A calmer, more personal way to stay connected."
                  : "Pick up right where your conversations left off."}
            </p>
          </div>

          {!isForgot && (googleClientId ? <div ref={googleButtonRef} className="google-button google-button-host" aria-label="Continue with Google" /> : <Button variant="secondary" className="google-button" disabled title="Google sign-in is not configured"><span className="google-mark">G</span>Continue with Google</Button>)}

          {!isForgot && <div className="auth-divider"><span>or continue with email</span></div>}

          <form className="auth-form" onSubmit={submit} noValidate>
            {isRegister && (
              <label className="field-group">
                <span>Full name</span>
                <Input
                  icon={<Icon name="user" />}
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  value={fields.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  aria-label="Full name"
                />
              </label>
            )}

            <label className="field-group">
              <span>Email address</span>
              <Input
                icon={<span className="at-icon">@</span>}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={fields.email}
                onChange={(event) => updateField("email", event.target.value)}
                aria-label="Email address"
              />
            </label>

            {!isForgot && (
              <label className="field-group">
                <span className="field-label-row">
                  <span>Password</span>
                  {!isRegister && <Button type="button" className="text-button" onClick={() => changeMode("forgot")}>Forgot password?</Button>}
                </span>
                <Input
                  icon={<Icon name="lock" />}
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  placeholder={isRegister ? "At least 6 characters" : "Enter your password"}
                  value={fields.password}
                  onChange={(event) => updateField("password", event.target.value)}
                  aria-label="Password"
                  endAdornment={<button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}><Icon name={showPassword ? "eyeOff" : "eye"} size="sm" /></button>}
                />
              </label>
            )}

            {mode === "login" && (
              <label className="remember-row">
                <input type="checkbox" defaultChecked />
                <span className="custom-check"><Icon name="check" size="sm" /></span>
                <span>Keep me signed in on this device</span>
              </label>
            )}

            {error && <div className="auth-message auth-error" role="alert">{error}</div>}
            {notice && <div className="auth-message auth-success"><Icon name="check" />{notice}</div>}

            <Button variant="primary" type="submit" className="auth-submit" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isSubmitting ? <><span className="button-spinner" aria-hidden="true" /> {isForgot ? "Sending..." : isRegister ? "Creating..." : "Signing in..."}</> : <>{isForgot ? "Send reset link" : isRegister ? "Create account" : "Sign in"}<span className="submit-arrow">→</span></>}
            </Button>
          </form>

          <div className="auth-switch">
            {isForgot ? (
              <Button onClick={() => changeMode("login")}><Icon name="arrow" /> Back to sign in</Button>
            ) : (
              <p>
                {isRegister ? "Already have an account?" : "New to Jyochat?"}
                <Button onClick={() => changeMode(isRegister ? "login" : "register")}>
                  {isRegister ? "Sign in" : "Create an account"}
                </Button>
              </p>
            )}
          </div>

          {isRegister && <small className="legal-copy">By creating an account, you agree to our Terms and Privacy Policy.</small>}
        </div>
        <div className="auth-trust-row">
          <span><Icon name="lock" size="sm" /> End-to-end private</span>
          <i />
          <span><Icon name="check" size="sm" /> No spam, ever</span>
        </div>
      </section>
    </main>
  );
}
