import type {SourceIdentity,SemanticNode,SemanticRung,ByteSpan} from "../engineering/types.ts";
export type ViewerLine={line:number;syntax_class:"Recognized"|"TypedCandidate"|"Unsupported"|"Malformed"|"Opaque"|"PostEndData"|"Structural";body_span:ByteSpan;text:string;text_truncated:boolean;mnemonic:string|null;operands:string[]};
export type ViewerBlock={kind:"Timer"|"Counter"|"GroupCopy";line:number;start_line:number;end_line:number;operands:string[];count_or_enable:string|null;reset:string|null;count_or_enable_inverted:boolean;reset_inverted:boolean;output:string|null;example_pattern_recognized:boolean};
export type ViewerSnapshot={schema_version:1;identity:SourceIdentity;lines:ViewerLine[];nodes:SemanticNode[];rungs:SemanticRung[];blocks:ViewerBlock[];blocks_truncated:boolean;unsupported_segments:number;analysis_complete:boolean;native_write_allowed:false};
export type ViewerRow={first:number;last:number;rung?:SemanticRung;block?:ViewerBlock};
export type ViewerMode="ladder"|"split"|"source";
export function assertViewerSnapshot(v:ViewerSnapshot,id:SourceIdentity,counts:{rungs:number;nodes:number}){
 if(!v||v.schema_version!==1||v.native_write_allowed!==false||!v.identity||
 v.identity.source_sha256!==id.source_sha256||v.identity.controller!==id.controller||
 v.identity.byte_length!==id.byte_length||v.identity.line_count!==id.line_count||
 !Array.isArray(v.lines)||v.lines.length!==id.line_count||!Array.isArray(v.rungs)||v.rungs.length!==counts.rungs||
 !Array.isArray(v.nodes)||v.nodes.length!==counts.nodes||!Array.isArray(v.blocks))throw Error("Viewer: снимок или контракт не совпадает");
 let previousEnd=0;
 for(let i=0;i<v.lines.length;i++){const l=v.lines[i];if(l.line!==i+1||!l.body_span||!Number.isSafeInteger(l.body_span.start)||!Number.isSafeInteger(l.body_span.end)||l.body_span.start<previousEnd||l.body_span.end<l.body_span.start||l.body_span.end>id.byte_length||typeof l.text!=="string"||!Array.isArray(l.operands))throw Error("Viewer: неверные физические строки");previousEnd=l.body_span.end;}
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
  while(line<=item.last)rows.push({first:line,last:line++});
 }
 while(line<=v.lines.length)rows.push({first:line,last:line++});
 return rows;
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
 const graph=row.rung?Math.ceil(210*zoom)+48:row.block?Math.ceil(240*zoom)+48:68;
 return mode==="source"?src:mode==="ladder"?graph:Math.max(src,graph);
}
