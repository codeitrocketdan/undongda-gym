"use client";
import { Pencil } from "lucide-react";
import Image from "next/image";
import { Fragment } from "react";
import avatar from "@/shared/assets/images/avatar.svg";
import { useUser } from "@/shared/hooks/useUser";
import { useLogout } from "@/shared/ui/header/useLogout";
import { ProfileModal, useModal } from "@/shared/ui/modal";
import Skeleton from "@/shared/ui/skeleton/Skeleton";

export default function ProfileSection() {
  const logout = useLogout();
  const { user: profile, isLoading, isError } = useUser();
  const editModal = useModal();

  if (isError) {
    return (
      <div className="gradient-blue-light flex flex-row gap-6 rounded-2xl border border-blue-300 p-4 md:rounded-3xl md:p-6 lg:flex-col lg:items-center lg:justify-center lg:gap-4 lg:px-10 lg:py-8">
        <p className="text-sm text-slate-400">불러오는 중 문제가 발생했어요</p>
      </div>
    );
  }

  if (isLoading || !profile) {
    return (
      <div className="gradient-blue-light relative flex flex-row gap-6 rounded-2xl border border-blue-300 p-4 md:rounded-3xl md:p-6 lg:flex-col lg:items-center lg:justify-center lg:gap-4 lg:px-10 lg:py-8">
        <Skeleton className="h-20 w-20 shrink-0 rounded-full md:h-28 md:w-28" />
        <div className="flex flex-col justify-center gap-2 lg:items-center">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-7 w-36 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    // pb-10: 로그아웃 버튼 자리
    <div className="gradient-blue-light relative flex flex-row gap-4 rounded-2xl border border-blue-300 p-4 pb-10 md:gap-6 md:rounded-3xl md:p-6 lg:flex-col lg:items-center lg:justify-center lg:gap-4 lg:px-8 lg:py-8">
      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white md:h-28 md:w-28">
        {profile.image ? (
          <Image
            src={profile.image}
            alt={profile.name}
            fill
            className="object-cover"
          />
        ) : (
          <Image src={avatar} alt="기본 이미지" fill className="object-cover" />
        )}
      </div>
      <div className="flex min-w-0 flex-col justify-center lg:items-center">
        <div className="px-3 py-1.5">
          <span className="md:text-lg-semibold text-base-semibold">
            {profile.name}
          </span>
          <button
            type="button"
            onClick={editModal.open}
            className="ml-1.5 text-slate-400 hover:cursor-pointer hover:text-slate-600"
          >
            <Pencil className="h-3 w-3" />
          </button>
        </div>
        <div className="rounded-2xl bg-blue-200 px-3 py-1.5">
          {/* 긴 이메일은 @ 앞에서 줄바꿈, 그래도 넘치면 글자 단위로 */}
          <span className="lg:text-sm-medium text-slate-600 wrap-anywhere">
            <EmailText email={profile.email} />
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={logout}
        className="absolute right-4 bottom-4 text-sm text-slate-400 underline hover:cursor-pointer hover:text-slate-600 lg:bottom-1"
      >
        로그아웃
      </button>
      {editModal.isOpen && (
        <ProfileModal
          mode="edit"
          initialName={profile.name}
          initialEmail={profile.email}
          initialImage={profile.image ?? null}
          onClose={editModal.close}
        />
      )}
    </div>
  );
}

// @ 앞과 아이디 부분의 . 앞을 줄바꿈 가능한 위치로 지정 (도메인은 붙여 둠)
function EmailText({ email }: { email: string }) {
  const at = email.lastIndexOf("@");
  const local = at < 0 ? email : email.slice(0, at);
  const domain = at < 0 ? "" : email.slice(at);
  const parts = [...local.split(/(?=\.)/), domain].filter(Boolean);
  return parts.map((part, i) => (
    <Fragment key={`${i}-${part}`}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}
