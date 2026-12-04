import { useMemo, useState } from "react";
import type {SourceTerminal} from "../ladder/sourceNetwork.ts";
import {isAddressKind} from "../ladder/instructionCatalog.ts";
import { SvgOperandInput } from "./SvgOperandInput.tsx";
import { layoutCircuit, type GraphExpr, type ContactLocation } from "../ladder/graphModel.ts";
import {
  contactLogicState, expressionLogicState, STATE_BACKGROUNDS, STATE_COLORS,
  type LogicState, type SignalSnapshot,
} from "../ladder/visualState.ts";

type Props={
  expression: GraphExpr;
  output?: string;
  /** Read-only source terminal; never an OUT coil or simulation. */
  terminal?: SourceTerminal;
  onSelectTerminal?:()=>void;
  zoom?: number;
  selectedContactId?: string | null;
  onSelectContact?: (id:string)=>void;
  /** Invoked only in the editable JSON draft (never in native CIOPRG viewer). */
  onEditContactAddress?: (id:string,value:string)=>void;
  onEditOutputAddress?: (value:string)=>void;
  readOnly?: boolean;
  /** Present only in manually driven offline diagnostics; never live HSES. */
  signalValues?: SignalSnapshot;
  /** Responsive SVG with a single shared vertical workspace scroll. */
  fitToWidth?: boolean;
  /** Local annotations only: editing never modifies native CIO addresses. */
  onEditComment?: (address:string)=>void;
  commentForAddress?: (address:string)=>string;
  nameForAddress?: (address:string)=>string|undefined;
  onCommitComment?: (address:string,value:string)=>boolean;
  onFindCoil?: (address:string)=>void;
};
const WIRE="var(--mlad-wire)";
const TEXT="var(--mlad-text)";
const SELECTED="var(--mlad-accent)";

function ContactSymbol({ item, ox, oy, selected, onClick, onDoubleClick, readOnly, state, comment, name, inline, onFindCoil }:{
  item:ContactLocation;ox:number;oy:number;selected:boolean;
  onClick?:()=>void;onDoubleClick?:()=>void;readOnly:boolean;state:LogicState|null;comment?:string;name?:string;inline?:boolean;onFindCoil?:()=>void;
}) {
  const x=ox+item.x, y=oy+item.y+item.height/2;
  const stroke=state?STATE_COLORS[state]:WIRE;
  const border=selected?SELECTED:state?stroke:"transparent";
  const fill=state?STATE_BACKGROUNDS[state]:"transparent";
  const stateText=state===null?"без диагностики":state==="UNKNOWN"?"?":state==="TRUE"?"1":"0";
  return <g role={readOnly&&!onDoubleClick&&!onClick?"img":"button"} tabIndex={readOnly&&!onDoubleClick&&!onClick?undefined:0}
    aria-label={`${item.normallyClosed?"NC":"NO"} ${item.relay}, ${stateText}`}
    onClick={onClick}
    onDoubleClick={onDoubleClick}
    onContextMenu={onFindCoil?event=>{event.preventDefault();onFindCoil();}:undefined}
    onKeyDown={event=>{
      if(onFindCoil&&event.shiftKey&&event.key==="F10"){event.preventDefault();onFindCoil();return;}
      if(readOnly&&!onDoubleClick&&!onClick) return;
      if(event.key==="F2"){event.preventDefault();onDoubleClick?.();return;}
      if(event.key==="Enter"||event.key===" ") {
        event.preventDefault();onClick?.();
      }
    }}
    style={{cursor:onDoubleClick?"text":readOnly?"default":"pointer",outline:"none"}}>
    {(comment||onFindCoil)&&<title>{item.relay}{comment?": "+comment:""}{onFindCoil?" · правая кнопка / Shift+F10: найти OUT":""}{comment?" · двойной щелчок: комментарий":""}</title>}
    {name&&<NameLabel x={x+72} y={y-68} value={name}/>}
    {inline&&comment&&<CommentLabel x={x+72} y={y-55} value={comment}/>}
    <rect x={x+3} y={y-37} width={item.width-6} height={75} rx={7}
      fill={fill} stroke={border} strokeWidth={selected?2.5:1.2}/>
    <line x1={x} y1={y} x2={x+51} y2={y} stroke={stroke} strokeWidth={2.4}/>
    <line x1={x+93} y1={y} x2={x+item.width} y2={y} stroke={stroke} strokeWidth={2.4}/>
    <line x1={x+55} y1={y-18} x2={x+55} y2={y+18} stroke={stroke} strokeWidth={3}/>
    <line x1={x+89} y1={y-18} x2={x+89} y2={y+18} stroke={stroke} strokeWidth={3}/>
    {item.normallyClosed&&<line x1={x+50} y1={y+20} x2={x+94} y2={y-20}
      stroke={stroke} strokeWidth={2.5}/>}
    <text x={x+72} y={y+33} fontSize={13} fontFamily="monospace"
      fill={TEXT} textAnchor="middle">{item.relay}</text>
    <text x={x+72} y={y-25} fontSize={11} fill={stroke} textAnchor="middle">
      {item.normallyClosed?"NC":"NO"}{state!==null?` · ${stateText}`:""}
    </text>
  </g>;
}

function NameLabel({x,y,value}:{x:number;y:number;value:string}){
 const chars=Array.from(value);return <text x={x} y={y} fill="var(--mlad-info)" textAnchor="middle" fontSize={10}><title>{value}</title>{chars.slice(0,20).join("")}{chars.length>20?"…":""}</text>;
}
function CommentLabel({x,y,value}:{x:number;y:number;value:string}){
  const chars=Array.from(value);const first=chars.slice(0,18).join("");
  const rest=chars.slice(18,36).join("")+(chars.length>36?"…":"");
  return <text x={x} y={y} className="viewer-inline-comment"><title>{value}</title><tspan x={x}>{first}</tspan>{rest&&<tspan x={x} dy={12}>{rest}</tspan>}</text>;
}
function CommentInput({x,y,value,onCommit,onCancel}:{x:number;y:number;value:string;onCommit:(value:string)=>void;onCancel:()=>void}){
  const [draft,setDraft]=useState(value);
  return <foreignObject x={x-66} y={y-67} width={132} height={38}>
    <input className="viewer-inline-input" autoFocus maxLength={200} aria-label="Локальный комментарий, Enter применить, Esc отменить" value={draft}
      onChange={e=>setDraft(e.target.value)} onBlur={onCancel} onClick={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()}
      onKeyDown={e=>{e.stopPropagation();if(e.key==="Enter"){e.preventDefault();onCommit(draft);}else if(e.key==="Escape"){e.preventDefault();onCancel();}}}/>
  </foreignObject>;
}

/** AND = series, OR = parallel. Colored contacts indicate Boolean conduction
 * computed from explicit offline test bits; coil indicates expression result.
 * Source-only inspector without signals stays neutral, not deceptively TRUE.
 */
export function LadderCircuit({expression,output="",terminal,onSelectTerminal,zoom=1,selectedContactId=null,
  onSelectContact,onEditContactAddress,onEditOutputAddress,
  readOnly=true,signalValues,fitToWidth=false,onEditComment,commentForAddress,nameForAddress,onCommitComment,onFindCoil}:Props) {
  const [editing,setEditing]=useState<{kind:"contact";id:string}|{kind:"output"}|null>(null);
  const [commentEdit,setCommentEdit]=useState<string|null>(null);
  const inline=readOnly&&!!onCommitComment;
  const expanded=inline||!!nameForAddress;
  const result=useMemo(()=>{
    try{return {layout:layoutCircuit(expression,expanded),error:""};}
    catch(e){return {layout:null,error:String(e)};}
  },[expression,expanded]);
  if (!result.layout) return <div role="alert" style={{color:"var(--mlad-danger)"}}>
    Невозможно построить граф: {result.error}. Исходные данные не изменены.
  </div>;
  const {layout}=result;
  const portHeight=terminal?.operands.some(o=>isAddressKind(o.kind)&&!!nameForAddress?.(o.value))?72:48;
  const terminalHeight=terminal?36+terminal.operands.length*portHeight:0;
  const ox=55,oy=Math.max(expanded?88:43,terminal?(terminalHeight-layout.height)/2+24:0);
  const cy=oy+layout.height/2;
  const outX=ox+layout.width+(inline?70:86);
  const terminalWidth=240;
  const totalWidth=outX+(terminal?terminalWidth+45:115);
  const totalHeight=layout.height+oy*2;
  const coilState=!terminal&&signalValues?expressionLogicState(expression,signalValues):null;
  const coilStroke=coilState?STATE_COLORS[coilState]:WIRE;
  const coilFill=coilState?STATE_BACKGROUNDS[coilState]:"transparent";
  return <div style={{overflowX:"auto",overflowY:"hidden",maxWidth:"100%",
    border:"1px solid var(--mlad-border)",borderRadius:7,background:"var(--mlad-canvas)"}}>
    <svg role="img" aria-label={`Схема цепи Ladder ${terminal?.mnemonic??output}. ${coilState ?? "Без диагностики"}`}
      viewBox={`0 0 ${totalWidth} ${totalHeight}`}
      width={totalWidth*zoom} height={totalHeight*zoom}
      preserveAspectRatio="xMinYMid meet"
      style={{
        display:"block",
        // Avoid upscaling short one-contact rungs: more can fit on screen.
        width:fitToWidth?"100%":totalWidth*zoom,
        maxWidth:fitToWidth?totalWidth*zoom:undefined,
        height:fitToWidth?"auto":totalHeight*zoom,
        minWidth:fitToWidth?Math.min(totalWidth*zoom,540):totalWidth*zoom,
      }}>
      <line x1={25} y1={20} x2={25} y2={totalHeight-20}
        stroke="var(--mlad-wire)" strokeWidth={3}/>
      <line x1={totalWidth-25} y1={20} x2={totalWidth-25} y2={totalHeight-20}
        stroke="var(--mlad-wire)" strokeWidth={3}/>
      <line x1={25} y1={cy} x2={ox} y2={cy} stroke={WIRE} strokeWidth={2}/>
      {layout.wires.map((w,i)=><line key={i}
        x1={ox+w.x1} y1={oy+w.y1}
        x2={ox+w.x2} y2={oy+w.y2}
        stroke={WIRE} strokeWidth={2}/>)}
      {layout.contacts.map(contact=><ContactSymbol
        key={contact.id} item={contact} ox={ox} oy={oy}
        selected={contact.id===selectedContactId}
        state={!terminal&&signalValues?contactLogicState(contact,signalValues):null}
        onClick={onSelectContact?()=>onSelectContact(contact.id):undefined}
        onDoubleClick={!readOnly&&onEditContactAddress?
          ()=>{onSelectContact?.(contact.id);setEditing({kind:"contact",id:contact.id});}:
          inline?()=>setCommentEdit(contact.id):readOnly&&onEditComment?()=>onEditComment(contact.relay):undefined}
        comment={commentForAddress?.(contact.relay)} name={nameForAddress?.(contact.relay)} inline={inline} onFindCoil={readOnly&&onFindCoil?()=>onFindCoil(contact.relay):undefined}
        readOnly={readOnly}/>)}
      {terminal?<>
        <line x1={ox+layout.width} y1={cy} x2={outX} y2={cy} stroke={WIRE} strokeWidth={2}/>
        <FunctionTerminal terminal={terminal} x={outX} y={cy-terminalHeight/2} width={terminalWidth} height={terminalHeight} portHeight={portHeight} onSelect={onSelectTerminal} commentForAddress={commentForAddress} nameForAddress={nameForAddress} onCommitComment={onCommitComment}/>
        <line x1={outX+terminalWidth} y1={cy} x2={totalWidth-25} y2={cy} stroke={WIRE} strokeWidth={2}/>
      </>:<>
      <line x1={ox+layout.width} y1={cy} x2={outX-22} y2={cy}
        stroke={WIRE} strokeWidth={2}/>
      <g role={onSelectTerminal||(!readOnly&&onEditOutputAddress)||(readOnly&&(onEditComment||inline))?"button":"img"}
        tabIndex={onSelectTerminal||(!readOnly&&onEditOutputAddress)||(readOnly&&(onEditComment||inline))?0:undefined}
        onClick={onSelectTerminal}
        aria-label={`OUT ${output}${readOnly?" · исходная катушка":" · редактируемая катушка"}`}
        style={{cursor:(!readOnly&&onEditOutputAddress)||(readOnly&&(onEditComment||inline))?"text":"default"}}
        onDoubleClick={!readOnly&&onEditOutputAddress?()=>setEditing({kind:"output"}):
          inline?()=>setCommentEdit("output"):readOnly&&onEditComment?()=>onEditComment(output):undefined}
        onKeyDown={e=>{if(onSelectTerminal&&(e.key==="Enter"||e.key===" ")){e.preventDefault();onSelectTerminal();return;}if(e.key==="F2"){
          if(!readOnly&&onEditOutputAddress){e.preventDefault();setEditing({kind:"output"});}
          else if(inline){e.preventDefault();setCommentEdit("output");}
          else if(readOnly&&onEditComment){e.preventDefault();onEditComment(output);}
        }}}>
        {!!commentForAddress?.(output)&&<title>{output}: {commentForAddress(output)}</title>}
      {nameForAddress?.(output)&&<NameLabel x={outX} y={cy-74} value={nameForAddress(output)??""}/>}
      {inline&&commentForAddress?.(output)&&<CommentLabel x={outX} y={cy-58} value={commentForAddress(output)}/> }
      <rect x={outX-35} y={cy-41} width={70} height={84}
        rx={8} fill={coilFill} stroke={coilState?coilStroke:"transparent"} strokeWidth={1.5}/>
      <path d={`M ${outX-20},${cy-19} Q ${outX-39},${cy} ${outX-20},${cy+19}`}
        fill="none" stroke={coilStroke} strokeWidth={3}/>
      <path d={`M ${outX+20},${cy-19} Q ${outX+39},${cy} ${outX+20},${cy+19}`}
        fill="none" stroke={coilStroke} strokeWidth={3}/>
      <line x1={outX+22} y1={cy} x2={totalWidth-25} y2={cy}
        stroke={WIRE} strokeWidth={2}/>
      <text x={outX} y={cy-28} fill={coilStroke} fontSize={11} textAnchor="middle">
        OUT{coilState?` · ${coilState==="UNKNOWN"?"?":coilState==="TRUE"?"1":"0"}`:""}
      </text>
      <text x={outX} y={cy+37} fill={TEXT} fontSize={13}
        fontFamily="monospace" textAnchor="middle">{output}</text>
      </g></>}
      {inline&&layout.contacts.map(contact=>commentEdit===contact.id?<CommentInput key={contact.id} x={ox+contact.x+72} y={oy+contact.y+contact.height/2}
        value={commentForAddress?.(contact.relay)??""} onCommit={value=>{if(onCommitComment?.(contact.relay,value))setCommentEdit(null);}} onCancel={()=>setCommentEdit(null)}/>:null)}
      {!terminal&&inline&&commentEdit==="output"&&<CommentInput x={outX} y={cy} value={commentForAddress?.(output)??""}
        onCommit={value=>{if(onCommitComment?.(output,value))setCommentEdit(null);}} onCancel={()=>setCommentEdit(null)}/>}
      {!readOnly && onEditContactAddress && layout.contacts.map(contact=>
        editing?.kind==="contact" && editing.id===contact.id?
        <SvgOperandInput key={contact.id}
          x={ox+contact.x+72} y={oy+contact.y+contact.height/2}
          value={contact.relay} kind="relay" width={160}
          onCommit={value=>{setEditing(null);onEditContactAddress(contact.id,value);}}
          onCancel={()=>setEditing(null)}/>:null)}
      {!terminal && !readOnly && onEditOutputAddress && editing?.kind==="output" &&
        <SvgOperandInput x={outX} y={cy} value={output} kind="relay" width={150}
          onCommit={value=>{setEditing(null);onEditOutputAddress(value);}}
          onCancel={()=>setEditing(null)}/>}
    </svg>
    {!inline&&commentForAddress&&<div style={{display:"flex",gap:8,flexWrap:"wrap",padding:"4px 10px",fontSize:11}}>
      {Array.from(new Set([...layout.contacts.map(c=>c.relay),...(terminal?[]:[output])]))
        .filter(addr=>Boolean(commentForAddress(addr))).map(addr=>
        <button type="button" key={addr} onDoubleClick={()=>onEditComment?.(addr)}
          title="Двойной щелчок — изменить локальный комментарий" style={{
            color:"var(--mlad-success)",border:"1px solid var(--mlad-border)",background:"var(--mlad-success-bg)",
            borderRadius:4,padding:"3px 7px",cursor:"text",
          }}>{addr}: {commentForAddress(addr)}</button>)}
    </div>}
  </div>;
}

/** Static SVG terminal with typed ports; no runtime EN/ENO or flags. */
function FunctionTerminal({terminal,x,y,width,height,portHeight,onSelect,commentForAddress,nameForAddress,onCommitComment}:{terminal:SourceTerminal;x:number;y:number;width:number;height:number;portHeight:number;onSelect?:()=>void;commentForAddress?:(a:string)=>string;nameForAddress?:(a:string)=>string|undefined;onCommitComment?:(a:string,v:string)=>boolean}){
 const [editing,setEditing]=useState<number|null>(null);
 const [draft,setDraft]=useState("");
 return <g data-terminal={terminal.mnemonic}>
  <rect x={x} y={y} width={width} height={height} rx={4} stroke="var(--mlad-info)" fill="var(--mlad-panel)" strokeWidth={1.5}/>
  <g role="button" tabIndex={0} aria-label={terminal.mnemonic+" · исходная инструкция"} onClick={onSelect} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect?.();}}}>
   <rect x={x+1} y={y+1} width={width-2} height={34} fill="transparent"/><text x={x+width/2} y={y+23} textAnchor="middle" fill={TEXT} fontSize={15} fontWeight={600}>{terminal.mnemonic}</text>
  </g>
  {terminal.operands.map((o,i)=>{const top=y+36+i*portHeight, address=isAddressKind(o.kind),comment=address?commentForAddress?.(o.value)??"":"",name=address?nameForAddress?.(o.value):undefined;const canEdit=address&&!!commentForAddress&&!!onCommitComment;const edit=()=>{setDraft(comment);setEditing(i);};return <g key={i} data-direction={o.direction}>
   <line x1={x} y1={top} x2={x+width} y2={top} stroke="var(--mlad-border)"/>
   <g role={canEdit?"button":"img"} tabIndex={canEdit?0:undefined} aria-label={o.label+" "+o.value+" "+o.kind} onDoubleClick={canEdit?edit:undefined} onKeyDown={e=>{if(canEdit&&e.key==="F2"){e.preventDefault();edit();}}}>
    <title>{o.label+" · "+o.kind+(name?" · DAT name: "+name:"")+(comment?" · "+comment:"")}</title><rect x={x+1} y={top+1} width={width-2} height={portHeight-2} fill="transparent"/>
    <text x={x+10} y={top+17} fill="var(--mlad-muted)" fontSize={11}>{o.label} · {o.kind}</text>
    <text x={x+width-10} y={top+35} textAnchor="end" fill={TEXT} fontFamily="monospace" fontSize={14}>{o.value}</text>
    {name&&<text x={x+10} y={top+49} fill="var(--mlad-info)" fontSize={12}>{Array.from(name).slice(0,24).join("")}{Array.from(name).length>24?"…":""}</text>}
    {comment&&<text x={x+10} y={top+(portHeight===72?64:34)} fontSize={10} fill={TEXT}>{Array.from(comment).slice(0,12).join("")}{Array.from(comment).length>12?"…":""}</text>}
   </g>
   {editing===i&&<foreignObject x={x+3} y={top+3} width={width-6} height={40}><input className="viewer-inline-input" aria-label={"Локальный комментарий "+o.value} autoFocus maxLength={200} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={()=>setEditing(null)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();if(onCommitComment?.(o.value,draft))setEditing(null);}else if(e.key==="Escape"){e.preventDefault();setEditing(null);}}}/></foreignObject>}
  </g>;})}
 </g>;
}
