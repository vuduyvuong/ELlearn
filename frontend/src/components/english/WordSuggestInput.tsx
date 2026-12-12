"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, Sparkles } from "lucide-react";
import { apiGet } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export interface WordSuggestion {
  word: string;
  phoneticUk?: string;
  partOfSpeech?: string;
  meaningVi?: string;
  inCurriculum: boolean;
}

export function useDebouncedValue<T>(value: T, delayMs = 150): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

interface WordSuggestInputProps {
  value: string;
  onChange: (next: string) => void;
  onSelectSuggestion: (word: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  inputClassName?: string;
  containerClassName?: string;
  showShortcutBadge?: boolean;
}

export function WordSuggestInput({
  value,
  onChange,
  onSelectSuggestion,
  placeholder = "Nhập từ tiếng Anh cần tra...",
  autoFocus = false,
  inputClassName,
  containerClassName,
  showShortcutBadge = false,
}: WordSuggestInputProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const debouncedQuery = useDebouncedValue(value.trim(), 150);

  const { data: res, isFetching } = useQuery({
    queryKey: ["word-suggest", debouncedQuery.toLowerCase()],
    queryFn: () =>
      apiGet<WordSuggestion[]>(
        `/search/suggest?q=${encodeURIComponent(debouncedQuery)}`,
      ),
    enabled: open && debouncedQuery.length >= 1,
    staleTime: 10 * 60_000,
    retry: 0,
  });

  const suggestions = open && debouncedQuery.length >= 1 ? (res?.data ?? []) : [];
  const showDropdown = open && debouncedQuery.length >= 1 && (suggestions.length > 0 || isFetching);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      const chosen = suggestions[activeIndex].word;
      setOpen(false);
      setActiveIndex(-1);
      onSelectSuggestion(chosen);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={wrapperRef} className={cn("relative", containerClassName)}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#7c8594]" />
        <input
          type="text"
          value={value}
          autoFocus={autoFocus}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={cn(
            "h-11 w-full rounded-xl border-[1.5px] border-[#d5c7ad] bg-[#fffdf8] pl-10 pr-4 text-sm text-[#162032] placeholder:text-[#7c8594] focus:border-[#1b365d] focus:outline-none",
            showShortcutBadge && "pr-14",
            inputClassName,
          )}
        />
        {showShortcutBadge && (
          <kbd className="pointer-events-none absolute right-2.5 hidden rounded-md border border-[#dfd3bc] bg-[#f7f4ec] px-1.5 py-0.5 text-[10px] font-bold text-[#556070] md:inline">
            ⌘K
          </kbd>
        )}
      </div>

      {showDropdown && (
        <div className="absolute right-0 left-0 top-full z-50 mt-1.5 overflow-hidden rounded-2xl border-2 border-[#d5c7ad] bg-[#fffdf8] shadow-[0_18px_40px_-12px_rgba(16,34,61,0.28)]">
          {suggestions.length > 0 ? (
            <ul className="max-h-80 divide-y divide-[#efe7d6] overflow-y-auto py-1">
              {suggestions.map((item, idx) => (
                <li key={item.word}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setOpen(false);
                      setActiveIndex(-1);
                      onSelectSuggestion(item.word);
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition cursor-pointer",
                      activeIndex === idx
                        ? "bg-[#1b365d]/10 text-[#10223d]"
                        : "hover:bg-[#f7f4ec]",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#10223d]">{item.word}</span>
                        {item.phoneticUk && (
                          <span className="font-ipa text-[11px] text-[#8b2635]">
                            {item.phoneticUk}
                          </span>
                        )}
                        {item.partOfSpeech && (
                          <span className="rounded bg-[#1f5666]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#1f5666]">
                            {item.partOfSpeech}
                          </span>
                        )}
                      </div>
                      {item.meaningVi && (
                        <p className="mt-0.5 truncate text-[11px] text-[#1f4e3d]">
                          {item.meaningVi}
                        </p>
                      )}
                    </div>
                    {item.inCurriculum ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#a67c2e]/15 px-2 py-0.5 text-[10px] font-bold text-[#7a5819]">
                        <Sparkles className="h-2.5 w-2.5" /> IELTS
                      </span>
                    ) : (
                      <span className="shrink-0 text-[10px] font-semibold text-[#7c8594]">
                        Tra từ →
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-2 px-4 py-3 text-xs text-[#556070]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1b365d]" />
              Đang tìm gợi ý...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
