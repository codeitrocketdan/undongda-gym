"use client";
import { useJoinedMeetings } from "@/entities/meeting/lib/useJoinedMeetings";
import Skeleton from "@/shared/ui/skeleton/Skeleton";
import {
  calculateStreak,
  calculateThisMonthCount,
  calculateTotalHours,
} from "../model/useDashboardCard";
import { DashboardCard } from "./DashboardCard";

export default function DashboardCardSection({
  isLogin,
}: {
  isLogin: boolean;
}) {
  const {
    data: completedMeetings = [],
    isLoading,
    isError,
  } = useJoinedMeetings(isLogin, {
    select: (res) =>
      res.data.filter((dagym) => dagym.isCompleted && !!dagym.confirmedAt),
  });

  // 불러오기 실패 시 0을 보여주면 "기록이 없는 계정"으로 오해하므로 "-"로 표시하고 단위는 숨김
  // (안내 문구와 다시 시도 버튼은 위의 예약 카드 자리에 있음)
  const streak = isError ? "-" : calculateStreak(completedMeetings);
  const thisMonthCount = isError
    ? "-"
    : calculateThisMonthCount(completedMeetings);
  const totalHours = isError ? "-" : calculateTotalHours(completedMeetings);

  if (isLoading) {
    return (
      <div className="inner flex justify-between gap-2 md:flex-row md:gap-4">
        <DashboardCardSkeleton />
        <DashboardCardSkeleton />
        <DashboardCardSkeleton />
      </div>
    );
  }

  return (
    <div className="inner flex justify-between gap-2 md:flex-row md:gap-4">
      <DashboardCard
        type="streak"
        title="연속 다짐"
        value={streak}
        unit={isError ? "" : "일 째"}
      />

      <DashboardCard
        type="count"
        title="다짐 횟수"
        value={thisMonthCount}
        unit={isError ? "" : "회"}
      />

      <DashboardCard
        type="time"
        title="다짐 시간"
        value={totalHours}
        unit={isError ? "" : "시간"}
      />
    </div>
  );
}

// 실제 카드(DashboardCard)와 같은 배치로 맞춤
// (최소 너비 240px를 3개 두면 모바일에서 화면 밖으로 밀려 페이지가 옆으로 넓어짐)
function DashboardCardSkeleton() {
  return (
    <div className="xs:flex-row flex w-full min-w-0 flex-col items-center gap-2 rounded-2xl bg-white p-2 shadow-xs md:gap-4 md:p-4 lg:flex-col lg:items-start lg:gap-2">
      <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />

      <div className="flex w-full min-w-0 flex-col items-center gap-2 xs:items-start">
        <Skeleton className="h-4 w-full max-w-16" />
        <Skeleton className="h-7 w-full max-w-24" />
      </div>
    </div>
  );
}
