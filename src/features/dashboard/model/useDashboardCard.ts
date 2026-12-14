import type { Dagym } from "@/entities/meeting/types";
import { format, isSameMonth, subDays } from "@/shared/lib/date";
import { MEETING_HOURS_PER_SESSION } from "../constants";

export function calculateThisMonthCount(meetings: Dagym[]): number {
  const now = new Date();
  return meetings.filter((meeting) =>
    isSameMonth(new Date(meeting.dateTime), now)
  ).length;
}

export function calculateTotalHours(meetings: Dagym[]): number {
  return calculateThisMonthCount(meetings) * MEETING_HOURS_PER_SESSION;
}

// 달이 바뀌어도 0으로 돌아가지 않게, 전체 완료 기록에서 오늘(또는 어제)부터 거꾸로 이어진 날을 센다
export function calculateStreak(meetings: Dagym[]): number {
  const now = new Date();
  const uniqueDates = new Set(
    meetings.map((m) => format(new Date(m.dateTime)))
  );

  if (uniqueDates.size === 0) return 0;

  const todayStr = format(now);

  let currentCheck = uniqueDates.has(todayStr) ? now : subDays(now, 1);
  let streak = 0;

  while (true) {
    const dateStr = format(currentCheck);
    if (uniqueDates.has(dateStr)) {
      streak++;
      currentCheck = subDays(currentCheck, 1);
    } else {
      break;
    }
  }

  return streak;
}
