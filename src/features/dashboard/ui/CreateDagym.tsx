"use client";
import dynamic from "next/dynamic";
import { useMeetingCategoryTab } from "@/shared/hooks/useMeetingCategoryTab";
import CreateButton from "@/shared/ui/button/CreateButton";
import { useModal } from "@/shared/ui/modal";

const CreateDagymForm = dynamic(
  () => import("@/features/create-dagym/ui/CreateDagymForm"),
  { ssr: false }
);
const LoginModal = dynamic(() => import("@/shared/ui/modal/LoginModal"), {
  ssr: false,
});

export default function CreateDagym({ isLogin }: { isLogin: boolean }) {
  const modal = useModal();
  const loginModal = useModal();
  const { setTab } = useMeetingCategoryTab();

  const handleOpenModal = () => {
    if (!isLogin) {
      loginModal.open();
      return;
    }
    modal.open();
  };

  return (
    <>
      <CreateButton onClick={handleOpenModal}>다짐 만들기</CreateButton>
      {modal.isOpen && (
        <CreateDagymForm
          onClose={modal.close}
          // 회원이 만드는 다짐은 모두 다모여짐이라, 만든 뒤 그 탭으로 옮겨 바로 보이게 함
          onCreated={() => setTab("다모여짐")}
        />
      )}
      {loginModal.isOpen && <LoginModal onClose={loginModal.close} />}
    </>
  );
}
