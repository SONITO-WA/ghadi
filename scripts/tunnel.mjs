// Ouvre une adresse HTTPS publique temporaire vers http://localhost:3000 (test sur téléphone :
// notifications push, installation de l'app, Google). Utilise les certificats de Windows pour
// fonctionner même derrière un antivirus qui inspecte le HTTPS (Avast, Kaspersky…).
import { spawn } from "node:child_process";

const port = process.argv[2] ?? "3000";
const env = { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --use-system-ca`.trim() };
console.log(`→ Tunnel vers http://localhost:${port} … l'adresse https://….trycloudflare.com va s'afficher ci-dessous.`);
console.log("  Laisse « npm run dev » tourner dans un autre terminal. Ctrl+C pour fermer le tunnel.\n");
const p = spawn("npx", ["--yes", "cloudflared", "tunnel", "--url", `http://localhost:${port}`], { stdio: "inherit", env, shell: true });
p.on("exit", (c) => process.exit(c ?? 0));
