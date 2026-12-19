import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { submitListing } from "@/api/marketplace";

import { Field, inputClass } from "./Field";

export const SellView = () => {
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [sellerName, setSellerName] = useState("");
  const [sellerContact, setSellerContact] = useState("");
  const mutation = useMutation({ mutationFn: submitListing });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate({
      brand,
      model,
      year: Number(year),
      price,
      location,
      description,
      seller_name: sellerName,
      seller_contact: sellerContact,
    });
  };

  return (
    <section className="max-w-2xl">
      <h2 className="text-xl font-semibold">Publier une moto</h2>
      <p className="mt-1 text-sm text-gray-600">Votre annonce sera visible après modération.</p>
      {mutation.isSuccess && (
        <p className="mt-4 rounded-md bg-green-50 p-4 text-sm text-green-800">
          Annonce #{mutation.data.id} envoyée pour modération.
        </p>
      )}
      <form onSubmit={submit} className="mt-4 grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Marque">
            <input required className={inputClass} value={brand} onChange={(event) => setBrand(event.target.value)} />
          </Field>
          <Field label="Modèle">
            <input required className={inputClass} value={model} onChange={(event) => setModel(event.target.value)} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Année">
            <input required type="number" min="1900" max="2100" className={inputClass} value={year} onChange={(event) => setYear(event.target.value)} />
          </Field>
          <Field label="Prix">
            <input required type="number" min="0" step="0.01" className={inputClass} value={price} onChange={(event) => setPrice(event.target.value)} />
          </Field>
        </div>
        <Field label="Localisation">
          <input required className={inputClass} value={location} onChange={(event) => setLocation(event.target.value)} />
        </Field>
        <Field label="Description">
          <textarea required className={inputClass} value={description} onChange={(event) => setDescription(event.target.value)} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Votre nom">
            <input required className={inputClass} value={sellerName} onChange={(event) => setSellerName(event.target.value)} />
          </Field>
          <Field label="Téléphone ou e-mail">
            <input required className={inputClass} value={sellerContact} onChange={(event) => setSellerContact(event.target.value)} />
          </Field>
        </div>
        {mutation.isError && (
          <p className="text-sm text-red-700">{mutation.error instanceof Error ? mutation.error.message : "L’envoi a échoué."}</p>
        )}
        <button disabled={mutation.isPending} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50" type="submit">
          {mutation.isPending ? "Envoi..." : "Envoyer pour modération"}
        </button>
      </form>
    </section>
  );
};
