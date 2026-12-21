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
      // 실패해도 화면은 로그아웃 상태로 정리
      console.error(error);
    }
    resetFavoritesCount();
    queryClient.clear();
    router.push("/");
    router.refresh();
  };
}
