import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { cookies } from "next/headers";
import Image from "next/image";
import {
  fetchJoinedMeetings,
  JOINED_MEETINGS_QUERY_KEY,
} from "@/entities/meeting/api";
import {
  CreateDagym,
  DagymLogSection,
  DashboardCardSection,
  ReservationCard,
} from "@/features/dashboard";
import { ApiError } from "@/shared/api/types";
import bannerMobile from "@/shared/assets/images/banner_360.png";
import bannerSide from "@/shared/assets/images/banner_752x536.png";
import bannerTablet from "@/shared/assets/images/banner_768.png";
import bannerPc from "@/shared/assets/images/banner_1024.png";
import ScrollToTopButton from "@/shared/ui/button/ScrollTopButton";
import DagymSection from "../home/components/DagymSection";

const DagymPage = async () => {
  const cookieStore = await cookies();
  // 쿠키가 있다고 로그인된 것은 아니므로(만료된 토큰이 남아 있을 수 있음) 1차 확인만 하고,
  // 아래에서 내 다짐을 실제로 불러와 인증에 실패하면 비로그인 화면을 보여준다.
  const hasToken =
    !!cookieStore.get("accessToken")?.value ||
    !!cookieStore.get("refreshToken")?.value;
  let isLogin = hasToken;

  // ReservationCard가 클라이언트에서 fetch를 마친 뒤에야 LCP 이미지를 렌더링하던 문제를
  // 막기 위해, 서버에서 미리 데이터를 가져와 초기 HTML에 포함시킨다.
  const queryClient = new QueryClient();
  if (hasToken) {
    try {
      await queryClient.fetchQuery({
        queryKey: JOINED_MEETINGS_QUERY_KEY,
        queryFn: fetchJoinedMeetings,
      });
    } catch (error) {
      // 인증 실패면 비로그인으로 처리. 그 밖의 오류(서버 장애 등)는 로그인 화면을 유지하고
      // 클라이언트에서 다시 불러오게 둔다.
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403)
      ) {
        isLogin = false;
      }
    }
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="mx-auto w-full max-w-7xl">
        <main>
          <div className="mb-6 w-full md:mb-10 lg:mb-12">
            {isLogin ? (
              // 로그인: PC는 왼쪽 배너 | 오른쪽 다짐 기록, 그보다 좁으면 배너 없이 다짐 기록만
              <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-8 lg:px-6">
                <div className="relative hidden min-h-96 overflow-hidden rounded-4xl lg:block">
                  {/* 화면이 가장 넓을 때 이 칸이 752px이라 752x536(2배 해상도) 전용 이미지를 씀 */}
                  <Image
                    src={bannerSide}
                    alt="지금 다짐에 참여해보세요"
                    fill
                    sizes="(min-width: 1280px) 752px, (min-width: 1024px) calc(100vw - 528px), 1px"
                    className="object-cover object-center"
                  />
                  {/* 그림이 위쪽까지 차 있어 문구가 묻히지 않도록 위만 살짝 밝게 */}
                  <div className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-white/80 via-white/40 to-transparent" />
                  <div className="absolute inset-x-0 top-0 flex flex-col gap-1.5 px-10 pt-10">
                    <h2 className="text-4xl font-bold text-gray-900">
                      함께 다짐하고, <br />
                      매일 운동해요!
                    </h2>
                    <p className="text-base-semibold text-blue-600">
                      같이해서 더 즐거운 우리의 운동다짐
                    </p>
                  </div>
                </div>

                {/* 각 섹션의 모바일용 좌우·아래 여백을 PC 칸 안에서는 없애고 간격으로 맞춤 */}
                <div className="lg:flex lg:flex-col lg:gap-6 lg:*:mb-0 lg:*:px-0 lg:*:pb-0">
                  <ReservationCard isLogin={isLogin} />
                  <DagymLogSection />
                  <DashboardCardSection isLogin={isLogin} />
                </div>
              </div>
            ) : (
              // 비로그인: 배너
              <div className="relative overflow-hidden rounded-4xl">
                <picture>
                  <source media="(min-width: 1024px)" srcSet={bannerPc.src} />
                  <source
                    media="(min-width: 768px)"
                    srcSet={bannerTablet.src}
                  />
                  <Image
                    src={bannerMobile}
                    alt="지금 다짐에 참여해보세요"
                    className="w-full"
                    preload
                    fetchPriority="high"
                  />
                </picture>
                {/* 텍스트 */}
                <div className="absolute inset-0 flex flex-col justify-center gap-1.5 px-6 sm:px-10 md:px-14">
                  <h2 className="text-lg-bold xs:text-3xl-bold text-gray-900 md:text-4xl">
                    함께 다짐하고, <br className="md:hidden" />
                    매일 운동해요!
                  </h2>

                  <p className="text-xs-semibold xs:text-sm-semibold md:text-base-semibold text-blue-600">
                    같이해서 더 즐거운 우리의 운동다짐
                  </p>
                </div>
              </div>
            )}
          </div>
          <DagymSection />
        </main>

        <div className="floating-button justify-row fixed right-5 bottom-5 z-10 flex flex-col items-end gap-2">
          <ScrollToTopButton />
          <CreateDagym isLogin={isLogin} />
        </div>
      </div>
    </HydrationBoundary>
  );
};

export default DagymPage;
