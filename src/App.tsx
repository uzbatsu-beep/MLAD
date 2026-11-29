import { useState } from "react";
import { NativeWorkspace } from "./components/NativeWorkspace";
import { GraphWorkspace } from "./components/GraphWorkspace.tsx";
import { AdvancedBlocksPanel } from "./components/AdvancedBlocksPanel.tsx";

type Workspace = "native" | "graph" | "advanced";

export function App() {
  const [workspace,setWorkspace]=useState<Workspace>("native");
  const nav=(key:Workspace,label:string)=><button type="button"
    aria-pressed={workspace===key}
    style={{...btnStyle,background:workspace===key?"#3a6c61":"#344454"}}
    onClick={()=>setWorkspace(key)}>{label}</button>;

  return <div style={{
    display:"flex",flexDirection:"column",width:"100vw",height:"100vh",
    overflow:"hidden",background:"#101821",color:"#dce5ed",
  }}>
    <div role="status" style={{background:"#494125",color:"#ffdda3",
      borderBottom:"1px solid #7d7042",padding:"5px 12px",fontSize:12}}>
      MLAD Bench · OFFLINE · Оригинал CIOPRG.LST только для чтения · Экспорт, FTP и HSES отключены
    </div>
    <header style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",
      padding:"9px 12px",borderBottom:"1px solid #465869",background:"#21303c"}}>
      <strong style={{fontSize:16,color:"#a4d4ee",marginRight:10}}>MLAD</strong>
      {nav("native","Программа робота · CIOPRG.LST")}
      {nav("graph","Черновик Ladder")}
      {nav("advanced","TMR · CNT · GSTR/GOUT")}
      <span style={{marginLeft:"auto",fontSize:11,color:"#abd6bd",
        padding:"5px 9px",border:"1px solid #456e5c",borderRadius:4}}>
        ● Локально · Нет связи с контроллером
      </span>
    </header>

    {/* Editors stay mounted: switching tabs retains unsaved offline drafts. */}
    <div style={{display:workspace==="native"?"flex":"none",flex:1,minHeight:0,overflow:"hidden"}}>
      <NativeWorkspace />
    </div>
    <div style={{display:workspace==="graph"?"flex":"none",flex:1,minHeight:0,overflow:"hidden"}}>
      <GraphWorkspace />
    </div>
    <div style={{display:workspace==="advanced"?"flex":"none",flex:1,minHeight:0,overflow:"hidden"}}>
      <AdvancedBlocksPanel />
    </div>

  </div>;
}

const btnStyle: React.CSSProperties={
  display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6,
  padding:"8px 12px",border:"1px solid #476071",borderRadius:5,
  background:"#344454",color:"#eaf0f6",cursor:"pointer",fontSize:12,fontWeight:500,
};
