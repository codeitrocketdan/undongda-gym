import { clientFetcher } from "@/shared/api/clientFetcher";
import type { Dagym } from "./types";

export interface JoinedMeetingsResponse {
  data: Dagym[];
}

interface JoinedMeetingsPage extends JoinedMeetingsResponse {
  hasMore: boolean;
  nextCursor: string | null;
}

// 백엔드 한 번 조회 상한 (기본값은 10)
const PAGE_SIZE = 50;

// "use client" 파일이 아닌 여기 둬서 서버 컴포넌트에서도 값 그대로 import할 수 있게 한다.
// useJoinedMeetings.ts(use client)에 있으면 서버 컴포넌트에서 import 시 실제 배열이 아닌
// client reference로 대체돼 react-query가 "queryKey needs to be an Array" 에러를 던진다.
export const JOINED_MEETINGS_QUERY_KEY = ["joinedDagyms"] as const;

// 조건에 맞는 목록을 끝까지 이어 받는다 (커서 기반)
async function fetchAllPages(params: Record<string, string>) {
  const items: Dagym[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({
      ...params,
      size: String(PAGE_SIZE),
      ...(cursor && { cursor }),
    });
    const page: JoinedMeetingsPage =
      await clientFetcher.get<JoinedMeetingsPage>(
        `/api/users/me/meetings?${query}`
      );
    items.push(...page.data);
    cursor = page.hasMore ? page.nextCursor : null;
  } while (cursor);
  return items;
}

// 기본 조회(최신 날짜순 10개)로는 앞으로의 예약만 잔뜩 오고 지난 완료 기록이 빠진다.
// 그래서 완료된 것(최근순)과 예정된 것(가까운순)을 나눠 동시에 받아 합친다.
export async function fetchJoinedMeetings(): Promise<JoinedMeetingsResponse> {
  const [completed, upcoming] = await Promise.all([
    fetchAllPages({ completed: "true", sortBy: "dateTime", sortOrder: "desc" }),
    fetchAllPages({ completed: "false", sortBy: "dateTime", sortOrder: "asc" }),
  ]);
  return { data: [...completed, ...upcoming] };
}
