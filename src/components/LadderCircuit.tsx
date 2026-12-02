import { useMemo, useState } from "react";
import { SvgOperandInput } from "./SvgOperandInput.tsx";
import { layoutCircuit, type GraphExpr, type ContactLocation } from "../ladder/graphModel.ts";
import {
  contactLogicState, expressionLogicState, STATE_BACKGROUNDS, STATE_COLORS,
  type LogicState, type SignalSnapshot,
} from "../ladder/visualState.ts";

type Props={
  expression: GraphExpr;
  output: string;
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
  onCommitComment?: (address:string,value:string)=>boolean;
  onFindCoil?: (address:string)=>void;
};
const WIRE="var(--mlad-wire)";
const TEXT="var(--mlad-text)";
const SELECTED="var(--mlad-accent)";

function ContactSymbol({ item, ox, oy, selected, onClick, onDoubleClick, readOnly, state, comment, inline, onFindCoil }:{
  item:ContactLocation;ox:number;oy:number;selected:boolean;
  onClick?:()=>void;onDoubleClick?:()=>void;readOnly:boolean;state:LogicState|null;comment?:string;inline?:boolean;onFindCoil?:()=>void;
}) {
  const x=ox+item.x, y=oy+item.y+item.height/2;
  const stroke=state?STATE_COLORS[state]:WIRE;
  const border=selected?SELECTED:state?stroke:"transparent";
  const fill=state?STATE_BACKGROUNDS[state]:"transparent";
  const stateText=state===null?"без диагностики":state==="UNKNOWN"?"?":state==="TRUE"?"1":"0";
  return <g role={readOnly&&!onDoubleClick?"img":"button"} tabIndex={readOnly&&!onDoubleClick?undefined:0}
    aria-label={`${item.normallyClosed?"NC":"NO"} ${item.relay}, ${stateText}`}
    onClick={onClick}
    onDoubleClick={onDoubleClick}
    onContextMenu={onFindCoil?event=>{event.preventDefault();onFindCoil();}:undefined}
    onKeyDown={event=>{
      if(onFindCoil&&event.shiftKey&&event.key==="F10"){event.preventDefault();onFindCoil();return;}
      if(readOnly&&!onDoubleClick) return;
      if(event.key==="F2"){event.preventDefault();onDoubleClick?.();return;}
      if(event.key==="Enter"||event.key===" ") {
        event.preventDefault();onClick?.();
      }
    }}
    style={{cursor:onDoubleClick?"text":readOnly?"default":"pointer",outline:"none"}}>
    {(comment||onFindCoil)&&<title>{item.relay}{comment?": "+comment:""}{onFindCoil?" · правая кнопка / Shift+F10: найти OUT":""}{comment?" · двойной щелчок: комментарий":""}</title>}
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
export function LadderCircuit({expression,output,zoom=1,selectedContactId=null,
  onSelectContact,onEditContactAddress,onEditOutputAddress,
  readOnly=true,signalValues,fitToWidth=false,onEditComment,commentForAddress,onCommitComment,onFindCoil}:Props) {
  const [editing,setEditing]=useState<{kind:"contact";id:string}|{kind:"output"}|null>(null);
  const [commentEdit,setCommentEdit]=useState<string|null>(null);
  const inline=readOnly&&!!onCommitComment;
  const result=useMemo(()=>{
    try{return {layout:layoutCircuit(expression,inline),error:""};}
    catch(e){return {layout:null,error:String(e)};}
  },[expression,inline]);
  if (!result.layout) return <div role="alert" style={{color:"var(--mlad-danger)"}}>
    Невозможно построить граф: {result.error}. Исходные данные не изменены.
  </div>;
  const {layout}=result;
  const ox=55,oy=inline?76:43;
  const cy=oy+layout.height/2;
  const outX=ox+layout.width+(inline?70:86);
  const totalWidth=outX+115;
  const totalHeight=layout.height+oy*2;
  const coilState=signalValues?expressionLogicState(expression,signalValues):null;
  const coilStroke=coilState?STATE_COLORS[coilState]:WIRE;
  const coilFill=coilState?STATE_BACKGROUNDS[coilState]:"transparent";
  return <div style={{overflowX:"auto",overflowY:"hidden",maxWidth:"100%",
    border:"1px solid var(--mlad-border)",borderRadius:7,background:"var(--mlad-canvas)"}}>
    <svg role="img" aria-label={`Схема цепи Ladder ${output}. ${coilState ?? "Без диагностики"}`}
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
        state={signalValues?contactLogicState(contact,signalValues):null}
        onClick={!readOnly?()=>onSelectContact?.(contact.id):undefined}
        onDoubleClick={!readOnly&&onEditContactAddress?
          ()=>{onSelectContact?.(contact.id);setEditing({kind:"contact",id:contact.id});}:
          inline?()=>setCommentEdit(contact.id):readOnly&&onEditComment?()=>onEditComment(contact.relay):undefined}
        comment={commentForAddress?.(contact.relay)} inline={inline} onFindCoil={readOnly&&onFindCoil?()=>onFindCoil(contact.relay):undefined}
        readOnly={readOnly}/>)}
      <line x1={ox+layout.width} y1={cy} x2={outX-22} y2={cy}
        stroke={WIRE} strokeWidth={2}/>
      <g role={(!readOnly&&onEditOutputAddress)||(readOnly&&(onEditComment||inline))?"button":"img"}
        tabIndex={(!readOnly&&onEditOutputAddress)||(readOnly&&(onEditComment||inline))?0:undefined}
        aria-label={`OUT ${output}. Двойной щелчок или F2 для изменения адреса`}
        style={{cursor:(!readOnly&&onEditOutputAddress)||(readOnly&&(onEditComment||inline))?"text":"default"}}
        onDoubleClick={!readOnly&&onEditOutputAddress?()=>setEditing({kind:"output"}):
          inline?()=>setCommentEdit("output"):readOnly&&onEditComment?()=>onEditComment(output):undefined}
        onKeyDown={e=>{if(e.key==="F2"){
          if(!readOnly&&onEditOutputAddress){e.preventDefault();setEditing({kind:"output"});}
          else if(inline){e.preventDefault();setCommentEdit("output");}
          else if(readOnly&&onEditComment){e.preventDefault();onEditComment(output);}
        }}}>
        {!!commentForAddress?.(output)&&<title>{output}: {commentForAddress(output)}</title>}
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
      </g>
      {inline&&layout.contacts.map(contact=>commentEdit===contact.id?<CommentInput key={contact.id} x={ox+contact.x+72} y={oy+contact.y+contact.height/2}
        value={commentForAddress?.(contact.relay)??""} onCommit={value=>{if(onCommitComment?.(contact.relay,value))setCommentEdit(null);}} onCancel={()=>setCommentEdit(null)}/>:null)}
      {inline&&commentEdit==="output"&&<CommentInput x={outX} y={cy} value={commentForAddress?.(output)??""}
        onCommit={value=>{if(onCommitComment?.(output,value))setCommentEdit(null);}} onCancel={()=>setCommentEdit(null)}/>}
      {!readOnly && onEditContactAddress && layout.contacts.map(contact=>
        editing?.kind==="contact" && editing.id===contact.id?
        <SvgOperandInput key={contact.id}
          x={ox+contact.x+72} y={oy+contact.y+contact.height/2}
          value={contact.relay} kind="relay" width={160}
          onCommit={value=>{setEditing(null);onEditContactAddress(contact.id,value);}}
          onCancel={()=>setEditing(null)}/>:null)}
      {!readOnly && onEditOutputAddress && editing?.kind==="output" &&
        <SvgOperandInput x={outX} y={cy} value={output} kind="relay" width={150}
          onCommit={value=>{setEditing(null);onEditOutputAddress(value);}}
          onCancel={()=>setEditing(null)}/>}
    </svg>
    {!inline&&commentForAddress&&<div style={{display:"flex",gap:8,flexWrap:"wrap",padding:"4px 10px",fontSize:11}}>
      {Array.from(new Set([...layout.contacts.map(c=>c.relay),output]))
        .filter(addr=>Boolean(commentForAddress(addr))).map(addr=>
        <button type="button" key={addr} onDoubleClick={()=>onEditComment?.(addr)}
          title="Двойной щелчок — изменить локальный комментарий" style={{
            color:"var(--mlad-success)",border:"1px solid var(--mlad-border)",background:"var(--mlad-success-bg)",
            borderRadius:4,padding:"3px 7px",cursor:"text",
          }}>{addr}: {commentForAddress(addr)}</button>)}
    </div>}
  </div>;
}
