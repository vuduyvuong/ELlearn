"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PersonalizedDailyPlan } from "@/types";
import { cn } from "@/lib/utils";

const STORAGE_PREFIX = "ellearn_daily_checks_";
const listeners = new Set<() => void>();

function subscribeChecks(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function readRawChecks(todayKey: string): string {
  if (typeof window === "undefined" || !todayKey) return "[]";
  try {
    return localStorage.getItem(`${STORAGE_PREFIX}${todayKey}`) || "[]";
  } catch {
    return "[]";
  }
}

export function DailyStudyPlanCard({
  plan,
}: {
  plan?: PersonalizedDailyPlan | null;
}) {
  const todayKey = plan?.todayKey ?? "";
  const rawChecks = useSyncExternalStore(
    subscribeChecks,
    () => readRawChecks(todayKey),
    () => "[]",
  );
  const checkedIds: string[] = (() => {
    try {
      return JSON.parse(rawChecks) as string[];
    } catch {
      return [];
    }
  })();

  const toggleTask = (id: string) => {
    if (!todayKey || typeof window === "undefined") return;
    const next = checkedIds.includes(id)
      ? checkedIds.filter((x) => x !== id)
      : [...checkedIds, id];
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${todayKey}`, JSON.stringify(next));
    } catch {
      // ignore
    }
    listeners.forEach((fn) => fn());
  };

  if (!plan) return null;

  const doneMinutes = plan.todayTasks.reduce((sum, task) => {
    const done = task.doneToday || checkedIds.includes(task.id);
    return sum + (done ? task.estimatedMinutes : 0);
  }, 0);
  const pct = Math.min(
    100,
    Math.round((doneMinutes / Math.max(1, plan.dailyTargetMinutes)) * 100),
  );

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-[#e8dec9] bg-gradient-to-r from-[#1b365d] via-[#173052] to-[#1f4e3d] text-[#fffdf8]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-[#f7e2b5]">
                <Clock className="h-3 w-3" /> Lộ trình 120 phút / ngày
              </span>
              <span className="text-xs text-white/80">
                Streak {plan.streakDays} ngày
              </span>
            </div>
            <CardTitle className="mt-1.5 text-lg text-[#fffdf8] sm:text-xl">
              {plan.learnerHeadlineVi}
            </CardTitle>
            <p className="mt-1 text-xs text-white/85">{plan.senseiAdviceVi}</p>
          </div>
          <div className="shrink-0 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-right backdrop-blur-xs">
            <div className="text-[11px] font-semibold text-[#f7e2b5]">
              Tiến độ hôm nay
            </div>
            <div className="text-xl font-bold text-white">
              {doneMinutes} / {plan.dailyTargetMinutes} phút
            </div>
            <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-[#e4bc69] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        <div className="rounded-xl border border-[#dfd3bc] bg-[#f7f2e5] p-3.5 text-xs text-[#2b3648]">
          <div className="flex items-center gap-1.5 font-bold text-[#1b365d]">
            <CalendarCheck className="h-4 w-4 text-[#8b2635]" />
            Tổng kết hôm qua ({plan.yesterdayRecap.dateKey})
          </div>
          <p className="mt-1 leading-relaxed">{plan.yesterdayRecap.summaryVi}</p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {plan.todayTasks.map((task) => {
            const isDone = task.doneToday || checkedIds.includes(task.id);
            return (
              <div
                key={task.id}
                className={cn(
                  "flex flex-col justify-between rounded-xl border-[1.5px] p-3.5 transition",
                  isDone
                    ? "border-[#1f4e3d]/40 bg-[#1f4e3d]/6"
                    : "border-[#dfd3bc] bg-[#fffdf8] hover:border-[#1b365d]/45",
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={isDone ? "green" : "navy"}>{task.tag}</Badge>
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="flex items-center gap-1 text-[11px] font-semibold text-[#556070] hover:text-[#1f4e3d] cursor-pointer"
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-[#1f4e3d]" />
                      ) : (
                        <Circle className="h-4 w-4 text-[#a99c83]" />
                      )}
                      {task.estimatedMinutes}p
                    </button>
                  </div>
                  <h4
                    className={cn(
                      "mt-2 text-sm font-bold text-[#10223d]",
                      isDone && "line-through opacity-75",
                    )}
                  >
                    {task.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#556070]">
                    {task.subtitle}
                  </p>
                </div>
                <Link
                  href={task.href}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#1b365d] hover:text-[#8b2635]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {task.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
