
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function FacilitatorLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleLogin(e) {
    e.preventDefault();

    if (
      email.trim().toLowerCase() === "facilitator@demo.com" &&
      password === "evaluator123"
    ) {
      sessionStorage.setItem(
        "facilitatorSession",
        JSON.stringify({
          email: "facilitator@demo.com",
          role: "facilitator",
        })
      );

      router.push("/facilitator");
    } else {
      setError("Invalid facilitator credentials.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-linen px-5">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 shadow-sm">
        <h1 className="mb-2 text-2xl font-bold text-ink">
          Facilitator Login
        </h1>

        <p className="mb-7 text-sm text-muted">
          Sign in to review and evaluate student submissions.
        </p>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-line p-3 outline-none focus:border-brand-red"
              placeholder="Enter facilitator email"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-lg border border-line p-3 outline-none focus:border-brand-red"
              placeholder="Enter password"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-brand-red py-3 font-semibold text-white hover:bg-red-700"
          >
            Login
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          <Link href="/login" className="font-semibold text-brand-red">
            Student Login
          </Link>
        </p>

        <p className="mt-5 rounded-lg bg-linen p-3 text-xs text-muted">
          Demo credentials: facilitator@demo.com / evaluator123
        </p>
      </div>
    </main>
  );
}
