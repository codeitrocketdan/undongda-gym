import Image from "next/image";

interface SubPageHeaderProps {
  imageSrc: string;
  imageAlt?: string;
  title: string;
  description: string;
}

export default function SubPageHeader({
  imageSrc,
  imageAlt = "",
  title,
  description,
}: SubPageHeaderProps) {
  return (
    <div className="flex items-center gap-3 md:gap-6.5">
      <Image
        src={imageSrc}
        alt={imageAlt}
        width={96}
        height={96}
        className="h-16 w-16 shrink-0 object-contain md:h-18 md:w-18"
      />
      {/* 좁은 화면에서 설명이 길면 다음 줄로 넘김 (줄바꿈을 막으면 페이지 전체가 옆으로 넓어짐)
          break-keep: 한글 단어 중간에서 끊기지 않게 */}
      <div className="flex min-w-0 flex-col gap-0.5 break-keep">
        <p className="text-lg-semibold md:text-2xl-semibold text-gray-900">
          {title}
        </p>
        <p className="text-base-medium text-slate-500">{description}</p>
      </div>
    </div>
  );
}
