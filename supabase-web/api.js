import { demoListings } from "./demo-data.js";

const isPlaceholder = (value) => !value || /^__.*__$/u.test(value);

// Vrai quand SUPABASE_URL et SUPABASE_ANON_KEY sont fournis au build.
// Sinon, l'application fonctionne en mode démo avec des données d'exemple.
export const isSupabaseConfigured = () =>
  !isPlaceholder(globalThis.SUPABASE_URL) && !isPlaceholder(globalThis.SUPABASE_ANON_KEY);

const includes = (value, search) => String(value).toLowerCase().includes(String(search).toLowerCase());

const supabaseConfig = () => {
  const url = globalThis.SUPABASE_URL;
  const key = globalThis.SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("La configuration Supabase est manquante.");
  }
  return { url: url.replace(/\/+$/u, ""), key };
};

const responseError = async (response) => {
  const text = await response.text();
  try {
    const data = JSON.parse(text);
    const message = data.message || data.error_description || data.msg || (typeof data.error === "string" ? data.error : "");
    return message || text || `HTTP ${response.status}`;
  } catch {
    return text || `HTTP ${response.status}`;
  }
};

export const supabaseRequest = async (path, { method = "GET", token, body, prefer } = {}) => {
  const { url, key } = supabaseConfig();
  const headers = {
    apikey: key,
    Authorization: `Bearer ${token || key}`,
    "Content-Type": "application/json",
  };
  if (prefer) {
    headers.Prefer = prefer;
  }
  const response = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await responseError(response));
  }
  if (response.status === 204) {
    return null;
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

export const listPublishedListings = async (filters = {}) => {
  if (!isSupabaseConfigured()) {
    return demoListings.filter(
      (listing) =>
        (!filters.brand || includes(listing.brand, filters.brand)) &&
        (!filters.model || includes(listing.model, filters.model)) &&
        (!filters.location || includes(listing.location, filters.location)) &&
        (!filters.maxPrice || listing.price <= Number(filters.maxPrice)),
    );
  }
  const params = new URLSearchParams({
    select: "id,brand,model,year,price,location,description,seller_name,status,created_at",
    order: "created_at.desc",
  });
  if (filters.brand) params.set("brand", `ilike.*${filters.brand}*`);
  if (filters.model) params.set("model", `ilike.*${filters.model}*`);
  if (filters.location) params.set("location", `ilike.*${filters.location}*`);
  if (filters.maxPrice) params.set("price", `lte.${filters.maxPrice}`);
  return supabaseRequest(`published_listings?${params.toString()}`);
};

export const createListing = async (data) => {
  if (!isSupabaseConfigured()) {
    return { id: 0, ...data, status: "pending", demo: true };
  }
  const rows = await supabaseRequest("listings", {
    method: "POST",
    body: { ...data, status: "pending" },
    prefer: "return=representation",
  });
  return rows[0];
};

export const createAppointment = async (data) => {
  if (!isSupabaseConfigured()) {
    return { id: 0, ...data, status: "pending", billing_status: "pending", demo: true };
  }
  const rows = await supabaseRequest("appointments", {
    method: "POST",
    body: { ...data, status: "pending", billing_status: "pending" },
    prefer: "return=representation",
  });
  return rows[0];
};

export const signInAdmin = async (email, password) => {
  if (!isSupabaseConfigured()) {
    throw new Error("Mode démo : l'administration nécessite la configuration de Supabase.");
  }
  const { url, key } = supabaseConfig();
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw new Error(await responseError(response));
  }
  const data = await response.json();
  if (!data.access_token) {
    throw new Error("Connexion administrateur impossible.");
  }
  return data.access_token;
};

export const listAdminListings = async (token) =>
  supabaseRequest(
    "listings?select=id,brand,model,year,price,location,description,seller_name,seller_contact,status,created_at,updated_at&order=created_at.desc",
    { token },
  );

export const listAdminAppointments = async (token) =>
  supabaseRequest(
    "appointments?select=id,listing_id,buyer_name,buyer_contact,preferred_date,preferred_time,message,status,billing_status,created_at,updated_at&order=created_at.desc",
    { token },
  );

export const moderateListing = async (token, id, status) => {
  const rows = await supabaseRequest(`listings?id=eq.${id}`, {
    method: "PATCH",
    token,
    body: { status },
    prefer: "return=representation",
  });
  return rows[0];
};

export const updateAppointment = async (token, id, body) => {
  const rows = await supabaseRequest(`appointments?id=eq.${id}`, {
    method: "PATCH",
    token,
    body,
    prefer: "return=representation",
  });
  return rows[0];
};
