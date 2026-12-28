"use client";

import { Menu, Monitor, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";
import type { LanguageCode, ThemePreference } from "@/lib/types";

interface HeaderProps {
  language: LanguageCode;
  muted: boolean;
  theme: ThemePreference;
  onToggleSidebar: () => void;
  onGoHome: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onToggleMute: () => void;
  onCycleTheme: () => void;
}

export function Header({
  language,
  muted,
  theme,
  onToggleSidebar,
  onGoHome,
  onChangeLanguage,
  onToggleMute,
  onCycleTheme,
}: HeaderProps) {
  const themeLabel =
    theme === "dark" ? "Board: Dim" : theme === "light" ? "Board: Classic" : "Board: Auto";

  return (
    <header className="sticky top-0 z-30 h-14 w-full border-b-2 border-[#7D4E24] bg-[#10352A]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle history register"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#F7F5E9]/20 bg-[#17483A] text-[#F7F5E9] transition-colors hover:border-[#FFD84D] hover:text-[#FFD84D]"
          >
            <Menu className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-[#F7F5E9]/10"
          >
            <span
              aria-hidden="true"
              className="hidden h-7 w-7 shrink-0 -rotate-3 items-center justify-center rounded-md bg-[#FFD84D] font-chalk text-[18px] leading-none text-[#1F2421] shadow sm:inline-flex"
            >
              B
            </span>
            <span className="truncate font-chalk text-[20px] leading-none tracking-[0.01em] text-[#F7F5E9] sm:text-[23px]">
              Teach the Backbencher
            </span>
            <span className="hidden shrink-0 -rotate-2 rounded bg-[#FFD84D]/90 px-1.5 py-0.5 font-body text-[10px] font-extrabold tracking-[0.04em] text-[#1F2421] uppercase md:inline-flex">
              Last Bench Chaos
            </span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <label htmlFor="language-select" className="sr-only">
            Backbencher language
          </label>
          <select
            id="language-select"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="h-9 max-w-[104px] cursor-pointer rounded-lg border border-[#F7F5E9]/25 bg-[#17483A] px-2.5 font-body text-[13px] font-bold text-[#F7F5E9] transition-colors hover:border-[#FFD84D] sm:max-w-none"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code} className="bg-[#17483A] text-[#F7F5E9]">
                {lang.nativeName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute classmate voice" : "Mute classmate voice"}
            title={muted ? "Voice muted (tap to unmute)" : "Voice enabled (tap to mute)"}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              muted
                ? "border-[#E5383B]/70 bg-[#E5383B]/20 text-[#FFD84D]"
                : "border-[#F7F5E9]/25 bg-[#17483A] text-[#F7F5E9] hover:border-[#FFD84D]"
            }`}
          >
            {muted ? (
              <VolumeX className="h-[17px] w-[17px]" strokeWidth={2} />
            ) : (
              <Volume2 className="h-[17px] w-[17px]" strokeWidth={2} />
            )}
          </button>

          <button
            type="button"
            onClick={onCycleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#F7F5E9]/25 bg-[#17483A] text-[#F7F5E9] transition-colors hover:border-[#FFD84D]"
          >
            {theme === "dark" ? (
              <Moon className="h-[16px] w-[16px]" strokeWidth={2} />
            ) : theme === "light" ? (
              <Sun className="h-[16px] w-[16px]" strokeWidth={2} />
            ) : (
              <Monitor className="h-[16px] w-[16px]" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
