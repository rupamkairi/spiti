import Button from "@/components/editors/Buttons";
import Icon from "@/components/ui/Icon";
import { useDocumentTitle } from "@/lib/format";
import { api } from "@/convex/_generated/api";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/auth/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-base-200/40 px-4 py-10">
      <SignInForm />
    </div>
  );
}

type Mode = "signIn" | "signUp";

type UserError = {
  error: string;
  minimumLength?: number;
  maximumLength?: number;
};

function describeUserError(userError: UserError): string {
  switch (userError.error) {
    case "INVALID_CREDENTIALS":
      return "Incorrect email or password.";
    case "USER_NOT_FOUND":
      return "No account found for that email.";
    case "USERNAME_TAKEN":
      return "An account with that email already exists.";
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${userError.minimumLength} characters.`;
    case "PASSWORD_TOO_LONG":
      return `Password must be at most ${userError.maximumLength} characters.`;
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Password cannot start or end with a space.";
    case "PASSWORD_TOO_COMMON":
      return "That password is too common. Choose a stronger one.";
    case "USERNAME_TOO_SHORT":
      return `Email must be at least ${userError.minimumLength} characters.`;
    case "USERNAME_TOO_LONG":
      return `Email must be at most ${userError.maximumLength} characters.`;
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "Email cannot start or end with a space.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "That email contains characters that are not allowed.";
    case "RATE_LIMITED":
      return "Too many attempts. Please wait a moment and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
}

function SignInForm() {
  const navigate = useNavigate();
  const { signIn, pending: signingIn } = useSignInWithUsernamePassword(
    api.auth,
  );
  const { signUp, pending: signingUp } = useSignUpWithUsernamePassword(
    api.auth,
  );
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const pending = signingIn || signingUp;
  const isSignUp = mode === "signUp";

  useDocumentTitle(isSignUp ? "Create your account" : "Sign in");

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 flex flex-col items-center text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-content">
          <Icon name="home" size={22} strokeWidth={2} />
        </span>
        <p className="mt-3 font-display text-2xl font-bold tracking-[-0.02em]">
          Spiti
        </p>
        <p className="mt-1 max-w-xs text-sm leading-relaxed text-base-content/65">
          Your house's shared rooms, files and objects.
        </p>
      </div>

      <div className="rounded-2xl border border-base-300/70 bg-base-100 p-6 sm:p-7">
        <h1 className="font-display text-xl font-semibold tracking-[-0.02em]">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-1 text-sm text-base-content/65">
          {isSignUp
            ? "Join the house and start collecting what matters."
            : "Sign in to step back into the house."}
        </p>

        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            const credentials = { username: email, password };

            void (async () => {
              const attempt = isSignUp
                ? await signUp(credentials)
                : await signIn(credentials);
              if (attempt.status === "complete") {
                void navigate({ to: "/" });
                return;
              }

              // Owners create member accounts ahead of time. If a member uses
              // the sign-up form with those credentials, sign them in instead.
              if (
                isSignUp &&
                attempt.userError.error === "USERNAME_TAKEN"
              ) {
                const retry = await signIn(credentials);
                if (retry.status === "complete") {
                  void navigate({ to: "/" });
                  return;
                }
                setError(describeUserError(retry.userError));
                return;
              }

              setError(describeUserError(attempt.userError));
            })();
          }}
        >
          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block text-sm font-medium"
            >
              Email
            </label>
            <input
              id="auth-email"
              className="input w-full"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
              disabled={pending}
            />
          </div>
          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-sm font-medium"
            >
              Password
            </label>
            <input
              id="auth-password"
              className="input w-full"
              type="password"
              name="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              required
              disabled={pending}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-error/30 bg-error/10 px-3.5 py-2.5 text-sm text-error"
            >
              {error}
            </div>
          )}

          <Button
            className="btn btn-primary w-full"
            type="submit"
            disabled={pending}
          >
            {pending ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : isSignUp ? (
              "Create account"
            ) : (
              "Sign in"
            )}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-base-content/65">
          {isSignUp ? "Already have an account?" : "New to the house?"}{" "}
          <button
            className="font-medium text-primary hover:underline underline-offset-2"
            type="button"
            onClick={() => {
              setMode(isSignUp ? "signIn" : "signUp");
              setError(null);
            }}
          >
            {isSignUp ? "Sign in" : "Create an account"}
          </button>
        </p>
      </div>
    </div>
  );
}
