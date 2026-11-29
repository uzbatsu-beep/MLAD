import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const pkg=JSON.parse(read("package.json"));
const lock=JSON.parse(read("package-lock.json"));
test("Vite 8.4 and plugin 6 are pinned, with Rolldown and no esbuild fallback",()=>{
  assert.match(pkg.devDependencies.vite,/^8\.4\.\d+$/);
  assert.match(pkg.devDependencies["@vitejs/plugin-react"],/^6\.\d+\.\d+$/);
  for(const k of ["vite","@vitejs/plugin-react"]){
    assert.equal(lock.packages[""].devDependencies[k],pkg.devDependencies[k]);
    assert.equal(lock.packages["node_modules/"+k].version,pkg.devDependencies[k]);
  }
  assert.ok(lock.packages["node_modules/rolldown"]);
  assert.ok(!Object.keys(lock.packages).some(k=>/\/esbuild$|\/@esbuild\//.test(k)));
  for(const k of ["react","react-dom"]) assert.match(lock.packages["node_modules/"+k].version,/^18\./);
  assert.match(lock.packages["node_modules/typescript"].version,/^5\.9\./);
});
test("common Node pin is used by standard frontend, Windows and audit jobs",()=>{
  assert.match(read(".node-version").trim(),/^(22|24)\.\d+\.\d+$/);
  for(const f of ["validation.yml","windows-security-acceptance.yml","dependency-audit.yml"]){
    const workflow=read(".github/workflows/"+f);
    assert.match(workflow,/node-version-file: '\.node-version'/);
    assert.doesNotMatch(workflow,/node-version: ["'](?:22|24)["']/);
  }
});
test("Tauri contract and explicit targets retained; Oxc rather than esbuild",()=>{
  const c=JSON.parse(read("src-tauri/tauri.conf.json"));
  assert.deepEqual(c.build,{beforeDevCommand:"npm run dev",beforeBuildCommand:"npm run build",devUrl:"http://localhost:5173",frontendDist:"../dist"});
  const v=read("vite.config.ts");
  for(const s of ['host: "localhost"','allowedHosts: []','strict: "extended"','publicDir: false','"chrome105"','"safari13"','"oxc"'])assert.ok(v.includes(s),s);
  assert.doesNotMatch(v,/["']esbuild["']/);
});
