"use client";

import { CalendarCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { useJoinedMeetings } from "@/entities/meeting/lib/useJoinedMeetings";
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

  const { data: dagyms = [], isError } = useJoinedMeetings(true, {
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

  return (
    <div className="mb-5 w-full px-6">
      <WeeklyCalendar
        completedDays={completedDays}
        reservedDays={reservedDays}
        // 불러오기 실패 중에는 날짜를 눌러도 "다짐 없음"으로 보이지 않도록 상세를 열지 않음
        onDateClick={(key) => {
          if (!isError) setWeeklySelectedKey(key);
        }}
        headerAction={
          <button
            type="button"
            onClick={modal.open}
            aria-label="월간 달력 열기"
            // flex: 아이콘(svg)이 글자 기준선에 붙어 아래로 처지지 않게
            className="flex cursor-pointer items-center justify-center rounded-full p-1 text-gray-700 hover:bg-gray-100"
          >
            <CalendarCheck size={26} />
          </button>
        }
      />

      {/* 기록이 없는 것과 구분되도록 실패를 알려줌 (다시 시도 버튼은 위의 예약 카드 자리에 있음) */}
      {isError && (
        <p className="mt-2 text-center text-sm text-gray-500">
          기록을 불러오지 못해 달력에 표시할 수 없어요
        </p>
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
              <p className="text-xs-regular -ml-2 rounded-xl bg-gray-100 px-2 py-1">
                날짜를 클릭하면 내 다짐 정보를 볼 수 있어요
              </p>
            </div>
            <Modal.CloseButton className="mb-2" />
          </Modal.Header>
          <Modal.Body>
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
          </Modal.Body>
        </Modal>
      )}
    </div>
  );
}
