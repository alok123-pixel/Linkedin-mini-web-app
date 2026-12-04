import { useState } from "react";
import toast from "react-hot-toast";
import { Check, Copy, Loader2, Mail, Send, X } from "lucide-react";
import api from "../../services/api";

function SendResumeEmailModal({ resume, senderName, onClose }) {
  const shareUrl = resume?._id
    ? `${window.location.origin}/resumes/${resume._id}`
    : "";

  const displaySender =
    resume?.personal_info?.full_name || senderName || "Candidate";
  const resumeTitle = resume?.title || "Resume";

  const [recipientEmail, setRecipientEmail] = useState("");
  const [subject, setSubject] = useState(
    `${displaySender} — ${resumeTitle}`
  );
  const [message, setMessage] = useState(
    `Hi,\n\nI would like to share my resume (${resumeTitle}) with you. Please click the link below to view it.\n\nBest regards,\n${displaySender}`
  );
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!resume?._id) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Share link copied!");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy link.");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedEmail = recipientEmail.trim();
    if (!trimmedEmail) return;

    try {
      setSending(true);
      await toast.promise(
        api.post(`/resumes/${resume._id}/send-email`, {
          recipientEmail: trimmedEmail,
          subject: subject.trim(),
          message: message.trim(),
          shareUrl,
        }),
        {
          loading: "Sending resume email...",
          success: `Resume sent to ${trimmedEmail}!`,
          error: (error) =>
            error.response?.data?.message || "Failed to send resume email.",
        }
      );
      onClose();
    } catch (error) {
      console.error("Send resume email error:", error);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Mail size={19} />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Send Resume via Email
              </h2>
              <p className="text-xs text-gray-500">
                Email your public resume link directly to a recruiter or team.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={18} />
          </button>
        </div>

        {/* Shareable Link Copy Row */}
        <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50 p-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            Shareable Resume Link
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="w-full truncate rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600 outline-none"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>

        {/* Email Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Recipient Email *
            </label>
            <input
              type="email"
              required
              value={recipientEmail}
              onChange={(event) => setRecipientEmail(event.target.value)}
              placeholder="recruiter@company.com"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              maxLength={150}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Personal Note (Optional)
            </label>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              maxLength={1500}
              className="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {sending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Send size={14} />
              )}
              {sending ? "Sending..." : "Send Resume"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SendResumeEmailModal;
