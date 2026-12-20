import assert from "node:assert/strict";
import test from "node:test";

import {
  createAppointment,
  createListing,
  listPublishedListings,
  moderateListing,
  signInAdmin,
} from "../api.js";

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const configure = () => {
  globalThis.SUPABASE_URL = "https://example.supabase.co";
  globalThis.SUPABASE_ANON_KEY = "anon-key";
};

test("listPublishedListings construit les filtres Supabase", async () => {
  configure();
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse([]);
  };

  await listPublishedListings({ brand: "Yamaha", maxPrice: "1000" });

  const url = new URL(request.url);
  assert.equal(url.pathname, "/rest/v1/published_listings");
  assert.equal(url.searchParams.get("brand"), "ilike.*Yamaha*");
  assert.equal(url.searchParams.get("price"), "lte.1000");
  assert.equal(request.options.headers.Authorization, "Bearer anon-key");
});

test("createListing envoie une annonce pending", async () => {
  configure();
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse([{ id: 1, status: "pending" }], 201);
  };

  const result = await createListing({ brand: "Yamaha" });

  assert.equal(result.id, 1);
  assert.equal(new URL(request.url).pathname, "/rest/v1/listings");
  assert.deepEqual(JSON.parse(request.options.body), { brand: "Yamaha", status: "pending" });
  assert.equal(request.options.headers.Prefer, "return=representation");
});

test("createAppointment envoie les statuts initiaux", async () => {
  configure();
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse([{ id: 2 }], 201);
  };

  await createAppointment({ listing_id: 1, buyer_name: "Paul" });

  assert.deepEqual(JSON.parse(request.options.body), {
    listing_id: 1,
    buyer_name: "Paul",
    status: "pending",
    billing_status: "pending",
  });
});

test("signInAdmin utilise le endpoint Auth Supabase", async () => {
  configure();
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse({ access_token: "admin-token" });
  };

  const token = await signInAdmin("admin@example.com", "secret");

  assert.equal(token, "admin-token");
  assert.equal(new URL(request.url).pathname, "/auth/v1/token");
  assert.equal(request.options.headers.apikey, "anon-key");
});

test("moderateListing utilise le jeton administrateur", async () => {
  configure();
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse([{ id: 1, status: "published" }]);
  };

  await moderateListing("admin-token", 1, "published");

  assert.equal(request.options.method, "PATCH");
  assert.equal(request.options.headers.Authorization, "Bearer admin-token");
  assert.equal(new URL(request.url).searchParams.get("id"), "eq.1");
  assert.deepEqual(JSON.parse(request.options.body), { status: "published" });
});

test("les erreurs Supabase sont remontées", async () => {
  configure();
  globalThis.fetch = async () => jsonResponse({ message: "row level security violated" }, 403);

  await assert.rejects(() => listPublishedListings(), /row level security violated/u);
});

test("mode démo sans configuration Supabase", async () => {
  const { isSupabaseConfigured } = await import("../api.js");
  globalThis.SUPABASE_URL = "";
  globalThis.SUPABASE_ANON_KEY = "";
  globalThis.fetch = async () => {
    throw new Error("fetch ne doit pas être appelé en mode démo");
  };

  assert.equal(isSupabaseConfigured(), false);
  const all = await listPublishedListings();
  assert.ok(all.length > 0);
  const filtered = await listPublishedListings({ brand: "yamaha", maxPrice: "7000" });
  assert.ok(filtered.every((listing) => listing.brand === "Yamaha"));
  const listing = await createListing({ brand: "Test" });
  assert.equal(listing.demo, true);
  await assert.rejects(signInAdmin("a@b.c", "x"), /Mode démo/u);
});
