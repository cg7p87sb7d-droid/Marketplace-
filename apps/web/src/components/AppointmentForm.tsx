import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { submitAppointment } from "@/api/marketplace";

import { Field, inputClass } from "./Field";

export const AppointmentForm = ({ listingId, onClose }: { listingId: number; onClose: () => void }) => {
  const [buyerName, setBuyerName] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [message, setMessage] = useState("");
  const mutation = useMutation({ mutationFn: submitAppointment });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate({
      listing_id: listingId,
      buyer_name: buyerName,
      buyer_contact: buyerContact,
      preferred_date: preferredDate,
      preferred_time: preferredTime,
      message,
    });
  };

  if (mutation.isSuccess) {
    return (
      <div className="mt-4 rounded-md bg-green-50 p-4 text-sm text-green-800">
        <p>Votre demande de rendez-vous a été envoyée.</p>
        <button type="button" className="mt-2 underline" onClick={onClose}>
          Fermer
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 rounded-md bg-gray-50 p-4">
      <h3 className="font-semibold">Demander un rendez-vous</h3>
      <Field label="Votre nom">
        <input required className={inputClass} value={buyerName} onChange={(event) => setBuyerName(event.target.value)} />
      </Field>
      <Field label="Téléphone ou e-mail">
        <input required className={inputClass} value={buyerContact} onChange={(event) => setBuyerContact(event.target.value)} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date souhaitée">
          <input required type="date" className={inputClass} value={preferredDate} onChange={(event) => setPreferredDate(event.target.value)} />
        </Field>
        <Field label="Heure souhaitée">
          <input required type="time" className={inputClass} value={preferredTime} onChange={(event) => setPreferredTime(event.target.value)} />
        </Field>
      </div>
      <Field label="Message">
        <textarea className={inputClass} value={message} onChange={(event) => setMessage(event.target.value)} />
      </Field>
      {mutation.isError && (
        <p className="text-sm text-red-700">
          {mutation.error instanceof Error ? mutation.error.message : "La demande a échoué."}
        </p>
      )}
      <button disabled={mutation.isPending} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50" type="submit">
        {mutation.isPending ? "Envoi..." : "Envoyer la demande"}
      </button>
    </form>
  );
};
