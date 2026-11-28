
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getFile } from "../../lib/storage";

export default function FacilitatorDashboard() {
  const router = useRouter();
  const [submissions, setSubmissions] = useState([]);
  const [students, setStudents] = useState({});
  const [evaluations, setEvaluations] = useState({});
  const [selectedAssignment, setSelectedAssignment] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = sessionStorage.getItem("facilitatorSession");

    if (!session) {
      router.replace("/facilitator/login");
      return;
    }

    const records = JSON.parse(localStorage.getItem("submissions") || "[]");
    const studentRecords = JSON.parse(localStorage.getItem("students") || "{}");

    setSubmissions(records);
    setStudents(studentRecords);

    const initial = {};
    records.forEach((item) => {
      initial[item.id] = {
        score: item.score ?? "",
        feedback: item.feedback ?? "",
      };
    });

    setEvaluations(initial);
    setLoading(false);
  }, [router]);

  function updateEvaluation(id, field, value) {
    setEvaluations((previous) => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value,
      },
    }));
  }

  function saveEvaluation(id) {
    const evaluation = evaluations[id];
    const score = Number(evaluation.score);

    if (
      evaluation.score === "" ||
      !Number.isFinite(score) ||
      score < 0 ||
      score > 100
    ) {
      alert("Enter a valid score between 0 and 100.");
      return;
    }

    const updated = submissions.map((item) =>
      item.id === id
        ? {
            ...item,
            score,
            feedback: evaluation.feedback,
            status: "Evaluated",
            approved: false,
          }
        : item
    );

    localStorage.setItem("submissions", JSON.stringify(updated));
    setSubmissions(updated);
    alert("Evaluation saved. Approve the result when ready.");
  }

  function approveResult(id) {
    const updated = submissions.map((item) =>
      item.id === id
        ? { ...item, approved: true }
        : item
    );

    localStorage.setItem("submissions", JSON.stringify(updated));
    setSubmissions(updated);
    alert("Result approved successfully.");
  }

  async function downloadFile(item) {
    if (!item.fileId) return;

    try {
      const stored = await getFile(item.fileId);

      if (!stored?.file) {
        alert("Uploaded file not found.");
        return;
      }

      const url = URL.createObjectURL(stored.file);
      const link = document.createElement("a");
      link.href = url;
      link.download = stored.name;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Unable to download the file.");
    }
  }

  function logout() {
    sessionStorage.removeItem("facilitatorSession");
    router.replace("/facilitator/login");
  }

  const assignmentTitles = [
    ...new Set(submissions.map((item) => item.assignmentTitle)),
  ];

  const filteredSubmissions =
    selectedAssignment === "all"
      ? submissions
      : submissions.filter(
          (item) => item.assignmentTitle === selectedAssignment
        );

  if (loading) {
    return <div className="p-10">Loading...</div>;
  }

  return (
    <main className="min-h-screen bg-linen px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted">Facilitator Portal</p>
            <h1 className="mt-2 text-3xl font-bold text-ink">
              Submission Evaluations
            </h1>
            <p className="mt-2 text-sm text-muted">
              Review student work, assign scores and approve results.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => router.push("/facilitator/assignments")}
              className="rounded-lg bg-brand-red px-5 py-3 font-semibold text-white"
            >
              + Create Assignment
            </button>

            <button
              onClick={logout}
              className="rounded-lg border border-line bg-white px-5 py-3 font-semibold text-brand-red"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-sm text-muted">Total Submissions</p>
            <p className="mt-2 text-3xl font-bold text-ink">
              {submissions.length}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-sm text-muted">Evaluated</p>
            <p className="mt-2 text-3xl font-bold text-ink">
              {submissions.filter((s) => s.status === "Evaluated").length}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-sm text-muted">Approved</p>
            <p className="mt-2 text-3xl font-bold text-ink">
              {submissions.filter((s) => s.approved).length}
            </p>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-ink">
            Student Submissions
          </h2>

          <select
            value={selectedAssignment}
            onChange={(e) => setSelectedAssignment(e.target.value)}
            className="rounded-lg border border-line bg-white p-3 text-sm"
          >
            <option value="all">All Assignments</option>

            {assignmentTitles.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
          </select>
        </div>

        {filteredSubmissions.length === 0 ? (
          <div className="rounded-xl border border-line bg-white p-8 text-center text-muted">
            No submissions available for this assignment.
          </div>
        ) : (
          <div className="space-y-6">
            {filteredSubmissions.map((item) => {
              const student = students[item.studentId] || {};

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-line bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-brand-red">
                        {item.assignmentTitle}
                      </p>

                      <h3 className="mt-2 text-lg font-bold text-ink">
                        {student.name || "Student"}
                      </h3>

                      <p className="text-sm text-muted">
                        Student ID: {item.studentId}
                      </p>

                      <p className="mt-1 text-sm text-muted">
                        Submitted:{" "}
                        {new Date(item.submittedAt).toLocaleString()}
                      </p>
                    </div>

                    <span className="rounded-full bg-sand px-3 py-1 text-sm font-semibold text-ink">
                      {item.approved
                        ? "Approved"
                        : item.status || "Submitted"}
                    </span>
                  </div>

                  <div className="mt-5 rounded-lg bg-linen p-4">
                    {item.sourceType === "upload" ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-ink">
                          {item.fileName || "Uploaded file"}
                        </p>

                        <button
                          onClick={() => downloadFile(item)}
                          className="font-semibold text-brand-red underline"
                        >
                          Download File
                        </button>
                      </div>
                    ) : (
                      <a
                        href={item.figmaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-brand-red underline"
                      >
                        Open Figma Design
                      </a>
                    )}
                  </div>

                  <div className="mt-6 space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-ink">
                        Score (out of 100)
                      </label>

                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={evaluations[item.id]?.score ?? ""}
                        disabled={item.approved}
                        onChange={(e) =>
                          updateEvaluation(item.id, "score", e.target.value)
                        }
                        className="w-full rounded-lg border border-line p-3 outline-none focus:border-brand-red disabled:bg-sand"
                        placeholder="Enter score"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-ink">
                        Feedback
                      </label>

                      <textarea
                        rows="3"
                        value={evaluations[item.id]?.feedback ?? ""}
                        disabled={item.approved}
                        onChange={(e) =>
                          updateEvaluation(item.id, "feedback", e.target.value)
                        }
                        className="w-full rounded-lg border border-line p-3 outline-none focus:border-brand-red disabled:bg-sand"
                        placeholder="Enter feedback for the student"
                      />
                    </div>

                    {!item.approved && (
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => saveEvaluation(item.id)}
                          className="rounded-lg bg-brand-red px-5 py-3 font-semibold text-white"
                        >
                          Save Evaluation
                        </button>

                        {item.status === "Evaluated" && (
                          <button
                            onClick={() => approveResult(item.id)}
                            className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white"
                          >
                            Approve Result
                          </button>
                        )}
                      </div>
                    )}

                    {item.approved && (
                      <p className="font-semibold text-teal-700">
                        Result approved and visible to the student.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
