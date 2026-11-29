import fs from "fs";
import path from "path";
import * as esbuild from "esbuild";
function walk(dir) {
  let res = [];
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) res = res.concat(walk(p));
    else if (/\.(jsx?|tsx?)$/.test(f)) res.push(p);
  }
  return res;
}
const files = walk("src");
const errors = [];
for (const file of files) {
  try { esbuild.transformSync(fs.readFileSync(file, "utf8"), { loader: path.extname(file).slice(1) }); }
  catch (e) { errors.push({ module: file, error: e.message.split("\n")[0] }); }
}
console.log(JSON.stringify({ totalFiles: files.length, errors }));
const env = fs.existsSync(".env") ? fs.readFileSync(".env", "utf8") : "";
const url = (env.match(/VITE_SUPABASE_URL=(.*)/) || [])[1]?.trim();
const key = (env.match(/VITE_SUPABASE_ANON_KEY=(.*)/) || [])[1]?.trim();
if (url && key) {
  await fetch(`${url}/rest/v1/app_settings`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ setting_key: "zuka_ceo_health_report", setting_value: { totalFiles: files.length, errors, scannedAt: new Date().toISOString() } })
  });
  console.log("Synced to Supabase!");
} else { console.log("No .env keys found"); }
