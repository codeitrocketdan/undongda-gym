import { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { useModalContext } from "./Modal";

export default function ModalFooter({ children }: { children: ReactNode }) {
  const { size } = useModalContext();

  return (
    <div
      className={cn(
        "modal-footer flex shrink-0 justify-between gap-2",
        size === "sm" ? "mt-8" : "xs:mt-14 mt-6"
      )}
    >
      {children}
    </div>
  );
}
