import assert from "node:assert/strict";
import test from "node:test";

import {
  createAppointment,
  createListing,
  listAdminAppointments,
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
  assert.match(url.searchParams.get("select"), /image_data/u);
  assert.equal(request.options.headers.Authorization, "Bearer anon-key");
});

test("createListing envoie une annonce pending", async () => {
  configure();
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return new Response(null, { status: 201 });
  };

  const result = await createListing({
    brand: "Yamaha",
    image_data: "data:image/png;base64,abc",
    image_name: "test.png",
  });

  assert.equal(result, undefined);
  assert.equal(new URL(request.url).pathname, "/rest/v1/listings");
  assert.deepEqual(JSON.parse(request.options.body), {
    brand: "Yamaha",
    image_data: "data:image/png;base64,abc",
    image_name: "test.png",
    status: "pending",
  });
  assert.equal(request.options.headers.Prefer, "return=minimal");
});

test("createAppointment envoie les statuts initiaux", async () => {
  configure();
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return new Response(null, { status: 201 });
  };

  await createAppointment({ listing_id: 1, buyer_name: "Paul" });

  assert.deepEqual(JSON.parse(request.options.body), {
    listing_id: 1,
    buyer_name: "Paul",
    status: "pending",
    billing_status: "pending",
  });
  assert.equal(request.options.headers.Prefer, "return=minimal");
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
    return new Response(null, { status: 200 });
  };

  await moderateListing("admin-token", 1, "published");

  assert.equal(request.options.method, "PATCH");
  assert.equal(request.options.headers.Authorization, "Bearer admin-token");
  assert.equal(new URL(request.url).searchParams.get("id"), "eq.1");
  assert.deepEqual(JSON.parse(request.options.body), { status: "published" });
  assert.equal(request.options.headers.Prefer, "return=minimal");
});

test("listAdminAppointments inclut les commissions", async () => {
  configure();
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse([]);
  };

  await listAdminAppointments("admin-token");

  const url = new URL(request.url);
  assert.match(url.searchParams.get("select"), /commission_rate/u);
  assert.match(url.searchParams.get("select"), /commission_amount/u);
  assert.match(url.searchParams.get("select"), /commission_status/u);
  assert.equal(request.options.headers.Authorization, "Bearer admin-token");
});

test("les erreurs Supabase sont remontées", async () => {
  configure();
  globalThis.fetch = async () => jsonResponse({ message: "row level security violated" }, 403);

  await assert.rejects(() => listPublishedListings(), /row level security violated/u);
});
