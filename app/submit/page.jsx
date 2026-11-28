"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SubmissionPanel } from "../../components/SubmissionPanel";

export default function SubmitPage() {
  const router = useRouter();
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = sessionStorage.getItem("studentSession");

    if (!session) {
      router.replace("/login");
      return;
    }

    const params = new URLSearchParams(window.location.search);

    setAssignment({
      id: params.get("assignmentId") || "general",
      title: params.get("assignmentTitle") || "General design submission",
    });

    setLoading(false);
  }, [router]);

  if (loading || !assignment) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-linen">
        Loading...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-linen px-5 py-10">
      <div className="mx-auto max-w-3xl">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 text-sm font-semibold text-brand-red"
        >
          ← Back to Dashboard
        </button>

        <h1 className="mb-2 text-2xl font-bold text-ink">
          {assignment.title}
        </h1>

        <p className="mb-6 text-sm text-muted">
          Upload your design or provide your Figma link.
        </p>

        <SubmissionPanel
          assignmentId={assignment.id}
          assignmentTitle={assignment.title}
        />
      </div>
    </main>
  );
}