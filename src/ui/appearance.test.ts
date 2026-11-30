import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ACCENTS,DENSITIES,THEMES,DEFAULT_APPEARANCE,APPEARANCE_KEY,normalizeAppearance,loadAppearance,saveAppearance,type Appearance} from "./appearance.ts";
test("all appearance choices round trip independently",()=>{
  for(const theme of THEMES)for(const accent of ACCENTS)for(const density of DENSITIES){
    let value:string|null=null;
    const storage={getItem:(key:string)=>{assert.equal(key,APPEARANCE_KEY);return value;},setItem:(key:string,x:string)=>{assert.equal(key,APPEARANCE_KEY);value=x;}};
    const input:Appearance={version:1,theme,accent,density};
    assert.equal(saveAppearance(input,storage),true);assert.deepEqual(loadAppearance(storage),input);
  }
});
test("invalid settings recover field by field, old versions reset",()=>{
  assert.deepEqual(normalizeAppearance({version:2,theme:"light"}),DEFAULT_APPEARANCE);
  assert.deepEqual(normalizeAppearance({version:1,theme:"light",accent:"invalid",density:null}),{...DEFAULT_APPEARANCE,theme:"light"});
  for(const value of [null,undefined,42,"bad",[],{}])assert.deepEqual(normalizeAppearance(value),DEFAULT_APPEARANCE);
});
test("storage unavailable and malformed JSON never block launch",()=>{
  const bad={getItem:()=>{throw Error("denied");},setItem:()=>{throw Error("denied");}};
  assert.deepEqual(loadAppearance(bad),DEFAULT_APPEARANCE);assert.equal(saveAppearance({...DEFAULT_APPEARANCE},bad),false);
  assert.deepEqual(loadAppearance({getItem:()=>"{",setItem:()=>{}}),DEFAULT_APPEARANCE);
});
const css=readFileSync(new URL("./design-tokens.css",import.meta.url),"utf8");
test("every theme/accent combination exists and logic colors remain independent",()=>{
 for(const theme of THEMES)for(const accent of ACCENTS){
   const rule=css.split(`.mlad-app[data-theme="${theme}"][data-accent="${accent}"]`)[1]?.split("}")[0];
   assert.ok(rule);assert.match(rule,/--mlad-accent:/);assert.doesNotMatch(rule,/--mlad-logic-/);
 }
 for(const density of DENSITIES.slice(1))assert.ok(css.includes(`data-density="${density}"`));
});
test("primary foreground and semantic labels meet 4.5 contrast on their token backgrounds",()=>{
 const lum=(hex:string)=>{const x=hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*x[0]+.7152*x[1]+.0722*x[2];};
 for(const theme of THEMES){
  const block=css.split(`.mlad-app[data-theme="${theme}"] {`)[1].split("}")[0];
  const token=(k:string)=>{const match=block.match(new RegExp("--mlad-"+k+": (#[0-9a-f]{6});"));assert.ok(match,k);return match[1];};
  for(const [fg,bg] of [["text","canvas"],["text","panel"],["text","control"],["text","input"],["muted","panel"],["warning","warning-bg"],["danger","danger-bg"],["success","success-bg"],["logic-true","logic-true-bg"],["logic-false","logic-false-bg"],["logic-unknown","logic-unknown-bg"]]){
   const a=lum(token(fg)),b=lum(token(bg));assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,theme+" "+fg+"/"+bg);
  }
 }
});
test("appearance uses its own local settings, mounted workspaces and no controller calls",()=>{
 const app=readFileSync(new URL("../App.tsx",import.meta.url),"utf8");
 assert.match(app,/data-theme=\{appearance.theme\}/);assert.match(app,/saveAppearance\(appearance\)/);
 for(const workspace of ["NativeWorkspace","GraphWorkspace","AdvancedBlocksPanel"])assert.ok(app.includes("<"+workspace+" />"));
 assert.doesNotMatch(app,/invoke\(|fetch\(|cmd_/);
});
