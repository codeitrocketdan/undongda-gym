"use client";
import {
  MEETING_CATEGORY_TABS,
  MeetingCategory,
  useMeetingCategoryTab,
} from "@/shared/hooks/useMeetingCategoryTab";
import { cn } from "@/shared/lib/cn";

// 두 카테고리의 차이를 처음 보는 사람도 알 수 있게 선택된 탭의 설명을 한 줄 보여줌
const CATEGORY_DESCRIPTION: Record<MeetingCategory, string> = {
  정규수업: "센터가 운영하는 수업이에요",
  다모여짐: "회원이 직접 만드는 운동 모임이에요",
};

// 서로 다른 두 목록을 오가는 세그먼트 버튼 (한 테두리 안에 두 칸, 선택된 칸만 강조)
export default function MeetingCategoryTabs({
  className,
}: {
  className?: string;
}) {
  const { tab, setTab } = useMeetingCategoryTab();

  return (
    <div className={cn("mb-6 flex flex-col items-center gap-3", className)}>
      <div
        role="tablist"
        aria-label="다짐 종류"
        className="grid w-full grid-cols-2 rounded-full border border-gray-300 bg-white md:w-96"
      >
        {MEETING_CATEGORY_TABS.map(({ id, name }) => {
          const isActive = tab === name;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setTab(name)}
              className={cn(
                // -m-px: 선택된 칸의 테두리가 바깥 테두리 위에 겹치도록
                "-m-px cursor-pointer rounded-full border py-2.5 text-base transition-colors duration-200",
                isActive
                  ? "border-blue-500 bg-blue-50 font-semibold text-blue-600"
                  : "border-transparent font-medium text-gray-500 hover:text-gray-700"
              )}
            >
              {name}
            </button>
          );
        })}
      </div>
      <p className="text-[13px] font-normal text-gray-500">
        {CATEGORY_DESCRIPTION[tab]}
      </p>
    </div>
  );
}
