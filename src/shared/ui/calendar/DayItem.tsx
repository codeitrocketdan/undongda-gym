import React from "react";
import { cn } from "@/shared/lib/cn";

type DayItemProps = {
  day: {
    date: Date;
    dateKey: string;
    dayNumber: string;
  };

  isSelected: boolean;
  isDone: boolean;
  isReserved: boolean;
  isToday?: boolean;

  onSelect: (date: Date) => void;
  pickerType: string;
};

function DayItem({
  day,
  isSelected,
  isDone,
  isReserved,
  isToday = false,
  onSelect,
  pickerType,
}: DayItemProps) {
  // 오늘: 동그란 테두리 (완료한 날이면 파란 원 바깥에 테두리)
  const todayClass = isToday
    ? isDone
      ? "ring-2 ring-blue-300 ring-offset-1"
      : "border-2 border-blue-500 font-bold text-blue-600"
    : "";

  return (
    <button
      type="button"
      onClick={() => onSelect(day.date)}
      className={`group flex w-full flex-col items-center ${isDone || isReserved ? "cursor-pointer" : "cursor-default"}`}
      aria-label={day.dateKey}
      aria-pressed={isSelected}
    >
      <div
        className={`relative flex items-center justify-center p-2.5 transition-all`}
      >
        {isReserved && (
          <div
            className={`absolute h-1.5 w-1.5 rounded-full bg-blue-700 ${pickerType === "week" || isDone ? "top-0" : "top-1"}`}
          />
        )}
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full text-center text-gray-600",
            isDone && "bg-blue-500 font-bold text-white",
            todayClass
          )}
          aria-current={isToday ? "date" : undefined}
        >
          {day.dayNumber}
        </div>
      </div>
    </button>
  );
}

export default React.memo(DayItem);
