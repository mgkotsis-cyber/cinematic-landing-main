function withCors(headers = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,X-Admin-Token",
    ...headers,
  };
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: withCors({
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    }),
  });
}

function stripHtml(value) {
  return String(value || "").replace(/<[^>]*>/g, "").trim();
}

function toArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    return value
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
}

function getBasicAuth(env) {
  if (!env.WP_USERNAME || !env.WP_APP_PASSWORD) return null;
  return `Basic ${btoa(`${env.WP_USERNAME}:${env.WP_APP_PASSWORD}`)}`;
}

function resolveEndpoint(env, key, fallbackPath = "") {
  const direct = String(env[key] || "").trim();
  if (direct) return direct;

  const base = String(env.WP_API_BASE || "").trim().replace(/\/+$/, "");
  if (!base || !fallbackPath) return "";
  return `${base}${fallbackPath}`;
}

function requireAdminToken(request, env) {
  const expected = String(env.ADMIN_TOKEN || "");
  if (!expected) {
    return json(
      { success: false, message: "Missing ADMIN_TOKEN in Worker config." },
      500
    );
  }
  const actual = request.headers.get("x-admin-token") || "";
  if (actual !== expected) {
    return json({ success: false, message: "Unauthorized." }, 401);
  }
  return null;
}

function mapWpPostToItem(post) {
  const acf = post?.acf || {};
  const embeddedImage =
    post?._embedded?.["wp:featuredmedia"]?.[0]?.source_url || "";

  const title = stripHtml(post?.title?.rendered || acf.title || post?.title || "");
  const category =
    acf.category ||
    post?.categories?.[0]?.name ||
    post?.category ||
    "Cinema";

  const id =
    acf.id ||
    post?.slug ||
    `item-${Date.parse(post?.date || "") || Date.now()}`;

  return {
    id: String(id),
    title,
    category: String(category),
    image: acf.image || embeddedImage || "",
    heroImage: acf.heroImage || acf.hero_image || acf.image || embeddedImage || "",
    year: acf.year || String(new Date(post?.date || Date.now()).getFullYear()),
    source: acf.source || "youtube",
    type: acf.type || "video",
    videoId: acf.videoId || acf.video_id || "",
    rating: acf.rating || "All",
    tags: toArray(acf.tags),
    description: stripHtml(
      acf.description || post?.excerpt?.rendered || post?.content?.rendered || ""
    ),
    dateAdded: acf.dateAdded || post?.date?.slice(0, 10) || "",
  };
}

async function fetchContent(env) {
  const endpoint = resolveEndpoint(
    env,
    "WP_CONTENT_ENDPOINT",
    "/wp/v2/posts?per_page=100&_embed"
  );
  if (!endpoint) {
    throw new Error(
      "WP endpoint is not configured. Set WP_CONTENT_ENDPOINT or WP_API_BASE."
    );
  }

  const auth = getBasicAuth(env);
  const response = await fetch(endpoint, {
    headers: auth ? { Authorization: auth } : {},
  });

  if (!response.ok) {
    throw new Error(`WordPress fetch failed (${response.status}).`);
  }

  const data = await response.json();

  if (data && typeof data === "object" && Array.isArray(data.contentData)) {
    return {
      contentData: data.contentData,
      popularData: Array.isArray(data.popularData) ? data.popularData : [],
    };
  }

  if (!Array.isArray(data)) {
    return { contentData: [], popularData: [] };
  }

  return {
    contentData: data.map(mapWpPostToItem),
    popularData: [],
  };
}

async function saveContent(request, env) {
  const authError = requireAdminToken(request, env);
  if (authError) return authError;

  const payload = await request.json();
  if (!payload || !Array.isArray(payload.contentData)) {
    return json({ success: false, message: "Invalid payload." }, 400);
  }

  const endpoint = resolveEndpoint(env, "WP_SAVE_ENDPOINT");
  if (!endpoint) {
    return json(
      {
        success: false,
        message:
          "WP_SAVE_ENDPOINT is required for save. Add a WP custom endpoint that accepts the full JSON.",
      },
      501
    );
  }

  const auth = getBasicAuth(env);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: auth } : {}),
    },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let parsed = {};
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { raw: text };
  }

  if (!response.ok) {
    return json(
      {
        success: false,
        message: parsed?.message || `WP save failed (${response.status}).`,
      },
      502
    );
  }

  return json({
    success: true,
    message: parsed?.message || "Saved to WordPress.",
  });
}

async function uploadFile(request, env) {
  const authError = requireAdminToken(request, env);
  if (authError) return authError;

  const endpoint = resolveEndpoint(env, "WP_UPLOAD_ENDPOINT", "/wp/v2/media");
  if (!endpoint) {
    return json(
      { success: false, message: "WP upload endpoint is not configured." },
      500
    );
  }

  const auth = getBasicAuth(env);
  if (!auth) {
    return json(
      {
        success: false,
        message: "WP_USERNAME and WP_APP_PASSWORD are required for upload.",
      },
      500
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return json({ success: false, message: "No file received." }, 400);
  }

  const arrayBuffer = await file.arrayBuffer();
  const uploadResponse = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: auth,
      "Content-Type": file.type || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${file.name}"`,
    },
    body: arrayBuffer,
  });

  const text = await uploadResponse.text();
  let parsed = {};
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { raw: text };
  }

  if (!uploadResponse.ok) {
    return json(
      {
        success: false,
        message: parsed?.message || `Upload failed (${uploadResponse.status}).`,
      },
      502
    );
  }

  return json({
    success: true,
    url: parsed?.source_url || parsed?.guid?.rendered || "",
    id: parsed?.id || null,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: withCors() });
    }

    try {
      if (pathname === "/api/health" && request.method === "GET") {
        return json({ success: true, service: "cinematic-landing-api" });
      }

      if (pathname === "/api/content" && request.method === "GET") {
        const data = await fetchContent(env);
        return json(data);
      }

      if (pathname === "/api/content" && request.method === "POST") {
        return await saveContent(request, env);
      }

      if (pathname === "/api/upload" && request.method === "POST") {
        return await uploadFile(request, env);
      }

      return json({ success: false, message: "Not found." }, 404);
    } catch (error) {
      return json(
        {
          success: false,
          message: error instanceof Error ? error.message : "Unexpected error.",
        },
        500
      );
    }
  },
};
