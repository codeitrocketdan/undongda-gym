"use client";

import { useState } from "react";

import { cn } from "@/shared/lib/cn";
import Button from "@/shared/ui/button/Button";
import Input from "@/shared/ui/input/Input";
import InputField from "@/shared/ui/input/InputFiled";
import PasswordInput from "@/shared/ui/input/PasswordInput";

import { FORM_FIELDS } from "../model/formFields";
import { TEST_ACCOUNT } from "../model/testAccount";
import { useLoginForm } from "../model/useLoginForm";

export const LoginForm = () => {
  const {
    register,
    handleSubmit,
    onSubmit,
    formState: { errors, disabled },
  } = useLoginForm();

  // onSubmit을 직접 부르므로 isSubmitting이 바뀌지 않아 진행 상태를 따로 둠 (연타 방지)
  const [isTestLoggingIn, setIsTestLoggingIn] = useState(false);

  const handleTestLogin = async () => {
    setIsTestLoggingIn(true);
    try {
      await onSubmit(TEST_ACCOUNT);
    } finally {
      setIsTestLoggingIn(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="mb-6 space-y-6 md:space-y-4">
          {FORM_FIELDS.map((field) => (
            <InputField
              key={field.name}
              label={field.label}
              htmlFor={field.name}
              error={errors[field.name]?.message}
              required
            >
              {field.type === "password" ? (
                <PasswordInput
                  id={field.name}
                  placeholder={field.placeholder}
                  error={!!errors[field.name]}
                  register={register(field.name)}
                />
              ) : (
                <Input
                  id={field.name}
                  type={field.type}
                  placeholder={field.placeholder}
                  error={!!errors[field.name]}
                  {...register(field.name)}
                />
              )}
            </InputField>
          ))}
        </div>

        <Button
          type="submit"
          variant="primary"
          isDisabled={disabled || isTestLoggingIn}
        >
          로그인
        </Button>
      </form>

      {/* 폼 밖에 두어 입력칸 검증 없이 테스트 계정으로 바로 로그인 */}
      <Button
        variant="secondary"
        // 둘러보기 버튼이 눈에 띄도록 진한 파란 배경 (진행 중에는 기본 비활성 스타일)
        className={cn(
          "mt-3",
          !isTestLoggingIn && "bg-blue-800 text-white hover:opacity-90"
        )}
        isDisabled={isTestLoggingIn}
        onClick={handleTestLogin}
      >
        테스트 계정으로 둘러보기
      </Button>

      {errors.root && (
        <p className="text-error-100 mt-4 text-center text-sm">
          {errors.root.message}
        </p>
      )}
    </>
  );
};
