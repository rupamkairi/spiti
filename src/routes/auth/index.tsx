import Button from "@/components/editors/Buttons";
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
    <div className="flex items-center justify-center min-h-[80vh]">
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
  const { signIn, pending: signingIn } = useSignInWithUsernamePassword(api.auth);
  const { signUp, pending: signingUp } = useSignUpWithUsernamePassword(
    api.auth,
  );
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const pending = signingIn || signingUp;
  const isSignUp = mode === "signUp";

  return (
    <div className="w-full max-w-sm">
      <div className="card bg-base-100 shadow-xl border border-base-200">
        <div className="card-body">
          <h2 className="card-title justify-center text-2xl font-bold mb-6">
            {isSignUp ? "Create Account" : "Welcome Back"}
          </h2>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              const credentials = { username: email, password };
              const attempt = isSignUp
                ? signUp(credentials)
                : signIn(credentials);

              void attempt.then((result) => {
                if (result.status === "complete") {
                  void navigate({ to: "/" });
                  return;
                }
                setError(describeUserError(result.userError));
              });
            }}
          >
            <div className="form-control">
              <label className="label">
                <span className="label-text">Email</span>
              </label>
              <input
                className="input input-bordered w-full"
                type="email"
                name="email"
                placeholder="email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
                disabled={pending}
              />
            </div>
            <div className="form-control">
              <label className="label">
                <span className="label-text">Password</span>
              </label>
              <input
                className="input input-bordered w-full"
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
            <Button
              className="btn btn-primary w-full mt-4"
              type="submit"
              disabled={pending}
            >
              {pending ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : isSignUp ? (
                "Sign up"
              ) : (
                "Sign in"
              )}
            </Button>

            {error && (
              <div className="alert alert-error text-sm mt-4">
                <span>{error}</span>
              </div>
            )}

            <div className="text-center text-sm mt-2">
              <button
                className="link"
                type="button"
                onClick={() => {
                  setMode(isSignUp ? "signIn" : "signUp");
                  setError(null);
                }}
              >
                {isSignUp
                  ? "Already have an account? Sign in"
                  : "Need an account? Sign up"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
