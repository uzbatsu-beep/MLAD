import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {LadderCircuit} from "./LadderCircuit.tsx";
import {semanticToExpression,relayText} from "../ladder/graphModel.ts";
import {buildViewerRows,rowAtLine,VirtualMetrics,estimateRow,type ViewerSnapshot,type ViewerRow,type ViewerBlock,type ViewerMode,type ViewerLine} from "../ladder/viewerModel.ts";
import "./ladder-viewer.css";

type Props={snapshot:ViewerSnapshot;mode:ViewerMode;zoom:number;sourceZoom:number;selectedLine:number|null;navigationSeq:number;onSelect:(line:number)=>void;onDetail:(line:number)=>void;
 comments:Record<string,string>;rungComments:Record<string,string>;showComments:boolean;
 onCommitComment:(address:string,value:string)=>boolean;onEditRung:(line:number,output:number)=>void;
 renderBlock:(block:ViewerBlock)=>ReactNode;};
const rungKey=(line:number,output:number)=>"L"+line+":OUT"+output;
const syntaxLabel:Record<ViewerLine["syntax_class"],string>={Recognized:"Синтаксис",TypedCandidate:"Типизировано",Unsupported:"Не поддерживается",Malformed:"Некорректная форма",Opaque:"Не классифицировано",PostEndData:"Данные после END",Structural:"Структура"};
function SourceText({line}:{line:ViewerLine}){
 const tokens=line.text.split(/(#[0-9]{5}\b|\bW?M[0-9]{3}\b|\b(?:STR-NOT|AND-NOT|OR-NOT|STR|AND|OR|OUT|TMR|CNT|GSTR|GOUT|MOV|ADD|SUB|SHL|SHR|END|PART)\b)/g);
 return <>{tokens.map((t,i)=><span key={i} className={i%2?(t.startsWith("#")||/^W?M[0-9]{3}$/.test(t)?"source-operand":"source-opcode"):undefined}>{t}</span>)}{line.text_truncated&&<span className="source-limit"> … [строка сокращена; полный текст в детальном исходнике]</span>}</>;
}
function MeasuredRow({index,top,onMeasure,onFocus,onBlur,children}:{index:number;top:number;onMeasure:(i:number,h:number)=>void;onFocus:()=>void;onBlur:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{const el=ref.current;if(!el)return;const measure=()=>onMeasure(index,el.offsetHeight);measure();const o=new ResizeObserver(measure);o.observe(el);return()=>o.disconnect();},[index,onMeasure]);
 return <div ref={ref} className="viewer-virtual-row" style={{top}} onFocusCapture={onFocus} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))onBlur();}}>{children}</div>;
}
function GraphRow({row,p}:{row:ViewerRow;p:Props}){
 const expr=useMemo(()=>{if(!row.rung)return null;try{return {value:semanticToExpression(p.snapshot.nodes,row.rung.expression_root),error:""};}catch(e){return {value:null,error:String(e)};}},[row.rung,p.snapshot.nodes]);
 if(row.rung){const r=row.rung;return <article className="viewer-network" data-network={r.number}>
  <header><button type="button" onClick={()=>p.onSelect(r.first_line)} onDoubleClick={()=>p.onEditRung(r.output_line,r.output)}>R{r.number} · OUT {relayText(r.output)} {p.rungComments[rungKey(r.output_line,r.output)]&&" · "+p.rungComments[rungKey(r.output_line,r.output)]}</button><button type="button" onClick={()=>p.onDetail(r.first_line)}>L{r.first_line}–L{r.output_line} ↗</button></header>
  {expr?.value?<LadderCircuit readOnly zoom={p.zoom} expression={expr.value} output={relayText(r.output)} commentForAddress={p.showComments?(a=>p.comments[a]??""):undefined} onCommitComment={p.onCommitComment}/>:<div className="viewer-warning">Граф недоступен: {expr?.error}. Исходные строки сохранены.</div>}
 </article>;}
 if(row.block){const b=row.block;return <article className="viewer-network"><header><button type="button" onClick={()=>p.onSelect(b.line)}>{b.kind} · L{b.line}</button><button type="button" onClick={()=>p.onDetail(b.line)}>Исходник ↗</button></header>{p.renderBlock(b)}{!b.example_pattern_recognized&&<div className="viewer-warning">Топология не подтверждена · {b.operands.join(", ")}</div>}</article>;}
 const l=p.snapshot.lines[row.first-1];return <article className="viewer-raw" data-syntax={l.syntax_class}>
  <button type="button" className="viewer-line-label" onClick={()=>p.onSelect(l.line)}>L{l.line} · {syntaxLabel[l.syntax_class]}</button>
  {l.syntax_class==="TypedCandidate"?<div className="viewer-typed"><strong>{l.mnemonic??"?"}</strong><span>Форма инструкции · семантика не подтверждена</span><div>{l.operands.map((a,i)=><span key={i} className="viewer-operand">{a}{p.showComments&&p.comments[a]&&<small>{p.comments[a]}</small>}</span>)}</div></div>:<code>{l.text||" "}{l.text_truncated?" …":""}</code>}
 </article>;
}
export function LadderViewer(p:Props){
 const rows=useMemo(()=>buildViewerRows(p.snapshot),[p.snapshot]);
 const metrics=useMemo(()=>new VirtualMetrics(rows.map(row=>estimateRow(row,p.mode,p.zoom,p.sourceZoom))),[rows,p.mode,p.zoom,p.sourceZoom]);
 const scroll=useRef<HTMLDivElement>(null),previous=useRef<{metrics:VirtualMetrics;rows:ViewerRow[]}|null>(null);
 const [viewport,setViewport]=useState({top:0,height:600});const [,redraw]=useState(0);const [focused,setFocused]=useState<number|null>(null);
 useLayoutEffect(()=>{const el=scroll.current;if(!el)return;const old=previous.current;if(old&&old.rows===rows){const anchor=old.metrics.indexAt(el.scrollTop);if(anchor>=0)el.scrollTop=metrics.offset(anchor)+Math.min(el.scrollTop-old.metrics.offset(anchor),metrics.size(anchor)-1);}
 previous.current={metrics,rows};setViewport({top:el.scrollTop,height:el.clientHeight});},[metrics,rows]);
 useEffect(()=>{const el=scroll.current;if(!el)return;const ro=new ResizeObserver(()=>setViewport({top:el.scrollTop,height:el.clientHeight}));ro.observe(el);return()=>ro.disconnect();},[]);
 const onMeasure=useCallback((i:number,height:number)=>{const el=scroll.current;if(!el)return;const above=metrics.offset(i+1)<=el.scrollTop;const delta=metrics.setSize(i,height);if(delta){if(above)el.scrollTop+=delta;redraw(n=>n+1);setViewport({top:el.scrollTop,height:el.clientHeight});}},[metrics]);
 useLayoutEffect(()=>{const el=scroll.current;if(!el||p.selectedLine===null)return;const i=rowAtLine(rows,p.selectedLine);if(i<0)return;const top=metrics.offset(i);if(top<el.scrollTop||top+Math.min(metrics.size(i),el.clientHeight)>el.scrollTop+el.clientHeight){el.scrollTop=top;setViewport({top:el.scrollTop,height:el.clientHeight});}},[p.selectedLine,p.navigationSeq,rows]);
 const [start,end]=metrics.range(viewport.top,viewport.height);const indices=Array.from({length:end-start},(_,i)=>start+i);
 if(focused!==null&&focused>=0&&focused<rows.length&&!indices.includes(focused))indices.push(focused);
 indices.sort((a,b)=>a-b);
 return <div className="viewer-root">
  <div className="viewer-columns" data-mode={p.mode}>{p.mode!=="source"&&<strong>Ladder / инструкции · {p.snapshot.rungs.length} цепей · {p.snapshot.blocks.length} блоков</strong>}{p.mode!=="ladder"&&<strong>Исходный текст · {p.snapshot.lines.length} строк · {Math.round(p.sourceZoom*100)}%</strong>}</div>
  <div className="viewer-notice">Офлайн · только чтение · ограничения семантики: {p.snapshot.unsupported_segments}. {p.snapshot.blocks_truncated?"Список блоков ограничен. ":""}{p.mode==="split"?"Синхронная прокрутка по общим диапазонам строк.":""}</div>
  <div ref={scroll} className="viewer-scroll" aria-label="Непрерывное рабочее поле" onScroll={e=>setViewport({top:e.currentTarget.scrollTop,height:e.currentTarget.clientHeight})}>
   <div className="viewer-spacer" style={{height:metrics.total}}>
    {indices.map(i=>{const row=rows[i];const selected=p.selectedLine!==null&&p.selectedLine>=row.first&&p.selectedLine<=row.last;return <MeasuredRow key={row.first} index={i} top={metrics.offset(i)} onMeasure={onMeasure} onFocus={()=>setFocused(i)} onBlur={()=>setFocused(v=>v===i?null:v)}>
     <div className="viewer-row" data-mode={p.mode} data-selected={selected}>
       {p.mode!=="source"&&<div className="viewer-graph-cell"><GraphRow row={row} p={p}/></div>}
       {p.mode!=="ladder"&&<div className="viewer-source-cell" style={{fontSize:12*p.sourceZoom,lineHeight:Math.ceil(19*p.sourceZoom)+"px"}}>
        {p.snapshot.lines.slice(row.first-1,row.last).map(l=><button type="button" key={l.line} className="viewer-source-line" data-syntax={l.syntax_class} aria-current={p.selectedLine===l.line?"true":undefined} title={syntaxLabel[l.syntax_class]+" · байты "+l.body_span.start+"–"+l.body_span.end} onClick={()=>p.onSelect(l.line)} onDoubleClick={()=>p.onDetail(l.line)}><span className="viewer-line-number">{l.line}</span><code><SourceText line={l}/></code></button>)}
       </div>}
     </div>
    </MeasuredRow>})}
   </div>
  </div>
  <div className="viewer-status">В рабочем поле: L{rows[start]?.first??0}–L{rows[Math.max(start,end-1)]?.last??0} / {p.snapshot.lines.length}. Виртуальный диапазон с запасом · {indices.length} строковых групп в DOM.</div>
 </div>;
}
