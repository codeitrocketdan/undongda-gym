"use client";

import { useMemo, useState } from "react";
import {
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "@/shared/lib/date";

// 월간: 이번 달 기준 앞뒤 2달
const MAX_RANGE = 2;
// 주간: 이번 주 기준 앞뒤 4주
export const WEEK_RANGE = 4;

type CalendarType = "week" | "month";

export function useCalendar(TODAY: Date, type: CalendarType = "week") {
  const initialStart = useMemo(() => {
    return type === "week"
      ? startOfWeek(TODAY, { weekStartsOn: 0 })
      : startOfMonth(TODAY);
  }, [TODAY, type]);

  // 월이 바뀌어도 끊기지 않게, 오늘이 속한 주(월) 기준으로 앞뒤 같은 수만큼 보여준다
  const range = type === "week" ? WEEK_RANGE : MAX_RANGE;
  const prevRange = range;
  const nextRange = range;
  const initialActiveIndex = range;

  const calendarSlides = useMemo(() => {
    const slides = [];
    for (let i = -prevRange; i <= nextRange; i++) {
      const baseDate =
        type === "week"
          ? addWeeks(initialStart, i)
          : addMonths(initialStart, i);

      const startDate =
        type === "week"
          ? startOfWeek(baseDate, { weekStartsOn: 0 })
          : startOfMonth(baseDate);
      const endDate =
        type === "week"
          ? endOfWeek(baseDate, { weekStartsOn: 0 })
          : endOfMonth(baseDate);

      const gridStart =
        type === "week"
          ? startDate
          : startOfWeek(startDate, { weekStartsOn: 0 });
      const gridEnd =
        type === "week" ? endDate : endOfWeek(endDate, { weekStartsOn: 0 });

      const days = [];
      const current = new Date(gridStart);
      while (current <= gridEnd) {
        days.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }

      slides.push({
        id: format(baseDate, type === "week" ? "yyyy-II" : "yyyy-MM"),
        baseDate,
        days,
      });
    }
    return slides;
  }, [initialStart, type, prevRange, nextRange]);

  const [activeIndex, setActiveIndex] = useState(initialActiveIndex);
  const [selectedDate, setSelectedDate] = useState(() => TODAY);

  const currentStart = calendarSlides[activeIndex]?.baseDate || initialStart;
  const canMovePrev = activeIndex > 0;
  const canMoveNext = activeIndex < calendarSlides.length - 1;

  return {
    calendarSlides,
    currentStart,
    activeIndex,
    setActiveIndex,
    selectedDate,
    setSelectedDate,
    canMovePrev,
    canMoveNext,
  };
}
