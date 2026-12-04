import type {Controller} from "../engineering/types.ts";
export type NameKind="IONAME.DAT"|"IOMNAME.DAT"|"EXIONAME.DAT";
export type NamePosition={section:string;ordinal:number;line:number;slot:number;label:string};
export type NameFile={kind:Exclude<NameKind,"IONAME.DAT">;source_sha256:string;byte_length:number;entries:NamePosition[];native_write_allowed:false};
export type NameRecord={kind:NameKind;sha:string;position:NamePosition;address?:string;evidence:"Unmapped"|"ProfileCandidate"};
export function nameRecords(kind:NameKind,sha:string,entries:NamePosition[],controller:Controller,profile:boolean):NameRecord[]{
 const applicable=kind==="IOMNAME.DAT"&&controller==="YRC1000"&&profile&&entries.length===1000&&entries.every((e,i)=>e.section==="//NAME"&&e.ordinal===i+1&&e.line===i+3&&e.slot===1);
 return entries.map((position,i)=>({kind,sha,position,address:applicable?"M"+String(i).padStart(3,"0"):undefined,evidence:applicable?"ProfileCandidate":"Unmapped"}));
}
export function filterNames(records:NameRecord[],query:string,hideEmpty:boolean){const q=query.trim().toLowerCase();return records.filter(r=>(!hideEmpty||r.position.label.trim()!=="")&&(!q||[r.kind,r.position.section,r.position.label,r.address??"",String(r.position.ordinal)].some(v=>v.toLowerCase().includes(q))));}
export function registerNames(records:NameRecord[]):Map<string,string>{const result=new Map<string,string>();for(const r of records)if(r.address&&r.position.label)result.set(r.address,r.position.label);return result;}

export type NameBinding={address:string;kind:NameKind;sha:string;line:number;slot:number};
export type NameConfig={iomname_sha256:string|null;exioname_sha256:string|null;profile:boolean;bindings:NameBinding[]};
export function bindingRecord(records:NameRecord[],b:NameBinding){return records.find(r=>r.kind===b.kind&&r.sha===b.sha&&r.position.line===b.line&&r.position.slot===b.slot&&r.position.label.trim()!=="");}
export function validBindingAddress(address:string){return /^#[0-9]{4}[0-7]$/.test(address)||/^M[0-9]{3}$/.test(address);}
export function resolvedNames(records:NameRecord[],bindings:NameBinding[]):Map<string,string>{
 const names=new Map<string,string>();for(const r of records)if(r.address&&r.position.label)names.set(r.address,"[P] "+r.position.label);
 for(const b of bindings){const r=bindingRecord(records,b);if(r&&validBindingAddress(b.address))names.set(b.address,"[M] "+r.position.label);}
 return names;
}
export function nameConfig(files:NameFile[],profile:boolean,bindings:NameBinding[]):NameConfig|null{
 return files.length||bindings.length?{iomname_sha256:files.find(f=>f.kind==="IOMNAME.DAT")?.source_sha256??null,exioname_sha256:files.find(f=>f.kind==="EXIONAME.DAT")?.source_sha256??null,profile,bindings}:null;
}
