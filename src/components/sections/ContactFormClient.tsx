"use client";

import { useState } from "react";
import { Mail } from "lucide-react";

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Submit a Deal");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [feedback, setFeedback] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setFeedback("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setFeedback(data?.error || "Failed to send message.");
        return;
      }

      setStatus("success");
      setFeedback(data.message || "Message received! We will respond shortly.");
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
      setFeedback("Network error while sending message. Please try again.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {status === "success" && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
        >
          {feedback}
        </div>
      )}
      {status === "error" && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
        >
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="contact-name"
            className="text-xs font-bold text-slate-700 mb-1 block"
          >
            Your Name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-900"
          />
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="text-xs font-bold text-slate-700 mb-1 block"
          >
            Email Address
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-900"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          className="text-xs font-bold text-slate-700 mb-1 block"
        >
          Subject
        </label>
        <select
          id="contact-subject"
          name="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-900"
        >
          {[
            "Submit a Deal",
            "Partnership Inquiry",
            "Advertise with Us",
            "Report Broken Link",
            "General Query",
          ].map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="text-xs font-bold text-slate-700 mb-1 block"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          required
          minLength={10}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us how we can help..."
          className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-white text-sm text-slate-900"
        />
      </div>

      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full py-3 rounded-md bg-[#0f2942] hover:bg-[#173b5e] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
      >
        <Mail size={16} />
        {status === "loading" ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
