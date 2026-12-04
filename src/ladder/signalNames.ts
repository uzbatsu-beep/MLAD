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
