import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { useAppName } from "@/app-name";
import { AdminView } from "@/components/AdminView";
import { ListingsView } from "@/components/ListingsView";
import { SellView } from "@/components/SellView";
import { useRootScreens } from "@/root-screens";

type View = "listings" | "sell" | "admin";

const STARTER_PATHS = {
  file: "apps/web/src/routes/index.tsx",
  directory: "apps/web/src/routes/",
};

const Home = () => {
  const appName = useAppName();
  const { screens, texts } = useRootScreens();
  const [view, setView] = useState<View>("listings");

  if (screens.Starter) {
    const Screen = screens.Starter;
    return <Screen texts={texts} appName={appName} paths={STARTER_PATHS} />;
  }

  return (
    <main className="mx-auto flex min-h-full max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Marketplace de motos</h1>
          <p className="text-sm text-gray-600">Choisissez votre moto et demandez un rendez-vous.</p>
        </div>
        <nav className="flex gap-2">
          <button type="button" className="rounded-md border border-gray-300 px-3 py-2 text-sm" onClick={() => setView("listings")}>Annonces</button>
          <button type="button" className="rounded-md border border-gray-300 px-3 py-2 text-sm" onClick={() => setView("sell")}>Vendre</button>
          <button type="button" className="rounded-md border border-gray-300 px-3 py-2 text-sm" onClick={() => setView("admin")}>Administration</button>
        </nav>
      </header>
      {view === "listings" && <ListingsView />}
      {view === "sell" && <SellView />}
      {view === "admin" && <AdminView />}
    </main>
  );
};

export const Route = createFileRoute("/")({
  component: Home,
});
