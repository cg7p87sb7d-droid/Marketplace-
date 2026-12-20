import { readFileSync, writeFileSync } from "node:fs";

const url = process.env.SUPABASE_URL || "";
const key = process.env.SUPABASE_ANON_KEY || "";

if (!url || !key) {
  console.warn(
    "SUPABASE_URL et/ou SUPABASE_ANON_KEY absents : le site est généré en mode démo (données d'exemple).",
  );
}

const templateUrl = new URL("../config.template.js", import.meta.url);
const outputUrl = new URL("../config.js", import.meta.url);
const template = readFileSync(templateUrl, "utf8");
const config = template
  .replace("__SUPABASE_URL__", () => url)
  .replace("__SUPABASE_ANON_KEY__", () => key);

writeFileSync(outputUrl, config);
