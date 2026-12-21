import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { serverFetcher } from "@/shared/api/serverFetcher";
import { ApiError } from "@/shared/api/types";
import { AUTH_HINT_COOKIE } from "@/shared/lib/auth/authHint";
import { clearAuthCookies } from "@/shared/lib/auth/cookies";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get("refreshToken")?.value;

    if (!refreshToken) {
      const response = NextResponse.json(
        { message: "이미 로그아웃된 상태입니다." },
        { status: 200 }
      );
      response.cookies.delete("accessToken");
      response.cookies.delete("refreshToken");
      response.cookies.delete(AUTH_HINT_COOKIE);
      return response;
    }

    // 백엔드 세션/DB에서 해당 refreshToken 무효화 요청
    await serverFetcher.post("/auth/logout", {
      refreshToken,
    });

    const response = NextResponse.json(
      { message: "로그아웃에 성공하셨습니다." },
      { status: 200 }
    );

    await clearAuthCookies();

    return response;
  } catch (error) {
    console.error("Logout Error", error);

    // 백엔드 무효화에 실패해도 이 브라우저에서는 로그아웃되도록 쿠키는 지운다
    // (남겨 두면 화면은 로그인 상태로 남고 다시 로그아웃할 수도 없음)
    await clearAuthCookies();

    // 백엔드 서버 에러 핸들링
    if (error instanceof ApiError) {
      return NextResponse.json(
        { message: error.message || "로그아웃 처리에 실패하셨습니다." },
        { status: error.status || 401 }
      );
    }

    return NextResponse.json(
      { message: "서버 에러가 발생했습니다." },
      { status: 500 }
    );
  }
}
