
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CreateAssignment() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("UI/UX Design");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");

  function publishAssignment(e) {
    e.preventDefault();

    const assignments = JSON.parse(
      localStorage.getItem("assignments") || "[]"
    );

    const newAssignment = {
      id: crypto.randomUUID(),
      title: title.trim(),
      category,
      description: description.trim(),
      deadline,
    };

    assignments.push(newAssignment);

    localStorage.setItem("assignments", JSON.stringify(assignments));

    alert("Assignment published successfully!");
    router.push("/facilitator");
  }

  return (
    <main className="min-h-screen bg-linen px-5 py-10">
      <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-white p-8 shadow-sm">
        <button
          onClick={() => router.push("/facilitator")}
          className="mb-6 text-sm font-semibold text-brand-red"
        >
          ← Back to Dashboard
        </button>

        <h1 className="mb-2 text-2xl font-bold text-ink">
          Create Assignment
        </h1>

        <p className="mb-7 text-sm text-muted">
          Publish a new assignment for students.
        </p>

        <form onSubmit={publishAssignment} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Assignment Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full rounded-lg border border-line p-3"
              placeholder="Enter assignment title"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-line p-3"
            >
              <option>UI/UX Design</option>
              <option>Web Development</option>
              <option>Mobile App Development</option>
              <option>Other</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows="4"
              className="w-full rounded-lg border border-line p-3"
              placeholder="Describe the assignment..."
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">
              Submission Deadline
            </label>
            <input
              type="date"
              value={deadline}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setDeadline(e.target.value)}
              required
              className="w-full rounded-lg border border-line p-3"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-brand-red py-3 font-semibold text-white hover:bg-red-700"
          >
            Publish Assignment
          </button>
        </form>
      </div>
    </main>
  );
}
