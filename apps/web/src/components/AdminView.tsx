import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import type { AppointmentUpdate, ListingModeration } from "@/api/generated";
import {
  fetchAdminAppointments,
  fetchAdminListings,
  moderateListingStatus,
  updateAppointmentStatus,
} from "@/api/marketplace";

import { Field, inputClass } from "./Field";

export const AdminView = () => {
  const [key, setKey] = useState("");
  const [activeKey, setActiveKey] = useState("");
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["admin", activeKey],
    queryFn: async () => {
      const [listings, appointments] = await Promise.all([
        fetchAdminListings(activeKey),
        fetchAdminAppointments(activeKey),
      ]);
      return { listings, appointments };
    },
    enabled: activeKey !== "" && typeof window !== "undefined",
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin", activeKey] });
  const moderate = useMutation({
    mutationFn: ({ listingId, status }: { listingId: number; status: ListingModeration["status"] }) =>
      moderateListingStatus(activeKey, listingId, status),
    onSuccess: refresh,
  });
  const update = useMutation({
    mutationFn: ({ appointmentId, body }: { appointmentId: number; body: AppointmentUpdate }) =>
      updateAppointmentStatus(activeKey, appointmentId, body),
    onSuccess: refresh,
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setActiveKey(key);
  };

  return (
    <section className="grid gap-6">
      <form onSubmit={submit} className="flex max-w-xl items-end gap-2">
        <Field label="Clé administrateur">
          <input required type="password" className={inputClass} value={key} onChange={(event) => setKey(event.target.value)} />
        </Field>
        <button className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white" type="submit">
          Charger
        </button>
      </form>
      {(query.isError || moderate.isError || update.isError) && (
        <p className="text-sm text-red-700">
          {(query.error ?? moderate.error ?? update.error) instanceof Error
            ? (query.error ?? moderate.error ?? update.error)?.message
            : "Une erreur est survenue."}
        </p>
      )}
      {query.isLoading && <p className="text-sm text-gray-600">Chargement...</p>}
      {query.data && (
        <>
          <div>
            <h2 className="text-lg font-semibold">Annonces</h2>
            <div className="mt-2 grid gap-3">
              {query.data.listings.map((listing) => (
                <article key={listing.id} className="rounded-md border border-gray-200 p-4 text-sm">
                  <p className="font-semibold">{listing.brand} {listing.model} · {listing.status}</p>
                  <p className="mt-1">{listing.seller_name} · {listing.seller_contact} · {listing.location}</p>
                  <div className="mt-2 flex gap-2">
                    <button type="button" className="rounded bg-green-700 px-3 py-1 text-white" onClick={() => moderate.mutate({ listingId: listing.id, status: "published" })}>Publier</button>
                    <button type="button" className="rounded bg-red-700 px-3 py-1 text-white" onClick={() => moderate.mutate({ listingId: listing.id, status: "rejected" })}>Rejeter</button>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Rendez-vous et contacts</h2>
            <div className="mt-2 grid gap-3">
              {query.data.appointments.map((appointment) => (
                <article key={appointment.id} className="rounded-md border border-gray-200 p-4 text-sm">
                  <p className="font-semibold">Annonce #{appointment.listing_id} · {appointment.status} · {appointment.billing_status}</p>
                  <p className="mt-1">{appointment.buyer_name} · {appointment.buyer_contact}</p>
                  <p className="mt-1">{appointment.preferred_date} à {appointment.preferred_time} · {appointment.message}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className="rounded bg-green-700 px-3 py-1 text-white" onClick={() => update.mutate({ appointmentId: appointment.id, body: { status: "confirmed" } })}>Confirmer</button>
                    <button type="button" className="rounded bg-red-700 px-3 py-1 text-white" onClick={() => update.mutate({ appointmentId: appointment.id, body: { status: "cancelled" } })}>Annuler</button>
                    <button type="button" className="rounded bg-gray-700 px-3 py-1 text-white" onClick={() => update.mutate({ appointmentId: appointment.id, body: { billing_status: "invoiced" } })}>Marquer facturé</button>
                    <button type="button" className="rounded bg-gray-700 px-3 py-1 text-white" onClick={() => update.mutate({ appointmentId: appointment.id, body: { billing_status: "paid" } })}>Marquer payé</button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
