import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_HINT_COOKIE,
  AUTH_HINT_COOKIE_OPTIONS,
} from "@/shared/lib/auth/authHint";

// 로그인해야 접근 가능한 페이지
const PROTECTED_ROUTES = ["/mypage", "/admin"];

// 로그인된 사용자는 접근 불가
const AUTH_ROUTES = ["/login", "/signup"];

const TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

// 토큰 재발급 (성공: 새 토큰 / 4xx: "rejected" / 그 외 오류: null)
const refreshTokens = async (refreshToken: string) => {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (res.ok) {
      return (await res.json()) as {
        accessToken: string;
        refreshToken?: string;
      };
    }
    return res.status >= 400 && res.status < 500 ? "rejected" : null;
  } catch {
    return null;
  }
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // 쿠키에서 accessToken 확인
  let accessToken = request.cookies.get("accessToken")?.value;
  let refreshToken = request.cookies.get("refreshToken")?.value;

  // accessToken만 만료된 경우 페이지 렌더 전에 재발급 (/api, prefetch 제외)
  let refreshed: { accessToken: string; refreshToken?: string } | null = null;
  let isRejected = false;
  const isPrefetch =
    request.headers.has("next-router-prefetch") ||
    request.headers.get("purpose") === "prefetch";

  if (
    !accessToken &&
    refreshToken &&
    !pathname.startsWith("/api") &&
    !isPrefetch
  ) {
    const result = await refreshTokens(refreshToken);
    if (result === "rejected") {
      // 재발급 거절 → 로그아웃 처리
      isRejected = true;
      refreshToken = undefined;
      request.cookies.delete("refreshToken");
    } else if (result) {
      refreshed = result;
      accessToken = result.accessToken;
      refreshToken = result.refreshToken ?? refreshToken;
      // 이번 요청의 페이지도 새 토큰을 읽도록
      request.cookies.set("accessToken", accessToken);
      request.cookies.set("refreshToken", refreshToken);
    }
  }

  // 현재 요청 경로가 보호 페이지인지 확인 (경로중 1개라도 포함되면 true)
  const isProtected = PROTECTED_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

  // 현재 요청 경로가 로그인/회원가입 페이지인지 확인 (경로중 1개라도 포함되면 true)
  const isAuth = AUTH_ROUTES.some((route) => pathname.startsWith(route));

  // 재발급 결과를 브라우저 쿠키에 반영
  const applyTokenCookies = (response: NextResponse) => {
    if (refreshed) {
      response.cookies.set("accessToken", refreshed.accessToken, {
        ...TOKEN_COOKIE_OPTIONS,
        maxAge: 60 * 15,
      });
      if (refreshed.refreshToken) {
        response.cookies.set("refreshToken", refreshed.refreshToken, {
          ...TOKEN_COOKIE_OPTIONS,
          maxAge: 60 * 60 * 24 * 7,
        });
      }
    } else if (isRejected) {
      response.cookies.delete("refreshToken");
    }
    return response;
  };

  // 로그인 안되어 있으면 로그인 페이지 이동
  if (isProtected && !accessToken && !refreshToken) {
    const loginUrl = new URL("/login", request.url);

    loginUrl.searchParams.set("redirect", pathname);
    loginUrl.searchParams.set("reason", "auth_required");
    return applyTokenCookies(NextResponse.redirect(loginUrl));
  }

  // 로그인된 사용자가 로그인/회원가입 페이지 접근 시 홈 이동
  // 만료된 accessToken만 남은 경우에도 다시 로그인할 수 있도록 refreshToken 기준
  if (isAuth && refreshToken) {
    return applyTokenCookies(NextResponse.redirect(new URL("/", request.url)));
  }

  const response = applyTokenCookies(
    NextResponse.next({ request: { headers: request.headers } })
  );

  // 표시용 쿠키를 토큰 상태와 맞춤 (표시용 쿠키 도입 전에 로그인한 사용자, 토큰 만료 등)
  const hasToken = !!accessToken || !!refreshToken;
  const hasHint = request.cookies.get(AUTH_HINT_COOKIE)?.value === "1";

  if (hasToken && !hasHint) {
    response.cookies.set(AUTH_HINT_COOKIE, "1", AUTH_HINT_COOKIE_OPTIONS);
  } else if (!hasToken && hasHint) {
    response.cookies.delete(AUTH_HINT_COOKIE);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
