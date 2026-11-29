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
