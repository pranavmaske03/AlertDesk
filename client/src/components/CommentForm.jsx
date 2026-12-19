import { useState } from "react";

// onSubmit(note) must return a promise resolving to true on success
export default function CommentForm({ disabled, onSubmit }) {
  const [note, setNote] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const ok = await onSubmit(note.trim());
    if (ok) setNote("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-lg border border-gray-200 bg-white p-4"
    >
      <label className="block text-sm font-medium text-gray-700">
        Add a comment
      </label>
      <textarea
        rows={3}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={disabled || !note.trim()}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Add comment
        </button>
      </div>
    </form>
  );
}