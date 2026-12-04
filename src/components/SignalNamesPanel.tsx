import {useEffect,useMemo,useRef,useState} from "react";
import {filterNames,type NameRecord,type NameKind} from "../ladder/signalNames.ts";
export function SignalNamesPanel({records,available,busy,profile,canProfile,onProfile,onDiscover,onLoad}:{records:NameRecord[];available:NameKind[];busy:boolean;profile:boolean;canProfile:boolean;onProfile:(v:boolean)=>void;onDiscover:()=>void;onLoad:(kind:NameKind)=>void}){
 const [query,setQuery]=useState("");const [hideEmpty,setHideEmpty]=useState(true);const [kind,setKind]=useState<NameKind|"all">("all");
 const [top,setTop]=useState(0);const [height,setHeight]=useState(280);const viewport=useRef<HTMLDivElement>(null);
 const filtered=useMemo(()=>filterNames(records.filter(r=>kind==="all"||r.kind===kind),query,hideEmpty),[records,query,hideEmpty,kind]);
 useEffect(()=>{const el=viewport.current;if(!el)return;const ob=new ResizeObserver(()=>setHeight(el.clientHeight));ob.observe(el);return()=>ob.disconnect();},[]);
 useEffect(()=>{if(viewport.current)viewport.current.scrollTop=0;setTop(0);},[query,hideEmpty,kind,records]);
 const size=32,start=Math.max(0,Math.floor(top/size)-5),end=Math.min(filtered.length,Math.ceil((top+height)/size)+5);
 return <section aria-label="Единый каталог имён" style={{display:"grid",gap:8,marginBottom:16}}>
 <h3 style={{margin:0}}>Имена сигналов и регистров · DAT</h3>
 <div style={{display:"flex",gap:6,flexWrap:"wrap"}}><button type="button" disabled={busy} onClick={onDiscover}>Найти DAT рядом с CIOPRG</button>{available.map(k=><button type="button" key={k} disabled={busy} onClick={()=>onLoad(k)}>Подключить {k}</button>)}</div>
 <small>Обнаружение не импортирует файлы без подтверждения. IOMNAME/EXIONAME — вложения текущего сеанса; сохранение в манифест не реализовано.</small>
 <label><input type="checkbox" checked={profile} disabled={!canProfile||busy} onChange={e=>onProfile(e.target.checked)}/> Применить наблюдавшийся профиль IOMNAME YRC1000 (позиционная карта-кандидат, сверено 30/30 позиций)</label>
 <small>Для IONAME и EXIONAME автоматическая карта реле не подтверждена. Пустая позиция не означает отсутствие сигнала. * — профиль-кандидат, не OEM-верификация.</small>
 <div style={{display:"flex",gap:6,flexWrap:"wrap"}}><input aria-label="Поиск имён DAT" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Имя, M150, секция, позиция"/><select aria-label="Файл имён" value={kind} onChange={e=>setKind(e.target.value as NameKind|"all")}><option value="all">Все файлы</option>{["IONAME.DAT","IOMNAME.DAT","EXIONAME.DAT"].map(k=><option key={k}>{k}</option>)}</select><label><input type="checkbox" checked={hideEmpty} onChange={e=>setHideEmpty(e.target.checked)}/> Скрыть пустые</label></div>
 <small>{filtered.length} / {records.length} позиций · виртуализированный список</small>
 <div ref={viewport} onScroll={e=>setTop(e.currentTarget.scrollTop)} style={{height:280,overflow:"auto",border:"1px solid var(--mlad-border)"}} aria-label="Позиции DAT">
 <div style={{height:filtered.length*size,position:"relative"}}>{filtered.slice(start,end).map((r,i)=><div key={r.kind+":"+r.sha+":"+r.position.line+":"+r.position.slot} style={{position:"absolute",top:(start+i)*size,height:size,left:0,right:0,display:"grid",gridTemplateColumns:"minmax(130px,1fr) minmax(80px,1fr) minmax(130px,2fr)",alignItems:"center",gap:6,padding:"0 6px",boxSizing:"border-box",borderBottom:"1px solid var(--mlad-border)",fontSize:12}}><code>{r.kind} · {r.position.section} {r.position.ordinal}</code><span title={r.evidence}>{r.address??"Не привязано"}{r.address?" *":""}</span><span title={r.position.label+" · L"+r.position.line+" / "+r.position.slot} style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.position.label||"—"}</span></div>)}</div></div>
 </section>;
}
