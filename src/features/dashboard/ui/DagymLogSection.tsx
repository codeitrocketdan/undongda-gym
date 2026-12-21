"use client";

import { AlertCircle, CalendarCheck, RotateCw } from "lucide-react";
import { useMemo, useState } from "react";
import { useJoinedMeetings } from "@/entities/meeting/lib/useJoinedMeetings";
import { cn } from "@/shared/lib/cn";
import { format } from "@/shared/lib/date";
import { MonthlyCalendar, WeeklyCalendar } from "@/shared/ui/calendar";
import { Modal, useModal } from "@/shared/ui/modal";
import DagymBottomSheet from "./DagymBottomSheet";
import DagymDetailPanel from "./DagymDetailPanel";

export default function MainContent() {
  const modal = useModal();
  const [weeklySelectedKey, setWeeklySelectedKey] = useState<string | null>(
    null
  );

  const {
    data: dagyms = [],
    isError,
    isFetching,
    refetch,
  } = useJoinedMeetings(true, {
    select: (res) => res.data,
  });

  const completedDays = useMemo(
    () =>
      new Set(
        dagyms
          .filter((dagym) => dagym.isCompleted && !!dagym.confirmedAt)
          .map((dagym) => format(new Date(dagym.dateTime)))
      ),
    [dagyms]
  );

  const reservedDays = useMemo(
    () => new Set(dagyms.map((dagym) => format(new Date(dagym.dateTime)))),
    [dagyms]
  );

  const weeklyDagyms = useMemo(
    () =>
      weeklySelectedKey
        ? dagyms.filter(
            (dagym) => format(new Date(dagym.dateTime)) === weeklySelectedKey
          )
        : [],
    [weeklySelectedKey, dagyms]
  );

  const monthlyButton = (
    <button
      type="button"
      onClick={modal.open}
      aria-label="월간 달력 열기"
      // flex: 아이콘(svg)이 글자 기준선에 붙어 아래로 처지지 않게
      className="flex cursor-pointer items-center justify-center rounded-full p-1 text-gray-700 hover:bg-gray-100"
    >
      <CalendarCheck size={26} />
    </button>
  );

  return (
    <div className="mb-5 w-full px-6">
      {isError ? (
        // 불러오기 실패 시 빈 달력 대신 안내 표시
        <div className="w-full">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-800">다짐 기록</h2>
            {monthlyButton}
          </div>
          {/* 정상 달력 상자와 비슷한 높이 */}
          <div className="flex min-h-46 items-center justify-center rounded-2xl bg-white px-4 py-4">
            <LoadErrorMessage />
          </div>
        </div>
      ) : (
        <WeeklyCalendar
          completedDays={completedDays}
          reservedDays={reservedDays}
          onDateClick={(key) => setWeeklySelectedKey(key)}
          headerAction={monthlyButton}
        />
      )}

      {weeklySelectedKey && (
        <DagymBottomSheet
          selectedDateKey={weeklySelectedKey}
          dagyms={weeklyDagyms}
          onClose={() => setWeeklySelectedKey(null)}
        />
      )}

      {modal.isOpen && (
        <Modal onClose={modal.close}>
          <Modal.Header className="mb-4 flex-row items-start justify-between">
            <div>
              <h2 className="text-base-bold">나의 다짐 기록</h2>
              {!isError && (
                <p className="text-xs-regular -ml-2 rounded-xl bg-gray-100 px-2 py-1">
                  날짜를 클릭하면 내 다짐 정보를 볼 수 있어요
                </p>
              )}
            </div>
            <Modal.CloseButton className="mb-2" />
          </Modal.Header>
          <Modal.Body>
            {isError ? (
              <div className="flex flex-col items-center gap-4 py-10">
                <LoadErrorMessage />
                <button
                  type="button"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-default disabled:opacity-60"
                >
                  <RotateCw
                    className={cn("h-4 w-4", isFetching && "animate-spin")}
                  />
                  {isFetching ? "불러오는 중" : "다시 시도"}
                </button>
              </div>
            ) : (
              <MonthlyCalendar
                completedDays={completedDays}
                reservedDays={reservedDays}
                renderDetail={({ selectedDateKey, isActive, onBack }) => (
                  <DagymDetailPanel
                    selectedDateKey={selectedDateKey}
                    dagyms={dagyms.filter(
                      (dagym) =>
                        selectedDateKey &&
                        format(new Date(dagym.dateTime)) === selectedDateKey
                    )}
                    onBack={onBack}
                    isActive={isActive}
                  />
                )}
              />
            )}
          </Modal.Body>
        </Modal>
      )}
    </div>
  );
}

// 달력 자리에 보여주는 불러오기 실패 안내
function LoadErrorMessage() {
  return (
    <p
      role="alert"
      className="flex items-center gap-1.5 text-center text-sm break-keep text-gray-600"
    >
      <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
      기록을 불러오지 못했어요
    </p>
  );
}
