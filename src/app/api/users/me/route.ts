// app/api/users/me/route.ts

import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/shared/api/apiError";
import { serverFetcher } from "@/shared/api/serverFetcher";
import { clearAuthCookies } from "@/shared/lib/auth/cookies";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export async function GET() {
  const cookieStore = await cookies();

  const accessToken = cookieStore.get("accessToken")?.value;
  const refreshToken = cookieStore.get("refreshToken")?.value;

  // 토큰이 둘 다 없으면 비로그인 상태(로그아웃/최초방문/세션만료)이므로
  // 백엔드 호출 없이 정상 응답으로 처리 (콘솔에 401 에러가 찍히지 않도록)
  if (!accessToken && !refreshToken) {
    return NextResponse.json(null);
  }

  // 백엔드 API에 유저 정보 첫 요청
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/users/me`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  });

  // accessToken 만료 시 (401) 재갱신 및 재요청 로직
  if (response.status === 401) {
    // refreshToken이 없으면 재발급할 수 없으므로 남은 만료 토큰을 지워 비로그인 상태로 정리
    // (남겨 두면 서버 화면은 로그인으로, 헤더는 비로그인으로 보여 서로 어긋남)
    if (!refreshToken) {
      await clearAuthCookies();
      return NextResponse.json(
        { message: "인증이 만료되었습니다. 다시 로그인해주세요." },
        { status: 401 }
      );
    }

    try {
      // 백엔드에 토큰 재갱신 요청
      const refreshResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/refresh`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ refreshToken }),
        }
      );

      if (!refreshResponse.ok) {
        // 토큰이 거절된 경우(4xx)만 지움. 백엔드 장애(5xx)일 때는 로그인 상태를 유지
        if (refreshResponse.status >= 400 && refreshResponse.status < 500) {
          console.log("리프레시 토큰도 만료되어 쿠키를 삭제합니다.");
          await clearAuthCookies();
        }

        throw new Error(`액세스 토큰 재발급에 실패했습니다.`);
      }

      const data = await refreshResponse.json();

      // 토큰 재갱신 성공 후 백엔드에 유저 정보 재요청
      const retryResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/users/me`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${data.accessToken}`,
          },
        }
      );

      if (!retryResponse.ok) {
        return NextResponse.json(
          { message: "재요청 유저 조회 실패" },
          { status: retryResponse.status }
        );
      }

      const user = await retryResponse.json();

      // 새로운 응답 객체를 만들고 브라우저 쿠키 직접 설정
      const nextResponse = NextResponse.json(user);

      nextResponse.cookies.set("accessToken", data.accessToken, {
        ...COOKIE_OPTIONS,
        // maxAge는 초 단위 (15분). 1000을 곱하면 약 10일이 되어 만료된 토큰이 쿠키에 남는다
        maxAge: 60 * 15,
      });

      if (data.refreshToken) {
        nextResponse.cookies.set("refreshToken", data.refreshToken, {
          ...COOKIE_OPTIONS,
          maxAge: 60 * 60 * 24 * 7,
        });
      }

      return nextResponse;
    } catch (error) {
      console.error(error);
      return NextResponse.json(
        { message: "인증이 만료되었습니다. 다시 로그인해주세요." },
        { status: 401 }
      );
    }
  }

  // 첫 번째 요청이 401이 아니면서 실패했을 경우 처리 (예: 500, 404 등)
  if (!response.ok) {
    return NextResponse.json(
      { message: "유저 조회 실패" },
      { status: response.status }
    );
  }

  // 첫 번째 요청이 한 번에 성공했을 경우 바로 반환
  const user = await response.json();
  return NextResponse.json(user);
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const data = await serverFetcher.patch("/users/me", body);
    return NextResponse.json(data);
  } catch (error) {
    return apiError(request, error);
  }
}
