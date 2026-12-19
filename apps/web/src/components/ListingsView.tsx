import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { fetchListings } from "@/api/marketplace";
import type { ListingRead } from "@/api/generated";

import { AppointmentForm } from "./AppointmentForm";
import { Field, inputClass } from "./Field";

const formatPrice = (price: string) => new Intl.NumberFormat("fr-FR").format(Number(price));

export const ListingsView = () => {
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [location, setLocation] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [selected, setSelected] = useState<ListingRead | null>(null);
  const query = useQuery({
    queryKey: ["listings", brand, model, location, maxPrice],
    queryFn: () =>
      fetchListings({
        brand: brand || null,
        model: model || null,
        location: location || null,
        max_price: maxPrice || null,
      }),
    enabled: typeof window !== "undefined",
  });

  return (
    <section className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Marque">
          <input className={inputClass} value={brand} onChange={(event) => setBrand(event.target.value)} />
        </Field>
        <Field label="Modèle">
          <input className={inputClass} value={model} onChange={(event) => setModel(event.target.value)} />
        </Field>
        <Field label="Localisation">
          <input className={inputClass} value={location} onChange={(event) => setLocation(event.target.value)} />
        </Field>
        <Field label="Prix maximum">
          <input type="number" min="0" className={inputClass} value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} />
        </Field>
      </div>
      {query.isError && <p className="text-sm text-red-700">{query.error instanceof Error ? query.error.message : "Impossible de charger les annonces."}</p>}
      {query.isLoading && <p className="text-sm text-gray-600">Chargement des annonces...</p>}
      {query.data?.length === 0 && <p className="text-sm text-gray-600">Aucune annonce publiée.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {query.data?.map((listing) => (
          <article key={listing.id} className="rounded-lg border border-gray-200 p-4">
            <h2 className="text-lg font-semibold">
              {listing.brand} {listing.model} ({listing.year})
            </h2>
            <p className="mt-1 text-sm text-gray-600">{listing.location} · Vendeur : {listing.seller_name}</p>
            <p className="mt-2 font-medium">Prix : {formatPrice(listing.price)}</p>
            <p className="mt-2 text-sm text-gray-700">{listing.description}</p>
            <button type="button" className="mt-4 rounded-md bg-black px-4 py-2 text-sm font-medium text-white" onClick={() => setSelected(listing)}>
              Demander un rendez-vous
            </button>
            {selected?.id === listing.id && <AppointmentForm listingId={listing.id} onClose={() => setSelected(null)} />}
          </article>
        ))}
      </div>
    </section>
  );
};
