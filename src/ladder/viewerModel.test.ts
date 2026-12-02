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
