"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { ReactNode, useRef, useState } from "react";
import type { Swiper as SwiperType } from "swiper";
import { cn } from "@/shared/lib/cn";
import { DATE_FORMAT, format } from "@/shared/lib/date";
import "swiper/css";
import { Swiper, SwiperSlide } from "swiper/react";

import DayItem from "./DayItem";
import { useCalendar } from "./useCalendar";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 주의 수요일이 속한 달·주차로 표시 (월이 걸친 주는 더 많은 날이 속한 달로)
function getWeekLabel(weekStart: Date) {
  const wednesday = new Date(weekStart);
  wednesday.setDate(weekStart.getDate() + 3);
  return `${wednesday.getMonth() + 1}월 ${Math.ceil(wednesday.getDate() / 7)}주차`;
}

interface WeeklyCalendarProps {
  completedDays?: Set<string>;
  reservedDays?: Set<string>;
  onDateClick?: (dateKey: string) => void;
  today?: Date;
  /** 제목 줄 오른쪽에 둘 요소 (예: 월간 달력 열기 버튼) */
  headerAction?: ReactNode;
}

export default function WeeklyCalendar({
  completedDays = new Set(),
  reservedDays = new Set(),
  onDateClick,
  today: todayProp,
  headerAction,
}: WeeklyCalendarProps) {
  const pickerType = "week";
  const swiperRef = useRef<SwiperType | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  // 렌더링마다 새 Date가 들어가 주 슬라이드가 다시 계산되지 않도록 첫 값으로 고정
  const [today] = useState(() => todayProp ?? new Date());
  const todayKey = format(today, DATE_FORMAT.DATE);

  const {
    calendarSlides,
    activeIndex,
    setActiveIndex,
    canMovePrev,
    canMoveNext,
  } = useCalendar(today, pickerType);
  // 처음 보여주는 슬라이드가 이번 주
  const [thisWeekIndex] = useState(activeIndex);

  const currentSlide = calendarSlides[activeIndex];

  const handleDaySelect = (date: Date) => {
    const key = format(date);
    if (completedDays.has(key) || reservedDays.has(key)) {
      setSelectedDateKey(key);
      onDateClick?.(key);
    }
  };

  const moveTo = (index: number) => swiperRef.current?.slideTo(index);

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">다짐 기록</h2>
        <div className="flex items-center gap-2">
          {/* 다른 주를 보고 있을 때만 이번 주로 돌아가는 버튼을 보여줌 */}
          {activeIndex !== thisWeekIndex && (
            <button
              type="button"
              onClick={() => moveTo(thisWeekIndex)}
              // 높이를 고정하고 글자 줄 높이를 없애 옆 아이콘과 세로 중앙이 맞도록
              className="inline-flex h-7 cursor-pointer items-center rounded-full border border-gray-300 px-3 text-xs leading-none font-medium text-gray-600 hover:bg-gray-50"
            >
              이번 주 보기
            </button>
          )}
          {headerAction}
        </div>
      </div>

      <div className="rounded-2xl bg-white px-2 py-4">
        {/* 주 이동: 화살표·주차 표시로 넘길 수 있다는 걸 알려줌 (스와이프도 가능) */}
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => swiperRef.current?.slidePrev()}
            disabled={!canMovePrev}
            aria-label="이전 주"
            className="cursor-pointer rounded-full p-1.5 text-gray-600 hover:bg-gray-100 disabled:cursor-default disabled:text-gray-300 disabled:hover:bg-transparent"
          >
            <ChevronLeft size={20} />
          </button>
          <span className="text-base font-semibold text-gray-800">
            {currentSlide && getWeekLabel(currentSlide.baseDate)}
          </span>
          <button
            type="button"
            onClick={() => swiperRef.current?.slideNext()}
            disabled={!canMoveNext}
            aria-label="다음 주"
            className="cursor-pointer rounded-full p-1.5 text-gray-600 hover:bg-gray-100 disabled:cursor-default disabled:text-gray-300 disabled:hover:bg-transparent"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="mb-3 grid grid-cols-7 border-b-2 border-gray-100 pb-1 text-center">
          {WEEKDAYS.map((day) => (
            <span key={day} className="text-[12px] font-medium text-gray-400">
              {day}
            </span>
          ))}
        </div>
        <Swiper
          onSwiper={(swiper) => (swiperRef.current = swiper)}
          initialSlide={activeIndex}
          slidesPerView={1}
          centeredSlides
          onSlideChange={(s) => setActiveIndex(s.activeIndex)}
          className="w-full"
        >
          {calendarSlides.map((slide) => (
            <SwiperSlide key={slide.id}>
              <div className="grid grid-cols-7 justify-items-center">
                {slide.days.map((date) => {
                  const dateKey = format(date, DATE_FORMAT.DATE);
                  const isDone = completedDays.has(dateKey);
                  const isReserved = reservedDays.has(dateKey);

                  return (
                    <div key={dateKey} className="w-full">
                      <DayItem
                        day={{
                          date,
                          dateKey,
                          dayNumber: format(date, DATE_FORMAT.DAY),
                        }}
                        isSelected={selectedDateKey === dateKey}
                        onSelect={handleDaySelect}
                        isDone={isDone}
                        isReserved={isReserved}
                        isToday={dateKey === todayKey}
                        pickerType={pickerType}
                      />
                    </div>
                  );
                })}
              </div>
            </SwiperSlide>
          ))}
        </Swiper>

        {/* 현재 위치 점 표시 */}
        <div className="mt-4 flex justify-center gap-1.5" aria-hidden>
          {calendarSlides.map((slide, index) => (
            <span
              key={slide.id}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                index === activeIndex ? "w-4 bg-blue-500" : "w-1.5 bg-gray-300"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
