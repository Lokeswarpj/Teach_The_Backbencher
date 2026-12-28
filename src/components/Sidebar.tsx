"use client";

import { useState } from "react";
import { ArrowRight, Plus, Trash2, X } from "lucide-react";
import type { RevisionItem, SessionRecord, TopicProgress } from "@/lib/types";

type SidebarTab = "history" | "progress" | "revision";

interface SidebarProps {
  open: boolean;
  sessions: SessionRecord[];
  activeSessionId: string | null;
  progressMap: Record<string, TopicProgress>;
  revisionList: RevisionItem[];
  onClose: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onStartTopic: (topicId: string) => void;
  onNewNotesTopic: () => void;
}

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return "";
  }
}

export function Sidebar({
  open,
  sessions,
  activeSessionId,
  progressMap,
  revisionList,
  onClose,
  onSelectSession,
  onDeleteSession,
  onStartTopic,
  onNewNotesTopic,
}: SidebarProps) {
  const [tab, setTab] = useState<SidebarTab>("history");
  const progressEntries = Object.values(progressMap).sort(
    (a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime(),
  );

  const totalRevisionPoints = revisionList.reduce((acc, item) => acc + item.points.length, 0);

  return (
    <>
      {open && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        aria-label="Study history and progress"
        className={`fixed top-0 left-0 z-50 flex h-full w-[300px] max-w-[88vw] flex-col border-r-4 border-[#7D4E24] bg-[#FFFDF4] text-[#1F2421] shadow-2xl transition-transform duration-200 lg:top-14 lg:z-20 lg:h-[calc(100vh-3.5rem)] ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b-2 border-[#E5383B] bg-[#17483A] px-4 py-3 text-[#F7F5E9]">
          <span className="font-chalk text-[24px] leading-none">Class Register</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close register"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#F7F5E9]/25 text-[#F7F5E9] hover:border-[#FFD84D] hover:text-[#FFD84D]"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>

        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => {
              onNewNotesTopic();
              onClose();
            }}
            className="sticky-note flex w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] px-4 py-2.5 font-chalk text-[21px] leading-none text-[#1F2421]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Own notes
          </button>
        </div>

        <div className="mx-3 mt-3 grid grid-cols-3 gap-1 rounded-lg border border-[#2440B3]/20 bg-[#17483A]/10 p-1 font-body text-[12px] font-extrabold">
          {(
            [
              { id: "history", label: "History" },
              { id: "progress", label: "Marks" },
              {
                id: "revision",
                label: totalRevisionPoints > 0 ? `Revise (${totalRevisionPoints})` : "Revise",
              },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`cursor-pointer rounded-md px-1.5 py-1.5 transition-colors ${
                  active ? "bg-[#17483A] text-[#FFD84D]" : "text-[#1F2421] hover:bg-[#17483A]/15"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          {tab === "history" && (
            <div className="space-y-2">
              {sessions.length === 0 ? (
                <p className="px-2 py-6 text-center font-body text-[14px] font-semibold text-[#525952]">
                  Sessions you start will appear in this register so you can reopen them anytime.
                </p>
              ) : (
                sessions.map((session) => {
                  const latestExam =
                    session.examHistory.length > 0
                      ? session.examHistory[session.examHistory.length - 1]
                      : null;
                  const isActive = session.id === activeSessionId;
                  return (
                    <div
                      key={session.id}
                      className={`group flex items-start justify-between gap-2 rounded-lg border-2 p-2.5 transition-colors ${
                        isActive
                          ? "border-[#2440B3] bg-[#2440B3]/8"
                          : "border-[#1F2421]/10 bg-white/70 hover:border-[#2440B3]/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSession(session.id)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <div className="truncate font-chalk text-[20px] leading-tight text-[#2440B3]">
                          {session.topicTitle}
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-body text-[12px] font-bold text-[#525952]">
                          <span>{formatShortDate(session.updatedAt)}</span>
                          <span className={latestExam ? "text-[#E5383B]" : ""}>
                            {latestExam
                              ? `${latestExam.score}/${latestExam.total} marks`
                              : `${session.turns.length} turn${session.turns.length === 1 ? "" : "s"}`}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSession(session.id);
                        }}
                        aria-label={`Delete ${session.topicTitle} session`}
                        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#525952] transition-colors hover:bg-[#E5383B]/15 hover:text-[#E5383B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === "progress" && (
            <div className="space-y-3">
              {progressEntries.length === 0 ? (
                <p className="px-2 py-6 text-center font-body text-[14px] font-semibold text-[#525952]">
                  Take a 5-question test to record your first and latest marks per topic.
                </p>
              ) : (
                progressEntries.map((entry) => {
                  const improved = entry.latestScore > entry.firstScore;
                  return (
                    <button
                      key={entry.topicId}
                      type="button"
                      onClick={() => onStartTopic(entry.topicId)}
                      className="w-full cursor-pointer rounded-lg border-2 border-[#1F2421]/10 bg-white/80 p-3 text-left transition-colors hover:border-[#2440B3]"
                    >
                      <div className="font-chalk text-[21px] leading-tight text-[#2440B3]">
                        {entry.topicTitle}
                      </div>
                      <div className="mt-2 flex items-center justify-between font-body text-[13px] font-extrabold">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            improved ? "text-[#1A7F37]" : "text-[#E5383B]"
                          }`}
                        >
                          {entry.firstScore}/{entry.total}
                          <ArrowRight className="h-3.5 w-3.5" />
                          {entry.latestScore}/{entry.total}
                        </span>
                        <span className="text-[12px] text-[#525952]">
                          {entry.attemptCount} test{entry.attemptCount === 1 ? "" : "s"}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {tab === "revision" && (
            <div className="space-y-4">
              {revisionList.length === 0 ? (
                <p className="px-2 py-6 text-center font-body text-[14px] font-semibold text-[#525952]">
                  No gaps left! Missed and wrong points collect here and vanish once taught.
                </p>
              ) : (
                revisionList.map((group) => (
                  <div
                    key={group.topicId}
                    className="rounded-lg border-2 border-[#1F2421]/12 bg-white/80 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-chalk text-[20px] leading-none text-[#2440B3]">
                        {group.topicTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => onStartTopic(group.topicId)}
                        className="cursor-pointer rounded-md bg-[#FFD84D] px-2.5 py-1 font-body text-[12px] font-extrabold text-[#1F2421]"
                      >
                        Retest
                      </button>
                    </div>
                    <ul className="mt-2.5 space-y-1.5">
                      {group.points.map((pt) => (
                        <li
                          key={pt.pointId}
                          className="rounded-md border border-[#1F2421]/10 bg-[#FFFDF4] px-2.5 py-2 font-body text-[12px] font-bold"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#1F2421]">{pt.label}</span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                pt.status === "wrong"
                                  ? "bg-[#E5383B] text-[#FFFDF4]"
                                  : "bg-[#FFD84D] text-[#1F2421]"
                              }`}
                            >
                              {pt.status === "wrong" ? "Wrong" : "Missed"}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
