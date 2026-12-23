import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" : les chemins restent valides sur GitHub Pages (dans un sous-dossier du dépôt)
export default defineConfig({ plugins: [react()], base: "./" });
