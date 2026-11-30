export type WorkspaceLayout={version:1;explorer:boolean;inspector:boolean;bottom:boolean;left:number;right:number;height:number};
export const DEFAULT_WORKSPACE_LAYOUT:Readonly<WorkspaceLayout>=Object.freeze({version:1,explorer:true,inspector:true,bottom:false,left:200,right:270,height:180});
const KEY="mlad.workspace.layout.v1";
type StoragePort=Pick<Storage,"getItem"|"setItem">;
const clamp=(value:unknown,min:number,max:number,fallback:number)=>typeof value==="number"&&Number.isFinite(value)?Math.round(Math.max(min,Math.min(max,value))):fallback;
export function normalizeWorkspaceLayout(raw:unknown):WorkspaceLayout{
 const d=DEFAULT_WORKSPACE_LAYOUT;
 if(!raw||typeof raw!=="object"||!("version" in raw)||raw.version!==1)return {...d};
 const v=raw as Partial<WorkspaceLayout>;
 return {version:1,explorer:typeof v.explorer==="boolean"?v.explorer:d.explorer,inspector:typeof v.inspector==="boolean"?v.inspector:d.inspector,bottom:typeof v.bottom==="boolean"?v.bottom:d.bottom,left:clamp(v.left,150,420,d.left),right:clamp(v.right,200,480,d.right),height:clamp(v.height,100,360,d.height)};
}
export function loadWorkspaceLayout(storage?:StoragePort):WorkspaceLayout{try{return normalizeWorkspaceLayout(JSON.parse((storage??globalThis.localStorage).getItem(KEY)??"null"));}catch{return {...DEFAULT_WORKSPACE_LAYOUT};}}
export function saveWorkspaceLayout(layout:WorkspaceLayout,storage?:StoragePort):boolean{try{(storage??globalThis.localStorage).setItem(KEY,JSON.stringify(normalizeWorkspaceLayout(layout)));return true;}catch{return false;}}
