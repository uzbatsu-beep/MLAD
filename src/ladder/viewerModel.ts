import {isConditionLine,isTypedTerminal} from "./instructionCatalog.ts";
import {sourceCondition} from "./sourceNetwork.ts";
import type {SourceIdentity,SemanticNode,SemanticRung,ByteSpan} from "../engineering/types.ts";
export type ViewerOperandKind="RelayBit"|"RelayByte"|"RelayWord"|"MRegister"|"DecimalLiteral"|"PartNumber"|"Unrecognized";
export type ViewerLine={line:number;syntax_class:"Recognized"|"TypedCandidate"|"Unsupported"|"Malformed"|"Opaque"|"PostEndData"|"Structural";body_span:ByteSpan;text:string;text_truncated:boolean;mnemonic:string|null;operands:string[];operand_kinds:ViewerOperandKind[]};
export type ViewerBlock={kind:"Timer"|"Counter"|"GroupCopy";line:number;start_line:number;end_line:number;operands:string[];count_or_enable:string|null;reset:string|null;count_or_enable_inverted:boolean;reset_inverted:boolean;output:string|null;example_pattern_recognized:boolean};
export type ViewerSnapshot={schema_version:1;identity:SourceIdentity;lines:ViewerLine[];nodes:SemanticNode[];rungs:SemanticRung[];blocks:ViewerBlock[];blocks_truncated:boolean;unsupported_segments:number;analysis_complete:boolean;native_write_allowed:false};
export type ViewerRow={first:number;last:number;rung?:SemanticRung;block?:ViewerBlock;instructionLine?:number;sourceOnlyOut?:true;continuation?:true};
export type ViewerMode="ladder"|"split"|"source";
export function assertViewerSnapshot(v:ViewerSnapshot,id:SourceIdentity,counts:{rungs:number;nodes:number}){
 if(!v||v.schema_version!==1||v.native_write_allowed!==false||!v.identity||
 v.identity.source_sha256!==id.source_sha256||v.identity.controller!==id.controller||
 v.identity.byte_length!==id.byte_length||v.identity.line_count!==id.line_count||
 !Array.isArray(v.lines)||v.lines.length!==id.line_count||!Array.isArray(v.rungs)||v.rungs.length!==counts.rungs||
 !Array.isArray(v.nodes)||v.nodes.length!==counts.nodes||!Array.isArray(v.blocks))throw Error("Viewer: снимок или контракт не совпадает");
 let previousEnd=0;
 for(let i=0;i<v.lines.length;i++){const l=v.lines[i];if(l.line!==i+1||!l.body_span||!Number.isSafeInteger(l.body_span.start)||!Number.isSafeInteger(l.body_span.end)||l.body_span.start<previousEnd||l.body_span.end<l.body_span.start||l.body_span.end>id.byte_length||typeof l.text!=="string"||!Array.isArray(l.operands)||!Array.isArray(l.operand_kinds)||l.operand_kinds.length!==l.operands.length)throw Error("Viewer: неверные физические строки");previousEnd=l.body_span.end;}
 const validLine=(n:number)=>Number.isSafeInteger(n)&&n>=1&&n<=id.line_count;
 for(let i=0;i<v.rungs.length;i++){const x=v.rungs[i];if(x.number!==i+1||!validLine(x.first_line)||!validLine(x.output_line)||x.first_line>x.output_line||!Number.isSafeInteger(x.expression_root)||x.expression_root<0||x.expression_root>=v.nodes.length)throw Error("Viewer: неверная цепь");}
 for(const b of v.blocks){if(!validLine(b.start_line)||!validLine(b.line)||!validLine(b.end_line)||b.start_line>b.line||b.end_line<b.line)throw Error("Viewer: неверный блок");}
}
/** Every physical line occurs exactly once. Graphs anchor at source ranges;
 * overlap falls back to a source row rather than inventing a second network.
 * Bound each source cell even if a complex rung spans thousands of lines. */
export function buildViewerRows(v:ViewerSnapshot):ViewerRow[]{
 const anchors:ViewerRow[]=[...v.rungs.map(rung=>({first:rung.first_line,last:rung.output_line,rung})),
 ...v.blocks.map(block=>({first:block.example_pattern_recognized?block.start_line:block.line,last:block.example_pattern_recognized?block.end_line:block.line,block}))];
 anchors.sort((a,b)=>a.first-b.first||Number(!!b.rung)-Number(!!a.rung));
 const rows:ViewerRow[]=[];let line=1;
 for(const item of anchors){
  if(item.first<line)continue;
  while(line<item.first)rows.push({first:line,last:line++});
  const end=Math.min(item.last,item.first+63);
  rows.push({...item,last:end});line=end+1;
  while(line<=item.last)rows.push({first:line,last:line++,continuation:true});
 }
 while(line<=v.lines.length)rows.push({first:line,last:line++});
 // Recover local source topology for typed terminals and OUT omitted by the
 // semantic subset. Never promote it to a semantic rung or change analysis.
 const grouped:ViewerRow[]=[];
 for(const row of rows){
  const terminal=v.lines[row.first-1];
  const sourceOut=terminal.syntax_class==="Recognized"&&!terminal.text_truncated&&terminal.mnemonic==="OUT"&&terminal.operands.length===1&&terminal.operand_kinds[0]==="RelayBit"&&/^#?[0-9]{4}[0-7]$/.test(terminal.operands[0]);
  if(!row.rung&&!row.block&&!row.continuation&&row.first===row.last&&(sourceOut||isTypedTerminal(terminal))){
   let start=grouped.length;
   while(start>0&&grouped.length-start<63){const prev=grouped[start-1];if(prev.rung||prev.block||prev.instructionLine||prev.continuation||prev.first!==prev.last||prev.last!==row.first-(grouped.length-start)-1||!isConditionLine(v.lines[prev.first-1]))break;start--;}
   // A complete local prefix must start with STR/STR-NOT; otherwise keep raw rows.
   const first=start<grouped.length?grouped[start].first:row.first;
   const initial=v.lines[first-1].mnemonic;
   const preceding=grouped[start-1];
   const partialPrefix=preceding&&isConditionLine(v.lines[preceding.last-1])&&(grouped.length-start===63||preceding.continuation===true);
   if(first!==row.first&&(initial==="STR"||initial==="STR-NOT")&&!partialPrefix&&sourceCondition(v.lines.slice(first-1,row.first-1))){grouped.splice(start);grouped.push({first,last:row.last,instructionLine:row.first,...(sourceOut?{sourceOnlyOut:true as const}:{})});continue;}
   // An orphan OUT without a complete prefix stays a source card, not a coil network.
   grouped.push(sourceOut?row:{...row,instructionLine:row.first});continue;
  }
  grouped.push(row);
 }
 return grouped;
}
export type NetworkEntry={number:number;first:number;last:number;mnemonic:string;label:string};
/** N indexes all terminal rows; legacy R retains backend OUT numbering. */
export function networkIndex(v:ViewerSnapshot,rows=buildViewerRows(v)):NetworkEntry[]{
 const out:NetworkEntry[]=[];
 for(const row of rows){
  const terminal=row.rung?.output_line??row.block?.line??row.instructionLine;
  if(terminal===undefined)continue;
  const l=v.lines[terminal-1];
  out.push({number:out.length+1,first:row.first,last:row.rung?.output_line??(row.block?.example_pattern_recognized?row.block.end_line:row.last),mnemonic:l.mnemonic??row.block?.kind??"OUT",label:l.operands.join(", ")});
 }
 return out;
}
export function rowAtLine(rows:ViewerRow[],line:number):number{
 let low=0,high=rows.length-1;
 while(low<=high){const m=(low+high)>>>1,r=rows[m];if(line<r.first)high=m-1;else if(line>r.last)low=m+1;else return m;}
 return -1;
}
/** Fenwick tree: measured row heights, prefix sums and viewport lookup.
 * No assumption that a Network, nested branch, or source row has fixed height. */
export class VirtualMetrics{
 private heights:Float64Array;private tree:Float64Array;
 constructor(sizes:number[]){this.heights=Float64Array.from(sizes);this.tree=new Float64Array(sizes.length+1);
 for(let i=1;i<this.tree.length;i++){this.tree[i]+=this.heights[i-1];const p=i+(i&-i);if(p<this.tree.length)this.tree[p]+=this.tree[i];}}
 get count(){return this.heights.length;}
 size(i:number){return this.heights[i]??0;}
 offset(i:number){let sum=0;for(let x=Math.max(0,Math.min(this.count,i));x>0;x-=x&-x)sum+=this.tree[x];return sum;}
 get total(){return this.offset(this.count);}
 setSize(i:number,size:number){if(i<0||i>=this.count||!Number.isFinite(size)||size<1)return 0;
 const delta=size-this.heights[i];if(Math.abs(delta)<.5)return 0;this.heights[i]=size;
 for(let x=i+1;x<=this.count;x+=x&-x)this.tree[x]+=delta;return delta;}
 indexAt(y:number){if(!this.count)return -1;let lo=0,hi=this.count-1;while(lo<hi){const mid=(lo+hi)>>>1;if(this.offset(mid+1)<=y)lo=mid+1;else hi=mid;}return lo;}
 range(top:number,height:number,overscan=400){if(!this.count)return [0,0] as const;return [this.indexAt(Math.max(0,top-overscan)),this.indexAt(top+height+overscan)+1] as const;}
}
export function estimateRow(row:ViewerRow,mode:ViewerMode,zoom:number,sourceZoom:number){
 const src=(row.last-row.first+1)*Math.ceil(19*sourceZoom)+10;
 const graph=row.rung?Math.ceil(210*zoom)+48:row.block?Math.ceil(240*zoom)+48:row.instructionLine?Math.ceil(175*zoom)+48:68;
 return mode==="source"?src:mode==="ladder"?graph:Math.max(src,graph);
}

export type NavigationHistory={lines:number[];cursor:number};
export const emptyHistory=():NavigationHistory=>({lines:[],cursor:-1});
export function visitLine(h:NavigationHistory,line:number):NavigationHistory{
 if(!Number.isSafeInteger(line)||line<1||h.lines[h.cursor]===line)return h;
 const lines=[...h.lines.slice(0,h.cursor+1),line].slice(-128);
 return {lines,cursor:lines.length-1};
}
export function stepHistory(h:NavigationHistory,direction:-1|1):NavigationHistory{
 const cursor=h.cursor+direction;return cursor<0||cursor>=h.lines.length?h:{...h,cursor};
}
export type SearchScope="all"|"part1"|"part2";
export type OperandHit={line:number;mnemonic:string;section:SearchScope};
export function canonicalOperand(value:string):string|null{
 const text=value.trim().toUpperCase();
 if(/^#?[0-9]{4}[0-7]$/.test(text))return text.startsWith("#")?text:"#"+text;
 if(/^(?:W#[0-9]{4}0|M[0-9]{3})$/.test(text))return text;
 return null;
}
/** Exact, syntactically accepted operand references, not effective reads/writes.
 * PART markers are source claims only; END and post-END data are excluded. */
export function findOperandHits(snapshot:ViewerSnapshot,query:string,coilOnly:boolean,scope:SearchScope):OperandHit[]{
 const address=canonicalOperand(query);if(!address)return [];
 let section:SearchScope="all";const hits:OperandHit[]=[];
 for(const l of snapshot.lines){
  if(l.syntax_class!=="Recognized"&&l.syntax_class!=="TypedCandidate")continue;
  if(l.mnemonic==="END")break;
  if(l.mnemonic==="PART"){section=l.operands[0]==="1"?"part1":l.operands[0]==="2"?"part2":"all";continue;}
  if(!l.mnemonic||(scope!=="all"&&scope!==section)||(coilOnly&&l.mnemonic!=="OUT"))continue;
  // Rust operand kind distinguishes bare relay bits from immediate decimal literals.
  // Exact spelling/start address only: no group overlap or alias inference.
  if(l.operands.some((o,i)=>["RelayBit","RelayByte","RelayWord","MRegister"].includes(l.operand_kinds[i])&&canonicalOperand(o)===address))
   hits.push({line:l.line,mnemonic:l.mnemonic,section});
 }
 return hits;
}
export function occurrenceIndex(hits:OperandHit[],line:number|null,direction:-1|1):number{
 if(!hits.length)return -1;
 if(direction===1){const i=hits.findIndex(h=>line===null||h.line>line);return i<0?0:i;}
 if(line===null)return hits.length-1;
 for(let i=hits.length-1;i>=0;i--)if(hits[i].line<line)return i;
 return hits.length-1;
}
export function normalizeSplit(value:unknown):number{
 return typeof value==="number"&&Number.isFinite(value)?Math.min(80,Math.max(25,Math.round(value))):58;
}
/** Preserve the actual logical viewport anchor, not a stale selected Network. */
export function remapScroll(old:VirtualMetrics,next:VirtualMetrics,top:number):number{
 const i=old.indexAt(Math.max(0,top));if(i<0||i>=next.count)return 0;
 const fraction=Math.max(0,Math.min(1,(top-old.offset(i))/Math.max(1,old.size(i))));
 return next.offset(i)+fraction*Math.max(0,next.size(i)-1);
}
export function copyDisplayRange(snapshot:ViewerSnapshot,first:number,last:number):{text:string;truncated:boolean}{
 const lines=snapshot.lines.slice(Math.max(0,first-1),Math.min(last,snapshot.lines.length));
 return {text:lines.map(l=>l.text).join("\r\n"),truncated:lines.some(l=>l.text_truncated)};
}
