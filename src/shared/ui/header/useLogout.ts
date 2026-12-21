"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { clientFetcher } from "@/shared/api/clientFetcher";
import { resetFavoritesCount } from "@/shared/hooks/useNewFavoritesCount";

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return async () => {
    try {
      await clientFetcher.post("/api/auth/logout");
    } catch (error) {
      // 서버가 실패를 알려도 쿠키는 지워졌으므로 화면도 로그아웃 상태로 정리
      console.error(error);
    }
    resetFavoritesCount();
    queryClient.clear();
    router.push("/");
    router.refresh();
  };
}
