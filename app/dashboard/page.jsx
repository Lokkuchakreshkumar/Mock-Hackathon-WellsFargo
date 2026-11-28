"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getFile } from "../../lib/storage";
import Link from "next/link";

export default function Dashboard() {
  const router = useRouter();
  const [student, setStudent] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [active, setActive] = useState("Overview");
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    const session = sessionStorage.getItem("studentSession");

    if (!session) {
      router.replace("/login");
      return;
    }

    const currentStudent = JSON.parse(session);
    setStudent(currentStudent);

    const savedAssignments = JSON.parse(
      localStorage.getItem("assignments") || "[]"
    );

    const savedSubmissions = JSON.parse(
      localStorage.getItem("submissions") || "[]"
    );

    setAssignments(savedAssignments);

    setSubmissions(
      savedSubmissions.filter(
        (item) => item.studentId === currentStudent.id
      )
    );

    setLoading(false);
  }, [router]);

  function logout() {
    sessionStorage.removeItem("studentSession");
    router.replace("/login");
  }

  async function downloadFile(item) {
    try {
      setDownloading(item.id);
      setDownloadError("");

      if (!item.fileId) {
        throw new Error("No uploaded file is associated with this submission.");
      }

      const savedFile = await getFile(item.fileId);

      if (!savedFile || !savedFile.file) {
        throw new Error("The uploaded file could not be found.");
      }

      const url = URL.createObjectURL(savedFile.file);
      const link = document.createElement("a");

      link.href = url;
      link.download = savedFile.name || item.fileName || "submission";
      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setDownloadError(error.message || "Unable to download the file.");
    } finally {
      setDownloading(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-linen">
        Loading dashboard...
      </div>
    );
  }

  const pending = assignments.filter(
    (a) => !submissions.some((s) => s.assignmentId === a.id)
  ).length;

  const submitted = submissions.length;

  const evaluated = submissions.filter(
    (s) => s.status === "Evaluated" && s.approved === true
  ).length;

  const menu = ["Overview", "Assignments", "My Submissions", "Results"];

  return (
    <div className="min-h-screen bg-linen md:flex">
      <aside className="border-r border-line bg-white md:fixed md:h-screen md:w-64">
        <div className="border-b border-line p-6">
          <h2 className="text-lg font-bold text-ink">
            UX Assignment
            <span className="block text-brand-red">Evaluation</span>
          </h2>
          <p className="mt-2 text-xs text-muted">Student Portal</p>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-4 md:block md:space-y-2">
          {menu.map((item) => (
            <button
              key={item}
              onClick={() => setActive(item)}
              className={`w-full whitespace-nowrap rounded-lg px-4 py-3 text-left text-sm font-medium ${
                active === item
                  ? "bg-[#FDF2F2] text-brand-red"
                  : "text-body hover:bg-linen"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="border-t border-line p-5 md:absolute md:bottom-0 md:w-full">
          <p className="text-sm font-semibold text-ink">
            {student?.name || "Student"}
          </p>
          <p className="mt-1 text-xs text-muted">
            Student ID: {student?.id}
          </p>
          <button
            onClick={logout}
            className="mt-4 text-sm font-semibold text-brand-red"
          >
            Log out →
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:ml-64 md:p-8 lg:p-10">
        <header className="mb-8">
          <p className="text-sm text-muted">
            Student Portal / {active}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-ink">
            {active === "Overview"
              ? `Welcome, ${student?.name || student?.id}!`
              : active}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage your assignments and track your progress.
          </p>
        </header>

        {active === "Overview" && (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Total Assignments", assignments.length],
                ["Pending", pending],
                ["Submitted", submitted],
                ["Evaluated", evaluated],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-line bg-white p-5 shadow-card"
                >
                  <p className="text-sm text-muted">{label}</p>
                  <h2 className="mt-3 text-3xl font-bold text-ink">
                    {value}
                  </h2>
                </div>
              ))}
            </section>

            <section className="mt-9">
              <h2 className="text-xl font-bold text-ink">
                Available Assignments
              </h2>
              <div className="mt-5">
                <AssignmentList
                  assignments={assignments}
                  submissions={submissions}
                />
              </div>
            </section>
          </>
        )}

        {active === "Assignments" && (
          <section>
            <h2 className="text-xl font-bold text-ink">
              All Assignments
            </h2>
            <div className="mt-5">
              <AssignmentList
                assignments={assignments}
                submissions={submissions}
              />
            </div>
          </section>
        )}

        {active === "My Submissions" && (
          <section className="rounded-xl border border-line bg-white p-6">
            <h2 className="text-lg font-bold text-ink">
              Submission History
            </h2>

            {downloadError && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-error">
                {downloadError}
              </p>
            )}

            {submissions.length === 0 ? (
              <p className="mt-5 text-sm text-muted">
                You haven't submitted any assignments yet.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {submissions.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-line p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-ink">
                          {item.assignmentTitle || "Assignment"}
                        </p>

                        <p className="mt-2 text-sm text-muted">
                          File: {item.fileName || "Figma submission"}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          Submitted:{" "}
                          {item.submittedAt
                            ? new Date(item.submittedAt).toLocaleString()
                            : "Date unavailable"}
                        </p>
                      </div>

                      <span className="rounded-full bg-[#E6F4F1] px-3 py-1 text-xs font-semibold text-success">
                        {item.status || "Submitted"}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-3">
                      {item.sourceType === "upload" && (
                        <button
                          onClick={() => downloadFile(item)}
                          disabled={downloading === item.id}
                          className="rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark disabled:opacity-60"
                        >
                          {downloading === item.id
                            ? "Downloading..."
                            : "Download File"}
                        </button>
                      )}

                      {item.sourceType === "figma" && item.figmaUrl && (
                        <a
                          href={item.figmaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-link hover:border-brand-red"
                        >
                          View Figma Design
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {active === "Results" && (
          <section className="rounded-xl border border-line bg-white p-6">
            <h2 className="text-lg font-bold text-ink">
              Evaluation Results
            </h2>

            {submissions.filter(
              (s) => s.status === "Evaluated" && s.approved === true
            ).length === 0 ? (
              <p className="mt-5 text-sm text-muted">
                No approved evaluation results have been published yet.
              </p>
            ) : (
              submissions
                .filter(
                  (s) => s.status === "Evaluated" && s.approved === true
                )
                .map((item) => (
                  <div
                    key={item.id}
                    className="mt-5 rounded-lg bg-linen p-5"
                  >
                    <h3 className="font-semibold text-ink">
                      {item.assignmentTitle || "Assignment"}
                    </h3>
                    <p className="mt-3 text-sm text-body">
                      {item.feedback || "No feedback provided."}
                    </p>
                    {item.score != null && (
                      <p className="mt-3 text-lg font-bold text-success">
                        Score: {item.score}
                      </p>
                    )}
                  </div>
                ))
            )}
          </section>
        )}

        <footer className="mt-12 border-t border-line pt-5 text-center text-xs text-muted">
          UX Assignment Evaluation · Student Portal
        </footer>
      </main>
    </div>
  );
}

function AssignmentList({ assignments, submissions }) {
  if (assignments.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-white p-8 text-center">
        <h3 className="font-semibold text-ink">
          No assignments available
        </h3>
        <p className="mt-2 text-sm text-muted">
          Assignments will appear here when they are published by your facilitator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {assignments.map((item) => {
        const submitted = submissions.some(
          (s) => s.assignmentId === item.id
        );

        const submitUrl = `/submit?assignmentId=${encodeURIComponent(
          item.id
        )}&assignmentTitle=${encodeURIComponent(item.title)}`;

        return (
          <article
            key={item.id}
            className="rounded-xl border border-line bg-white p-5 shadow-card"
          >
            <p className="text-xs font-semibold text-brand-red">
              {item.category || "UX Assignment"}
            </p>

            <h3 className="mt-2 text-lg font-semibold text-ink">
              {item.title}
            </h3>

            <p className="mt-2 text-sm text-body">
              {item.description}
            </p>

            <p className="mt-3 text-xs text-muted">
              Deadline: {item.deadline || "Not specified"}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                  submitted
                    ? "bg-[#E6F4F1] text-success"
                    : "bg-[#FFF7E2] text-warning"
                }`}
              >
                {submitted ? "Submitted" : "Not submitted"}
              </span>

              <Link
                href={submitUrl}
                className="inline-flex rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white hover:bg-brand-red-dark"
              >
                {submitted ? "Submit Again" : "Submit Assignment"}
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}