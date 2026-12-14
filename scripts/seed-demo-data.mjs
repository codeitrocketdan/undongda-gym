/**
 * 둘러보기용 데이터 유지 스크립트
 *
 * 개발이 끝난 뒤에도 사이트에 "지금 참여할 수 있는 다짐"과 테스트 계정의 최근 기록이 남아 있게 한다.
 * 여러 번 실행해도 모자란 만큼만 채우므로 안전하다.
 *
 * 하는 일
 * 날짜는 모두 한국 시간 기준이고, 내일부터 CREATE_AHEAD_DAYS일 뒤까지 하루 단위로 채운다.
 *
 * 0. 보조 계정(운동러1~3)이 없으면 가입시킨다.
 * 1. 날마다 '모집 중' 다짐이 OPEN_PER_DAY만큼 있는지 확인하고, 모자라면 만든다. (방문자용)
 *    - 정규수업은 평일(월~금)만, 다모여짐은 주말 포함 매일.
 *    - 정규수업은 관리자, 다모여짐은 테스트 계정·운동러 중 한 명이 만든다.
 *    - 이름·주소·이미지·설명은 기존 다짐(이름이 "…정규수업", "…다모임"인 것)을 본뜬다.
 * 2. 테스트 계정이 날마다 참여한 다짐이 하나씩 있도록 '확정 다짐'을 만든다. (연속 다짐 유지)
 *    - 평일은 정규수업, 주말은 다모여짐.
 *    - 백엔드는 참여자가 정원에 도달하면 개설 확정(confirmedAt)을 한다.
 *    - 개설 확정된 다짐만 통계 카드·캘린더에서 '완료'로 집계되므로,
 *      만든 사람 + 운동러 + 테스트 계정이 정원을 딱 채우게 만든다.
 *    - 참여하는 순간 개설 확정 알림이 오므로 멀리까지 만들지 않는다 (2주).
 *    방문자용 다짐에는 운동러 0~2명이 함께 참여해 인원이 자연스럽게 보이게 한다.
 * 3. 테스트 계정이 앞으로의 다짐을 FAVORITE_TARGET개 찜해 두게 한다.
 * 4. 끝난 다짐에 후기를 남긴다.
 *    - 테스트 계정: 가장 최근 KEEP_UNREVIEWED개는 방문자가 직접 써 보도록 남긴다.
 *    - 운동러: 함께 참여한 다짐에 3~5점 후기.
 * 5. 준비한 게시글(POST_POOL) 중 아직 안 올린 글을 POSTS_PER_RUN개 올린다.
 * 6. 운동러는 테스트 계정 글에, 테스트 계정은 다른 사람 글에 댓글·좋아요를 단다.
 * 7. 보관 기간(KEEP_MONTHS_BEFORE달 전 1일)보다 오래된 다짐을 지운다.
 *    - 이 스크립트가 만든 다짐(SEED_SINCE 이후 보조·테스트·관리자 계정이 만든 것)만 지운다.
 *      팀이 개발 때 만든 기존 데이터는 건드리지 않는다.
 *    - 삭제 API는 주최자만 쓸 수 있고, 참가자·리뷰·찜까지 함께 완전히 지운다 (API 문서 확인).
 * 8. 테스트 계정 알림 중 '모임 삭제' 알림과 NOTIFICATION_KEEP_DAYS일보다 오래된 알림을 지운다.
 *    (다짐을 지우면 참여자에게 '모임 삭제' 알림이 가기 때문)
 *
 * 실행
 *   SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... \
 *   SEED_MEMBER_EMAIL=... SEED_MEMBER_PASSWORD=... \
 *   SEED_HELPER_PASSWORD=... \
 *   node scripts/seed-demo-data.mjs            # 실제 반영
 *   DRY_RUN=1 node scripts/seed-demo-data.mjs  # 무엇을 할지 출력만 (가입도 하지 않음)
 */

const API_URL =
  process.env.SEED_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "https://together-dallaem-api.vercel.app/rocket";
const DRY_RUN = process.env.DRY_RUN === "1";

// 지난 2달 1일보다 오래된 다짐은 지운다
const KEEP_MONTHS_BEFORE = 2;
// 내일부터 며칠 뒤까지 다짐을 만들지 (매주 실행되므로 2주면 한 번 빠져도 1주 여유)
const CREATE_AHEAD_DAYS = 14;
// 이 날짜 이후에 만들어진 다짐만 이 스크립트가 만든 것으로 보고 지운다
const SEED_SINCE = new Date("2026-12-14T00:00:00+09:00");
// 날마다 유지할 '모집 중' 다짐 수 (방문자가 직접 참여해 볼 수 있는 다짐)
const OPEN_PER_DAY = {
  weekday: { regular: 1, community: 1 },
  weekend: { regular: 0, community: 1 },
};
// 방문자용 다짐 정원
const OPEN_CAPACITY = { min: 6, max: 15 };
// 쓰기 요청 사이 간격 (공용 API에 한꺼번에 몰리지 않게)
const WRITE_INTERVAL_MS = 150;
// 확정 다짐 최소 정원 (생성 화면의 CAPACITY_MIN과 같음)
const CONFIRMED_CAPACITY_MIN = 3;
// 보조 계정 (이메일은 팀 안에서만 쓰이는 가짜 주소)
const HELPERS = [1, 2, 3].map((n) => ({
  name: `운동러${n}`,
  email: `undongreo${n}@example.com`,
}));
// 방문자용 다짐에 함께 참여할 운동러 수 (인원이 전부 1명이면 썰렁해서)
const OPEN_COMPANIONS = { min: 0, max: 2 };
// 테스트 계정이 찜해 둘 앞으로의 다짐 수, 한 번 실행에 새로 찜할 상한
const FAVORITE_TARGET = 4;
const FAVORITES_PER_RUN = 2;
// 테스트 계정 후기: 한 번 실행 상한, 방문자가 직접 써 보도록 남겨 둘 최근 다짐 수
// (매주 7개씩 끝나므로 상한이 그보다 커야 안 쓴 후기가 쌓이지 않는다)
const REVIEW_LIMIT = 10;
const KEEP_UNREVIEWED = 2;
// 운동러 한 명이 한 번 실행에 남길 후기 수
const HELPER_REVIEW_LIMIT = 2;
// 계정마다 한 번 실행에 누를 게시글 좋아요 수
const LIKES_PER_ACCOUNT = 1;
// 테스트 계정 알림을 며칠치 남길지
const NOTIFICATION_KEEP_DAYS = 14;
// 생성 화면과 같은 값 (src/features/create-dagym/constants)
const REGISTRATION_END_HOURS_BEFORE = 2;
// 수업 시작 시각 후보 (한국 시간)
const START_HOURS_KST = [7, 10, 12, 19, 20];

const REVIEW_COMMENTS = [
  "분위기가 좋아서 끝까지 즐겁게 운동했어요!",
  "처음 참여했는데 다들 친절하게 알려주셔서 좋았어요.",
  "시간 가는 줄 몰랐어요. 다음에도 또 참여할게요.",
  "혼자 할 때보다 훨씬 열심히 하게 되네요.",
  "장소도 깔끔하고 진행도 매끄러웠어요.",
];

// 한 번 실행에 달 댓글 수
const COMMENTS_PER_RUN = 3;
// 댓글을 달지 않을 글 (개발 중 테스트 글)
const COMMENT_SKIP_TITLE = /테스트/;
// 어느 글에나 어울리는 댓글
const COMMENTS = [
  "좋은 정보 감사합니다!",
  "저도 요즘 같은 고민 중이었어요 😊",
  "꾸준히 하시는 거 정말 멋져요. 저도 자극받고 갑니다!",
  "공감합니다. 같이 힘내요 💪",
  "유익한 글이네요. 참고할게요!",
  "다음 다짐 때 같이 해요!",
];

// 한 번 실행에 쓸 게시글 수
const POSTS_PER_RUN = 1;
// 돌려 가며 쓸 게시글. 이미 같은 제목이 있으면 건너뛴다.
// type은 이미지를 가져올 다짐 종류 (그 종류의 다짐 이미지를 붙임)
const POST_POOL = [
  {
    type: "웨이트",
    title: "스쿼트 100kg 드디어 성공했어요",
    content: [
      "작년 이맘때 60kg에서 시작했는데 오늘 드디어 100kg을 들었습니다.",
      "꾸준히 정규수업 나간 게 제일 컸던 것 같아요. 다들 포기하지 마세요!",
    ],
  },
  {
    type: "런닝",
    title: "겨울 러닝 옷 어떻게 입으시나요?",
    content: [
      "날이 추워지니 새벽 러닝 나가기가 망설여지네요.",
      "레이어드는 몇 겹 정도 입으시는지, 장갑이나 넥워머도 쓰시는지 궁금해요.",
    ],
  },
  {
    type: "필라테스",
    title: "필라테스 3개월 차, 자세가 달라졌어요",
    content: [
      "거북목 때문에 시작했는데 요즘 주변에서 자세 좋아졌다는 말을 들어요.",
      "처음엔 동작이 어려웠는데 강사님이 하나하나 잡아 주셔서 금방 적응했습니다.",
    ],
  },
  {
    type: "클라이밍",
    title: "클라이밍 처음 가보는데 준비물 있을까요?",
    content: [
      "다음 주 다모여짐 클라이밍 모임에 처음 참여해요.",
      "암벽화는 대여하면 된다고 들었는데, 그 외에 챙길 게 있을까요?",
    ],
  },
  {
    type: "스피닝",
    title: "스피닝 끝나고 다리가 후들거려요 😂",
    content: [
      "오늘 처음 스피닝 수업 들었는데 음악 덕분에 시간 가는 줄 몰랐어요.",
      "끝나고 내려오니 다리가 풀려서 한참 앉아 있었네요. 다음 주에도 갑니다!",
    ],
  },
  {
    type: "맨몸운동",
    title: "출근 전 10분 맨몸 루틴 공유합니다",
    content: [
      "푸시업 20개, 스쿼트 30개, 플랭크 1분을 3세트 하고 있어요.",
      "아침에 하고 나면 하루 종일 컨디션이 좋아서 추천드립니다.",
    ],
  },
  {
    type: "리커버리",
    title: "운동 후 회복, 다들 어떻게 하세요?",
    content: [
      "요즘 운동량을 늘렸더니 근육통이 오래가네요.",
      "폼롤러, 스트레칭, 리커버리 수업 중에 뭐가 제일 효과 있으셨나요?",
    ],
  },
  {
    type: "파워리프팅",
    title: "데드리프트 그립, 혼합 vs 훅 그립?",
    content: [
      "무게가 올라가니 손에서 바가 자꾸 미끄러져요.",
      "혼합 그립이랑 훅 그립 중에 어떤 걸 쓰시는지 경험 공유 부탁드려요.",
    ],
  },
  {
    type: "그룹PT",
    title: "그룹PT 같이 하니까 확실히 덜 빠지게 되네요",
    content: [
      "혼자 할 땐 일주일에 한두 번 겨우 갔는데, 그룹PT는 약속이라 꼭 가게 돼요.",
      "같이 운동하는 분들이랑 친해지는 것도 덤이고요.",
    ],
  },
  {
    type: "기구운동",
    title: "헬스장 기구 사용법, 처음엔 다 어렵죠?",
    content: [
      "처음 헬스장 갔을 때 기구 앞에서 한참 서 있었던 기억이 나네요.",
      "지금은 다모여짐 모임에서 서로 알려 주면서 하니 훨씬 편해요.",
    ],
  },
  {
    type: "부스터",
    title: "부스터 수업 강도 어느 정도인가요?",
    content: [
      "정규수업 목록에 부스터가 있던데 아직 안 들어 봤어요.",
      "들어 보신 분들 강도랑 분위기 어땠는지 알려 주세요!",
    ],
  },
  {
    type: "스페셜클래스",
    title: "이번 달 스페셜클래스 후기",
    content: [
      "평소에 안 해 보던 동작들이라 새로웠어요.",
      "다음 스페셜클래스도 열리면 바로 신청하려고요.",
    ],
  },
];

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const TEMPLATE_NAME = /(정규수업|다모임)$/;

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const randomInt = (min, max) =>
  min + Math.floor(Math.random() * (max - min + 1));
const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`환경변수 ${name}이 없습니다.`);
  return value;
}

async function call(path, { token, method = "GET", body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const error = new Error(`${method} ${path} → ${response.status} ${text}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

// 실패해도 멈추지 않는 쓰기 (이미 찜·좋아요·후기한 경우 409 등). 4xx는 건너뛰고 5xx는 멈춘다
async function tryWrite(label, path, options, { quiet = false } = {}) {
  if (DRY_RUN) {
    if (!quiet) console.log(`[DRY_RUN] ${label}`);
    return null;
  }
  try {
    const data = await call(path, options);
    if (!quiet) console.log(`✔ ${label}`);
    await new Promise((resolve) => setTimeout(resolve, WRITE_INTERVAL_MS));
    return data;
  } catch (error) {
    if (error.status >= 500 || !error.status) throw error;
    console.log(`- ${label} 건너뜀 (${error.status})`);
    return null;
  }
}

// 쓰기 요청은 DRY_RUN이면 보내지 않고 출력만 한다
async function write(label, path, options) {
  if (DRY_RUN) {
    console.log(`[DRY_RUN] ${label}`);
    return null;
  }
  const data = await call(path, options);
  console.log(`✔ ${label}`);
  await new Promise((resolve) => setTimeout(resolve, WRITE_INTERVAL_MS));
  return data;
}

async function login(email, password) {
  const { accessToken } = await call("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  return accessToken;
}

// 로그인해 보고, 계정이 없으면 가입 후 다시 로그인한다
async function ensureAccount({ name, email }, password) {
  try {
    return await login(email, password);
  } catch (error) {
    if (error.status >= 500) throw error;
  }
  await write(`${name} 가입`, "/auth/signup", {
    method: "POST",
    body: { name, email, password },
  });
  return DRY_RUN ? null : login(email, password);
}

// 커서 기반 목록을 끝까지 가져온다 (size 상한이 50~100이라 나눠 받음)
async function fetchAll(path, token) {
  const items = [];
  let cursor = null;
  do {
    const separator = path.includes("?") ? "&" : "?";
    const query = `size=50${cursor ? `&cursor=${cursor}` : ""}`;
    const page = await call(`${path}${separator}${query}`, { token });
    items.push(...page.data);
    cursor = page.hasMore ? page.nextCursor : null;
  } while (cursor);
  return items;
}

const isOpen = (meeting, now) =>
  !meeting.canceledAt &&
  new Date(meeting.registrationEnd) > now &&
  meeting.participantCount < meeting.capacity;

// ── 한국 시간 날짜 도우미 ─────────────────────────────
// 날짜 키 "yyyy-MM-dd"는 한국 시간 기준
const KST_OFFSET = 9 * HOUR;
const kstDateKey = (date) =>
  new Date(new Date(date).getTime() + KST_OFFSET).toISOString().slice(0, 10);
// 한국 시간 날짜 키 → 그날 0시(한국 시간)의 Date
const kstStartOf = (dateKey) => new Date(`${dateKey}T00:00:00+09:00`);
const addDaysToKey = (dateKey, days) =>
  kstDateKey(kstStartOf(dateKey).getTime() + days * DAY);
// 0=일 ~ 6=토
const kstWeekday = (dateKey) => new Date(`${dateKey}T12:00:00Z`).getUTCDay();
// 한국 시간으로 n달 뒤(앞) 달의 1일 키
function kstMonthStartKey(dateKey, monthOffset) {
  const [year, month] = dateKey.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1 + monthOffset, 1));
  return d.toISOString().slice(0, 10);
}
// 그날 정해진 시각 중 하나 (한국 시간 정각)
const randomTimeOn = (dateKey) =>
  new Date(
    `${dateKey}T${String(pick(START_HOURS_KST)).padStart(2, "0")}:00:00+09:00`
  );

function buildMeetingBody(template, dateTime, capacity) {
  const registrationEnd = new Date(
    dateTime.getTime() - REGISTRATION_END_HOURS_BEFORE * HOUR
  );
  return {
    type: template.type,
    name: template.name,
    region: template.region,
    address: template.address,
    latitude: template.latitude,
    longitude: template.longitude,
    image: template.image,
    description: template.description,
    dateTime: dateTime.toISOString(),
    registrationEnd: registrationEnd.toISOString(),
    capacity,
  };
}

async function main() {
  const now = new Date();
  const todayKey = kstDateKey(now);
  // 보관 시작: 지난 2달 1일 / 생성 끝: 오늘부터 CREATE_AHEAD_DAYS일 뒤
  const keepFromKey = kstMonthStartKey(todayKey, -KEEP_MONTHS_BEFORE);
  const createUntilKey = addDaysToKey(todayKey, CREATE_AHEAD_DAYS);
  console.log(`API: ${API_URL}${DRY_RUN ? " (DRY_RUN)" : ""}`);
  console.log(
    `오늘 ${todayKey} / 생성 ~${createUntilKey} / 보관 ${keepFromKey}~`
  );

  const admin = {
    name: "관리자",
    token: await login(
      requireEnv("SEED_ADMIN_EMAIL"),
      requireEnv("SEED_ADMIN_PASSWORD")
    ),
  };
  const member = {
    name: "테스트 계정",
    token: await login(
      requireEnv("SEED_MEMBER_EMAIL"),
      requireEnv("SEED_MEMBER_PASSWORD")
    ),
  };

  // 0. 보조 계정 준비
  console.log("\n# 보조 계정");
  const helperPassword = requireEnv("SEED_HELPER_PASSWORD");
  const helpers = [];
  for (const helper of HELPERS) {
    helpers.push({
      name: helper.name,
      token: await ensureAccount(helper, helperPassword),
    });
  }
  // DRY_RUN에서 아직 가입 전인 운동러는 토큰이 없어 조회를 건너뛴다
  const activeHelpers = helpers.filter((h) => h.token);

  const types = await call("/meeting-types");
  const categoryOf = Object.fromEntries(
    types.map((type) => [type.name, JSON.parse(type.description).category])
  );

  const meetings = await fetchAll("/meetings");
  const templates = {
    regular: meetings.filter(
      (m) => categoryOf[m.type] === "regular" && TEMPLATE_NAME.test(m.name)
    ),
    community: meetings.filter(
      (m) => categoryOf[m.type] === "community" && TEMPLATE_NAME.test(m.name)
    ),
  };
  const pickHost = (category) =>
    category === "regular" ? admin : pick([member, ...helpers]);

  // 내일부터 CREATE_AHEAD_DAYS일 뒤까지 (오늘 다짐은 모집 마감이 곧이라 만들지 않음)
  const days = [];
  for (
    let key = addDaysToKey(todayKey, 1);
    key <= createUntilKey;
    key = addDaysToKey(key, 1)
  ) {
    days.push(key);
  }
  const isWeekend = (key) => [0, 6].includes(kstWeekday(key));

  // 1. 방문자용 '모집 중' 다짐 채우기
  console.log(`\n# 모집 중 다짐 (${days[0]} ~ ${days.at(-1)})`);
  for (const key of days) {
    const target = OPEN_PER_DAY[isWeekend(key) ? "weekend" : "weekday"];

    for (const [category, count] of Object.entries(target)) {
      const existing = meetings.filter(
        (m) =>
          categoryOf[m.type] === category &&
          isOpen(m, now) &&
          kstDateKey(m.dateTime) === key
      ).length;

      for (let i = existing; i < count; i++) {
        const template = pick(templates[category]);
        if (!template) {
          console.warn(`! ${category} 본뜰 다짐이 없어 건너뜀`);
          break;
        }
        const host = pickHost(category);
        const capacity = randomInt(OPEN_CAPACITY.min, OPEN_CAPACITY.max);
        const created = await write(
          `${key} ${template.name} 생성 (${host.name}, 정원 ${capacity})`,
          "/meetings",
          {
            token: host.token,
            method: "POST",
            body: buildMeetingBody(template, randomTimeOn(key), capacity),
          }
        );

        // 인원이 전부 1명이면 썰렁하니 운동러 0~2명이 함께 참여
        const companions = shuffle(helpers.filter((h) => h !== host)).slice(
          0,
          randomInt(OPEN_COMPANIONS.min, OPEN_COMPANIONS.max)
        );
        for (const companion of companions) {
          await tryWrite(
            `  └ ${companion.name} 참여`,
            `/meetings/${created?.id ?? "(새 다짐)"}/join`,
            { token: companion.token, method: "POST" }
          );
        }
        // 아래 찜 단계의 후보가 되게 목록에 넣는다
        if (created?.id) meetings.push(created);
      }
    }
  }

  // 2. 테스트 계정이 날마다 참여한 '확정 다짐' 채우기 (연속 다짐 유지)
  //    참여하는 순간 개설 확정 알림이 오므로, 2주 앞까지만 만들어 알림이 한꺼번에 몰리지 않게 한다
  console.log("\n# 테스트 계정 매일 참여 (개설 확정)");
  const me = await call("/users/me", { token: member.token });
  const myMeetings = await fetchAll("/users/me/meetings", member.token);
  // 직접 만든 다짐도 목록에 나오므로, 남이 연 다짐에 참여한 것만 센다
  const joinedDays = new Set(
    myMeetings
      .filter((m) => m.hostId !== me.id && !m.canceledAt)
      .map((m) => kstDateKey(m.dateTime))
  );

  for (const key of days) {
    if (joinedDays.has(key)) continue;

    // 평일은 정규수업, 주말은 다모여짐
    const category = isWeekend(key) ? "community" : "regular";
    const template = pick(templates[category]);
    if (!template) continue;

    const host = category === "regular" ? admin : pick(helpers);
    // 만든 사람을 뺀 운동러가 먼저 참여하고, 테스트 계정이 마지막 자리를 채운다
    const joiners = shuffle(helpers.filter((h) => h !== host));
    const capacity = randomInt(CONFIRMED_CAPACITY_MIN, joiners.length + 2);
    const helperJoiners = joiners.slice(0, capacity - 2);

    const created = await write(
      `${key} ${template.name} 생성 (${host.name}, 정원 ${capacity})`,
      "/meetings",
      {
        token: host.token,
        method: "POST",
        body: buildMeetingBody(template, randomTimeOn(key), capacity),
      }
    );
    const meetingId = created?.id ?? "(새 다짐)";

    for (const joiner of [...helperJoiners, member]) {
      await write(`  └ ${joiner.name} 참여`, `/meetings/${meetingId}/join`, {
        token: joiner.token,
        method: "POST",
      });
    }

    if (created) {
      const result = await call(`/meetings/${meetingId}`);
      console.log(
        `  └ ${result.participantCount}/${result.capacity}, 개설 확정: ${result.confirmedAt ? "됨" : "안 됨"}`
      );
    }
  }

  // 3. 찜: 앞으로 있을 다짐 중 찜이 FAVORITE_TARGET개 되도록 모집 중 다짐을 찜한다
  console.log("\n# 찜");
  const favorites = await fetchAll("/favorites", member.token);
  const favoritedIds = new Set(favorites.map((f) => f.meetingId));
  const upcomingFavorites = favorites.filter(
    (f) => new Date(f.meeting.dateTime) > now
  ).length;
  const favoriteCandidates = shuffle(
    meetings.filter(
      (m) =>
        !favoritedIds.has(m.id) &&
        m.hostId !== me.id &&
        isOpen(m, now) &&
        kstDateKey(m.dateTime) <= createUntilKey &&
        TEMPLATE_NAME.test(m.name)
    )
  );
  const favoriteCount = Math.min(
    Math.max(FAVORITE_TARGET - upcomingFavorites, 0),
    FAVORITES_PER_RUN
  );
  if (favoriteCount === 0) {
    console.log(`앞으로 찜 ${upcomingFavorites}개, 충분함`);
  } else if (favoriteCandidates.length === 0) {
    // DRY_RUN에서는 위에서 새 다짐을 만들지 않으므로 후보가 비어 있을 수 있다
    console.log("찜할 모집 중 다짐 없음");
  }
  for (const meeting of favoriteCandidates.slice(0, favoriteCount)) {
    await tryWrite(
      `${kstDateKey(meeting.dateTime)} ${meeting.name} 찜`,
      `/meetings/${meeting.id}/favorites`,
      { token: member.token, method: "POST" }
    );
  }

  // 4. 후기
  //    - 테스트 계정: 가장 최근에 끝난 KEEP_UNREVIEWED개는 남겨 방문자가 직접 써 볼 수 있게
  //    - 운동러: 함께 참여한 다짐에 후기 (후기 페이지·평점 통계가 테스트 계정 것만이 되지 않게)
  console.log("\n# 후기");
  const memberToReview = myMeetings
    .filter(
      (m) =>
        m.isCompleted &&
        !m.isReviewed &&
        !m.canceledAt &&
        TEMPLATE_NAME.test(m.name)
    )
    .sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime))
    .slice(KEEP_UNREVIEWED, KEEP_UNREVIEWED + REVIEW_LIMIT);
  for (const meeting of memberToReview) {
    await tryWrite(
      `테스트 계정 → ${meeting.name} 후기`,
      `/meetings/${meeting.id}/reviews`,
      {
        token: member.token,
        method: "POST",
        body: { score: randomInt(4, 5), comment: pick(REVIEW_COMMENTS) },
      }
    );
  }
  for (const helper of activeHelpers) {
    // API의 reviewed=false 조건은 무시되므로 isReviewed로 직접 거른다
    const toReview = (
      await fetchAll("/users/me/meetings?completed=true", helper.token)
    )
      .filter(
        (m) =>
          m.isCompleted &&
          !m.isReviewed &&
          !m.canceledAt &&
          TEMPLATE_NAME.test(m.name)
      )
      .slice(0, HELPER_REVIEW_LIMIT);
    for (const meeting of toReview) {
      await tryWrite(
        `${helper.name} → ${meeting.name} 후기`,
        `/meetings/${meeting.id}/reviews`,
        {
          token: helper.token,
          method: "POST",
          body: { score: randomInt(3, 5), comment: pick(REVIEW_COMMENTS) },
        }
      );
    }
  }

  // 5. 게시판 글
  console.log("\n# 게시글");
  const existingTitles = new Set(
    (await fetchAll("/posts", member.token)).map((post) => post.title)
  );
  const unusedPosts = shuffle(
    POST_POOL.filter((post) => !existingTitles.has(post.title))
  );
  if (unusedPosts.length === 0) {
    console.warn("! 준비한 글을 모두 썼습니다. POST_POOL에 글을 추가하세요.");
  }
  for (const post of unusedPosts.slice(0, POSTS_PER_RUN)) {
    const author = pick([member, ...helpers]);
    const sameType = meetings.filter((m) => m.type === post.type && m.image);
    await write(`${author.name} → "${post.title}" 작성`, "/posts", {
      token: author.token,
      method: "POST",
      body: {
        title: post.title,
        content: post.content.map((line) => `<p>${line}</p>`).join(""),
        image: pick(sameType)?.image ?? null,
      },
    });
  }

  // 6. 댓글·좋아요
  //    운동러는 테스트 계정 글에 달아 테스트 계정 알림함에 새 댓글 알림이 쌓이게 하고,
  //    테스트 계정은 다른 사람 글에 달아 '내가 쓴 댓글'이 보이게 한다.
  console.log("\n# 댓글·좋아요");
  const posts = (
    await call("/posts?size=50", { token: member.token })
  ).data.filter((post) => !COMMENT_SKIP_TITLE.test(post.title));
  const authorIdOf = (post) => post.author?.id ?? post.authorId;
  const myPosts = posts.filter((post) => authorIdOf(post) === me.id);
  const otherPosts = posts.filter((post) => authorIdOf(post) !== me.id);
  const postsFor = (account) =>
    account === member || myPosts.length === 0 ? otherPosts : myPosts;

  for (let i = 0; i < COMMENTS_PER_RUN; i++) {
    const commenter = pick([member, ...helpers]);
    const post = pick(postsFor(commenter));
    if (!post) continue;
    await write(
      `${commenter.name} → "${post.title}" 댓글`,
      `/posts/${post.id}/comments`,
      {
        token: commenter.token,
        method: "POST",
        body: { content: pick(COMMENTS) },
      }
    );
  }

  // 좋아요: 최근 글 위주로 (이미 누른 글이면 409라 건너뜀)
  const recentPosts = posts.slice(0, 10);
  for (const liker of [member, ...helpers]) {
    const candidates = shuffle(
      postsFor(liker).filter((post) => recentPosts.includes(post))
    );
    for (const post of candidates.slice(0, LIKES_PER_ACCOUNT)) {
      await tryWrite(
        `${liker.name} → "${post.title}" 좋아요`,
        `/posts/${post.id}/like`,
        { token: liker.token, method: "POST" }
      );
    }
  }

  // 7. 보관 범위보다 오래된 다짐 지우기 (이 스크립트가 만든 것만)
  console.log(`\n# 오래된 다짐 정리 (${keepFromKey} 이전)`);
  const tokenByUserId = new Map();
  for (const account of [admin, member, ...activeHelpers]) {
    const user = await call("/users/me", { token: account.token });
    tokenByUserId.set(user.id, account.token);
  }
  const expired = meetings.filter(
    (m) =>
      kstDateKey(m.dateTime) < keepFromKey &&
      new Date(m.createdAt) >= SEED_SINCE &&
      tokenByUserId.has(m.hostId)
  );
  if (expired.length === 0) console.log("지울 다짐 없음");
  for (const meeting of expired) {
    await write(
      `${kstDateKey(meeting.dateTime)} ${meeting.name} 삭제`,
      `/meetings/${meeting.id}`,
      { token: tokenByUserId.get(meeting.hostId), method: "DELETE" }
    );
  }

  // 8. 테스트 계정 알림 정리
  //    '모임 삭제' 알림(위 정리로 생기는 것 포함)과 NOTIFICATION_KEEP_DAYS일보다 오래된 알림을 지워
  //    알림함에 최근 개설 확정·댓글 알림만 남게 한다
  console.log("\n# 테스트 계정 알림 정리");
  const notifications = await fetchAll("/notifications", member.token);
  const notificationCutoff = new Date(
    now.getTime() - NOTIFICATION_KEEP_DAYS * DAY
  );
  const staleNotifications = notifications.filter(
    (n) =>
      n.type === "MEETING_DELETED" ||
      !n.createdAt ||
      new Date(n.createdAt) < notificationCutoff
  );
  console.log(
    `알림 ${notifications.length}개 중 ${staleNotifications.length}개 삭제`
  );
  for (const notification of staleNotifications) {
    await tryWrite(
      `  └ ${notification.type} ${notification.createdAt?.slice(0, 10) ?? ""} 삭제`,
      `/notifications/${notification.id}`,
      { token: member.token, method: "DELETE" },
      { quiet: true }
    );
  }

  console.log("\n완료");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
