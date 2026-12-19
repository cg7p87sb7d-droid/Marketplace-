import {
  adminListAppointments,
  adminListListings,
  createAppointment,
  createListing,
  listListings,
  moderateListing,
  updateAppointment,
  type AppointmentCreate,
  type AppointmentUpdate,
  type ListingCreate,
  type ListingModeration,
  type ListListingsData,
} from "./generated";
import { unwrap } from "./unwrap";

export type ListingFilters = NonNullable<ListListingsData["query"]>;

const adminHeaders = (key: string) => ({ "x-admin-key": key });

export const fetchListings = (query: ListingFilters = {}) =>
  unwrap(listListings({ query, throwOnError: true }));

export const submitListing = (body: ListingCreate) =>
  unwrap(createListing({ body, throwOnError: true }));

export const submitAppointment = (body: AppointmentCreate) =>
  unwrap(createAppointment({ body, throwOnError: true }));

export const fetchAdminListings = (key: string) =>
  unwrap(adminListListings({ headers: adminHeaders(key), throwOnError: true }));

export const fetchAdminAppointments = (key: string) =>
  unwrap(adminListAppointments({ headers: adminHeaders(key), throwOnError: true }));

export const moderateListingStatus = (key: string, listingId: number, status: ListingModeration["status"]) =>
  unwrap(
    moderateListing({
      headers: adminHeaders(key),
      path: { listing_id: listingId },
      body: { status },
      throwOnError: true,
    }),
  );

export const updateAppointmentStatus = (key: string, appointmentId: number, body: AppointmentUpdate) =>
  unwrap(
    updateAppointment({
      headers: adminHeaders(key),
      path: { appointment_id: appointmentId },
      body,
      throwOnError: true,
    }),
  );
