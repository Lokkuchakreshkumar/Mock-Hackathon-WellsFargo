"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Login() {
  const router = useRouter();
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleLogin(e) {
    e.preventDefault();
    setError("");

    if (!studentId.trim() || !password.trim()) {
      setError("Please enter your Student ID and password.");
      return;
    }

    const students = JSON.parse(
      localStorage.getItem("students") || "{}"
    );

    const student = students[studentId.trim()];

    if (!student) {
      setError("Account not found. Please register first.");
      return;
    }

    if (student.password !== password) {
      setError("Incorrect password. Please try again.");
      return;
    }

    const session = {
      id: student.id,
      name: student.name,
      role: "student",
    };

    sessionStorage.setItem(
      "studentSession",
      JSON.stringify(session)
    );

    router.push("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-linen px-5 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-line bg-white shadow-panel md:grid-cols-2">

        <section className="flex flex-col justify-center bg-brand-red p-8 text-white sm:p-12">
          <p className="text-sm font-semibold tracking-widest text-white/80">
            BARABARI COLLECTIVE
          </p>

          <h1 className="mt-8 text-3xl font-bold leading-tight sm:text-4xl">
            Your learning journey starts here.
          </h1>

          <p className="mt-5 text-sm leading-7 text-white/85">
            Access your assignments, submit your designs and keep track of your progress through the fellowship.
          </p>

          <div className="mt-10 border-t border-white/25 pt-5 text-sm text-white/80">
            UX Assignment Evaluation Portal
          </div>
        </section>

        <section className="p-8 sm:p-12">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-ink">
              Student Login
            </h2>

            <p className="mt-2 text-sm text-muted">
              Enter your registered student credentials to continue.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Student ID
              </label>

              <input
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="Enter your Student ID"
                className="w-full rounded-lg border border-line px-4 py-3 text-sm outline-none focus:border-focus"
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
                placeholder="Enter your password"
                className="w-full rounded-lg border border-line px-4 py-3 text-sm outline-none focus:border-focus"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-brand-red px-5 py-3 font-semibold text-white transition hover:bg-brand-red-dark"
            >
              Login
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Don't have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-brand-red hover:underline"
            >
              Register here
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}