import {
  createAppointment,
  createListing,
  listAdminAppointments,
  listAdminListings,
  listPublishedListings,
  moderateListing,
  signInAdmin,
  updateAppointment,
} from "./api.js";

const app = document.querySelector("#app");

const state = {
  view: "listings",
  filters: { brand: "", model: "", location: "", maxPrice: "" },
  listings: [],
  loading: false,
  selectedListingId: null,
  adminToken: null,
  adminListings: [],
  adminAppointments: [],
};

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/gu, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[character]);

const formatPrice = (price) => new Intl.NumberFormat("fr-FR").format(Number(price));

const renderListingImage = (listing) =>
  listing.image_data
    ? `<img class="listing-image" src="${escapeHtml(listing.image_data)}" alt="${escapeHtml(listing.brand)} ${escapeHtml(listing.model)}" loading="lazy" />`
    : "";

const readImageFile = (file) =>
  new Promise((resolve, reject) => {
    if (!file || file.size === 0) {
      resolve(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      reject(new Error("Veuillez choisir un fichier image."));
      return;
    }
    if (file.size > 1024 * 1024) {
      reject(new Error("L’image ne doit pas dépasser 1 Mo."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve({ data: reader.result, name: file.name });
    reader.onerror = () => reject(new Error("Impossible de lire l’image."));
    reader.readAsDataURL(file);
  });

const notify = (message, isError = false) => {
  const box = document.createElement("div");
  box.className = `message ${isError ? "error" : "success"}`;
  box.textContent = message;
  app.prepend(box);
  setTimeout(() => box.remove(), 6000);
};

const renderFilters = () => `
  <form data-form="filters" class="grid four">
    <label>Marque<input name="brand" value="${escapeHtml(state.filters.brand)}" /></label>
    <label>Modèle<input name="model" value="${escapeHtml(state.filters.model)}" /></label>
    <label>Localisation<input name="location" value="${escapeHtml(state.filters.location)}" /></label>
    <label>Prix maximum<input name="maxPrice" type="number" min="0" value="${escapeHtml(state.filters.maxPrice)}" /></label>
    <button type="submit">Rechercher</button>
  </form>
`;

const renderAppointmentForm = (listing) => `
  <form data-form="appointment" class="card">
    <h3>Demander un rendez-vous</h3>
    <div class="grid two">
      <label>Votre nom<input name="buyerName" required /></label>
      <label>Téléphone ou e-mail<input name="buyerContact" required /></label>
    </div>
    <div class="grid two">
      <label>Date souhaitée<input name="preferredDate" type="date" required /></label>
      <label>Heure souhaitée<input name="preferredTime" type="time" required /></label>
    </div>
    <label>Message<textarea name="message"></textarea></label>
    <div class="actions">
      <button type="submit">Envoyer la demande</button>
      <button type="button" class="secondary" data-action="close-appointment">Fermer</button>
    </div>
    <p class="muted">Annonce : ${escapeHtml(listing.brand)} ${escapeHtml(listing.model)}</p>
  </form>
`;

const renderListings = () => {
  const selected = state.listings.find((listing) => listing.id === state.selectedListingId);
  return `
    <section>
      ${renderFilters()}
      ${state.loading ? '<p class="muted">Chargement des annonces...</p>' : ""}
      ${!state.loading && state.listings.length === 0 ? '<p class="muted">Aucune annonce publiée.</p>' : ""}
      <div class="cards">
        ${state.listings.map((listing) => `
          <article class="card">
            ${renderListingImage(listing)}
            <h2>${escapeHtml(listing.brand)} ${escapeHtml(listing.model)} (${escapeHtml(listing.year)})</h2>
            <p class="muted">${escapeHtml(listing.location)} · Vendeur : ${escapeHtml(listing.seller_name)}</p>
            <p><strong>Prix : ${formatPrice(listing.price)}</strong></p>
            <p>${escapeHtml(listing.description)}</p>
            <button type="button" data-action="appointment" data-id="${listing.id}">Demander un rendez-vous</button>
            ${selected?.id === listing.id ? renderAppointmentForm(listing) : ""}
          </article>
        `).join("")}
      </div>
    </section>
  `;
};

const renderSell = () => `
  <section class="card">
    <h2>Publier une moto</h2>
    <p class="muted">Votre annonce sera visible après modération.</p>
    <form data-form="sell">
      <div class="grid two">
        <label>Marque<input name="brand" required /></label>
        <label>Modèle<input name="model" required /></label>
      </div>
      <div class="grid two">
        <label>Année<input name="year" type="number" min="1900" max="2100" required /></label>
        <label>Prix<input name="price" type="number" min="0" step="0.01" required /></label>
      </div>
      <label>Localisation<input name="location" required /></label>
      <label>Description<textarea name="description" required></textarea></label>
      <div class="grid two">
        <label>Votre nom<input name="sellerName" required /></label>
        <label>Téléphone ou e-mail<input name="sellerContact" required /></label>
      </div>
      <label>Image (optionnel, max 1 Mo)<input name="image" type="file" accept="image/*" /></label>
      <button type="submit">Envoyer pour modération</button>
    </form>
  </section>
`;

const renderAdminListings = () => `
  <section>
    <h2>Annonces</h2>
    <div class="cards">
      ${state.adminListings.map((listing) => `
        <article class="card">
          ${renderListingImage(listing)}
          <h3>${escapeHtml(listing.brand)} ${escapeHtml(listing.model)} · ${escapeHtml(listing.status)}</h3>
          <p>${escapeHtml(listing.seller_name)} · ${escapeHtml(listing.seller_contact)} · ${escapeHtml(listing.location)}</p>
          <div class="actions">
            <button type="button" class="success" data-action="moderate" data-id="${listing.id}" data-status="published">Publier</button>
            <button type="button" class="danger" data-action="moderate" data-id="${listing.id}" data-status="rejected">Rejeter</button>
          </div>
        </article>
      `).join("")}
    </div>
  </section>
`;

const renderAdminAppointments = () => `
  <section>
    <h2>Rendez-vous et contacts</h2>
    <div class="cards">
      ${state.adminAppointments.map((appointment) => `
        <article class="card">
          <h3>Annonce #${appointment.listing_id} · ${escapeHtml(appointment.status)} · ${escapeHtml(appointment.billing_status)}</h3>
          <p>${escapeHtml(appointment.buyer_name)} · ${escapeHtml(appointment.buyer_contact)}</p>
          <p>${escapeHtml(appointment.preferred_date)} à ${escapeHtml(appointment.preferred_time)} · ${escapeHtml(appointment.message)}</p>
          <div class="actions">
            <button type="button" class="success" data-action="appointment-status" data-id="${appointment.id}" data-status="confirmed">Confirmer</button>
            <button type="button" class="danger" data-action="appointment-status" data-id="${appointment.id}" data-status="cancelled">Annuler</button>
            <button type="button" data-action="billing-status" data-id="${appointment.id}" data-status="invoiced">Marquer facturé</button>
            <button type="button" data-action="billing-status" data-id="${appointment.id}" data-status="paid">Marquer payé</button>
          </div>
          <p><strong>Commission :</strong> ${formatPrice(appointment.commission_amount ?? 0)} (${escapeHtml(appointment.commission_rate ?? 0)} %) · ${escapeHtml(appointment.commission_status)}</p>
          <form data-form="commission">
            <input type="hidden" name="appointmentId" value="${appointment.id}" />
            <div class="grid two">
              <label>Taux (%)<input name="commissionRate" type="number" min="0" max="100" step="0.01" value="${escapeHtml(appointment.commission_rate ?? 0)}" /></label>
              <label>Montant<input name="commissionAmount" type="number" min="0" step="0.01" value="${escapeHtml(appointment.commission_amount ?? 0)}" /></label>
            </div>
            <button type="submit">Enregistrer la commission</button>
          </form>
          <div class="actions">
            <button type="button" data-action="commission-status" data-id="${appointment.id}" data-status="invoiced">Commission facturée</button>
            <button type="button" data-action="commission-status" data-id="${appointment.id}" data-status="paid">Commission payée</button>
          </div>
        </article>
      `).join("")}
    </div>
  </section>
`;

const renderAdmin = () => {
  if (!state.adminToken) {
    return `
      <section class="card">
        <h2>Administration</h2>
        <form data-form="admin-login">
          <label>E-mail administrateur<input name="email" type="email" required /></label>
          <label>Mot de passe<input name="password" type="password" required /></label>
          <button type="submit">Se connecter</button>
        </form>
      </section>
    `;
  }
  return `
    <section>
      <div class="actions">
        <button type="button" class="secondary" data-action="logout">Déconnexion</button>
      </div>
      ${renderAdminListings()}
      ${renderAdminAppointments()}
    </section>
  `;
};

const render = () => {
  const content = state.view === "sell" ? renderSell() : state.view === "admin" ? renderAdmin() : renderListings();
  app.innerHTML = `
    <main>
      <header>
        <div>
          <h1>Marketplace de motos</h1>
          <p class="muted">Choisissez votre moto et demandez un rendez-vous.</p>
        </div>
        <nav>
          <button type="button" class="secondary" data-view="listings">Annonces</button>
          <button type="button" class="secondary" data-view="sell">Vendre</button>
          <button type="button" class="secondary" data-view="admin">Administration</button>
        </nav>
      </header>
      ${content}
    </main>
  `;
};

const loadListings = async () => {
  state.loading = true;
  render();
  try {
    state.listings = await listPublishedListings(state.filters);
  } catch (error) {
    notify(error.message, true);
  } finally {
    state.loading = false;
    render();
  }
};

const loadAdmin = async () => {
  const [listings, appointments] = await Promise.all([
    listAdminListings(state.adminToken),
    listAdminAppointments(state.adminToken),
  ]);
  state.adminListings = listings;
  state.adminAppointments = appointments;
};

const setPending = (form, pending) => {
  const button = form.querySelector('button[type="submit"]');
  if (button) button.disabled = pending;
};

const onSubmit = async (event) => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  const type = form.dataset.form;
  const data = new FormData(form);
  setPending(form, true);
  try {
    if (type === "filters") {
      state.filters = Object.fromEntries(data);
      state.listings = await listPublishedListings(state.filters);
      render();
    }
    if (type === "sell") {
      const image = await readImageFile(data.get("image"));
      await createListing({
        brand: data.get("brand"),
        model: data.get("model"),
        year: Number(data.get("year")),
        price: data.get("price"),
        location: data.get("location"),
        description: data.get("description"),
        seller_name: data.get("sellerName"),
        seller_contact: data.get("sellerContact"),
        image_data: image?.data ?? null,
        image_name: image?.name ?? null,
      });
      notify("Annonce envoyée pour modération.");
      form.reset();
    }
    if (type === "appointment") {
      await createAppointment({
        listing_id: state.selectedListingId,
        buyer_name: data.get("buyerName"),
        buyer_contact: data.get("buyerContact"),
        preferred_date: data.get("preferredDate"),
        preferred_time: data.get("preferredTime"),
        message: data.get("message"),
      });
      notify("Votre demande de rendez-vous a été envoyée.");
      state.selectedListingId = null;
      render();
    }
    if (type === "commission") {
      await updateAppointment(state.adminToken, Number(data.get("appointmentId")), {
        commission_rate: Number(data.get("commissionRate")),
        commission_amount: Number(data.get("commissionAmount")),
      });
      notify("Commission enregistrée.");
      await loadAdmin();
      render();
    }
    if (type === "admin-login") {
      const token = await signInAdmin(data.get("email"), data.get("password"));
      state.adminToken = token;
      try {
        await loadAdmin();
      } catch (error) {
        state.adminToken = null;
        throw error;
      }
      render();
    }
  } catch (error) {
    notify(error.message, true);
  } finally {
    if (form.isConnected) setPending(form, false);
  }
};

const onClick = async (event) => {
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    state.view = viewButton.dataset.view;
    render();
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  const id = Number(button.dataset.id);
  try {
    if (action === "appointment") {
      state.selectedListingId = id;
      render();
    }
    if (action === "close-appointment") {
      state.selectedListingId = null;
      render();
    }
    if (action === "logout") {
      state.adminToken = null;
      state.adminListings = [];
      state.adminAppointments = [];
      render();
    }
    if (action === "moderate") {
      await moderateListing(state.adminToken, id, button.dataset.status);
      await loadAdmin();
      render();
    }
    if (action === "appointment-status") {
      await updateAppointment(state.adminToken, id, { status: button.dataset.status });
      await loadAdmin();
      render();
    }
    if (action === "billing-status") {
      await updateAppointment(state.adminToken, id, { billing_status: button.dataset.status });
      await loadAdmin();
      render();
    }
    if (action === "commission-status") {
      await updateAppointment(state.adminToken, id, { commission_status: button.dataset.status });
      await loadAdmin();
      render();
    }
  } catch (error) {
    notify(error.message, true);
  }
};

app.addEventListener("submit", onSubmit);
app.addEventListener("click", onClick);
render();
loadListings();
