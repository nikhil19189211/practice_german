import { useEffect, useRef, useState, type FormEvent } from "react";
import { KeyRound, ShieldCheck, X } from "lucide-react";
import {
  changePasswordApi,
  forgotPasswordApi,
  loginUser,
  registerUser,
  resetPasswordApi,
} from "../utils/api.ts";
import { clearGuestSnapshot } from "../utils/guestStore.ts";
import type { ProgressRecord, UserProgressSnapshot } from "../../shared/types.ts";

export type AuthModalMode = "register" | "login" | "change";

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalMode;
  registrationEnabled?: boolean;
  guestProgress: ProgressRecord[];
  initialReason?: string | null;
  onClose: () => void;
  onAuthenticated: (
    snapshot: UserProgressSnapshot,
    meta?: { registrationEnabled?: boolean; isAdmin?: boolean }
  ) => void;
}

type InternalMode = AuthModalMode | "forgot" | "reset";

export function AuthModal({
  isOpen,
  initialMode = "register",
  registrationEnabled = true,
  guestProgress,
  initialReason,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<InternalMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) {
      setPassword("");
      setCurrentPassword("");
      setNewPassword("");
      setResetCode("");
      setError(null);
      setNotice(null);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const resolvedMode: InternalMode =
      !registrationEnabled && initialMode === "register" ? "login" : initialMode;
    setMode(resolvedMode);
    setError(null);
    setNotice(null);
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const focusFirst = () => {
      const firstInput = dialogRef.current?.querySelector<HTMLElement>(
        'input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      firstInput?.focus();
    };
    requestAnimationFrame(focusFirst);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, initialMode, registrationEnabled]);

  if (!isOpen) return null;

  const switchMode = (next: InternalMode, keepNotice = false) => {
    setMode(next);
    setError(null);
    if (!keepNotice) setNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === "register") {
        const res = await registerUser({
          email,
          password,
          displayName,
          guestProgress,
        });
        clearGuestSnapshot();
        onAuthenticated(res.snapshot, {
          registrationEnabled: res.registrationEnabled,
          isAdmin: res.isAdmin,
        });
        onClose();
      } else if (mode === "login") {
        const res = await loginUser({ email, password });
        onAuthenticated(res.snapshot, {
          registrationEnabled: res.registrationEnabled,
          isAdmin: res.isAdmin,
        });
        onClose();
      } else if (mode === "forgot") {
        const res = await forgotPasswordApi(email);
        setNotice(res.message);
        switchMode("reset", true);
      } else if (mode === "reset") {
        await resetPasswordApi({ email, code: resetCode.trim(), newPassword });
        setPassword("");
        setNewPassword("");
        setResetCode("");
        setNotice("Password reset. Sign in with your new password.");
        switchMode("login", true);
      } else if (mode === "change") {
        await changePasswordApi({ currentPassword, newPassword });
        setCurrentPassword("");
        setNewPassword("");
        setNotice("Password updated. Other sessions signed out.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const title =
    mode === "register"
      ? "Create Sprachwerk Account"
      : mode === "login"
        ? "Sign In"
        : mode === "forgot"
          ? "Reset Password"
          : mode === "reset"
            ? "Enter Reset Code"
            : "Change Password";

  const subtitle =
    mode === "change"
      ? "Update your account password"
      : mode === "forgot" || mode === "reset"
        ? "6-digit code via email (expires in 15 min)"
        : "Synced to Cloudflare D1 (A1–C2)";

  const submitLabel = submitting
    ? "Please wait..."
    : mode === "register"
      ? "Create Account & Unlock Path"
      : mode === "login"
        ? "Sign In & Restore Progress"
        : mode === "forgot"
          ? "Send Reset Code"
          : mode === "reset"
            ? "Set New Password"
            : "Update Password";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        ref={dialogRef}
        className="my-auto max-h-[88dvh] w-full max-w-[310px] overflow-y-auto rounded-lg border border-border bg-card p-3.5 shadow-sm sm:max-w-sm sm:p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-foreground">
              {mode === "change" || mode === "forgot" || mode === "reset" ? (
                <KeyRound className="h-4 w-4 text-accent-bar" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-accent-bar" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 id="auth-modal-title" className="font-heading text-sm font-semibold text-foreground">
                {title}
              </h2>
              <p className="text-[11px] text-muted-foreground">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:w-7"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {initialReason && (mode === "register" || mode === "login") && (
          <div className="mt-3 rounded-md border border-border bg-muted px-3 py-2 text-xs text-foreground">
            {initialReason}
          </div>
        )}

        {mode === "register" && guestProgress.length > 0 && (
          <div className="mt-2.5 rounded-md border border-accent/30 bg-accent-soft px-3 py-2 text-xs text-on-accent-soft">
            Guest progress ({guestProgress.length} completed entries) transfers automatically.
          </div>
        )}

        {(mode === "register" || mode === "login") && registrationEnabled && (
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-md border border-border bg-muted p-0.5 sm:mt-3 sm:gap-1">
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`h-8 rounded text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 ${
                mode === "register"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`h-8 rounded text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 ${
                mode === "login"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign In
            </button>
          </div>
        )}

        {(mode === "register" || mode === "login") && !registrationEnabled && (
          <div className="mt-2.5 rounded-md border border-amber-400/50 bg-warning-soft px-3 py-2 text-[11px] font-medium text-on-warning-soft sm:mt-3">
            New signups are currently paused by the administrator. Existing learners can still sign in.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-2.5 space-y-2 sm:mt-3 sm:space-y-2.5">
          {mode === "register" && (
            <div>
              <label htmlFor="auth-display-name" className="mb-1 block text-[11px] font-medium text-foreground">
                Learner Name
              </label>
              <input
                id="auth-display-name"
                type="text"
                required
                minLength={2}
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Nikhil"
                className="h-10 w-full rounded-md border border-border bg-card px-2.5 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:text-xs"
              />
            </div>
          )}

          {mode !== "change" && (
            <div>
              <label htmlFor="auth-email" className="mb-1 block text-[11px] font-medium text-foreground">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-md border border-border bg-card px-2.5 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:text-xs"
              />
            </div>
          )}

          {(mode === "register" || mode === "login") && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-[11px] font-medium text-foreground">
                  Password (min. 8 characters)
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="inline-flex min-h-7 items-center text-[11px] font-medium text-accent-bar hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring sm:min-h-0"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-10 w-full rounded-md border border-border bg-card px-2.5 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:text-xs"
              />
            </div>
          )}

          {mode === "reset" && (
            <>
              <div>
                <label htmlFor="auth-reset-code" className="mb-1 block text-[11px] font-medium text-foreground">
                  6-Digit Reset Code
                </label>
                <input
                  id="auth-reset-code"
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  required
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  className="h-10 w-full rounded-md border border-border bg-card px-2.5 font-mono text-base tracking-widest text-foreground placeholder:tracking-normal placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:text-xs"
                />
              </div>
              <div>
                <label htmlFor="auth-reset-new-password" className="mb-1 block text-[11px] font-medium text-foreground">
                  New Password (min. 8 characters)
                </label>
                <input
                  id="auth-reset-new-password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-md border border-border bg-card px-2.5 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:text-xs"
                />
              </div>
            </>
          )}

          {mode === "change" && (
            <>
              <div>
                <label htmlFor="auth-current-password" className="mb-1 block text-[11px] font-medium text-foreground">
                  Current Password
                </label>
                <input
                  id="auth-current-password"
                  type="password"
                  required
                  maxLength={128}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-md border border-border bg-card px-2.5 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:text-xs"
                />
              </div>
              <div>
                <label htmlFor="auth-change-new-password" className="mb-1 block text-[11px] font-medium text-foreground">
                  New Password (min. 8 characters)
                </label>
                <input
                  id="auth-change-new-password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-md border border-border bg-card px-2.5 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:text-xs"
                />
              </div>
            </>
          )}

          {notice && (
            <div
              role="status"
              className="rounded-md border border-accent/30 bg-accent-soft px-2.5 py-1.5 text-xs font-medium text-on-accent-soft"
            >
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive-soft px-2.5 py-1.5 text-xs font-medium text-on-destructive-soft"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-9 w-full rounded-md bg-primary px-3 text-xs font-medium text-on-primary transition hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
          >
            {submitLabel}
          </button>

          {(mode === "forgot" || mode === "reset") && (
            <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="inline-flex min-h-8 items-center font-medium text-muted-foreground hover:text-foreground hover:underline sm:min-h-0"
              >
                Back to Sign In
              </button>
              {mode === "forgot" ? (
                <button
                  type="button"
                  onClick={() => switchMode("reset")}
                  className="inline-flex min-h-8 items-center font-medium text-accent-bar hover:underline sm:min-h-0"
                >
                  Already have a code?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="inline-flex min-h-8 items-center font-medium text-accent-bar hover:underline sm:min-h-0"
                >
                  Resend code
                </button>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
