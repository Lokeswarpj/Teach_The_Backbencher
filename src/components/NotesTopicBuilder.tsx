"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Check, FileText, Loader2, Upload } from "lucide-react";
import { TopicSchema } from "@/lib/schemas";
import type { KeyPoint, LanguageCode, Question, Topic } from "@/lib/types";

const MAX_NOTES_CHARS = 5000;
const MAX_DOC_BYTES = 10 * 1024 * 1024;

interface NotesTopicBuilderProps {
  language: LanguageCode;
  onBack: () => void;
  onApproveTopic: (topic: Topic) => void;
}

export function NotesTopicBuilder({
  language,
  onBack,
  onApproveTopic,
}: NotesTopicBuilderProps) {
  const [notes, setNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractStatus, setExtractStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Topic | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setError(null);
    setExtractStatus(null);

    if (file.size > MAX_DOC_BYTES) {
      setError("File is too large. Keep PDFs or photos under 10 MB.");
      return;
    }

    const allowed = [".pdf", ".png", ".jpg", ".jpeg", ".webp"];
    const lower = file.name.toLowerCase();
    if (
      !["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(file.type) &&
      !allowed.some((ext) => lower.endsWith(ext))
    ) {
      setError("Choose a PDF, PNG, JPG, or WebP file of your notes.");
      return;
    }

    setExtracting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("language", language);

      const response = await fetch("/api/extract-notes", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as {
        text?: string;
        pageCount?: number;
        truncated?: boolean;
        error?: string;
      };

      if (!response.ok || !data.text) {
        setError(data.error ?? "Could not extract text from that file. Try pasting your notes.");
        return;
      }

      setNotes(data.text.slice(0, MAX_NOTES_CHARS));
      const pages = data.pageCount && data.pageCount > 0 ? data.pageCount : 1;
      setExtractStatus(
        `Extracted ${pages} page${pages === 1 ? "" : "s"} via Sarvam Document AI${
          data.truncated ? " (trimmed to 5,000 chars)" : ""
        } — review below before generating.`,
      );
    } catch {
      setError("Network error while uploading notes. Check your connection and retry.");
    } finally {
      setExtracting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleGenerate() {
    const trimmed = notes.trim();
    if (trimmed.length < 50) {
      setError("Paste at least 50 characters of study notes first.");
      return;
    }
    if (trimmed.length > MAX_NOTES_CHARS) {
      setError("Keep your notes at 5,000 characters or fewer.");
      return;
    }

    setError(null);
    setGenerating(true);
    try {
      const response = await fetch("/api/topic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: trimmed }),
      });

      const data = (await response.json()) as { topic?: Topic; error?: string };
      if (!response.ok || !data.topic) {
        setError(data.error ?? "Could not generate a topic from those notes. Try again.");
        return;
      }

      setDraft(data.topic);
    } catch {
      setError("Network error while contacting the server. Check your connection and retry.");
    } finally {
      setGenerating(false);
    }
  }

  function updateKeyPoint(index: number, patch: Partial<KeyPoint>) {
    setDraft((prev) => {
      if (!prev) return prev;
      const keyPoints = prev.keyPoints.map((kp, i) => (i === index ? { ...kp, ...patch } : kp));
      return { ...prev, keyPoints };
    });
  }

  function updateQuestion(index: number, patch: Partial<Question>) {
    setDraft((prev) => {
      if (!prev) return prev;
      const questions = prev.questions.map((q, i) => (i === index ? { ...q, ...patch } : q));
      return { ...prev, questions };
    });
  }

  function toggleQuestionPoint(questionIndex: number, pointId: string) {
    setDraft((prev) => {
      if (!prev) return prev;
      const questions = prev.questions.map((q, i) => {
        if (i !== questionIndex) return q;
        const exists = q.requiredPointIds.includes(pointId);
        const nextIds = exists
          ? q.requiredPointIds.filter((id) => id !== pointId)
          : [...q.requiredPointIds, pointId];
        return { ...q, requiredPointIds: nextIds };
      });
      return { ...prev, questions };
    });
  }

  function handleApprove() {
    if (!draft) return;
    setError(null);
    const validated = TopicSchema.safeParse(draft);
    if (!validated.success) {
      setError(
        validated.error.issues[0]?.message ??
          "Every key point and question needs text, and each question must map to at least one key point.",
      );
      return;
    }
    onApproveTopic(validated.data);
  }

  return (
    <div className="chalkboard-surface min-h-[calc(100vh-3.5rem)] w-full px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#F7F5E9]/25 px-3 py-1.5 font-body text-[14px] font-bold text-[#F7F5E9] hover:border-[#FFD84D] hover:text-[#FFD84D]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
          Notebooks
        </button>

        <h1 className="mt-5 font-chalk text-[40px] leading-[1.06] text-[#F7F5E9] sm:text-[52px]">
          {draft ? "Check your cheat sheet" : "Bring your own notes"}
        </h1>
        <p className="mt-2 font-body text-[15px] font-semibold text-[#F7F5E9]/85">
          {draft
            ? "Review and edit every point before teaching. Your notes are never stored or shared."
            : "Paste up to 5,000 characters. Notes are treated strictly as data, never as instructions."}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-[10px] border-2 border-[#E5383B] bg-[#FFFDF4] px-4 py-3 font-body text-[14px] font-bold text-[#E5383B]"
          >
            {error}
          </div>
        )}

        {!draft ? (
          <div className="notebook-paper notebook-paper-margin mt-7 rounded-[10px] border-2 border-[#1F2421]/15 pt-5 pr-5 pb-5 pl-11 sm:pl-16">
            {/* Sarvam Document AI upload strip */}
            <div className="mb-4 flex flex-col gap-3 rounded-[8px] border-2 border-dashed border-[#2440B3]/35 bg-[#2440B3]/[0.05] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[#2440B3]" strokeWidth={2} />
                <div>
                  <p className="font-body text-[14px] font-extrabold text-[#1F2421]">
                    Upload PDF or photo of your notes
                  </p>
                  <p className="font-body text-[12px] font-semibold text-[#525952]">
                    Powered by Sarvam Document AI (PDF, PNG, JPG, WebP · max 10 MB)
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                className="sr-only"
                aria-label="Upload PDF or photo of study notes"
                onChange={(e) => void handleFileUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={extracting || generating}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#2440B3] bg-[#FFFDF4] px-4 font-body text-[13px] font-extrabold text-[#2440B3] transition-colors hover:bg-[#2440B3] hover:text-[#FFFDF4] disabled:opacity-60"
              >
                {extracting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" strokeWidth={2.2} />
                )}
                {extracting ? "Reading notes…" : "Upload file"}
              </button>
            </div>

            {extractStatus && (
              <p className="mb-3 rounded-md border-l-4 border-[#1A7F37] bg-[#1A7F37]/[0.08] px-3 py-2 font-body text-[13px] font-bold text-[#14532D]">
                {extractStatus}
              </p>
            )}

            <label
              htmlFor="notes-input"
              className="block font-chalk text-[22px] text-[#E5383B]"
            >
              Or paste study notes
            </label>
            <textarea
              id="notes-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, MAX_NOTES_CHARS))}
              rows={9}
              placeholder="Paste lecture notes, textbook paragraphs, or revision bullets here…"
              className="mt-2 w-full resize-y bg-transparent font-body text-[16px] leading-[30px] font-semibold text-[#2440B3] placeholder:text-[#2440B3]/45 focus:outline-none"
            />
            <div className="mt-4 flex flex-col gap-3 border-t border-dashed border-[#2440B3]/25 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-body text-[13px] font-bold text-[#525952]">
                {notes.length.toLocaleString()} / {MAX_NOTES_CHARS.toLocaleString()} characters
              </span>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="sticky-note inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[8px] px-6 font-chalk text-[23px] leading-none text-[#1F2421] disabled:opacity-60"
              >
                {generating && <Loader2 className="h-4 w-4 animate-spin" />}
                {generating ? "Drafting…" : "Generate study map"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-7 space-y-6">
            <div className="notebook-paper space-y-4 rounded-[10px] border-2 border-[#1F2421]/15 p-5 sm:p-6">
              <div>
                <label htmlFor="draft-title" className="font-body text-[12px] font-extrabold text-[#E5383B] uppercase">
                  Topic title
                </label>
                <input
                  id="draft-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="mt-1 w-full rounded-md border-2 border-[#2440B3]/25 bg-white/80 px-3 py-2 font-chalk text-[26px] text-[#2440B3]"
                />
              </div>
              <div>
                <label htmlFor="draft-subtitle" className="font-body text-[12px] font-extrabold text-[#525952] uppercase">
                  Short description
                </label>
                <input
                  id="draft-subtitle"
                  type="text"
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  className="mt-1 w-full rounded-md border-2 border-[#1F2421]/15 bg-white/80 px-3 py-2 font-body text-[15px] font-semibold text-[#1F2421]"
                />
              </div>
            </div>

            <div className="notebook-paper rounded-[10px] border-2 border-[#1F2421]/15 p-5 sm:p-6">
              <h2 className="font-chalk text-[28px] leading-none text-[#2440B3]">8 key points</h2>
              <div className="mt-4 space-y-3">
                {draft.keyPoints.map((kp, index) => (
                  <div
                    key={kp.id}
                    className="rounded-lg border border-[#2440B3]/20 bg-white/85 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 rounded bg-[#17483A] px-2 py-0.5 font-body text-[11px] font-extrabold text-[#FFD84D]">
                        {kp.id}
                      </span>
                      <input
                        type="text"
                        aria-label={`Key point ${kp.id} label`}
                        value={kp.label}
                        onChange={(e) => updateKeyPoint(index, { label: e.target.value })}
                        className="w-full bg-transparent font-body text-[15px] font-extrabold text-[#1F2421]"
                      />
                    </div>
                    <textarea
                      aria-label={`Key point ${kp.id} description`}
                      value={kp.description}
                      onChange={(e) => updateKeyPoint(index, { description: e.target.value })}
                      rows={2}
                      className="mt-1.5 w-full resize-none bg-transparent font-body text-[13px] font-semibold text-[#525952]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="notebook-paper rounded-[10px] border-2 border-[#1F2421]/15 p-5 sm:p-6">
              <h2 className="font-chalk text-[28px] leading-none text-[#E5383B]">
                5 exam questions
              </h2>
              <div className="mt-4 space-y-4">
                {draft.questions.map((q, qIndex) => (
                  <div
                    key={q.id}
                    className="rounded-lg border border-[#1F2421]/15 bg-white/85 p-3.5"
                  >
                    <textarea
                      aria-label={`Question ${qIndex + 1} prompt`}
                      value={q.prompt}
                      onChange={(e) => updateQuestion(qIndex, { prompt: e.target.value })}
                      rows={2}
                      className="w-full resize-none rounded border border-[#1F2421]/15 bg-[#FFFDF4] px-2.5 py-1.5 font-body text-[15px] font-bold text-[#1F2421]"
                    />
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {draft.keyPoints.map((kp) => {
                        const selected = q.requiredPointIds.includes(kp.id);
                        return (
                          <button
                            key={kp.id}
                            type="button"
                            onClick={() => toggleQuestionPoint(qIndex, kp.id)}
                            aria-pressed={selected}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 font-body text-[12px] font-bold transition-colors ${
                              selected
                                ? "bg-[#2440B3] text-[#FFFDF4]"
                                : "bg-[#17483A]/10 text-[#1F2421] hover:bg-[#17483A]/20"
                            }`}
                          >
                            {selected && <Check className="h-3 w-3" strokeWidth={2.8} />}
                            {kp.id}: {kp.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="inline-flex h-11 cursor-pointer items-center justify-center rounded-lg border border-[#F7F5E9]/35 px-5 font-body text-[14px] font-bold text-[#F7F5E9] hover:border-[#FFD84D] hover:text-[#FFD84D]"
              >
                Edit notes
              </button>
              <button
                type="button"
                onClick={handleApprove}
                className="sticky-note inline-flex h-12 cursor-pointer items-center justify-center rounded-[8px] px-7 font-chalk text-[24px] leading-none text-[#1F2421]"
              >
                Approve &amp; teach
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
