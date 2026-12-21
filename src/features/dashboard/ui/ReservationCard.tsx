"use client";
import { AlertCircle, RotateCw } from "lucide-react";
import Image from "next/image";
import { getNextDagym } from "@/entities/meeting/lib/getNextDagym";
import { useJoinedMeetings } from "@/entities/meeting/lib/useJoinedMeetings";
import characterDumbbell from "@/shared/assets/images/character_dumbbell.png";
import { cn } from "@/shared/lib/cn";
import { DATE_FORMAT, format } from "@/shared/lib/date";
import { formatRegion } from "@/shared/lib/formatRegion";
import Skeleton from "@/shared/ui/skeleton/Skeleton";

export default function ReservationCard({ isLogin }: { isLogin: boolean }) {
  const {
    data: dagyms = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useJoinedMeetings(isLogin, {
    select: (res) => res.data,
  });
  const nextDagym = getNextDagym(dagyms);

  if (isLoading) return <ReservationCardSkeleton />;
  // 불러오기 실패를 "예약 없음"과 구분해서 알려줌.
  // 통계·캘린더도 같은 요청을 쓰므로 여기 버튼 하나로 함께 다시 불러온다.
  if (isError)
    return (
      <ReservationCardError isRetrying={isFetching} onRetry={() => refetch()} />
    );
  if (!nextDagym) return null;

  const regionLabel =
    nextDagym.region === "지점 외 장소"
      ? formatRegion(nextDagym.region, nextDagym.address)
      : `${nextDagym.region}점`;

  return (
    <div className="inner">
      {/* 오른쪽에 캐릭터가 서 있는 자리만큼 글자 영역을 비워 둠 (PC는 캐릭터가 없어 기본 여백) */}
      <div className="xs:pr-30 relative w-full rounded-xl bg-white p-6 pr-24 shadow-lg lg:pr-6">
        {/* 캐릭터 전체가 보이게 오른쪽 아래에 세움 (272x288 원본을 줄여 표시)
            PC는 왼쪽 배너에도 캐릭터가 있어 산만하지 않도록 숨김 */}
        <Image
          src={characterDumbbell}
          alt=""
          width={83}
          height={88}
          preload
          fetchPriority="high"
          className="xs:right-4 xs:h-22 pointer-events-none absolute right-3 bottom-3 h-18 w-auto lg:hidden"
        />
        <div className="mb-2 flex items-center gap-2">
          <span className="text-sm font-black text-gray-800">예약된 다짐</span>
          <span className="color-slate-800 rounded-xl bg-slate-200 px-2 py-1 text-sm">
            {nextDagym.type}
          </span>
        </div>
        <div className="xs:flex-row xs:items-center flex flex-col items-start gap-x-2">
          <p className="flex flex-row flex-wrap items-center gap-x-2 text-lg font-black">
            <span>{regionLabel}</span>
            <span>
              {format(nextDagym.dateTime, DATE_FORMAT.TIME)} ~
              {format(nextDagym.dateTime, DATE_FORMAT.TIME_END)}
            </span>
            <span className="text-sm font-medium">
              {format(nextDagym.dateTime, DATE_FORMAT.DATE_WITH_DAY)}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

function ReservationCardError({
  isRetrying,
  onRetry,
}: {
  isRetrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="inner">
      <div
        role="alert"
        className="flex w-full flex-col items-start gap-3 rounded-xl bg-white p-6 shadow-lg xs:flex-row xs:items-center xs:justify-between"
      >
        <div className="flex items-start gap-2">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
          <div>
            <p className="text-base font-bold text-gray-900">
              다짐 기록을 불러오지 못했어요
            </p>
            <p className="text-sm text-gray-500">잠시 후 다시 시도해 주세요</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-default disabled:opacity-60"
        >
          <RotateCw className={cn("h-4 w-4", isRetrying && "animate-spin")} />
          {isRetrying ? "불러오는 중" : "다시 시도"}
        </button>
      </div>
    </div>
  );
}

function ReservationCardSkeleton() {
  return (
    <div className="inner">
      <div className="xs:pr-30 w-full rounded-xl bg-white p-6 pr-24 shadow-lg lg:pr-6">
        <div className="mb-2 flex items-center gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-6 w-14 rounded-xl" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    </div>
  );
}
