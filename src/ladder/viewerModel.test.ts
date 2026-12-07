import test from "node:test";
import assert from "node:assert/strict";
import {VirtualMetrics,buildViewerRows,rowAtLine,assertViewerSnapshot,type ViewerSnapshot} from "./viewerModel.ts";
const snapshot=(n:number):ViewerSnapshot=>({schema_version:1,identity:{controller:"YRC1000",source_sha256:"a".repeat(64),byte_length:n*5,line_count:n},lines:Array.from({length:n},(_,i)=>({line:i+1,syntax_class:"Structural",body_span:{start:i*5,end:i*5+4},text:"line",text_truncated:false,mnemonic:null,operands:[],operand_kinds:[]})),nodes:[{op:{Contact:{relay:70010,inverted:false}},line:1,span:{start:0,end:4}}],rungs:[],blocks:[],blocks_truncated:false,unsupported_segments:0,analysis_complete:false,native_write_allowed:false});
test("physical source coverage is exact even with overlapping and long ranges",()=>{const v=snapshot(150);
 v.rungs=[{number:1,first_line:3,output_line:100,output:70020,inputs:[70010],expression_preview:"",expression_root:0,section:"Unspecified"}];
 v.blocks=[{kind:"Timer",line:20,start_line:20,end_line:21,operands:[],count_or_enable:null,reset:null,count_or_enable_inverted:false,reset_inverted:false,output:null,example_pattern_recognized:false}];
 const rows=buildViewerRows(v);assert.equal(rows.filter(r=>r.rung).length,1);
 assert.deepEqual(rows.flatMap(r=>Array.from({length:r.last-r.first+1},(_,i)=>r.first+i)),Array.from({length:150},(_,i)=>i+1));
 assert.equal(rows[rowAtLine(rows,100)].last,100);assert.equal(rowAtLine(rows,151),-1);
});
test("200000 variable height rows mount only viewport plus overscan",()=>{const v=new VirtualMetrics(Array.from({length:200000},(_,i)=>i%2?21:180));const [a,b]=v.range(v.total-600,600);assert.ok(b-a<30);assert.equal(b,200000);assert.equal(v.indexAt(0),0);assert.equal(v.indexAt(v.total-1),199999);});
test("prefix sums update and navigation honors measured heights",()=>{const v=new VirtualMetrics([20,200,60,30]);assert.equal(v.offset(2),220);assert.equal(v.indexAt(220),2);assert.equal(v.setSize(1,300),100);assert.equal(v.total,410);assert.equal(v.indexAt(319),1);assert.equal(v.indexAt(320),2);});
test("stale, incomplete and out of range projections are rejected",()=>{const v=snapshot(3);assert.doesNotThrow(()=>assertViewerSnapshot(v,v.identity,{rungs:0,nodes:1}));assert.throws(()=>assertViewerSnapshot(v,{...v.identity,source_sha256:"b".repeat(64)},{rungs:0,nodes:1}));assert.throws(()=>assertViewerSnapshot(v,v.identity,{rungs:1,nodes:1}));v.lines[2].line=5;assert.throws(()=>assertViewerSnapshot(v,v.identity,{rungs:0,nodes:1}));});

import {emptyHistory,visitLine,stepHistory,findOperandHits,occurrenceIndex,normalizeSplit,remapScroll,copyDisplayRange,canonicalOperand} from "./viewerModel.ts";
test("navigation history deduplicates, branches and stays bounded",()=>{
 let h=visitLine(emptyHistory(),3);h=visitLine(h,8);assert.equal(visitLine(h,8),h);
 h=stepHistory(h,-1);assert.equal(h.lines[h.cursor],3);h=visitLine(h,11);assert.deepEqual(h.lines,[3,11]);
 for(let i=12;i<250;i++)h=visitLine(h,i);assert.equal(h.lines.length,128);assert.equal(stepHistory(h,1),h);
});
test("exact operand and OUT search distinguish PART sections, literals, groups and post-END data",()=>{
 const v=snapshot(10);
 const line=(n:number,mnemonic:string,operands:string[],syntax_class:ViewerSnapshot["lines"][number]["syntax_class"]="Recognized",kinds:ViewerSnapshot["lines"][number]["operand_kinds"]=operands.map(o=>o.startsWith("W#")?"RelayWord":o.startsWith("#")?"RelayBit":o.startsWith("M")?"MRegister":"DecimalLiteral"))=>Object.assign(v.lines[n-1],{mnemonic,operands,operand_kinds:kinds,syntax_class});
 line(1,"PART",["1"]);line(2,"STR",["70025"],"Recognized",["RelayBit"]);line(3,"OUT",["#70025"]);line(4,"MOV",["70025","M005"],"TypedCandidate");
 line(5,"PART",["2"]);line(6,"OUT",["#70025"]);line(7,"OUT",["#70025"],"Malformed");line(8,"GSTR",["W#70020"]);line(9,"END",[]);line(10,"OUT",["#70025"]);
 const hits=findOperandHits(v,"70025",false,"all");assert.deepEqual(hits.map(x=>x.line),[2,3,6]);
 assert.deepEqual(findOperandHits(v,"#70025",true,"part2").map(x=>x.line),[6]);
 assert.deepEqual(findOperandHits(v,"m005",false,"all").map(x=>x.line),[4]);
 assert.equal(canonicalOperand("#70029"),null);assert.equal(occurrenceIndex(hits,6,1),0);assert.equal(occurrenceIndex(hits,2,-1),2);
});
test("mode and width changes retain fractional viewport anchor",()=>{
 const old=new VirtualMetrics([100,200,70]),next=new VirtualMetrics([30,40,20]);
 assert.equal(remapScroll(old,next,200),49.5);assert.equal(remapScroll(old,next,0),0);
 assert.equal(normalizeSplit(99),80);assert.equal(normalizeSplit(-1),25);assert.equal(normalizeSplit(null),58);
});
test("copy uses display text only and reports truncated source",()=>{
 const v=snapshot(3);v.lines[1].text="STR #70025";v.lines[1].text_truncated=true;
 assert.deepEqual(copyDisplayRange(v,1,2),{text:"line\r\nSTR #70025",truncated:true});
});

test("typed terminals group only unclaimed contiguous condition source; no fake OUT",()=>{
 const v=snapshot(9);
 const set=(n:number,mnemonic:string,operands:string[],syntax_class:ViewerSnapshot["lines"][number]["syntax_class"],operand_kinds:ViewerSnapshot["lines"][number]["operand_kinds"])=>Object.assign(v.lines[n-1],{mnemonic,operands,syntax_class,operand_kinds});
 set(1,"STR",["#70010"],"Recognized",["RelayBit"]);set(2,"AND-NOT",["#70011"],"Recognized",["RelayBit"]);set(3,"ADD",["M001","1","M002"],"TypedCandidate",["MRegister","DecimalLiteral","MRegister"]);set(4,"STR",["#70012"],"Recognized",["RelayBit"]);set(5,"PART",["2"],"Recognized",["PartNumber"]);set(6,"CMP",["M001","M002"],"TypedCandidate",["MRegister","MRegister"]);set(7,"END",[],"Recognized",[]);set(8,"PLS",["#70020"],"PostEndData",["RelayBit"]);
 const rows=buildViewerRows(v);assert.deepEqual(rows[0],{first:1,last:3,instructionLine:3});assert.deepEqual(rows.find(r=>r.first===6),{first:6,last:6,instructionLine:6});assert.equal(rows.find(r=>r.first===8)?.instructionLine,undefined);assert.equal(rows.some(r=>r.rung),false);assert.deepEqual(rows.flatMap(r=>Array.from({length:r.last-r.first+1},(_,i)=>r.first+i)),[1,2,3,4,5,6,7,8,9]);
});

import {sourceCondition} from "./sourceNetwork.ts";
import {layoutCircuit} from "./graphModel.ts";
import {networkIndex} from "./viewerModel.ts";
function condition(n:number,m:string,address?:string):ViewerSnapshot["lines"][number]{return {...snapshot(1).lines[0],line:n,mnemonic:m,syntax_class:"Recognized",operands:address?[address]:[],operand_kinds:address?["RelayBit"]:[]};}
test("source-only series NC and nested branch joins reuse circuit layout",()=>{
 const expr=sourceCondition([condition(1,"STR","#70010"),condition(2,"AND-NOT","#70011"),condition(3,"STR","#70012"),condition(4,"STR-NOT","#70013"),condition(5,"AND-STR"),condition(6,"OR-STR")]);
 assert.ok(expr);assert.equal(expr.kind,"or");const layout=layoutCircuit(expr,true);assert.equal(layout.contacts.length,4);assert.equal(layout.contacts.filter(c=>c.normallyClosed).length,2);assert.ok(layout.wires.length>4);
});
test("unbalanced branches, missing STR, malformed and gaps fail closed",()=>{
 assert.equal(sourceCondition([condition(1,"AND","#70010")]),null);assert.equal(sourceCondition([condition(1,"STR","#70010"),condition(2,"STR","#70011")]),null);assert.equal(sourceCondition([condition(1,"STR","#70010"),condition(2,"OR-STR")]),null);assert.equal(sourceCondition([condition(1,"STR","#70010"),condition(3,"AND","#70011")]),null);
 assert.equal(sourceCondition([{...condition(1,"STR","#70010"),syntax_class:"Malformed"}]),null);
});
test("all terminal networks retain source order and no inferred conditions after a terminal",()=>{
 const v=snapshot(7);v.lines[0]=condition(1,"STR","#70010");v.lines[1]={...v.lines[1],syntax_class:"TypedCandidate",mnemonic:"MOV",operands:["M001","M002"],operand_kinds:["MRegister","MRegister"]};v.lines[2]={...v.lines[1],line:3,mnemonic:"MOV"};v.lines[3]=condition(4,"STR","#70011");v.lines[4]=condition(5,"OUT","#70020");v.rungs=[{number:1,first_line:4,output_line:5,output:70020,inputs:[70011],expression_preview:"",expression_root:0,section:"Unspecified"}];
 const rows=buildViewerRows(v);assert.deepEqual(networkIndex(v,rows).map(n=>[n.number,n.first,n.mnemonic]),[[1,1,"MOV"],[2,3,"MOV"],[3,4,"OUT"]]);assert.equal(rows[1].first,3);assert.equal(rows[1].last,3);
});

test("four source patterns reconstruct MOV SUB SHL and serial NC terminals",()=>{
 for(const [mnemonic,operands,kinds] of [["MOV",["M241","M011"],["MRegister","MRegister"]],["SUB",["65535","M015","M015"],["DecimalLiteral","MRegister","MRegister"]],["SHL",["M015","1","M016"],["MRegister","DecimalLiteral","MRegister"]],["MOV",["65535","M007"],["DecimalLiteral","MRegister"]]] as const){
  const v=snapshot(4);v.lines[0]=condition(1,"STR","#70010");v.lines[1]=condition(2,"AND-NOT","#70011");v.lines[2]=condition(3,"AND-NOT","#70012");v.lines[3]={...v.lines[3],mnemonic,syntax_class:"TypedCandidate",operands:[...operands],operand_kinds:[...kinds]};
  const rows=buildViewerRows(v);assert.equal(rows.length,1);assert.equal(rows[0].instructionLine,4);const graph=sourceCondition(v.lines.slice(0,3));assert.ok(graph);assert.equal(layoutCircuit(graph,true).contacts.filter(c=>c.normallyClosed).length,2);
 }
});
test("a branch crossing resource limit or structural barrier does not create a partial graphic",()=>{
 const v=snapshot(66);for(let i=0;i<65;i++)v.lines[i]=condition(i+1,i===0||i===3?"STR":"AND","#70010");v.lines[65]={...v.lines[65],syntax_class:"TypedCandidate",mnemonic:"MOV",operands:["M001","M002"],operand_kinds:["MRegister","MRegister"]};const rows=buildViewerRows(v);assert.equal(rows.at(-1)?.first,66);
});

// Synthetic source-only regression: typed instruction taints semantic analysis,
// but the following explicit STR/OUT fragment remains visible as local topology.
test("recover missing OUT graph after typed terminal without modifying semantic rungs",()=>{
 const v=snapshot(7);v.lines[0]=condition(1,"STR","#70010");v.lines[1]={...v.lines[1],syntax_class:"TypedCandidate",mnemonic:"SHL",operands:["M001","1","M002"],operand_kinds:["MRegister","DecimalLiteral","MRegister"]};v.lines[2]=condition(3,"STR","#70011");v.lines[3]=condition(4,"OUT","#70020");v.lines[4]=condition(5,"STR-NOT","#70012");v.lines[5]=condition(6,"OUT","#70021");v.rungs=[{number:1,first_line:5,output_line:6,output:70021,inputs:[70012],expression_preview:"",expression_root:0,section:"Unspecified"}];
 const rows=buildViewerRows(v);assert.deepEqual(rows[1],{first:3,last:4,instructionLine:4,sourceOnlyOut:true});assert.equal(rows[2].rung,v.rungs[0]);assert.equal(v.rungs.length,1);assert.equal(rowAtLine(rows,3),rowAtLine(rows,4));assert.deepEqual(networkIndex(v,rows).map(n=>[n.number,n.first,n.mnemonic]),[[1,1,"SHL"],[2,3,"OUT"],[3,5,"OUT"]]);assert.deepEqual(rows.flatMap(r=>Array.from({length:r.last-r.first+1},(_,i)=>r.first+i)),[1,2,3,4,5,6,7]);
});
test("source-only OUT rejects invalid, unbalanced, orphan and post-END prefixes",()=>{
 const v=snapshot(13);v.lines[0]=condition(1,"STR","#70010");v.lines[1]=condition(2,"STR","#70011");v.lines[2]=condition(3,"OUT","#70020");v.lines[3]=condition(4,"STR","#70012");v.lines[4]={...condition(5,"OUT","#70021"),syntax_class:"Malformed"};v.lines[5]=condition(6,"OUT","#70022");v.lines[6]=condition(7,"STR-NOT","#70013");v.lines[7]=condition(8,"OR","#70014");v.lines[8]=condition(9,"OUT","#70023");v.lines[9]=condition(10,"END");v.lines[10]={...condition(11,"STR","#70015"),syntax_class:"PostEndData"};v.lines[11]={...condition(12,"OUT","#70024"),syntax_class:"PostEndData"};
 const rows=buildViewerRows(v);assert.deepEqual(rows.filter(r=>r.sourceOnlyOut),[{first:7,last:9,instructionLine:9,sourceOnlyOut:true}]);assert.equal(v.rungs.length,0);
});
test("source-only reconstruction does not reuse continuation rows of an existing long graph",()=>{
 const v=snapshot(70);v.rungs=[{number:1,first_line:1,output_line:66,output:70020,inputs:[70010],expression_preview:"",expression_root:0,section:"Unspecified"}];v.lines[64]=condition(65,"STR","#70010");v.lines[65]=condition(66,"OUT","#70020");v.lines[66]=condition(67,"OUT","#70021");v.lines[67]=condition(68,"STR","#70011");v.lines[68]=condition(69,"OUT","#70022");const rows=buildViewerRows(v);assert.deepEqual(rows.filter(r=>r.sourceOnlyOut),[{first:68,last:69,instructionLine:69,sourceOnlyOut:true}]);assert.equal(rows.filter(r=>r.rung).length,1);
});

import {nameRecords,filterNames,registerNames} from "./signalNames.ts";
test("observed IOMNAME profile is explicit, preserves empty slots, never infers I/O addresses",()=>{
 const entries=Array.from({length:1000},(_,i)=>({section:"//NAME",ordinal:i+1,line:i+3,slot:1,label:i===150||i===999?"SYNTHETIC":""}));
 const names=nameRecords("IOMNAME.DAT","a".repeat(64),entries,"YRC1000",true);assert.equal(names[150].address,"M150");assert.equal(names[999].address,"M999");assert.equal(filterNames(names,"synthetic",true).length,2);assert.equal(registerNames(names).size,2);assert.equal(registerNames(nameRecords("IOMNAME.DAT","a",entries,"DX200",true)).size,0);assert.equal(registerNames(nameRecords("IOMNAME.DAT","a",entries,"YRC1000",false)).size,0);assert.equal(registerNames(nameRecords("EXIONAME.DAT","a",entries,"YRC1000",true)).size,0);assert.equal(registerNames(nameRecords("IONAME.DAT","a",entries,"YRC1000",true)).size,0);assert.equal(registerNames(nameRecords("IOMNAME.DAT","a",entries.slice(1),"YRC1000",true)).size,0);
});

import {resolvedNames,nameConfig,validBindingAddress} from "./signalNames.ts";
test("manual DAT binding is independent of comments and exact source position",()=>{const rows=nameRecords("IONAME.DAT","a".repeat(64),[{section:"//IN",ordinal:1,line:3,slot:1,label:"SYNTHETIC"}],"YRC1000",false);const b={kind:"IONAME.DAT" as const,sha:"a".repeat(64),line:3,slot:1,address:"#70010"};assert.equal(resolvedNames(rows,[b]).get("#70010"),"[M] SYNTHETIC");assert.equal(resolvedNames(rows,[{...b,sha:"b".repeat(64)}]).size,0);assert.equal(resolvedNames(rows,[{...b,slot:2}]).size,0);assert.equal(validBindingAddress("#70019"),false);assert.deepEqual(nameConfig([],false,[b])?.bindings,[b]);assert.equal(nameConfig([],false,[]),null);});
