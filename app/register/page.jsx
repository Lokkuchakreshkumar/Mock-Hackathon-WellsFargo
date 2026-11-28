"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Register() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    studentId: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  function handleRegister(e) {
    e.preventDefault();
    setError("");

    const { name, studentId, email, password, confirmPassword } = form;

    if (!name.trim() || !studentId.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const students = JSON.parse(
      localStorage.getItem("students") || "{}"
    );

    const id = studentId.trim();

    if (students[id]) {
      setError("This Student ID is already registered.");
      return;
    }

    const emailExists = Object.values(students).some(
  (student) =>
    (student.email || "").toLowerCase() === email.trim().toLowerCase()
);

    if (emailExists) {
      setError("This email address is already registered.");
      return;
    }

    students[id] = {
      id,
      name: name.trim(),
      email: email.trim(),
      password,
      role: "student",
    };

    localStorage.setItem("students", JSON.stringify(students));

    router.push("/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-linen px-5 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-line bg-white shadow-panel md:grid-cols-2">

        <section className="flex flex-col justify-center bg-brand-red p-8 text-white sm:p-12">
          <p className="text-sm font-semibold tracking-widest text-white/80">
            BARABARI COLLECTIVE
          </p>

          <h1 className="mt-8 text-3xl font-bold leading-tight sm:text-4xl">
            Begin your learning journey.
          </h1>

          <p className="mt-5 text-sm leading-7 text-white/85">
            Create your student account to access assignments, submit your designs and track your evaluation progress.
          </p>

          <div className="mt-10 border-t border-white/25 pt-5 text-sm text-white/80">
            UX Assignment Evaluation Portal
          </div>
        </section>

        <section className="p-8 sm:p-12">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-ink">
              Student Registration
            </h2>

            <p className="mt-2 text-sm text-muted">
              Create your account to get started.
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Full Name
              </label>

              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-line px-4 py-3 text-sm outline-none focus:border-focus"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Student ID
              </label>

              <input
                name="studentId"
                value={form.studentId}
                onChange={handleChange}
                placeholder="Enter your Student ID"
                className="w-full rounded-lg border border-line px-4 py-3 text-sm outline-none focus:border-focus"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Email Address
              </label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email"
                className="w-full rounded-lg border border-line px-4 py-3 text-sm outline-none focus:border-focus"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Password
              </label>

              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Create a password"
                className="w-full rounded-lg border border-line px-4 py-3 text-sm outline-none focus:border-focus"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Confirm Password
              </label>

              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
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
              Create Account
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-semibold text-brand-red hover:underline"
            >
              Login here
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}