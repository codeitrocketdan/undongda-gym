"use client";

import { ArrowUpToLine } from "lucide-react";
import IconButton from "@/shared/ui/button/IconButton";

export default function ScrollToTopButton() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    // 추후에 게시글 무한스크롤할 때 해당 버튼 호출해서 사용해주세요.
    // 배경: gray-100에 투명도 70% (뒤 콘텐츠 위에서도 버튼 영역이 보이게)
    <IconButton
      onClick={scrollToTop}
      size="md"
      ariaLabel="최상단으로 이동"
      className="bg-gray-100/70"
    >
      <ArrowUpToLine />
    </IconButton>
  );
}
