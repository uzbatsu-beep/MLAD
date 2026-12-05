import {instructionView,isAddressKind,instructionDefinition,catalogMnemonics} from "../ladder/instructionCatalog.ts";
import type {ViewerLine} from "../ladder/viewerModel.ts";
import {useState} from "react";
export function InstructionHelp({mnemonic,controller}:{mnemonic:string;controller:string}){
 const rule=instructionDefinition(mnemonic);
 if(!rule)return null;
 const manual=rule.manual;
 return <details className="viewer-instruction-help"><summary>Справка · {rule.evidence==="ManualDerived"?"YRC1000 R12 "+manual?.section:"грамматика MLAD"}</summary>
 <div><b>{manual?.format??[mnemonic,rule.ports.map(p=>p.label).join(",")].join(" ").trim()}</b>
 <span>{manual?.whenOn??"Форма из текущей грамматики проекта, не независимое подтверждение OEM."}</span>
 {manual&&<><span>Carry: {manual.carry}</span><span>Zero: {manual.zero}</span><span>Error: {manual.error}</span><span>Операнды: {manual.limits}</span><span>Не подтверждено: {manual.unresolved}</span></>}
 <span className="viewer-warning">{controller==="YRC1000"?"Конкретная прошивка не проверена.":"Не переносить сведения YRC1000 на "+controller+" без проверки."} Не результат выполнения.</span></div></details>;
}
export function InstructionCatalog({controller}:{controller:string}){
 const [mnemonic,setMnemonic]=useState("MOV");
 return <details className="viewer-catalog"><summary>Каталог инструкций ({catalogMnemonics.length})</summary><label>Мнемоника <select value={mnemonic} onChange={e=>setMnemonic(e.target.value)}>{catalogMnemonics.map(m=><option key={m}>{m}</option>)}</select></label><InstructionHelp mnemonic={mnemonic} controller={controller}/></details>;
}
export function InstructionCard({line,conditions,controller,zoom,comments,showComments,nameForAddress,onCommit,onSelect}:{line:ViewerLine;conditions:ViewerLine[];controller:string;zoom:number;comments:Record<string,string>;showComments:boolean;nameForAddress?:(a:string)=>string|undefined;onCommit:(address:string,value:string)=>boolean;onSelect:(line:number)=>void}){
 const [editing,setEditing]=useState<number|null>(null);
 const [draft,setDraft]=useState("");
 const view=instructionView(line);
 if(!view)return <code>{line.text}{line.text_truncated?" …":""}</code>;
 return <div className="viewer-instruction" style={{fontSize:12*zoom}}>
 {conditions.length>0&&<div className="viewer-condition-source"><small>Предшествующая логика в исходнике · связь EN не подтверждена</small><div>{conditions.map(c=><button type="button" key={c.line} onClick={()=>onSelect(c.line)} title={"L"+c.line}>{c.mnemonic} {c.operands.join(", ")}</button>)}</div></div>}
 <div className="viewer-instruction-block"><strong>{view.mnemonic}</strong><small>{view.family} · {line.syntax_class==="TypedCandidate"?"типизированная форма":"синтаксис"}</small>
 <div className="viewer-instruction-ports">{view.operands.map((o,i)=><div className="viewer-instruction-port" key={i} data-direction={o.direction}><span>{o.label} · {o.kind}</span><code>{o.value}</code>{isAddressKind(o.kind)&&nameForAddress?.(o.value)&&<small title="DAT · [P] профиль-кандидат / [M] ручная привязка" style={{color:"var(--mlad-info)"}}>{nameForAddress(o.value)}</small>}
 {showComments&&isAddressKind(o.kind)&&<>{editing===i?<input aria-label={"Локальный комментарий "+o.value} autoFocus maxLength={200} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={()=>setEditing(null)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();if(onCommit(o.value,draft))setEditing(null);}else if(e.key==="Escape"){e.preventDefault();setEditing(null);}}}/>:<button type="button" title="F2 / двойной щелчок: локальный комментарий" onDoubleClick={()=>{setDraft(comments[o.value]??"");setEditing(i);}} onKeyDown={e=>{if(e.key==="F2"){e.preventDefault();setDraft(comments[o.value]??"");setEditing(i);}}}>{comments[o.value]||"Комментарий"}</button>}</>}
 </div>)}</div></div>
 <span className="viewer-warning">Только представление исходника · EN, результат и флаги не вычисляются</span><InstructionHelp mnemonic={view.mnemonic} controller={controller}/></div>;
}
