import { useEffect } from "react";
import { Settings, Workflow, FileCode, FlaskConical } from "lucide-react";
import "./ui/workbench.css";
import { loadAppearance, saveAppearance, DEFAULT_APPEARANCE, THEMES, ACCENTS, DENSITIES } from "./ui/appearance.ts";
import { useState } from "react";
import { NativeWorkspace } from "./components/NativeWorkspace";
import { GraphWorkspace } from "./components/GraphWorkspace.tsx";
import { AdvancedBlocksPanel } from "./components/AdvancedBlocksPanel.tsx";

type Workspace = "native" | "graph" | "advanced";

export function App() {
  const [workspace,setWorkspace]=useState<Workspace>("native");
  const [appearance,setAppearance]=useState(()=>loadAppearance());
  useEffect(()=>{saveAppearance(appearance);},[appearance]);
  const nav=(key:Workspace,label:string,Icon:typeof Workflow)=><button type="button" title={label} aria-label={label}
    aria-pressed={workspace===key}
    style={{...btnStyle,background:workspace===key?"var(--mlad-selected)":"var(--mlad-control)"}}
    onClick={()=>setWorkspace(key)}><Icon size={19} aria-hidden="true"/></button>;

  return <div className="mlad-app" data-theme={appearance.theme} data-accent={appearance.accent} data-density={appearance.density} style={{
    display:"flex",flexDirection:"column",width:"100vw",height:"100vh",
    overflow:"hidden",background:"var(--mlad-canvas)",color:"var(--mlad-text)",
  }}>
    <div role="status" style={{background:"var(--mlad-warning-bg)",color:"var(--mlad-warning)",
      borderBottom:"1px solid var(--mlad-border)",padding:"5px 12px",fontSize:12}}>
      MLAD Bench · OFFLINE · Оригинал CIOPRG.LST только для чтения · Экспорт, FTP и HSES отключены
    </div>
    <header style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",
      padding:"4px 9px",borderBottom:"1px solid var(--mlad-border)",background:"var(--mlad-panel)"}}>
      <strong style={{fontSize:16,color:"var(--mlad-accent)",marginRight:10}}>MLAD</strong>
      <span className="workbench-title">{workspace==="native"?"Программа робота · CIOPRG.LST":workspace==="graph"?"Черновик Ladder":"TMR · CNT · GSTR/GOUT"}</span>
      <details className="appearance-menu">
        <summary title="Настройки внешнего вида"><Settings size={16} aria-hidden="true"/> Внешний вид</summary>
        <div className="appearance-panel" aria-label="Настройки внешнего вида">
          <label>Тема<select value={appearance.theme} onChange={e=>setAppearance(a=>({...a,theme:e.target.value as typeof a.theme}))}>
            {THEMES.map(t=><option key={t} value={t}>{t==="dark"?"Тёмная":"Светлая"}</option>)}
          </select></label>
          <label>Акцент<select value={appearance.accent} onChange={e=>setAppearance(a=>({...a,accent:e.target.value as typeof a.accent}))}>
            {ACCENTS.map(t=><option key={t} value={t}>{({blue:"Синий",teal:"Бирюзовый",amber:"Янтарный",violet:"Фиолетовый",cyan:"Голубой",slate:"Серый"})[t]}</option>)}
          </select></label>
          <label>Плотность панелей<select value={appearance.density} onChange={e=>setAppearance(a=>({...a,density:e.target.value as typeof a.density}))}>
            {DENSITIES.map(t=><option key={t} value={t}>{({compact:"Компактная",standard:"Стандартная",comfortable:"Свободная"})[t]}</option>)}
          </select></label>
          <small>Плотность не меняет масштаб Ladder. Используйте − / + / 100% на рабочем поле.</small>
          <button type="button" onClick={()=>setAppearance({...DEFAULT_APPEARANCE})}>Сбросить внешний вид</button>
        </div>
      </details>
      <span style={{marginLeft:"auto",fontSize:11,color:"var(--mlad-success)",
        padding:"5px 9px",border:"1px solid var(--mlad-border)",borderRadius:4}}>
        ● Локально · Нет связи с контроллером
      </span>
    </header>

    {/* Editors stay mounted: switching tabs retains unsaved offline drafts. */}
    <div className="workbench-body">
      <nav className="workbench-activity" aria-label="Рабочие пространства">
        {nav("native","Программа робота · CIOPRG.LST",FileCode)}
        {nav("graph","Черновик Ladder",Workflow)}
        {nav("advanced","TMR · CNT · GSTR/GOUT",FlaskConical)}
      </nav>
    <div style={{display:workspace==="native"?"flex":"none",flex:1,minHeight:0,overflow:"hidden"}}>
      <NativeWorkspace />
    </div>
    <div style={{display:workspace==="graph"?"flex":"none",flex:1,minHeight:0,overflow:"hidden"}}>
      <GraphWorkspace />
    </div>
    <div style={{display:workspace==="advanced"?"flex":"none",flex:1,minHeight:0,overflow:"hidden"}}>
      <AdvancedBlocksPanel />
    </div>
    </div>

  </div>;
}

const btnStyle: React.CSSProperties={
  display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6,
  padding:"8px 12px",border:"1px solid var(--mlad-border)",borderRadius:5,
  background:"var(--mlad-control)",color:"var(--mlad-text)",cursor:"pointer",fontSize:12,fontWeight:500,
};
