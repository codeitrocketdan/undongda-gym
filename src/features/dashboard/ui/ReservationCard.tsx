"use client";
import Image from "next/image";
import { getNextDagym } from "@/entities/meeting/lib/getNextDagym";
import { useJoinedMeetings } from "@/entities/meeting/lib/useJoinedMeetings";
import characterDumbbell from "@/shared/assets/images/character_dumbbell.png";
import { DATE_FORMAT, format } from "@/shared/lib/date";
import { formatRegion } from "@/shared/lib/formatRegion";
import Skeleton from "@/shared/ui/skeleton/Skeleton";

export default function ReservationCard({ isLogin }: { isLogin: boolean }) {
  const { data: dagyms = [], isLoading } = useJoinedMeetings(isLogin, {
    select: (res) => res.data,
  });
  const nextDagym = getNextDagym(dagyms);

  if (isLoading) return <ReservationCardSkeleton />;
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
