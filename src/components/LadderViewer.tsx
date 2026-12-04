import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from "react";
import {LadderCircuit} from "./LadderCircuit.tsx";
import {semanticToExpression,relayText} from "../ladder/graphModel.ts";
import {buildViewerRows,rowAtLine,VirtualMetrics,estimateRow,normalizeSplit,remapScroll,copyDisplayRange,type ViewerSnapshot,type ViewerRow,type ViewerBlock,type ViewerMode,type ViewerLine} from "../ladder/viewerModel.ts";
import {InstructionCard,InstructionCatalog} from "./InstructionCard.tsx";
import {instructionView} from "../ladder/instructionCatalog.ts";
import {sourceCondition} from "../ladder/sourceNetwork.ts";
import {InstructionHelp} from "./InstructionCard.tsx";
import {networkIndex} from "../ladder/viewerModel.ts";
import "./ladder-viewer.css";

type Props={snapshot:ViewerSnapshot;mode:ViewerMode;zoom:number;sourceZoom:number;selectedLine:number|null;navigationSeq:number;onSelect:(line:number)=>void;onDetail:(line:number)=>void;onFindCoil:(address:string)=>void;
 oemNames?:ReadonlyMap<string,string>;comments:Record<string,string>;rungComments:Record<string,string>;showComments:boolean;
 onCommitComment:(address:string,value:string)=>boolean;onEditRung:(line:number,output:number)=>void;
 renderBlock:(block:ViewerBlock)=>ReactNode;};
const rungKey=(line:number,output:number)=>"L"+line+":OUT"+output;
const syntaxLabel:Record<ViewerLine["syntax_class"],string>={Recognized:"Синтаксис",TypedCandidate:"Типизировано",Unsupported:"Не поддерживается",Malformed:"Некорректная форма",Opaque:"Не классифицировано",PostEndData:"Данные после END",Structural:"Структура"};
function SourceText({line}:{line:ViewerLine}){
 const tokens=line.text.split(/(#[0-9]{5}\b|\bW?M[0-9]{3}\b|\b(?:STR-NOT|AND-NOT|OR-NOT|AND-STR|OR-STR|STR|AND|OR|OUT|TMR|CNT|GSTR|GOUT|MOV|ADD|SUB|MUL|DIV|MOD|BIN|BCD|WAND|WOR|WXOR|WNOT|SHL|SHR|ROL|ROR|BMOV|CMP|PLS|PLF|END|PART)\b)/g);
 return <>{tokens.map((t,i)=><span key={i} className={i%2?(t.startsWith("#")||/^W?M[0-9]{3}$/.test(t)?"source-operand":"source-opcode"):undefined}>{t}</span>)}{line.text_truncated&&<span className="source-limit"> … [строка сокращена; полный текст в детальном исходнике]</span>}</>;
}
function MeasuredRow({index,top,onMeasure,onFocus,onBlur,children}:{index:number;top:number;onMeasure:(i:number,h:number)=>void;onFocus:()=>void;onBlur:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{const el=ref.current;if(!el)return;const measure=()=>onMeasure(index,el.offsetHeight);measure();const o=new ResizeObserver(measure);o.observe(el);return()=>o.disconnect();},[index,onMeasure]);
 return <div ref={ref} className="viewer-virtual-row" style={{top}} onFocusCapture={onFocus} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))onBlur();}}>{children}</div>;
}
function GraphRow({row,p,folded,onFold,networkNumber}:{row:ViewerRow;p:Props;folded:boolean;onFold:()=>void;networkNumber?:number}){
 const functional=useMemo(()=>row.instructionLine&&row.first<row.instructionLine?sourceCondition(p.snapshot.lines.slice(row.first-1,row.instructionLine-1)):null,[row,p.snapshot.lines]);
 const expr=useMemo(()=>{if(!row.rung)return null;try{return {value:semanticToExpression(p.snapshot.nodes,row.rung.expression_root),error:""};}catch(e){return {value:null,error:String(e)};}},[row.rung,p.snapshot.nodes]);
 if(row.rung){const r=row.rung;return <article className="viewer-network" data-network={r.number}>
  <header><button type="button" aria-expanded={!folded} title={folded?"Развернуть граф":"Свернуть граф"} onClick={onFold}>{folded?"▸":"▾"}</button><button type="button" onClick={()=>p.onSelect(r.first_line)} onDoubleClick={()=>p.onEditRung(r.output_line,r.output)}>N{networkNumber} · R{r.number} · OUT {relayText(r.output)} {p.rungComments[rungKey(r.output_line,r.output)]&&" · "+p.rungComments[rungKey(r.output_line,r.output)]}</button><button type="button" onClick={()=>p.onDetail(r.first_line)}>L{r.first_line}–L{r.output_line} ↗</button></header>
  {folded?<small className="viewer-folded">Граф свёрнут · L{r.first_line}–L{r.output_line}</small>:expr?.value?<LadderCircuit readOnly zoom={p.zoom} expression={expr.value} output={relayText(r.output)} nameForAddress={p.oemNames?(a=>p.oemNames?.get(a)):undefined} commentForAddress={p.showComments?(a=>p.comments[a]??""):undefined} onCommitComment={p.onCommitComment} onFindCoil={p.onFindCoil}/>:<div className="viewer-warning">Граф недоступен: {expr?.error}. Исходные строки сохранены.</div>}
 </article>;}
 if(row.block){const b=row.block;return <article className="viewer-network"><header><button type="button" aria-expanded={!folded} title="Свернуть / развернуть граф" onClick={onFold}>{folded?"▸":"▾"}</button><button type="button" onClick={()=>p.onSelect(b.line)}>N{networkNumber} · {b.kind} · L{b.line}</button><button type="button" onClick={()=>p.onDetail(b.line)}>Исходник ↗</button></header>{folded?<small className="viewer-folded">Граф свёрнут</small>:p.renderBlock(b)}{!b.example_pattern_recognized&&<div className="viewer-warning">Топология не подтверждена · {b.operands.join(", ")}</div>}</article>;}
 const l=p.snapshot.lines[(row.instructionLine??row.first)-1];
 const terminal=instructionView(l);
 if(row.sourceOnlyOut&&functional&&terminal){const raw=terminal.operands[0].value;const output=raw.startsWith("#")?raw:"#"+raw;return <article className="viewer-network" data-source-only-out="true">
  <header><button type="button" aria-expanded={!folded} onClick={onFold}>{folded?"▸":"▾"}</button><button type="button" onClick={()=>p.onSelect(l.line)}>N{networkNumber} · OUT {output} · L{row.first}–L{row.last}</button><button type="button" onClick={()=>p.onDetail(l.line)}>Исходник ↗</button></header>
  {folded?<small className="viewer-folded">Граф свёрнут</small>:<><LadderCircuit readOnly zoom={p.zoom} expression={functional} output={output} onSelectTerminal={()=>p.onSelect(l.line)} onSelectContact={id=>p.onSelect(Number(id.replace("contact-L","")))} nameForAddress={p.oemNames?(a=>p.oemNames?.get(a)):undefined} commentForAddress={p.showComments?(a=>p.comments[a]??""):undefined} onCommitComment={p.showComments?p.onCommitComment:undefined} onFindCoil={p.onFindCoil}/><small className="viewer-warning">Локальная реконструкция исходника · не включена в семантический анализ; связь с предыдущим участком не подтверждена.</small></>}
 </article>;}
 if(terminal)return <article className="viewer-network"><header><button type="button" aria-expanded={!folded} onClick={onFold}>{folded?"▸":"▾"}</button><button type="button" onClick={()=>p.onSelect(l.line)}>{networkNumber!==undefined?"N"+networkNumber+" · ":""}{l.mnemonic} · L{row.first}–L{row.last}</button><button type="button" onClick={()=>p.onDetail(l.line)}>Исходник ↗</button></header>{folded?<small className="viewer-folded">Инструкция свёрнута</small>:functional?<><LadderCircuit readOnly zoom={p.zoom} expression={functional} terminal={terminal} onSelectTerminal={()=>p.onSelect(l.line)} onSelectContact={id=>p.onSelect(Number(id.replace("contact-L","")))} nameForAddress={p.oemNames?(a=>p.oemNames?.get(a)):undefined} commentForAddress={p.showComments?(a=>p.comments[a]??""):undefined} onCommitComment={p.showComments?p.onCommitComment:undefined} onFindCoil={p.onFindCoil}/><small className="viewer-warning">Графика исходной структуры · EN, результат и флаги не вычисляются</small><InstructionHelp mnemonic={terminal.mnemonic} controller={p.snapshot.identity.controller}/></>:<InstructionCard line={l} conditions={row.instructionLine?p.snapshot.lines.slice(row.first-1,l.line-1):[]} controller={p.snapshot.identity.controller} zoom={p.zoom} comments={p.comments} showComments={p.showComments} nameForAddress={p.oemNames?(a=>p.oemNames?.get(a)):undefined} onCommit={p.onCommitComment} onSelect={p.onSelect}/>}</article>;
 return <article className="viewer-raw" data-syntax={l.syntax_class}>
  <button type="button" className="viewer-line-label" onClick={()=>p.onSelect(l.line)}>L{l.line} · {syntaxLabel[l.syntax_class]}</button>
  <code>{l.text||" "}{l.text_truncated?" …":""}</code>
 </article>;
}
export function LadderViewer(p:Props){
 const rows=useMemo(()=>buildViewerRows(p.snapshot),[p.snapshot]);
 const networks=useMemo(()=>networkIndex(p.snapshot,rows),[p.snapshot,rows]);
 const networkNumbers=useMemo(()=>new Map(networks.map(n=>[n.first,n.number])),[networks]);
 const [split,setSplit]=useState(()=>{try{return normalizeSplit(JSON.parse(localStorage.getItem("mlad.viewer.split")??"null"));}catch{return 58;}});
 const [folded,setFolded]=useState<Set<number>>(()=>new Set());
 const [copyStatus,setCopyStatus]=useState("");
 const [copyFallback,setCopyFallback]=useState<string|null>(null);
 useEffect(()=>{try{localStorage.setItem("mlad.viewer.split",JSON.stringify(split));}catch{/* layout remains usable */}},[split]);
 function toggleFold(first:number){setFolded(old=>{const next=new Set(old);if(next.has(first))next.delete(first);else next.add(first);return next;});}
 async function copySelected(){
  if(p.selectedLine===null)return;
  const index=rowAtLine(rows,p.selectedLine);if(index<0)return;
  const row=rows[index],copy=copyDisplayRange(p.snapshot,row.first,row.last);
  const notice=copy.truncated?" · есть сокращённые строки":"";
  try{await navigator.clipboard.writeText(copy.text);setCopyStatus("Скопирован отображаемый текст L"+row.first+"–"+row.last+notice);setCopyFallback(null);}
  catch{setCopyStatus("Буфер недоступен · выделите текст и Ctrl+C"+notice);setCopyFallback(copy.text);}
 }
 const metrics=useMemo(()=>new VirtualMetrics(rows.map(row=>folded.has(row.first)&&p.mode!=="source"?Math.max(54,p.mode==="split"?(row.last-row.first+1)*Math.ceil(19*p.sourceZoom)+10:54):estimateRow(row,p.mode,p.zoom,p.sourceZoom))),[rows,p.mode,p.zoom,p.sourceZoom,folded,split]);
 const pendingLine=useRef<number|null>(null);
 const scroll=useRef<HTMLDivElement>(null),previous=useRef<{metrics:VirtualMetrics;rows:ViewerRow[]}|null>(null);
 const [viewport,setViewport]=useState({top:0,height:600});const [,redraw]=useState(0);const [focused,setFocused]=useState<number|null>(null);
 useLayoutEffect(()=>{const el=scroll.current;if(!el)return;const old=previous.current;if(old&&old.rows===rows){el.scrollTop=remapScroll(old.metrics,metrics,el.scrollTop);}
 previous.current={metrics,rows};setViewport({top:el.scrollTop,height:el.clientHeight});},[metrics,rows]);
 useEffect(()=>{const el=scroll.current;if(!el)return;const ro=new ResizeObserver(()=>setViewport({top:el.scrollTop,height:el.clientHeight}));ro.observe(el);return()=>ro.disconnect();},[]);
 const onMeasure=useCallback((i:number,height:number)=>{const el=scroll.current;if(!el)return;const above=metrics.offset(i+1)<=el.scrollTop;const delta=metrics.setSize(i,height);if(delta){if(above)el.scrollTop+=delta;redraw(n=>n+1);setViewport({top:el.scrollTop,height:el.clientHeight});}},[metrics]);
 useLayoutEffect(()=>{const el=scroll.current;if(!el||p.selectedLine===null)return;const i=rowAtLine(rows,p.selectedLine);if(i<0)return;const top=metrics.offset(i);pendingLine.current=p.selectedLine;if(top<el.scrollTop||top+Math.min(metrics.size(i),el.clientHeight)>el.scrollTop+el.clientHeight){el.scrollTop=top;setViewport({top:el.scrollTop,height:el.clientHeight});}},[p.selectedLine,p.navigationSeq,rows]);
 // A long Network may contain the selected physical line below the viewport.
 // Locate that exact source line only on explicit navigation, never on ordinary scroll.
 useLayoutEffect(()=>{
  const el=scroll.current,line=pendingLine.current;if(!el||line===null)return;
  const target=el.querySelector<HTMLElement>(`[data-source-line="${line}"]`);
  if(!target){if(p.mode==="ladder")pendingLine.current=null;return;}
  const a=target.getBoundingClientRect(),b=el.getBoundingClientRect();
  if(a.top<b.top)el.scrollTop+=a.top-b.top;
  else if(a.bottom>b.bottom)el.scrollTop+=a.bottom-b.bottom;
  pendingLine.current=null;
  setViewport({top:el.scrollTop,height:el.clientHeight});
 });
 const [start,end]=metrics.range(viewport.top,viewport.height);const indices=Array.from({length:end-start},(_,i)=>start+i);
 if(focused!==null&&focused>=0&&focused<rows.length&&!indices.includes(focused))indices.push(focused);
 indices.sort((a,b)=>a-b);
 return <div className="viewer-root" style={{"--viewer-ladder":split+"%","--viewer-source":(100-split)+"%"} as CSSProperties}>
  <div className="viewer-columns" data-mode={p.mode}>{p.mode!=="source"&&<strong>Ladder / инструкции · {networks.length} Networks · {p.snapshot.rungs.length} OUT</strong>}{p.mode!=="ladder"&&<strong>Исходный текст · {p.snapshot.lines.length} строк · {Math.round(p.sourceZoom*100)}%</strong>}</div>
  <div className="viewer-tools">
    {p.mode==="split"&&<label>Ширина Ladder <input type="range" min={25} max={80} value={split} aria-label="Ширина области Ladder" onChange={e=>setSplit(normalizeSplit(Number(e.target.value)))}/> {split}%</label>}
    <button type="button" disabled={p.selectedLine===null} onClick={()=>void copySelected()}>Копировать текст группы</button>
    {copyStatus&&<span role="status">{copyStatus}</span>}
    <InstructionCatalog controller={p.snapshot.identity.controller}/>
  </div>
  {copyFallback!==null&&<div className="viewer-copy-fallback"><textarea readOnly aria-label="Копируемый текст исходника" value={copyFallback} onFocus={e=>e.target.select()}/><button type="button" onClick={()=>setCopyFallback(null)}>Закрыть</button></div>}
  <div className="viewer-notice">Офлайн · только чтение · ограничения семантики: {p.snapshot.unsupported_segments}. {p.snapshot.blocks_truncated?"Список блоков ограничен. ":""}{p.mode==="split"?"Синхронная прокрутка по общим диапазонам строк.":""}</div>
  <div ref={scroll} className="viewer-scroll" aria-label="Непрерывное рабочее поле" onScroll={e=>setViewport({top:e.currentTarget.scrollTop,height:e.currentTarget.clientHeight})}>
   <div className="viewer-spacer" style={{height:metrics.total}}>
    {indices.map(i=>{const row=rows[i];const selected=p.selectedLine!==null&&p.selectedLine>=row.first&&p.selectedLine<=row.last;return <MeasuredRow key={row.first} index={i} top={metrics.offset(i)} onMeasure={onMeasure} onFocus={()=>setFocused(i)} onBlur={()=>setFocused(v=>v===i?null:v)}>
     <div className="viewer-row" data-mode={p.mode} data-selected={selected}>
       {p.mode!=="source"&&<div className="viewer-graph-cell"><GraphRow row={row} p={p} networkNumber={networkNumbers.get(row.first)} folded={folded.has(row.first)} onFold={()=>toggleFold(row.first)}/></div>}
       {p.mode!=="ladder"&&<div className="viewer-source-cell" style={{fontSize:12*p.sourceZoom,lineHeight:Math.ceil(19*p.sourceZoom)+"px"}}>
        {p.snapshot.lines.slice(row.first-1,row.last).map(l=><button type="button" key={l.line} data-source-line={l.line} className="viewer-source-line" data-syntax={l.syntax_class} aria-current={p.selectedLine===l.line?"true":undefined} title={syntaxLabel[l.syntax_class]+" · байты "+l.body_span.start+"–"+l.body_span.end} onClick={()=>p.onSelect(l.line)} onDoubleClick={()=>p.onDetail(l.line)}><span className="viewer-line-number">{l.line}</span><code><SourceText line={l}/></code></button>)}
       </div>}
     </div>
    </MeasuredRow>})}
   </div>
  </div>
  <div className="viewer-status">В рабочем поле: L{rows[start]?.first??0}–L{rows[Math.max(start,end-1)]?.last??0} / {p.snapshot.lines.length}. Виртуальный диапазон с запасом · {indices.length} строковых групп в DOM.</div>
 </div>;
}
