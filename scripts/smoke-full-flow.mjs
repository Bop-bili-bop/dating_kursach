import { io } from "socket.io-client";

const apiUrl = process.env.SMOKE_API_URL ?? "http://localhost:3001/api/v1";
const chatUrl = process.env.SMOKE_CHAT_URL ?? `${new URL(apiUrl).origin}/chat`;

async function request(path, method = "GET", body, token) {
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      `${method} ${path}: ${response.status} ${JSON.stringify(data)}`,
    );
  return data;
}

async function expectStatus(path, status, method = "POST", body, token) {
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status !== status) {
    throw new Error(
      `${method} ${path}: expected ${status}, got ${response.status}`,
    );
  }
}

async function uploadPhoto(token) {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  const form = new FormData();
  form.append("photo", new Blob([png], { type: "image/png" }), "smoke.png");
  const response = await fetch(`${apiUrl}/profiles/me/photo`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      `POST /profiles/me/photo: ${response.status} ${JSON.stringify(data)}`,
    );
  }
  if (!data?.photoUrl?.startsWith("/media/profiles/")) {
    throw new Error("Photo upload did not return a local media URL");
  }
  const media = await fetch(new URL(data.photoUrl, apiUrl));
  if (!media.ok || media.headers.get("content-type") !== "image/png") {
    throw new Error("Uploaded photo could not be served back as an image");
  }
  return data.photoUrl;
}

async function rejectSpoofedPhoto(token) {
  const form = new FormData();
  form.append(
    "photo",
    new Blob(["not an image"], { type: "image/png" }),
    "fake.png",
  );
  const response = await fetch(`${apiUrl}/profiles/me/photo`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });
  if (response.status !== 400) {
    throw new Error(`Spoofed image: expected 400, got ${response.status}`);
  }
}

const suffix = Date.now();
const alex = await request("/auth/register", "POST", {
  email: `alex${suffix}@test.local`,
  password: "StrongPass123!",
});
const mira = await request("/auth/register", "POST", {
  email: `mira${suffix}@test.local`,
  password: "StrongPass123!",
});
const staleRefreshToken = alex.tokens.refreshToken;
const refreshedAlex = await request("/auth/refresh", "POST", {
  refreshToken: staleRefreshToken,
});
await expectStatus("/auth/refresh", 401, "POST", {
  refreshToken: staleRefreshToken,
});
await request("/auth/logout", "POST", {
  refreshToken: refreshedAlex.tokens.refreshToken,
});
await expectStatus("/auth/refresh", 401, "POST", {
  refreshToken: refreshedAlex.tokens.refreshToken,
});
alex.tokens = refreshedAlex.tokens;
const profile = (displayName, birthDate) => ({
  displayName,
  birthDate,
  birthTime: "08:30",
  birthCity: "Kyiv",
  city: "Kyiv",
  bio: `${displayName} is here for a real connection.`,
  gender: "unspecified",
  interestedIn: "everyone",
  relationshipGoal: "long-term",
  interests: ["Stargazing", "Coffee"],
  minCompatibility: 0,
});
await expectStatus(
  "/profiles/me",
  400,
  "PUT",
  profile("Too young", new Date().toISOString().slice(0, 10)),
  alex.tokens.accessToken,
);
await request(
  "/profiles/me",
  "PUT",
  profile("Alex", "1999-02-08"),
  alex.tokens.accessToken,
);
await request(
  "/profiles/me",
  "PUT",
  profile("Mira", "1998-08-15"),
  mira.tokens.accessToken,
);
await expectStatus("/matching/feed", 400, "GET", null, alex.tokens.accessToken);
await expectStatus(
  "/matching/decisions",
  400,
  "POST",
  { targetUserId: mira.user.id, action: "like" },
  alex.tokens.accessToken,
);
await uploadPhoto(alex.tokens.accessToken);
const draftFeed = await request(
  "/matching/feed",
  "GET",
  null,
  alex.tokens.accessToken,
);
if (draftFeed.some((item) => item.profile.userId === mira.user.id))
  throw new Error("A photo-less draft appeared in discovery");
await expectStatus(
  "/matching/decisions",
  400,
  "POST",
  { targetUserId: mira.user.id, action: "like" },
  alex.tokens.accessToken,
);
await uploadPhoto(mira.tokens.accessToken);
await expectStatus(
  "/chat/messages",
  403,
  "POST",
  {
    recipientId: mira.user.id,
    text: "Not matched yet",
  },
  alex.tokens.accessToken,
);
await expectStatus(
  `/profiles/${mira.user.id}`,
  404,
  "GET",
  null,
  alex.tokens.accessToken,
);
await rejectSpoofedPhoto(alex.tokens.accessToken);
const mySky = await request(
  "/matching/sky/me",
  "GET",
  null,
  alex.tokens.accessToken,
);
if (mySky.placements?.length !== 10 || mySky.matrix?.nodes?.length !== 8)
  throw new Error("Birth sky or fate matrix was not generated");
await expectStatus("/matching/sky/me", 401, "GET");
const details = await request(
  `/matching/details/${mira.user.id}`,
  "GET",
  null,
  alex.tokens.accessToken,
);
if (
  details.sky?.placements?.length !== 10 ||
  details.compatibility?.dimensions?.length !== 6
)
  throw new Error("Detailed planetary compatibility was not returned");
if (
  !details.compatibility.pairing?.reasons?.length ||
  !details.compatibility.pairing?.matrix?.target?.archetype
)
  throw new Error(
    "Personalized pairing reasons or matrix comparison is missing",
  );
if (
  "birthDate" in details.sky ||
  "birthTime" in details.sky ||
  "birthCity" in details.sky
)
  throw new Error("Private birth data leaked into the sky snapshot");
const feed = await request(
  "/matching/feed",
  "GET",
  null,
  alex.tokens.accessToken,
);
if (!feed.some((item) => item.profile.userId === mira.user.id))
  throw new Error("Candidate was not returned by the real feed");
if ("birthDate" in feed[0].profile || "birthTime" in feed[0].profile) {
  throw new Error("Private birth data leaked into the public feed");
}
const decisions = await Promise.all([
  request(
    "/matching/decisions",
    "POST",
    { targetUserId: mira.user.id, action: "like" },
    alex.tokens.accessToken,
  ),
  request(
    "/matching/decisions",
    "POST",
    { targetUserId: alex.user.id, action: "like" },
    mira.tokens.accessToken,
  ),
]);
if (!decisions.some((decision) => decision.matched)) {
  throw new Error("Concurrent mutual likes did not create a match");
}

await expectStatus(
  "/chat/messages",
  400,
  "POST",
  { recipientId: mira.user.id, text: "   " },
  alex.tokens.accessToken,
);

const socket = io(chatUrl, {
  auth: { token: mira.tokens.accessToken },
  transports: ["websocket"],
});
await new Promise((resolve, reject) => {
  socket.once("connect", resolve);
  socket.once("connect_error", reject);
});
const realtime = new Promise((resolve, reject) => {
  const timeout = setTimeout(
    () => reject(new Error("Realtime event timed out")),
    4_000,
  );
  socket.once("message:new", (message) => {
    clearTimeout(timeout);
    resolve(message);
  });
});
const sent = await request(
  "/chat/messages",
  "POST",
  { recipientId: mira.user.id, text: "Real-time hello from Alex ✨" },
  alex.tokens.accessToken,
);
const pushed = await realtime;
const thread = await request(
  `/chat/messages/${mira.user.id}`,
  "GET",
  null,
  alex.tokens.accessToken,
);
socket.close();
if (pushed.id !== sent.id || thread.length !== 1)
  throw new Error("Chat persistence or realtime delivery failed");

console.log(
  JSON.stringify(
    {
      users: 2,
      compatibilityScore: feed[0].compatibility.overallScore,
      mutualMatch: true,
      persistedMessages: thread.length,
      realtimeEvent: true,
      photoUpload: true,
      planetaryMatching: true,
      fateMatrix: true,
      securityRegressions: true,
    },
    null,
    2,
  ),
);
