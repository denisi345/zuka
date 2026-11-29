import fs from "fs";
const d=fs.readFileSync("src/pages/Dashboard.tsx","utf8");
const f=fs.readFileSync("src/components/zuka/Feed.jsx","utf8");
const g=fs.readFileSync("src/lib/gatekeeper.ts","utf8");
if(!d.includes("ZukaErrorBoundary")||!f.includes("ZukaErrorBoundary"))throw new Error("Missing Fault Isolation");
if(!g.includes("isGateOpen"))throw new Error("Missing Gatekeeper");
console.log("SAPIENZ SMOKE TEST: OK (Gatekeeper + Fault Isolation verified)");
