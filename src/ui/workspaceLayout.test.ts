import test from "node:test";
import assert from "node:assert/strict";
import {normalizeWorkspaceLayout,DEFAULT_WORKSPACE_LAYOUT,loadWorkspaceLayout,saveWorkspaceLayout} from "./workspaceLayout.ts";
test("workspace defaults and malformed storage recover",()=>{
 for(const x of [null,42,{}, {version:2}])assert.deepEqual(normalizeWorkspaceLayout(x),DEFAULT_WORKSPACE_LAYOUT);
 assert.deepEqual(loadWorkspaceLayout({getItem:()=>"{",setItem:()=>{}}),DEFAULT_WORKSPACE_LAYOUT);
});
test("workspace dimensions clamp and flags stay typed",()=>{
 assert.deepEqual(normalizeWorkspaceLayout({version:1,left:900,right:10,height:-10,explorer:false,bottom:"false"}),{...DEFAULT_WORKSPACE_LAYOUT,left:420,right:200,height:100,explorer:false});
});
test("visibility and dimensions persist independently of source state",()=>{
 let raw:string|null=null;const storage={getItem:()=>raw,setItem:(_:string,s:string)=>{raw=s;}};
 const layout={...DEFAULT_WORKSPACE_LAYOUT,explorer:false,bottom:true,right:360,height:240};
 assert.equal(saveWorkspaceLayout(layout,storage),true);assert.deepEqual(loadWorkspaceLayout(storage),layout);
 assert.equal(saveWorkspaceLayout(layout,{getItem:()=>null,setItem:()=>{throw Error("denied");}}),false);
});
