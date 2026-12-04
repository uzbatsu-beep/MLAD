import { useEffect, useMemo, useRef, useState } from "react";
import { PanelLeft, PanelRight, PanelBottom, Maximize2, FolderOpen, Minimize2 } from "lucide-react";
import { loadWorkspaceLayout, saveWorkspaceLayout, normalizeWorkspaceLayout, DEFAULT_WORKSPACE_LAYOUT } from "../ui/workspaceLayout.ts";
import { ResizeHandle } from "./ResizeHandle.tsx";
import { LadderViewer } from "./LadderViewer.tsx";
import { networkIndex, assertViewerSnapshot, emptyHistory, visitLine, stepHistory, findOperandHits, occurrenceIndex, canonicalOperand, type SearchScope, type ViewerSnapshot, type ViewerMode } from "../ladder/viewerModel.ts";
import { AdvancedBlockDiagram } from "./AdvancedBlockDiagram.tsx";
import type { AdvancedBlock, Preset } from "../ladder/advancedModel.ts";
import { relayText } from "../ladder/graphModel.ts";
import type { Controller, EngineeringCore, SemanticPreview } from "../engineering/types.ts";
import { assertEngineeringContract } from "../engineering/contracts.ts";
import { EngineeringSummary } from "./EngineeringSummary.tsx";
import { invoke } from "@tauri-apps/api/core";
import {groupDiagnostics} from "../ladder/diagnosticsModel.ts";
import {InstructionHelp} from "./InstructionCard.tsx";
import {SignalNamesPanel} from "./SignalNamesPanel.tsx";
import {nameRecords,resolvedNames,bindingRecord,validBindingAddress,nameConfig,type NameFile,type NameKind,type NameBinding,type NameConfig,type NameRecord} from "../ladder/signalNames.ts";
import "./native-workspace.css";

type Encoding = "Utf8" | "Utf8Bom" | "OpaqueBytes";
type SyntaxClass = "Recognized" | "TypedCandidate" | "Unsupported" |
  "Malformed" | "Opaque" | "PostEndData" | "Structural";
type SyntaxCoverage = {
  total_lines: number;
  recognized: number;
  typed_candidate: number;
  unsupported: number;
  malformed: number;
  opaque: number;
  post_end_data: number;
  structural: number;
  all_source_lines_counted: boolean;
  semantics_verified: boolean;
};
type Diagnostic = {
  code: string;
  severity: "Warning" | "Error";
  line: number;
  byte_offset: number;
  message: string;
};
type TypedCandidatePreview={
  instruction:{
    mnemonic:string;syntax_valid:boolean;line:number;
    operands:{spelling:string;kind:string;span:{start:number;end:number}}[];
  };
  semantics_verified:boolean;
  controller_form_verified:boolean;
};
function getTypedCandidate(kind:unknown):TypedCandidatePreview|null {
  if(!kind||typeof kind!=="object"||!("TypedCandidate" in kind))return null;
  const value=(kind as {TypedCandidate:unknown}).TypedCandidate;
  if(!value||typeof value!=="object"||!("instruction" in value))return null;
  const t=value as TypedCandidatePreview;
  return t.instruction&&typeof t.instruction.mnemonic==="string"&&
    Array.isArray(t.instruction.operands)?t:null;
}
type PreviewLine = {
  line: number;
  body_span: {start:number;end:number};
  syntax_class: SyntaxClass;
  ending: string;
  kind: unknown;
  display_text: string;
};
type AdvancedSourceBlock = {
  kind:"Timer"|"Counter"|"GroupCopy";
  line:number;end_line:number;
  operands:string[];
  count_or_enable:string|null;
  reset:string|null;
  count_or_enable_inverted:boolean;
  reset_inverted:boolean;
  output:string|null;
  example_pattern_recognized:boolean;
};
type AdvancedSourceReport = {
  source_sha256:string;
  blocks:AdvancedSourceBlock[];
  warnings:{code:string;line:number;message:string}[];
  blocks_truncated:boolean;
  original_only:boolean;
  native_export_allowed:boolean;
  hardware_test_authorized:boolean;
};
function parseManualPreset(text:string):Preset|null{
  if(/^M[0-9]{3}$/.test(text))return {kind:"register",address:text};
  if(/^[0-9]+$/.test(text)){
    const n=Number(text);
    if(Number.isInteger(n)&&n>=0&&n<=65535)return {kind:"literal",value:n};
  }
  return null;
}
function toReadOnlyAdvanced(b:AdvancedSourceBlock):AdvancedBlock|null{
  if(!b.example_pattern_recognized)return null;
  if(b.kind==="GroupCopy" && b.operands.length===2)return {
    kind:"GROUP",id:"source-"+b.line,source:b.operands[0],
    destination:b.operands[1],
  };
  if(b.operands.length!==2||!b.count_or_enable||!b.output)return null;
  const preset=parseManualPreset(b.operands[1]);
  if(!preset)return null;
  const first={
    kind:"contact" as const,id:"src-c-"+b.line,relay:b.count_or_enable,
    normallyClosed:b.count_or_enable_inverted,
  };
  if(b.kind==="Timer")return {
    kind:"TMR",id:"src-"+b.line,current:b.operands[0],preset,
    output:b.output,enable:first,
  };
  if(b.kind==="Counter" && b.reset)return {
    kind:"CNT",id:"src-"+b.line,current:b.operands[0],preset,
    output:b.output,count:first,
    reset:{kind:"contact",id:"src-r-"+b.line,relay:b.reset,
      normallyClosed:b.reset_inverted},
  };
  return null;
}

type NativeSection = {line:number;category:string;label:string};
type SearchHit = {line:number;preview:string};
type SearchResponse = {source_sha256:string;hits:SearchHit[];truncated:boolean};
type NativeFilterHit = {
  line:number;byte_offset:number;syntax_class:SyntaxClass;preview:string;
};
type NativeFilterPage = {
  source_sha256:string;line_count:number;offset:number;total_matches:number;
  next_offset:number|null;hits:NativeFilterHit[];
};
type StaticCandidateSite={
  spelling:string;kind:string;span:{start:number;end:number};
  role:"Source"|"ShiftAmount"|"Destination";
  possible_previous_definition:number|null;
};
type StaticCandidateEvent={
  line:number;mnemonic:string;syntax_shape_valid:boolean;controller_form_verified:boolean;
  semantics_verified:boolean;execution_condition_verified:boolean;arithmetic_flags_verified:boolean;
  sites:StaticCandidateSite[];possible_prior_lines:number[];
};
type StaticDependencyAudit={
  source_sha256:string;total_candidates:number;valid_shape_candidates:number;
  invalid_shape_candidates:number;possible_source_order_links:number;continuity_barriers:number;
  events_truncated:boolean;events:StaticCandidateEvent[];
  semantics_verified:boolean;scan_order_verified:boolean;arithmetic_flags_verified:boolean;
  native_write_allowed:boolean;
};
type StaticAccessKind = "Read"|"Write"|"Unknown";
type StaticAccessSite = {
  line:number;mnemonic:string;operand_index:number|null;symbol:string;
  span:{start:number;end:number};access:StaticAccessKind;
  basis:"DocumentedOperandRole"|"InvalidForm"|"UnverifiedFamily"|
    "UnknownOpcodeOrStructure"|"StatefulOpcodeUnresolved";
  controller_form_verified:boolean;
};
type StaticAccessOverview = {
  source_sha256:string;line_count:number;
  total_sites:number;read_sites:number;write_sites:number;unknown_sites:number;
  unmodeled_lines:number;skipped_literal_operands:number;post_end_lines:number;
  sites_truncated:boolean;sites:StaticAccessSite[];
  execution_verified:boolean;scan_order_verified:boolean;
  address_aliases_verified:boolean;write_permission_verified:boolean;
  native_write_allowed:boolean;
};
type StaticAccessPage = {
  source_sha256:string;line_count:number;offset:number;total_matches:number;
  next_offset:number|null;hits:StaticAccessSite[];
  execution_verified:boolean;write_permission_verified:boolean;
};
type Report = {
  core: EngineeringCore;
  static_access: StaticAccessOverview;
  advanced: AdvancedSourceReport;
  sections: NativeSection[];
  semantic: SemanticPreview;
  dataflow: StaticDependencyAudit;
  controller: Controller;
  encoding: Encoding;
  byte_length: number;
  source_sha256: string;
  line_count: number;
  syntax_coverage: SyntaxCoverage;
  recognized_instructions: number;
  typed_candidate_count: number;
  typed_valid_forms: number;
  typed_invalid_forms: number;
  typed_mnemonic_counts: Record<string,number>;
  unsupported_lines: number;
  end_line: number|null;
  post_end_line_count: number;
  post_end_sections: number;
  post_end_unverified_lines: number;
  diagnostics: Diagnostic[];
  lines: PreviewLine[];
  preview_truncated: boolean;
  m_headers: { marker_line: number; data_lines: number[]; complete: boolean }[];
  edited_export_allowed: boolean;
  system_user_boundaries_verified: boolean;
  original_round_trip_only: boolean;
};

type IonameEntry = {section:string;ordinal:number;line:number;slot:number;label:string};
type IonameReport = {
  source_sha256:string; byte_length:number; encoding:string; header_valid:boolean;
  entries:IonameEntry[]; entries_truncated:boolean; warnings:string[];
  original_only:boolean;native_write_allowed:boolean;relay_mapping_verified:boolean;
};
type Annotations = {
  rungs:Record<string,string>;addresses:Record<string,string>;ioname:Record<string,string>;
};
type SidecarBookmark = {line:number;label:string};
type SavedSidecarNotes = {annotations:Annotations;bookmarks:SidecarBookmark[]};
type OfflineSidecar = {
  format:"MLAD_OFFLINE_SIDECAR";
  schema_version:1;
  source:{
    kind:"CIOPRG.LST";controller:Controller;sha256:string;
    byte_length:number;line_count:number;
  };
  annotations:Annotations;
  bookmarks:SidecarBookmark[];
};
type OfflineSidecarRead = {sidecar:OfflineSidecar;revision:string};
type OfflineSidecarSaved = {revision:string};
type UnifiedProjectManifest = {
  format:"MLAD_OFFLINE_PROJECT";schema_version:1|2;
  signal_names?:NameConfig|null;
  source:{relative_path:string;sha256:string;byte_length:number;
    line_count:number;controller:Controller};
  ioname:{relative_path:string;sha256:string;byte_length:number}|null;
  sidecar:{relative_path:string;sha256:string;byte_length:number}|null;
  analysis:{model:"SOURCE_ROLE_PREVIEW_V1";source_sha256:string;
    typed_candidates:number;semantic_rungs:number;read_roles:number;
    write_roles:number;unknown_roles:number;execution_verified:false};
};
type UnifiedProjectOpened = {
  project:UnifiedProjectManifest;revision:string;source_path:string;
  report:Report;ioname_path:string|null;ioname:IonameReport|null;name_files:NameFile[];
  sidecar_path:string|null;sidecar:OfflineSidecar|null;
  sidecar_revision:string|null;analysis_changed:boolean;
};
type UnifiedProjectSaved = {project:UnifiedProjectManifest;revision:string};
type EditKey = "rungs"|"addresses"|"ioname";
type EditTarget = {type:EditKey;key:string;caption:string};
const blankAnnotations=():Annotations=>({rungs:{},addresses:{},ioname:{}});
function loadLocalAnnotations(hash:string):Annotations {
  try {
    const data=window.localStorage.getItem("mlad-annotations:"+hash);
    if (!data || data.length>400_000) return blankAnnotations();
    const source:unknown=JSON.parse(data);
    if(!source || typeof source!=="object")return blankAnnotations();
    const parts=source as Partial<Annotations>;
    const safe=(v:unknown):Record<string,string> => {
      if(!v || typeof v!=="object" || Array.isArray(v))return {};
      return Object.fromEntries(Object.entries(v).filter(([key,value])=>
        key.length<160 && typeof value==="string" && value.length<=200));
    };
    return {rungs:safe(parts.rungs),addresses:safe(parts.addresses),ioname:safe(parts.ioname)};
  } catch{return blankAnnotations();}
}
type ReadPage = {
  source_sha256: string;
  start_line: number;
  line_count: number;
  lines: PreviewLine[];
};
const PAGE_SIZE = 250;

const panel: React.CSSProperties = {
  background: "var(--mlad-panel)",
  border: "1px solid var(--mlad-border)",
  padding: "16px",
  borderRadius: "8px",
};
const field: React.CSSProperties = {
  color: "var(--mlad-text)",
  background: "var(--mlad-input)",
  border: "1px solid var(--mlad-border)",
  borderRadius: "4px",
  padding: "8px",
};
const btn: React.CSSProperties = {
  color: "var(--mlad-text)", background: "var(--mlad-control)", border: "1px solid var(--mlad-border)",
  borderRadius: "4px", padding: "8px 12px", cursor: "pointer",
};

function lineCategory(kind: unknown): string {
  if (typeof kind === "string") return kind;
  if (typeof kind === "object" && kind !== null) {
    return Object.keys(kind)[0] || "Unknown";
  }
  return "Unknown";
}


function syntaxClassLabel(line: PreviewLine): string {
  if(lineCategory(line.kind)==="PostEndSection") return "Раздел данных";
  if(lineCategory(line.kind)==="PostEndData") return "Данные после END";
  if(lineCategory(line.kind)==="PostEndOpaque") return "Неизвестно после END";
  switch(line.syntax_class) {
    case "Recognized": return "Распознано*";
    case "TypedCandidate": return "Типизировано*";
    case "Unsupported": return "Не поддерживается";
    case "Malformed": return "Ошибка формы";
    case "Opaque": return "Неизвестно";
    case "PostEndData": return "Данные после END";
    case "Structural": return "Структура/комм.";
  }
}

/** Primary document workspace, mounted in the main app window — never a modal. */
export function NativeWorkspace() {
  const [path,setPath]=useState("");
  const [controller,setController]=useState<Controller>("YRC1000");
  const [report,setReport]=useState<Report|null>(null);
  const [busy,setBusy]=useState(false);
  const [filePickerBusy,setFilePickerBusy]=useState<"cioprg"|"ioname"|null>(null);
  const [issue,setIssue]=useState("");
  const [tab,setTab]=useState<"source"|"diagram"|"blocks"|"ioname">("source");
  const [pageStart,setPageStart]=useState(1);
  const [pageLines,setPageLines]=useState<PreviewLine[]>([]);
  const [pageBusy,setPageBusy]=useState(false);
  const [selectedLine,setSelectedLine]=useState<number|null>(null);
  const [goto,setGoto]=useState("");
  const [rung,setRung]=useState(1);
  const [selectedBlockLine,setSelectedBlockLine]=useState<number|null>(null);
  const [zoom,setZoom]=useState(1);
  const [blockZoom,setBlockZoom]=useState(1);
  const [ionamePath,setIonamePath]=useState("");
  const [ioname,setIoname]=useState<IonameReport|null>(null);
  const [ionameQuery,setIonameQuery]=useState("");
  const [ionameBusy,setIonameBusy]=useState(false);
  const [nameSession,setNameSession]=useState<{key:string;available:NameKind[];files:NameFile[];profile:boolean}>({key:"",available:[],files:[],profile:false});
  const [nameBusy,setNameBusy]=useState(false);
  const [nameBindings,setNameBindings]=useState<NameBinding[]>([]);
  const [showOemNames,setShowOemNames]=useState(true);
  const [ionamePage,setIonamePage]=useState(0);
  const [annotations,setAnnotations]=useState<Annotations>(blankAnnotations);
  const [openedSourcePath,setOpenedSourcePath]=useState("");
  const [projectPath,setProjectPath]=useState("");
  const [projectRevision,setProjectRevision]=useState<string|null>(null);
  const [projectBusy,setProjectBusy]=useState(false);
  const [projectDirty,setProjectDirty]=useState(false);
  const [projectAnalysisChanged,setProjectAnalysisChanged]=useState(false);
  const [projectManifest,setProjectManifest]=useState<UnifiedProjectManifest|null>(null);
  const [sidecarPath,setSidecarPath]=useState("");
  const [sidecarRevision,setSidecarRevision]=useState<string|null>(null);
  const [sidecarBusy,setSidecarBusy]=useState(false);
  const [sidecarDirty,setSidecarDirty]=useState(false);
  const [bookmarks,setBookmarks]=useState<SidecarBookmark[]>([]);
  const [savedSidecarNotes,setSavedSidecarNotes]=useState<SavedSidecarNotes|null>(null);
  const [bookmarkLabel,setBookmarkLabel]=useState("");
  const [editing,setEditing]=useState<EditTarget|null>(null);
  const [commentText,setCommentText]=useState("");
  const [linkEntry,setLinkEntry]=useState<IonameEntry|null>(null);
  const [linkAddress,setLinkAddress]=useState("");
  const [search,setSearch]=useState("");
  const [hits,setHits]=useState<SearchHit[]>([]);
  const [searchTruncated,setSearchTruncated]=useState(false);
  const [searchBusy,setSearchBusy]=useState(false);
  const [sourceClass,setSourceClass]=useState<""|SyntaxClass>("");
  const [sourceOpcode,setSourceOpcode]=useState("");
  const [sourceAddress,setSourceAddress]=useState("");
  const [sourceFilterResult,setSourceFilterResult]=useState<NativeFilterPage|null>(null);
  const [sourceFilterBusy,setSourceFilterBusy]=useState(false);
  const [accessKind,setAccessKind]=useState<""|StaticAccessKind>("");
  const [accessSymbol,setAccessSymbol]=useState("");
  const [accessResult,setAccessResult]=useState<StaticAccessPage|null>(null);
  const [accessBusy,setAccessBusy]=useState(false);
  const accessRequestSeq=useRef(0);
  const nativeRequestEpoch=useRef(0);
  const activeSourceLineRef=useRef<HTMLButtonElement|null>(null);
  const selectedDiagnosticsRef=useRef<HTMLDivElement|null>(null);
  const [filter,setFilter]=useState<"all"|"Error"|"Warning">("all");
  const [groupedDiagnostics,setGroupedDiagnostics]=useState(true);
  const [json,setJson]=useState("");
  const [layout,setLayout]=useState(()=>loadWorkspaceLayout());
  const [filesOpen,setFilesOpen]=useState(true);
  const [zen,setZen]=useState(false);
  const [bottomTab,setBottomTab]=useState<"search"|"diagnostics">("diagnostics");
  const [viewer,setViewer]=useState<ViewerSnapshot|null>(null);
  const [viewerError,setViewerError]=useState("");
  const [viewerRetry,setViewerRetry]=useState(0);
  const [viewerMode,setViewerMode]=useState<ViewerMode>("split");
  const [navigationSeq,setNavigationSeq]=useState(0);
  const [history,setHistory]=useState(emptyHistory);
  const [operandQuery,setOperandQuery]=useState("");
  const [coilOnly,setCoilOnly]=useState(false);
  const [searchScope,setSearchScope]=useState<SearchScope>("all");
  const [submittedQuery,setSubmittedQuery]=useState("");
  const [goTarget,setGoTarget]=useState("");
  const [navigationMessage,setNavigationMessage]=useState("");
  useEffect(()=>{setHistory(emptyHistory());setSubmittedQuery("");setOperandQuery("");setGoTarget("");setNavigationMessage("");},[report,openedSourcePath]);
  const [sourceZoom,setSourceZoom]=useState(1);
  const [showComments,setShowComments]=useState(true);
  const [explorerPage,setExplorerPage]=useState(0);
  const nameKey=report?JSON.stringify([openedSourcePath,report.source_sha256,report.controller]):"";
  const nameKeyRef=useRef(nameKey);nameKeyRef.current=nameKey;
  const activeNames=nameSession.key===nameKey?nameSession:null;
  const records=useMemo(()=>[...(ioname?nameRecords("IONAME.DAT",ioname.source_sha256,ioname.entries,report?.controller??"YRC1000",false):[]),...(activeNames?.files??[]).flatMap(file=>nameRecords(file.kind,file.source_sha256,file.entries,report?.controller??"YRC1000",activeNames?.profile??false))],[ioname,activeNames,report?.controller]);
  const oemNames=useMemo(()=>resolvedNames(records,nameBindings),[records,nameBindings]);
  const currentViewer=viewer&&report&&viewer.identity.source_sha256===report.source_sha256&&viewer.identity.controller===report.controller?viewer:null;
  useEffect(()=>{
    let active=true;
    setViewer(null);setViewerError("");setExplorerPage(0);
    if(!report||!openedSourcePath)return;
    const epoch=nativeRequestEpoch.current;
    void invoke<ViewerSnapshot>("cmd_read_ladder_viewer",{
      filePath:openedSourcePath,controller:report.controller,expectedSha256:report.source_sha256,
    }).then(value=>{
      if(!active||epoch!==nativeRequestEpoch.current)return;
      assertViewerSnapshot(value,report.core.identity,{rungs:report.semantic.rung_count,nodes:report.semantic.node_count});
      if(value.unsupported_segments!==report.semantic.unsupported_segments||
         value.analysis_complete!==report.semantic.subset_analysis_complete)throw Error("Viewer: отчёт анализа изменился");
      setViewer(value);
    }).catch(error=>{if(active&&epoch===nativeRequestEpoch.current)setViewerError(String(error));});
    return()=>{active=false;};
  },[report,openedSourcePath,viewerRetry]);
  const networks=useMemo(()=>currentViewer?networkIndex(currentViewer):[],[currentViewer]);
  const allRungs=currentViewer?.rungs??report?.semantic.rungs??[];
  const allBlocks=currentViewer?.blocks??report?.advanced.blocks??[];
  const operandHits=useMemo(()=>currentViewer&&submittedQuery?findOperandHits(currentViewer,submittedQuery,coilOnly,searchScope):[],[currentViewer,submittedQuery,coilOnly,searchScope]);
  function selectViewerLine(line:number,record=true){
    if(!report||!Number.isSafeInteger(line)||line<1||line>report.line_count)return;
    if(record)setHistory(h=>visitLine(h,line));
    setSelectedLine(line);setNavigationSeq(v=>v+1);
    const related=allRungs.find(x=>line>=x.first_line&&line<=x.output_line);
    if(related){setRung(related.number);setExplorerPage(Math.floor((related.number-1)/200));}
    const block=allBlocks.find(x=>line>=(("start_line" in x&&typeof x.start_line==="number")?x.start_line:x.line)&&line<=x.end_line);
    setSelectedBlockLine(block?.line??null);
  }
  function navigateViewer(line:number,record=true){
    if(!currentViewer)return;
    setTab("diagram");selectViewerLine(line,record);
  }
  function moveHistory(direction:-1|1){
    const next=stepHistory(history,direction);if(next===history)return;
    setHistory(next);navigateViewer(next.lines[next.cursor],false);
  }
  function gotoViewer(){
    const match=goTarget.trim().match(/^([NRL])?([0-9]+)$/i);
    if(!match||!currentViewer){setNavigationMessage("Введите Nномер Network, Rномер OUT или Lномер физической строки");return;}
    const number=Number(match[2]);
    const kind=match[1]?.toUpperCase();
    const line=kind==="N"?networks[number-1]?.first:kind==="R"?currentViewer.rungs[number-1]?.first_line:number;
    if(!line||!Number.isSafeInteger(line)||line>currentViewer.lines.length){setNavigationMessage("Позиция вне открытого снимка");return;}
    setNavigationMessage("");navigateViewer(line);
  }
  function submitOperand(){
    const value=canonicalOperand(operandQuery);
    if(!value||!currentViewer){setSubmittedQuery("");setNavigationMessage("Введите точный адрес: #70025, W#70010 или M005");return;}
    setSubmittedQuery(value);setNavigationMessage("");
    const hits=findOperandHits(currentViewer,value,coilOnly,searchScope);
    if(hits.length)navigateViewer(hits[0].line);
  }
  function moveOccurrence(direction:-1|1){
    const i=occurrenceIndex(operandHits,selectedLine,direction);
    if(i>=0)navigateViewer(operandHits[i].line);
  }
  useEffect(()=>{saveWorkspaceLayout(layout);},[layout]);
  const changeLayout=(patch:Partial<typeof layout>)=>setLayout(old=>normalizeWorkspaceLayout({...old,...patch}));
  const explorerVisible=layout.explorer&&!zen;
  const inspectorVisible=layout.inspector&&!zen;
  const bottomVisible=layout.bottom&&!zen;

  const activeBlock=useMemo(()=>
    allBlocks.find(block=>block.line===selectedBlockLine)??null,
  [allBlocks,selectedBlockLine]);
  const selectedRung=useMemo(()=>{
    if(!report||selectedLine===null)return null;
    return allRungs.find(candidate=>
      selectedLine>=candidate.first_line&&selectedLine<=candidate.output_line)??null;
  },[report,selectedLine,allRungs]);
  const selectedRelatedBlock=useMemo(()=>{
    if(!report||selectedLine===null)return null;
    return allBlocks.find(candidate=>
      selectedLine>=(("start_line" in candidate&&typeof candidate.start_line==="number")?candidate.start_line:candidate.line)&&selectedLine<=candidate.end_line)??null;
  },[report,selectedLine,allBlocks]);
  useEffect(()=>{
    if(tab==="source"&&selectedLine!==null)activeSourceLineRef.current?.focus();
  },[tab,selectedLine,pageStart,pageLines]);
  const selectedTyped=useMemo(()=>{
    if(selectedLine===null)return null;
    return getTypedCandidate(pageLines.find(l=>l.line===selectedLine)?.kind);
  },[selectedLine,pageLines]);
  const selectedStatic=useMemo(()=>{
    if(!report||selectedLine===null)return null;
    // Same inspected immutable source snapshot as the paginated source.
    if(report.dataflow.source_sha256!==report.source_sha256)return null;
    return report.dataflow.events.find(e=>e.line===selectedLine)??null;
  },[report,selectedLine]);
  const filteredIoname=useMemo(()=>{
    if(!ioname)return [];
    const query=ionameQuery.trim().toLowerCase();
    return ioname.entries.filter(entry=>{
      const key=ioname.source_sha256+":"+entry.line+":"+entry.slot;
      const label=annotations.ioname[key]??entry.label;
      return !query||label.toLowerCase().includes(query)||
        entry.section.toLowerCase().includes(query)||String(entry.ordinal).includes(query);
    });
  },[ioname,ionameQuery,annotations.ioname]);
  useEffect(()=>setIonamePage(0),[ioname,ionameQuery]);
  const diags=useMemo(()=>{
    if(!report)return [];
    return [
      ...report.diagnostics.map(d=>({severity:d.severity,line:d.line,code:d.code,message:d.message})),
      ...report.semantic.diagnostics.map(d=>({severity:d.level,line:d.line,code:d.code,message:d.message})),
    ].filter(x=>filter==="all"||x.severity===filter).sort((a,b)=>a.line-b.line);
  },[report,filter]);
  const diagnosticGroups=useMemo(()=>groupDiagnostics(diags),[diags]);
  const selectedAccessSites=useMemo(()=>{
    if(!report||selectedLine===null)return [];
    return report.static_access.sites.filter(x=>x.line===selectedLine).slice(0,16);
  },[report,selectedLine]);
  const selectedLineDiagnostics=useMemo(()=>{
    if(!report||selectedLine===null)return [];
    return [
      ...report.diagnostics.map(d=>({severity:d.severity,line:d.line,code:d.code,message:d.message})),
      ...report.semantic.diagnostics.map(d=>({severity:d.level,line:d.line,code:d.code,message:d.message})),
    ].filter(d=>d.line===selectedLine).slice(0,20);
  },[report,selectedLine]);

  async function openSource(selectedPath:string=path){
    if(projectRevision){setIssue("Сначала отвяжите проект, чтобы открыть другой CIOPRG.");return;}
    if(projectBusy||nameBusy||ionameBusy){setIssue("Завершите чтение файлов или операцию с offline-проектом.");return;}
    if(projectDirty){setIssue("Проект изменён: сначала сохраните манифест или отвяжите его.");return;}
    if(sidecarBusy) {
      setIssue("Сначала дождитесь завершения чтения/записи sidecar.");
      return;
    }
    if(report&&sidecarDirty) {
      setIssue("Есть несохранённые изменения sidecar: сохраните или явно отмените их перед открытием другого исходника.");
      return;
    }
    const epoch=++nativeRequestEpoch.current;
    setBusy(true);setIssue("");setReport(null);setHits([]);setJson("");setEditing(null);
    setSourceFilterResult(null);setSourceFilterBusy(false);
    accessRequestSeq.current++;
    setAccessResult(null);setAccessBusy(false);
    setAccessKind("");setAccessSymbol("");
    setSearchBusy(false);setPageBusy(false);
    setSidecarBusy(false);setSidecarRevision(null);
    setSidecarDirty(false);setBookmarks([]);setBookmarkLabel("");
    setSavedSidecarNotes(null);
    setOpenedSourcePath("");
    try{
      const value=await invoke<Report>("cmd_inspect_cioprg",{filePath:selectedPath.trim(),controller});
      if(epoch!==nativeRequestEpoch.current)return;
      assertEngineeringContract(value);
      if(value.syntax_coverage.total_lines!==value.line_count ||
          !value.syntax_coverage.all_source_lines_counted ||
          value.syntax_coverage.semantics_verified){
        throw Error("Несовместимый отчёт покрытия или неполный снимок");
      }
      if(value.static_access.source_sha256!==value.source_sha256 ||
         value.static_access.line_count!==value.line_count ||
         value.static_access.execution_verified ||
         value.static_access.scan_order_verified ||
         value.static_access.write_permission_verified ||
         value.static_access.native_write_allowed) {
        throw Error("Недопустимый или неполный отчёт READ/WRITE/UNKNOWN");
      }
      setPath(selectedPath);
      setOpenedSourcePath(selectedPath.trim());
      setProjectPath("");setProjectRevision(null);
      setProjectManifest(null);setProjectDirty(false);setProjectAnalysisChanged(false);
      setSidecarPath(selectedPath.trim().replace(/\.lst$/i,".mlad.json"));
      setReport(value);setFilesOpen(false);
      setPageLines(value.lines.slice(0,PAGE_SIZE));
      setPageStart(1);setSelectedLine(null);
      setRung(value.semantic.rungs[0]?.number??1);
      setSelectedBlockLine(value.advanced.blocks[0]?.line??null);setTab("diagram");
      const cached=loadLocalAnnotations(value.source_sha256);
      setAnnotations(cached);
      setSavedSidecarNotes({annotations:cached,bookmarks:[]});
      setIoname(null);setLinkEntry(null);setNameSession({key:"",available:[],files:[],profile:false});setNameBindings([]);
    }catch(error){if(epoch===nativeRequestEpoch.current)setIssue(String(error));}
    finally{if(epoch===nativeRequestEpoch.current)setBusy(false);}
  }

  /** Native desktop OPEN dialog; no save dialog, native writer, FTP or HSES. */
  async function chooseFile(kind:"cioprg"|"ioname"){
    if(filePickerBusy||busy||ionameBusy||sidecarBusy||projectBusy)return;
    if(kind==="cioprg"&&projectRevision){
      setIssue("Сначала отвяжите offline-проект от CIOPRG.");return;
    }
    if(kind==="cioprg"&&sidecarDirty){
      setIssue("Сохраните или отмените изменения sidecar перед выбором другого CIOPRG.");
      return;
    }
    setFilePickerBusy(kind);setIssue("");
    try{
      const chosen=await invoke<string|null>("cmd_pick_native_file",{kind});
      if(!chosen)return; // User cancelled; preserve previous file and annotations.
      if(kind==="cioprg")await openSource(chosen);
      else await importIoname(chosen);
    }catch(error){setIssue("Не удалось выбрать файл: "+String(error));}
    finally{setFilePickerBusy(null);}
  }
  const shortName=(filePath:string):string=>filePath.split(/[\\/]/).filter(Boolean).at(-1)??"Файл не выбран";

  async function showLine(line:number,detail=false){
    if(!report||!Number.isInteger(line)||line<1||line>report.line_count)return;
    if(tab!=="source"&&currentViewer&&!detail){navigateViewer(line);return;}
    if(pageBusy)return;
    const start=Math.floor((line-1)/PAGE_SIZE)*PAGE_SIZE+1;
    const epoch=nativeRequestEpoch.current;
    setIssue("");setTab("source");
    const related=allRungs.find(item=>line>=item.first_line&&line<=item.output_line);
    if(related)setRung(related.number);
    if(start+PAGE_SIZE-1<=report.lines.length){
      setPageLines(report.lines.slice(start-1,start-1+PAGE_SIZE));
      setPageStart(start);selectViewerLine(line);return;
    }
    setPageBusy(true);
    try{
      const value=await invoke<ReadPage>("cmd_read_cioprg_page",{
        filePath:openedSourcePath,controller:report.controller,expectedSha256:report.source_sha256,startLine:start,
      });
      if(epoch!==nativeRequestEpoch.current)return;
      if(value.source_sha256!==report.source_sha256||value.line_count!==report.line_count||value.start_line!==start){
        throw Error("Контрольная сумма исходного файла изменилась");
      }
      setPageLines(value.lines);setPageStart(start);selectViewerLine(line);
    }catch(error){if(epoch===nativeRequestEpoch.current)setIssue(String(error));}
    finally{if(epoch===nativeRequestEpoch.current)setPageBusy(false);}
  }
  async function searchAll(){
    if(!report||searchBusy||search.trim().length<2)return;
    const epoch=nativeRequestEpoch.current;
    setSearchBusy(true);setIssue("");
    try{
      const value=await invoke<SearchResponse>("cmd_search_cioprg",{
        filePath:openedSourcePath,controller:report.controller,expectedSha256:report.source_sha256,query:search,
      });
      if(epoch!==nativeRequestEpoch.current)return;
      if(value.source_sha256!==report.source_sha256)throw Error("Снимок файла изменился");
      setHits(value.hits);setSearchTruncated(value.truncated);
    }catch(error){if(epoch===nativeRequestEpoch.current){setIssue(String(error));setHits([]);}}
    finally{if(epoch===nativeRequestEpoch.current)setSearchBusy(false);}
  }
  async function filterFullSource(offset:number=0){
    if(!report||sourceFilterBusy)return;
    if(!sourceClass&&!sourceOpcode.trim()&&!sourceAddress.trim()){
      setIssue("Укажите класс синтаксиса, opcode или адрес");return;
    }
    const epoch=nativeRequestEpoch.current;
    setIssue("");setSourceFilterBusy(true);
    try{
      const value=await invoke<NativeFilterPage>("cmd_filter_cioprg_lines",{
        filePath:openedSourcePath,controller:report.controller,
        expectedSha256:report.source_sha256,
        syntaxClass:sourceClass||null,opcode:sourceOpcode.trim()||null,
        address:sourceAddress.trim()||null,offset,
      });
      if(epoch!==nativeRequestEpoch.current)return;
      if(value.source_sha256!==report.source_sha256||
        value.line_count!==report.line_count||value.offset!==offset ||
        value.hits.some(hit=>hit.line<1||hit.line>report.line_count)){
        throw Error("Фильтр не соответствует открытому снимку CIOPRG");
      }
      setSourceFilterResult(value);
    }catch(error){
      if(epoch===nativeRequestEpoch.current){setIssue(String(error));setSourceFilterResult(null);}
    }finally{if(epoch===nativeRequestEpoch.current)setSourceFilterBusy(false);}
  }
  async function queryStaticAccess(offset:number=0){
    if(!report||accessBusy)return;
    const symbol=accessSymbol.trim();
    if(!accessKind&&!symbol){
      setIssue("Выберите READ/WRITE/UNKNOWN или точный адрес.");return;
    }
    const seq=++accessRequestSeq.current;
    const epoch=nativeRequestEpoch.current;
    setIssue("");setAccessBusy(true);
    try{
      const page=await invoke<StaticAccessPage>("cmd_query_static_access",{
        filePath:openedSourcePath,controller:report.controller,
        expectedSha256:report.source_sha256,
        accessKind:accessKind||null,symbol:symbol||null,offset,
      });
      if(epoch!==nativeRequestEpoch.current||seq!==accessRequestSeq.current)return;
      if(page.source_sha256!==report.source_sha256||
         page.line_count!==report.line_count||page.offset!==offset||
         page.execution_verified||page.write_permission_verified||
         page.hits.some(hit=>hit.line<1||hit.line>report.line_count||
           hit.span.start<0||hit.span.end>report.byte_length||
           hit.span.start>=hit.span.end)) {
        throw Error("Результат аудита не относится к открытому снимку CIOPRG");
      }
      setAccessResult(page);
    }catch(error){
      if(epoch===nativeRequestEpoch.current&&seq===accessRequestSeq.current) {
        setAccessResult(null);setIssue(String(error));
      }
    }finally{
      if(epoch===nativeRequestEpoch.current&&seq===accessRequestSeq.current){
        setAccessBusy(false);
      }
    }
  }


  /** Unified open is atomic from UI perspective. Backend verifies all
   *  referenced source/sidecar SHA values before returning the new session. */
  async function openUnifiedProject(){
    if(projectBusy||busy||sidecarBusy||ionameBusy||nameBusy||!projectPath.trim())return;
    if(sidecarDirty||projectDirty||editing){
      setIssue("Есть несохранённые изменения проекта или sidecar. Сохраните их либо отмените до открытия другого проекта.");
      return;
    }
    const selected=projectPath.trim();
    const epoch=++nativeRequestEpoch.current;
    accessRequestSeq.current++;
    setProjectBusy(true);setBusy(true);setIssue("");
    try{
      const loaded=await invoke<UnifiedProjectOpened>("cmd_open_offline_project",{
        manifestPath:selected,
      });
      if(epoch!==nativeRequestEpoch.current)return;
      const source=loaded.report,meta=loaded.project;
      assertEngineeringContract(source);
      if(meta.format!=="MLAD_OFFLINE_PROJECT"||(meta.schema_version!==1&&meta.schema_version!==2) ||
         meta.source.sha256!==source.source_sha256 ||
         meta.source.line_count!==source.line_count ||
         meta.source.byte_length!==source.byte_length ||
         meta.source.controller!==source.controller ||
         meta.analysis.source_sha256!==source.source_sha256 ||
         meta.analysis.execution_verified ||
         source.static_access.source_sha256!==source.source_sha256 ||
         source.static_access.execution_verified ||
         source.edited_export_allowed ||
         loaded.ioname?.source_sha256!==meta.ioname?.sha256 && !!meta.ioname ||
         loaded.sidecar?.source.sha256!==source.source_sha256 && !!meta.sidecar){
        throw Error("Компоненты offline-проекта не соответствуют проверенному снимку");
      }
      // Commit all verified parts in a single synchronous state update.
      setPath(loaded.source_path);setOpenedSourcePath(loaded.source_path);
      setController(source.controller);setReport(source);setFilesOpen(false);
      setPageLines(source.lines.slice(0,PAGE_SIZE));setPageStart(1);setSelectedLine(null);
      setRung(source.semantic.rungs[0]?.number??1);
      setSelectedBlockLine(source.advanced.blocks[0]?.line??null);
      setTab("diagram");setJson("");setHits([]);setEditing(null);
      setSourceFilterResult(null);setSourceFilterBusy(false);setSearchBusy(false);
      setAccessResult(null);setAccessBusy(false);setAccessKind("");setAccessSymbol("");
      setIonamePath(loaded.ioname_path??"");setIoname(loaded.ioname);setNameSession({key:JSON.stringify([loaded.source_path,source.source_sha256,source.controller]),available:loaded.name_files.map(f=>f.kind),files:loaded.name_files,profile:meta.signal_names?.profile??false});setNameBindings(meta.signal_names?.bindings??[]);
      setLinkEntry(null);setLinkAddress("");
      setSidecarPath(loaded.sidecar_path??loaded.source_path.replace(/\.lst$/i,".mlad.json"));
      setSidecarRevision(loaded.sidecar_revision);
      const notes=loaded.sidecar?.annotations??blankAnnotations();
      const markers=loaded.sidecar?.bookmarks??[];
      setAnnotations(notes);setBookmarks(markers);
      setSavedSidecarNotes({annotations:notes,bookmarks:markers});
      setSidecarDirty(false);setBookmarkLabel("");
      setProjectManifest(meta);setProjectRevision(loaded.revision);
      setProjectDirty(false);setProjectAnalysisChanged(loaded.analysis_changed);
      try{
        window.localStorage.setItem("mlad-annotations:"+source.source_sha256,
          JSON.stringify(notes));
      }catch{/* Local cache is optional; manifest and sidecar are authoritative. */}
    }catch(error){
      if(epoch===nativeRequestEpoch.current)setIssue("Проект не открыт: "+String(error));
    }finally{
      if(epoch===nativeRequestEpoch.current){setBusy(false);setProjectBusy(false);}
    }
  }
  async function saveUnifiedProject(){
    if(!report||!openedSourcePath||projectBusy||busy||sidecarBusy||ionameBusy||nameBusy||!projectPath.trim())return;
    if(sidecarDirty||editing){
      setIssue("Сначала сохраните комментарии и закладки в *.mlad.json (sidecar).");
      return;
    }
    const hasNotes=Object.values(annotations).some(part=>
      Object.values(part).some(value=>Boolean(value)))||bookmarks.length>0;
    if(hasNotes&&!sidecarRevision){
      setIssue("Перед фиксацией единого проекта сохраните заметки в отдельном sidecar.");
      return;
    }
    const epoch=nativeRequestEpoch.current;
    const selected=projectPath.trim();
    setProjectBusy(true);setIssue("");
    try{
      const saved=await invoke<UnifiedProjectSaved>("cmd_save_offline_project",{
        manifestPath:selected,sourcePath:openedSourcePath,
        controller:report.controller,expectedSourceSha256:report.source_sha256,
        ionamePath:ioname?ionamePath:null,
        expectedIonameSha256:ioname?.source_sha256??null,
        sidecarPath:sidecarRevision?sidecarPath.trim():null,
        expectedSidecarRevision:sidecarRevision,
        expectedManifestRevision:projectRevision,
        signalNames:nameConfig(activeNames?.files??[],activeNames?.profile??false,nameBindings),
      });
      if(epoch!==nativeRequestEpoch.current)return;
      if(saved.project.format!=="MLAD_OFFLINE_PROJECT"||
         saved.project.source.sha256!==report.source_sha256||
         saved.project.source.controller!==report.controller ||
         saved.project.analysis.execution_verified){
        throw Error("Сохранённый манифест не соответствует источнику");
      }
      setProjectRevision(saved.revision);
      setProjectManifest(saved.project);
      setProjectDirty(false);setProjectAnalysisChanged(false);
    }catch(error){
      if(epoch===nativeRequestEpoch.current)setIssue("Проект не сохранён: "+String(error));
    }finally{if(epoch===nativeRequestEpoch.current)setProjectBusy(false);}
  }
  function detachUnifiedProject(){
    if(projectBusy||sidecarBusy||busy||sidecarDirty){
      setIssue("Сначала завершите операцию или сохраните/отмените правки sidecar.");
      return;
    }
    setProjectRevision(null);setProjectManifest(null);setProjectDirty(false);
    setProjectAnalysisChanged(false);setProjectPath("");setIssue("");
  }

  function persistAnnotations(next:Annotations) {
    if(!report||sidecarBusy||projectBusy)return;
    if(projectRevision)setProjectDirty(true);
    setAnnotations(next);
    setSidecarDirty(true);
    try {
      window.localStorage.setItem("mlad-annotations:"+report.source_sha256,JSON.stringify(next));
    } catch(error) {
      setIssue("Локальное сохранение комментариев недоступно: "+String(error));
    }
  }
  async function loadPortableSidecar(replaceUnsaved:boolean=false){
    if(!report||!openedSourcePath||sidecarBusy||projectBusy||!sidecarPath.trim())return;
    if(sidecarDirty&&!replaceUnsaved){
      setIssue("Есть несохранённые изменения sidecar. Сохраните их перед загрузкой другого файла.");
      return;
    }
    const epoch=nativeRequestEpoch.current;
    setIssue("");setSidecarBusy(true);
    try{
      const loaded=await invoke<OfflineSidecarRead>("cmd_load_offline_sidecar",{
        filePath:sidecarPath.trim(),sourcePath:openedSourcePath,
        controller:report.controller,expectedSourceSha256:report.source_sha256,
      });
      if(epoch!==nativeRequestEpoch.current)return;
      if(loaded.sidecar.format!=="MLAD_OFFLINE_SIDECAR" ||
        loaded.sidecar.schema_version!==1 ||
        loaded.sidecar.source.sha256!==report.source_sha256 ||
        loaded.sidecar.source.controller!==report.controller ||
        loaded.sidecar.source.line_count!==report.line_count ||
        loaded.sidecar.source.byte_length!==report.byte_length) {
        throw Error("Sidecar не соответствует открытому CIOPRG");
      }
      setAnnotations(loaded.sidecar.annotations);
      setBookmarks(loaded.sidecar.bookmarks);
      setSavedSidecarNotes({
        annotations:loaded.sidecar.annotations,
        bookmarks:loaded.sidecar.bookmarks,
      });
      setSidecarRevision(loaded.revision);
      if(projectRevision)setProjectDirty(true);
      setSidecarDirty(false);setBookmarkLabel("");
      try {
        window.localStorage.setItem("mlad-annotations:"+report.source_sha256,
          JSON.stringify(loaded.sidecar.annotations));
      } catch {
        // Sidecar remains authoritative even when localStorage is unavailable.
      }
    }catch(error){if(epoch===nativeRequestEpoch.current)setIssue(String(error));}
    finally{if(epoch===nativeRequestEpoch.current)setSidecarBusy(false);}
  }
  async function savePortableSidecar(){
    if(!report||!openedSourcePath||sidecarBusy||projectBusy||!sidecarPath.trim())return;
    if(editing){setIssue("Сначала завершите редактирование комментария.");return;}
    const epoch=nativeRequestEpoch.current;
    const payload:OfflineSidecar={
      format:"MLAD_OFFLINE_SIDECAR",schema_version:1,
      source:{
        kind:"CIOPRG.LST",controller:report.controller,sha256:report.source_sha256,
        byte_length:report.byte_length,line_count:report.line_count,
      },annotations,bookmarks,
    };
    setIssue("");setSidecarBusy(true);
    try{
      const saved=await invoke<OfflineSidecarSaved>("cmd_save_offline_sidecar",{
        filePath:sidecarPath.trim(),sourcePath:openedSourcePath,
        controller:report.controller,expectedSourceSha256:report.source_sha256,
        sidecar:payload,expectedRevision:sidecarRevision,
      });
      if(epoch!==nativeRequestEpoch.current)return;
      setSidecarRevision(saved.revision);
      if(projectRevision)setProjectDirty(true);
      setSavedSidecarNotes({annotations:payload.annotations,bookmarks:payload.bookmarks});
      setSidecarDirty(false);
    }catch(error){if(epoch===nativeRequestEpoch.current)setIssue(String(error));}
    finally{if(epoch===nativeRequestEpoch.current)setSidecarBusy(false);}
  }
  function addBookmark(){
    if(!report||selectedLine===null||sidecarBusy||projectBusy)return;
    if(bookmarks.some(bookmark=>bookmark.line===selectedLine)){
      setIssue("Для этой строки уже есть закладка.");return;
    }
    if(bookmarks.length>=500){setIssue("Достигнут предел 500 закладок.");return;}
    const label=bookmarkLabel.trim()||"Строка L"+selectedLine;
    if(label.length>80){setIssue("Подпись закладки: не более 80 символов.");return;}
    setBookmarks([...bookmarks,{line:selectedLine,label}].sort((a,b)=>a.line-b.line));
    setBookmarkLabel("");setSidecarDirty(true);
    if(projectRevision)setProjectDirty(true);
  }
  function removeBookmark(line:number){
    if(sidecarBusy||projectBusy)return;
    setBookmarks(bookmarks.filter(x=>x.line!==line));
    setSidecarDirty(true);
    if(projectRevision)setProjectDirty(true);
  }
  function discardUnsavedSidecarNotes(){
    if(sidecarBusy||projectBusy||!report||!savedSidecarNotes)return;
    setAnnotations(savedSidecarNotes.annotations);
    setBookmarks(savedSidecarNotes.bookmarks);
    setSidecarDirty(false);setBookmarkLabel("");setIssue("");cancelEdit();
    try {
      window.localStorage.setItem("mlad-annotations:"+report.source_sha256,
        JSON.stringify(savedSidecarNotes.annotations));
    } catch {
      // Local cache is optional and may be disabled by the host.
    }
  }
  const rungKey=(outputLine:number,output:number)=>"L"+outputLine+":OUT"+output;
  const ionameKey=(entry:IonameEntry)=>ioname!.source_sha256+":"+entry.line+":"+entry.slot;

  function beginEdit(type:EditKey,key:string,caption:string,current:string) {
    if(sidecarBusy)return;
    setZen(false);changeLayout({inspector:true});
    setEditing({type,key,caption});
    setCommentText(current);
  }
  function cancelEdit(){setEditing(null);setCommentText("");}
  function saveEdit(){
    if(!report || !editing||sidecarBusy)return;
    if(commentText.length>200){setIssue("Максимальная длина комментария — 200 символов");return;}
    const next={...annotations,[editing.type]:{
      ...annotations[editing.type],[editing.key]:commentText.trim(),
    }};
    persistAnnotations(next);
    cancelEdit();
  }
  async function discoverNames(){
    if(!report||!openedSourcePath||nameBusy||busy||projectBusy)return;
    const key=nameKey;setNameBusy(true);setIssue("");
    try{const available=await invoke<NameKind[]>("cmd_discover_name_files",{sourcePath:openedSourcePath,expectedSha256:report.source_sha256});
      if(nameKeyRef.current===key){setNameSession(old=>old.key===key?{...old,available}:{key,available,files:[],profile:false});if(!available.length)setIssue("Сопутствующие DAT не найдены.");}
    }catch(error){if(nameKeyRef.current===key)setIssue(String(error));}finally{setNameBusy(false);}
  }
  async function loadNameCompanion(kind:NameKind){
    if(!report||!openedSourcePath||nameBusy||busy||projectBusy)return;
    if(kind==="IONAME.DAT"){await importIoname(openedSourcePath.replace(/[^\\/\\\\]+$/,"IONAME.DAT"));return;}
    const key=nameKey;setNameBusy(true);setIssue("");
    try{const file=await invoke<NameFile>("cmd_inspect_name_companion",{sourcePath:openedSourcePath,expectedSha256:report.source_sha256,kind});
      if(nameKeyRef.current!==key)return;
      if(file.kind!==kind||file.native_write_allowed!==false||file.entries.length!==(kind==="IOMNAME.DAT"?1000:8192))throw Error("Неверный контракт DAT");
      setNameSession(old=>({key,available:old.key===key?old.available:[],files:[...(old.key===key?old.files.filter(f=>f.kind!==kind):[]),file],profile:kind==="IOMNAME.DAT"?false:old.key===key&&old.profile}));
      setNameBindings(old=>old.filter(b=>b.kind!==kind||b.sha===file.source_sha256));if(projectRevision)setProjectDirty(true);
    }catch(error){if(nameKeyRef.current===key)setIssue(String(error));}finally{setNameBusy(false);}
  }
  async function importIoname(selectedPath:string=ionamePath){
    if(!selectedPath.trim()||ionameBusy||sidecarBusy||projectBusy||busy||nameBusy)return;
    setIonameBusy(true);setIssue("");setLinkEntry(null);
    try{
      const value=await invoke<IonameReport>("cmd_inspect_ioname",{filePath:selectedPath.trim()});
      setIonamePath(selectedPath);
      setIoname(value);setTab("ioname");setNameBindings(old=>old.filter(b=>b.kind!=="IONAME.DAT"||b.sha===value.source_sha256));
      if(projectRevision)setProjectDirty(true);
      if(!value.header_valid)setIssue("IONAME.DAT: заголовок/секции не подтверждены; показаны только безопасно распознанные позиции.");
    }catch(error){setIssue(String(error));}finally{setIonameBusy(false);}
  }
  function bindName(record:NameRecord,address:string){
    const addr=address.trim().toUpperCase();
    if(!validBindingAddress(addr)||!record.position.label.trim()||!records.some(r=>r.kind===record.kind&&r.sha===record.sha&&r.position.line===record.position.line&&r.position.slot===record.position.slot)){setIssue("Недопустимая привязка DAT");return;}
    if(record.kind==="IONAME.DAT"&&!ioname?.header_valid){setIssue("Структура IONAME не подтверждена");return;}
    if(nameBindings.length>=1000&&!nameBindings.some(b=>b.address===addr)){setIssue("Лимит 1000 привязок");return;}
    setNameBindings(old=>[...old.filter(b=>b.address!==addr),{address:addr,kind:record.kind,sha:record.sha,line:record.position.line,slot:record.position.slot}]);
    if(projectRevision)setProjectDirty(true);
  }
  function removeNameBinding(address:string){setNameBindings(old=>old.filter(b=>b.address!==address));if(projectRevision)setProjectDirty(true);}
  function detachNameFile(kind:NameKind){
    if(nameBusy||ionameBusy||projectBusy||busy)return;
    if(kind==="IONAME.DAT"){setIoname(null);setIonamePath("");setLinkEntry(null);}
    else setNameSession(old=>({...old,files:old.files.filter(f=>f.kind!==kind),profile:kind==="IOMNAME.DAT"?false:old.profile}));
    setNameBindings(old=>old.filter(b=>b.kind!==kind));if(projectRevision)setProjectDirty(true);
  }
  function bindIonameLabel(){
    if(!linkEntry||!ioname||!report||sidecarBusy)return;
    const addr=linkAddress.trim().toUpperCase();
    // Explicit manual binding only. Never infer #XXXXX from IN/OUT row order.
    if(!/^#[0-9]{5}$/.test(addr)&&!/^M[0-9]{3}$/.test(addr)){
      setIssue("Для ручной привязки укажите #XXXXX или Mxxx. Никакой автоматической адресации нет.");return;
    }
    if(!ioname.header_valid||!linkEntry.label.trim()||!validBindingAddress(addr)){setIssue("Нужны корректный адрес и непустая позиция DAT");return;}
    bindName({kind:"IONAME.DAT",sha:ioname.source_sha256,position:linkEntry,evidence:"Unmapped"},addr);
    setLinkEntry(null);setLinkAddress("");
  }

  function reportAsJson(){
    if(!report)return;
    setJson(JSON.stringify({
      format:"MLAD Native Workspace read-only diagnostic report",
      controller:report.controller,source_sha256:report.source_sha256,
      byte_length:report.byte_length,line_count:report.line_count,encoding:report.encoding,
      syntax_coverage:report.syntax_coverage,
      coverage_warning:"Syntax-only full-source line classification; not OEM execution coverage.",
      recognized_instructions:report.recognized_instructions,unsupported_lines:report.unsupported_lines,
      typed_candidate_count:report.typed_candidate_count,
      typed_valid_forms:report.typed_valid_forms,
      typed_invalid_forms:report.typed_invalid_forms,
      typed_mnemonic_counts:report.typed_mnemonic_counts,
      static_dataflow_summary:{
        total_candidates:report.dataflow.total_candidates,
        possible_source_order_links:report.dataflow.possible_source_order_links,
        continuity_barriers:report.dataflow.continuity_barriers,
        preview_truncated:report.dataflow.events_truncated,
        semantics_verified:report.dataflow.semantics_verified,
        scan_order_verified:report.dataflow.scan_order_verified,
        arithmetic_flags_verified:report.dataflow.arithmetic_flags_verified,
      },
      end_line:report.end_line,post_end_line_count:report.post_end_line_count,
      post_end_sections:report.post_end_sections,post_end_unverified_lines:report.post_end_unverified_lines,
      sections:report.sections,parser_diagnostics:report.diagnostics,
      semantic_diagnostics:report.semantic.diagnostics,
      semantic_diagnostics_truncated:report.semantic.diagnostics_truncated,
      semantic_rung_count:report.semantic.rung_count,
      annotation_count:{
        rungs:Object.keys(annotations.rungs).length,
        addresses:Object.keys(annotations.addresses).length,
      },
      ioname_source_sha256:ioname?.source_sha256??null,
      unified_offline_project:{
        format:projectManifest?.format??null,
        schema_version:projectManifest?.schema_version??null,
        source_sha256:projectManifest?.source.sha256??null,
        analysis_snapshot_changed:projectAnalysisChanged,
        manifest_dirty:projectDirty,
        source_recomputed:true,
        native_write_allowed:false,
      },
      annotation_policy:"LocalStorage cache + opt-in standalone *.mlad.json sidecar; originals untouched",
      original_round_trip_only:report.original_round_trip_only,
      edited_export_allowed:report.edited_export_allowed,
      system_user_boundaries_verified:report.system_user_boundaries_verified,
      warning:"Report may contain sensitive controller addresses. Review before sharing.",
    },null,2));
  }
  const sideStyle:React.CSSProperties={
    background:"var(--mlad-panel)",borderRight:"1px solid var(--mlad-border)",minWidth:0,
    overflowY:"auto",padding:10,fontSize:12,
  };
  const itemStyle:React.CSSProperties={
    display:"block",background:"transparent",border:0,color:"var(--mlad-text)",
    cursor:"pointer",padding:"5px 3px",textAlign:"left",width:"100%",
    overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontSize:12,
  };
  const tabButton=(view:typeof tab,label:string)=>(
    <button type="button" style={{...btn,background:tab===view?"var(--mlad-selected)":"var(--mlad-control)"}}
      aria-pressed={tab===view} onClick={()=>setTab(view)}>{label}</button>
  );
  return <main aria-label="Native CIO Workspace" style={{
    display:"flex",flex:1,minHeight:0,minWidth:0,flexDirection:"column",
    background:"var(--mlad-canvas)",color:"var(--mlad-text)",
  }}>
    <div className="native-workbench-toolbar" aria-label="Управление рабочей компоновкой">
      <button type="button" style={btn} aria-expanded={filesOpen} onClick={()=>setFilesOpen(v=>!v)}><FolderOpen size={14}/> Файлы проекта</button>
      <span className="native-project-caption" title={openedSourcePath||path}>{report?shortName(openedSourcePath||path):"Нет открытой программы"} · {report?.controller??controller}</span>
      {report&&<>
        <button type="button" style={btn} title="Дерево проекта" aria-label="Дерево проекта" aria-pressed={explorerVisible} onClick={()=>{setZen(false);changeLayout({explorer:!explorerVisible});}}><PanelLeft size={15}/></button>
        <button type="button" style={btn} title="Инспектор" aria-label="Инспектор" aria-pressed={inspectorVisible} onClick={()=>{setZen(false);changeLayout({inspector:!inspectorVisible});}}><PanelRight size={15}/></button>
        <button type="button" style={btn} title="Нижняя панель" aria-label="Нижняя панель" aria-pressed={bottomVisible} onClick={()=>{setZen(false);changeLayout({bottom:!bottomVisible});}}><PanelBottom size={15}/></button>
        <button type="button" style={btn} aria-pressed={zen} onClick={()=>setZen(v=>!v)}>{zen?<Minimize2 size={14}/>:<Maximize2 size={14}/>} {zen?"Выход из Zen":"Zen"}</button>
        <button type="button" style={btn} title="Вернуть размеры и видимость панелей" onClick={()=>{setLayout({...DEFAULT_WORKSPACE_LAYOUT});setZen(false);}}>Сброс панелей</button>
      </>}
    </div>
    <div hidden={!filesOpen}>
    <header className="native-compact-header">
      <div className="native-header-title">
        <strong>Программа робота · CIOPRG.LST</strong>
        <small>Native Source · Только чтение · System/User не подтверждены</small>
      </div>
      <form className="native-header-file" aria-label="Открыть CIOPRG.LST"
        onSubmit={event=>{event.preventDefault();void openSource();}}>
        <div className="native-file-caption">
          <b>CIOPRG.LST</b>
          <span title={path}>{shortName(path)}</span>
        </div>
        <div className="native-file-inputs">
          <input aria-label="Путь к файлу CIOPRG.LST" title={path}
            value={path} disabled={!!projectRevision||projectBusy}
            onChange={event=>setPath(event.target.value)}
            placeholder="Выберите файл программы…" style={field}/>
          <button type="button" className="native-pick-file" title="Стандартный диалог открытия .LST"
            aria-label="Выбрать файл CIOPRG.LST"
            disabled={!!filePickerBusy||busy||!!projectRevision||projectBusy}
            onClick={()=>void chooseFile("cioprg")}>
            {filePickerBusy==="cioprg"?"Выбор…":"Обзор…"}
          </button>
          <button type="submit" className="native-open-file"
            disabled={!path.trim()||busy||!!filePickerBusy||!!projectRevision||projectBusy}>
            {busy?"Чтение…":"Открыть"}
          </button>
        </div>
        <div className="native-file-controller">
          <label htmlFor="native-controller">Контроллер</label>
          <select id="native-controller" aria-label="Семейство контроллера" value={controller}
            onChange={event=>setController(event.target.value as Controller)} style={field}>
            <option value="DX100">DX100</option><option value="DX200">DX200</option>
            <option value="YRC1000">YRC1000</option>
          </select>
        </div>
      </form>
      <form className="native-header-file" aria-label="Открыть IONAME.DAT"
        onSubmit={event=>{event.preventDefault();void importIoname();}}>
        <div className="native-file-caption">
          <b>IONAME.DAT</b>
          <span title={ionamePath}>{shortName(ionamePath)}</span>
        </div>
        <div className="native-file-inputs">
          <input aria-label="Путь к IONAME.DAT" title={ionamePath}
            value={ionamePath} onChange={event=>{
              setIonamePath(event.target.value);
              if(projectRevision)setProjectDirty(true);
            }}
            placeholder="Выберите файл имён I/O…" style={field}/>
          <button type="button" className="native-pick-file" title="Стандартный диалог открытия IONAME.DAT"
            aria-label="Выбрать файл IONAME.DAT" disabled={!!filePickerBusy||ionameBusy}
            onClick={()=>void chooseFile("ioname")}>
            {filePickerBusy==="ioname"?"Выбор…":"Обзор…"}
          </button>
          <button type="submit" className="native-open-file"
            disabled={!ionamePath.trim()||ionameBusy||!!filePickerBusy}>
            {ionameBusy?"Чтение…":"Открыть"}
          </button>
        </div>
        <small className="native-file-status">
          {ioname?"Загружено "+ioname.entries.length+" позиций · оригинал неизменён":"Файл не загружен"}
        </small>
      </form>
      <div className="native-header-offline">● OFFLINE</div>
    </header>

    <section aria-label="Единый offline-проект MLAD" style={{
      background:"var(--mlad-panel)",padding:"8px 14px",borderBottom:"1px solid var(--mlad-border)",
      display:"flex",flexWrap:"wrap",gap:8,alignItems:"center",fontSize:12,
    }}>
      <strong style={{whiteSpace:"nowrap"}}>Офлайн-проект · *.mladproj.json</strong>
      <input aria-label="Путь к единому offline-проекту" value={projectPath}
        disabled={projectBusy||busy} onChange={e=>{
          setProjectPath(e.target.value);
          setProjectRevision(null);setProjectManifest(null);setProjectDirty(false);
        }}
        style={{...field,flex:"1 1 300px",minWidth:170}} placeholder="Папка проекта/cell.mladproj.json"/>
      <button type="button" style={btn}
        disabled={projectBusy||busy||sidecarBusy||!projectPath.trim()}
        onClick={()=>void openUnifiedProject()}>
        {projectBusy?"Проверка…":"Открыть проект"}
      </button>
      <button type="button" style={btn}
        disabled={!report||projectBusy||busy||sidecarBusy||!projectPath.trim()}
        onClick={()=>void saveUnifiedProject()}>
        Сохранить проект
      </button>
      {projectRevision&&<button type="button" style={{...btn,padding:"6px 9px"}}
        disabled={projectBusy||sidecarBusy||sidecarDirty}
        onClick={detachUnifiedProject}>Отвязать</button>}
      <small style={{color:projectAnalysisChanged?"var(--mlad-warning)":"var(--mlad-success)"}}>
        {projectRevision?
          (projectDirty?"Изменены связи проекта · сохраните манифест":
           projectAnalysisChanged?"Анализ изменился · пересчитан из CIOPRG":
           "Манифест привязан к проверенным файлам · SHA-256"):
          "Переносимый манифест: только относительные пути внутри папки проекта"}
      </small>
      <small style={{color:"var(--mlad-warning)"}}>
        CIOPRG/IONAME только чтение · sidecar сохраняется отдельно · анализ пересчитывается
      </small>
    </section>
    </div>
    {issue&&<div role="alert" style={{background:"var(--mlad-danger-bg)",color:"var(--mlad-danger)",padding:"8px 14px"}}>
      {issue}
    </div>}
    {!report?<section style={{padding:24,maxWidth:800,lineHeight:1.7}}>
      <h2 style={{marginTop:0}}>Native CIOPRG Workspace</h2>
      <p>Откройте копию выгрузки робота. Структура, исходный текст, распознанные цепи и
        диагностика будут расположены в основном рабочем окне. Это не JSON-черновик.</p>
      <p style={{color:"var(--mlad-warning)"}}>Изменение файла, экспорт CIOPRG.LST и сетевой доступ заблокированы.</p>
    </section>:<>
      <EngineeringSummary core={report.core} selectedRung={selectedLine===null?rung:(selectedRung?.number??0)} activeTab={tab} viewerReady={!!currentViewer}
        onSource={()=>{setViewerMode("source");setTab("diagram");}} onLadder={()=>{setViewerMode("split");setTab("diagram");}}
        onLocate={line=>void showLine(line)}/>
      <details className="engineering-source-details">
        <summary>Подробности источника и покрытия синтаксиса</summary>
      <div style={{display:"flex",gap:15,flexWrap:"wrap",padding:"7px 14px",fontSize:12,
        background:"var(--mlad-panel)",borderBottom:"1px solid var(--mlad-border)"}}>
        <span>{report.controller} · <b>{report.line_count}</b> строк · {report.byte_length} байт</span>
        <span style={{color:"var(--mlad-success)"}}>{report.recognized_instructions} булево/блоки</span>
        <span style={{color:"var(--mlad-info)"}} title="Форма операндов определена; исполнение и флаги не подтверждены">
          {report.typed_candidate_count} типизировано · {report.typed_valid_forms} формы соответствуют
        </span>
        {report.typed_invalid_forms>0&&<span style={{color:"var(--mlad-warning)"}}>
          {report.typed_invalid_forms} неподтверждённых форм
        </span>}
        <span style={{color:"var(--mlad-warning)"}}>{report.unsupported_lines} opaque/unknown</span>
        {report.end_line!==null&&<span title="Текстовая классификация, не подтверждение OEM-грамматики">
          END L{report.end_line} · после END {report.post_end_line_count} строк · {report.post_end_sections} разделов
          {report.post_end_unverified_lines>0?" · неизвестных "+report.post_end_unverified_lines:""}
        </span>}
        <span title={report.source_sha256}>SHA-256: {report.source_sha256.slice(0,16)}…</span>
      </div>
      <div aria-label="Покрытие синтаксиса" style={{
        display:"flex",gap:12,flexWrap:"wrap",padding:"5px 14px",fontSize:11,
        background:"var(--mlad-panel)",borderBottom:"1px solid var(--mlad-border)",
      }}>
        <b>Классификация {report.syntax_coverage.total_lines} физических строк:</b>
        <span>Распознано* {report.syntax_coverage.recognized}</span>
        <span>Типизировано* {report.syntax_coverage.typed_candidate}</span>
        <span>Unsupported {report.syntax_coverage.unsupported}</span>
        <span>Malformed {report.syntax_coverage.malformed}</span>
        <span>Opaque {report.syntax_coverage.opaque}</span>
        <span>Post-END data {report.syntax_coverage.post_end_data}</span>
        <span>Структура {report.syntax_coverage.structural}</span>
        <span style={{color:"var(--mlad-warning)"}}>* Только синтаксис; исполнение OEM не проверено.</span>
      </div>
      </details>
      <div className="native-workbench-grid" style={{gridTemplateColumns:`${explorerVisible?layout.left+"px 5px": "0px 0px"} minmax(0,1fr) ${inspectorVisible?"5px "+layout.right+"px":"0px 0px"}`}}>
        <aside style={{...sideStyle,display:explorerVisible?"block":"none"}} aria-label="Дерево программы">
          <strong>Закладки sidecar ({bookmarks.length})</strong>
          {bookmarks.slice(0,150).map(bookmark=><div key={bookmark.line}
            style={{display:"flex",gap:3,alignItems:"center"}}>
            <button type="button" style={{...itemStyle,flex:1}}
              title={bookmark.label} onClick={()=>void showLine(bookmark.line)}>
              L{bookmark.line} · {bookmark.label}
            </button>
            <button type="button" style={{...btn,padding:"3px 6px",fontSize:10}}
              aria-label={"Удалить закладку L"+bookmark.line}
              onClick={()=>removeBookmark(bookmark.line)}>×</button>
          </div>)}
          {bookmarks.length>150&&<small>Показаны первые 150 закладок из {bookmarks.length}.</small>}
          <hr style={{borderColor:"var(--mlad-border)"}}/>
          <strong>Структура файла</strong>
          <p style={{fontSize:11,color:"var(--mlad-warning)"}}>
            PART — только текстовая метка, не право записи в System/User
          </p>
          {report.sections.slice(0,160).map((s,i)=><button key={i} type="button" style={itemStyle}
            title={s.label+" · строка "+s.line} onClick={()=>void showLine(s.line)}>
            {s.category==="Part"?"▸ ":"· "}{s.label} <small>L{s.line}</small>
          </button>)}
          {report.sections.length>160&&<small style={{color:"var(--mlad-warning)"}}>
            Показано 160 меток из {report.sections.length}; полный исходник доступен по номеру строки.
          </small>}
          <hr style={{borderColor:"var(--mlad-border)"}}/>
          {currentViewer?<><strong>Networks ({networks.length})</strong>
           {networks.slice(explorerPage*200,explorerPage*200+200).map(n=><button type="button" key={n.number} aria-current={selectedLine!==null&&selectedLine>=n.first&&selectedLine<=n.last?"true":undefined} style={{...itemStyle,background:selectedLine!==null&&selectedLine>=n.first&&selectedLine<=n.last?"var(--mlad-selected)":"transparent"}} onClick={()=>{selectViewerLine(n.first);setTab("diagram");}}>N{n.number} · {n.mnemonic} {n.label} · L{n.first}</button>)}
           {networks.length>200&&<div style={{display:"flex",gap:3,alignItems:"center",flexWrap:"wrap"}}><button type="button" style={btn} disabled={!explorerPage} onClick={()=>setExplorerPage(v=>v-1)}>←</button><small>{explorerPage*200+1}–{Math.min(networks.length,(explorerPage+1)*200)} / {networks.length}</small><button type="button" style={btn} disabled={(explorerPage+1)*200>=networks.length} onClick={()=>setExplorerPage(v=>v+1)}>→</button></div>}</>:<><strong>Логические цепи ({report.semantic.rung_count})</strong>
          {allRungs.slice(explorerPage*200,explorerPage*200+200).map(r=><button type="button" key={r.number}
            style={{...itemStyle,background:rung===r.number&&(selectedLine===null||selectedRung?.number===r.number)?"var(--mlad-selected)":"transparent"}}
            aria-current={rung===r.number&&(selectedLine===null||selectedRung?.number===r.number)?"true":undefined}
            onClick={()=>{selectViewerLine(r.first_line);setTab("diagram");}}>
            R{r.number} · OUT {relayText(r.output)}
          </button>)}
          {allRungs.length>200&&<div style={{display:"flex",gap:3,alignItems:"center",flexWrap:"wrap"}}>
            <button type="button" style={btn} disabled={!explorerPage} onClick={()=>setExplorerPage(v=>v-1)}>←</button>
            <small>{explorerPage*200+1}–{Math.min(allRungs.length,(explorerPage+1)*200)} / {allRungs.length}</small>
            <button type="button" style={btn} disabled={(explorerPage+1)*200>=allRungs.length} onClick={()=>setExplorerPage(v=>v+1)}>→</button>
          </div>}
          {!currentViewer&&report.semantic.rungs_truncated&&<small>Индекс цепей загружается / недоступен</small>}</>}
          <hr style={{borderColor:"var(--mlad-border)"}}/>
          <strong>Функциональные блоки</strong>
          {allBlocks.slice(0,128).map(b=><button type="button"
            style={{...itemStyle,background:selectedBlockLine===b.line?"var(--mlad-selected)":"transparent"}}
            aria-current={selectedBlockLine===b.line?"true":undefined} key={b.line}
            onClick={()=>{selectViewerLine(b.line);setSelectedBlockLine(b.line);setTab("blocks");}}>
            {b.kind} · L{b.line}
          </button>)}
          {(allBlocks.length>128||report.advanced.blocks_truncated)&&<small style={{color:"var(--mlad-warning)"}}>
            В дереве первые 128 блоков; полный список — в непрерывном рабочем поле.
          </small>}
        </aside>
        {explorerVisible?<ResizeHandle label="Ширина дерева" axis="x" value={layout.left} min={150} max={420} onChange={left=>changeLayout({left})}/>:<span/>}
        <div className="native-workbench-center">
        <section aria-label="Рабочее поле CIOPRG" style={{
          display:"flex",flex:1,flexDirection:"column",minWidth:0,minHeight:0,background:"var(--mlad-canvas)",
        }}>
          <nav className="native-context-toolbar" aria-label="Вкладки и инструменты схем">
            <div className="native-context-tabs">
              {tabButton("source","Исходник · детали")}
              {tabButton("diagram","Ladder ("+report.semantic.rung_count+")")}
              {tabButton("blocks","TMR / CNT / GSTR ("+report.advanced.blocks.length+")")}
              {tabButton("ioname","Имена I/O"+(ioname?" ("+ioname.entries.length+")":""))}
            </div>
            {tab==="diagram"&&<div role="group" aria-label="Масштаб Ladder" className="native-context-actions">
              <button type="button" style={btn} aria-pressed={viewerMode==="ladder"} onClick={()=>setViewerMode("ladder")}>Ladder</button>
              <button type="button" style={btn} aria-pressed={viewerMode==="split"} onClick={()=>setViewerMode("split")}>Ladder + Source</button>
              <button type="button" style={btn} aria-pressed={viewerMode==="source"} onClick={()=>setViewerMode("source")}>Source</button>
              <strong>Цепей: {report.semantic.rung_count}</strong>
              <button type="button" style={btn} aria-label="Уменьшить масштаб Ladder"
                onClick={()=>setZoom(z=>Math.max(.5,+(z-.15).toFixed(2)))}>−</button>
              <span aria-live="polite">{Math.round(zoom*100)}%</span>
              <button type="button" style={btn} aria-label="Увеличить масштаб Ladder"
                onClick={()=>setZoom(z=>Math.min(1.8,+(z+.15).toFixed(2)))}>+</button>
              <button type="button" style={btn} onClick={()=>setZoom(1)}>100%</button>
              {viewerMode!=="ladder"&&<div style={{display:"flex",gap:3,alignItems:"center"}}>
                <span>Текст</span><button type="button" style={btn} aria-label="Уменьшить масштаб текста" onClick={()=>setSourceZoom(z=>Math.max(.7,+(z-.1).toFixed(2)))}>−</button><span>{Math.round(sourceZoom*100)}%</span>
                <button type="button" style={btn} aria-label="Увеличить масштаб текста" onClick={()=>setSourceZoom(z=>Math.min(2,+(z+.1).toFixed(2)))}>+</button><button type="button" style={btn} onClick={()=>setSourceZoom(1)}>100%</button>
              </div>}
              <button type="button" style={btn} aria-pressed={showOemNames} onClick={()=>setShowOemNames(v=>!v)}>OEM-имена</button>
              <button type="button" style={btn} aria-pressed={showComments} onClick={()=>setShowComments(v=>!v)}>Комментарии</button>
            </div>}
            {tab==="diagram"&&currentViewer&&<div className="viewer-navigation" aria-label="Навигация Ladder">
              <button type="button" style={btn} title="Предыдущая позиция" aria-label="Назад по истории" disabled={history.cursor<=0} onClick={()=>moveHistory(-1)}>←</button>
              <button type="button" style={btn} title="Следующая позиция" aria-label="Вперёд по истории" disabled={history.cursor>=history.lines.length-1} onClick={()=>moveHistory(1)}>→</button>
              <input aria-label="Перейти к цепи или строке" placeholder="N200 / R50 / L1000" value={goTarget} onChange={e=>setGoTarget(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")gotoViewer();}}/>
              <button type="button" style={btn} onClick={gotoViewer}>Перейти</button>
              <input aria-label="Точный адрес операнда" placeholder="#70025 / M005" value={operandQuery} onChange={e=>setOperandQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")submitOperand();}}/>
              <select aria-label="Тип поиска" value={coilOnly?"coil":"operand"} onChange={e=>setCoilOnly(e.target.value==="coil")}><option value="operand">Операнд</option><option value="coil">Катушка OUT</option></select>
              <select aria-label="Раздел поиска" value={searchScope} onChange={e=>setSearchScope(e.target.value as SearchScope)}><option value="all">Вся программа</option><option value="part1">PART 1</option><option value="part2">PART 2</option></select>
              <button type="button" style={btn} onClick={submitOperand}>Найти</button>
              <button type="button" style={btn} aria-label="Предыдущее вхождение" disabled={!operandHits.length} onClick={()=>moveOccurrence(-1)}>↑</button>
              <button type="button" style={btn} aria-label="Следующее вхождение" disabled={!operandHits.length} onClick={()=>moveOccurrence(1)}>↓</button>
              <span aria-live="polite">{submittedQuery?submittedQuery+" · "+(operandHits.findIndex(h=>h.line===selectedLine)+1)+"/"+operandHits.length:""} {navigationMessage}</span>
            </div>}
            {tab==="blocks"&&<div role="group" aria-label="Масштаб TMR CNT GSTR" className="native-context-actions">
              <strong>Все блоки ({report.advanced.blocks.length}) · выбран L{selectedBlockLine??"—"}</strong>
              <button type="button" style={btn} aria-label="Уменьшить масштаб блоков"
                onClick={()=>setBlockZoom(z=>Math.max(.5,+(z-.15).toFixed(2)))}>−</button>
              <span aria-live="polite">{Math.round(blockZoom*100)}%</span>
              <button type="button" style={btn} aria-label="Увеличить масштаб блоков"
                onClick={()=>setBlockZoom(z=>Math.min(1.8,+(z+.15).toFixed(2)))}>+</button>
              <button type="button" style={btn} onClick={()=>setBlockZoom(1)}>100%</button>
            </div>}
          </nav>
          {tab==="source"&&<>
            <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",
              padding:9,borderBottom:"1px solid var(--mlad-border)",fontSize:12}}>
              <button type="button" style={btn} disabled={pageBusy||pageStart===1}
                onClick={()=>void showLine(Math.max(1,pageStart-PAGE_SIZE))}>←</button>
              <span>{pageStart}–{pageLines[pageLines.length-1]?.line??0} / {report.line_count}</span>
              <button type="button" style={btn}
                disabled={pageBusy||pageStart+PAGE_SIZE>report.line_count}
                onClick={()=>void showLine(pageStart+PAGE_SIZE)}>→</button>
              <input type="number" min={1} max={report.line_count} aria-label="Номер строки"
                value={goto} onChange={e=>setGoto(e.target.value)}
                style={{...field,width:80}} placeholder="Строка"/>
              <button type="button" style={btn} onClick={()=>void showLine(Number(goto))}
                disabled={pageBusy}>Перейти</button>
              {selectedRung&&<button type="button" style={btn}
                onClick={()=>{setRung(selectedRung.number);setTab("diagram");}}>
                К цепи R{selectedRung.number} ↗
              </button>}
              {selectedRelatedBlock&&<button type="button" style={btn}
                onClick={()=>{setSelectedBlockLine(selectedRelatedBlock.line);setTab("blocks");}}>
                К блоку L{selectedRelatedBlock.line} ↗
              </button>}
              {selectedLine!==null&&<button type="button" style={btn}
                onClick={()=>{setZen(false);changeLayout({inspector:true});requestAnimationFrame(()=>selectedDiagnosticsRef.current?.scrollIntoView({block:"nearest"}));}}>
                Диагностика L{selectedLine} ({selectedLineDiagnostics.length}) ↗
              </button>}
              {pageBusy&&<span>Чтение страницы…</span>}
            </div>
            <div style={{flex:1,minHeight:0,overflow:"auto",fontFamily:"Consolas,monospace",
              fontSize:12,lineHeight:1.7,padding:"8px 12px"}}>
              {pageLines.map(l=><button type="button" key={l.line}
                ref={element=>{if(selectedLine===l.line)activeSourceLineRef.current=element;}}
                aria-current={selectedLine===l.line?"true":undefined}
                onClick={()=>selectViewerLine(l.line)}
                onKeyDown={event=>{
                  const next=event.key==="ArrowDown"?l.line+1:
                    event.key==="ArrowUp"?l.line-1:
                    event.key==="PageDown"?l.line+PAGE_SIZE:
                    event.key==="PageUp"?l.line-PAGE_SIZE:
                    event.key==="Home"?1:event.key==="End"?report.line_count:null;
                  if(next!==null){
                    event.preventDefault();
                    void showLine(Math.max(1,Math.min(report.line_count,next)));
                  }
                }}
                title={"Byte offset: "+l.body_span.start+"–"+l.body_span.end}
                style={{display:"flex",gap:10,whiteSpace:"pre",width:"max-content",minWidth:"100%",
                  textAlign:"left",font:"inherit",padding:"0 4px",border:0,cursor:"pointer",
                  color:"var(--mlad-text)",background:selectedLine===l.line?"var(--mlad-selected)":"transparent"}}>
                <span style={{width:51,flexShrink:0,textAlign:"right",color:"var(--mlad-muted)"}}>{l.line}</span>
                <span style={{width:142,flexShrink:0,color:
                  l.syntax_class==="Malformed"?"var(--mlad-danger)":
                  l.syntax_class==="Unsupported"||l.syntax_class==="Opaque"?"var(--mlad-warning)":
                  l.syntax_class==="TypedCandidate"?"var(--mlad-info)":"var(--mlad-muted)"}}>
                  {syntaxClassLabel(l)}</span>
                <span>{l.display_text||" "}</span>
              </button>)}
            </div>
            <div style={{fontSize:11,color:"var(--mlad-muted)",padding:"5px 12px",borderTop:"1px solid var(--mlad-border)"}}>
              Стрелки ↑/↓ · PageUp/PageDown · Home/End · полный исходник по страницам · только чтение
            </div>
          </>}
          {tab==="diagram"&&<div style={{display:"flex",flex:1,minHeight:0,minWidth:0}}>
            {currentViewer?<LadderViewer key={currentViewer.identity.controller+":"+currentViewer.identity.source_sha256}
              snapshot={currentViewer} mode={viewerMode} zoom={zoom} sourceZoom={sourceZoom}
              selectedLine={selectedLine} navigationSeq={navigationSeq} onSelect={selectViewerLine} onDetail={line=>void showLine(line,true)}
              onFindCoil={address=>{setOperandQuery(address);setCoilOnly(true);setSearchScope("all");setSubmittedQuery(address);setNavigationMessage("");const hits=findOperandHits(currentViewer,address,true,"all");if(hits.length)navigateViewer(hits[0].line);}}
              comments={annotations.addresses} rungComments={annotations.rungs} showComments={showComments} oemNames={showOemNames&&oemNames.size?oemNames:undefined}
              onCommitComment={(address,value)=>{
                if(sidecarBusy||projectBusy||value.length>200){setIssue("Нельзя сохранить комментарий во время операции с проектом");return false;}
                persistAnnotations({...annotations,addresses:{...annotations.addresses,[address]:value.trim()}});return true;
              }}
              onEditRung={(line,output)=>{const key=rungKey(line,output);beginEdit("rungs",key,"Комментарий Network L"+line,annotations.rungs[key]??"");}}
              renderBlock={b=>{
                const overlay=toReadOnlyAdvanced(b);
                return overlay?<AdvancedBlockDiagram block={overlay} zoom={zoom} nameForAddress={showOemNames?(a=>oemNames.get(a)):undefined}
                  onEditComment={address=>beginEdit("addresses",address,"Комментарий адреса "+address,annotations.addresses[address]??"")}
                  commentForAddress={showComments?(address=>annotations.addresses[address]??""):undefined}/>:<div style={{color:"var(--mlad-warning)"}}>Граф не построен: топология не подтверждена.</div>;
              }}/>:<div style={{padding:16}}>{viewerError?<><p role="alert">{viewerError}</p><button type="button" style={btn} onClick={()=>setViewerRetry(v=>v+1)}>Повторить</button><button type="button" style={btn} onClick={()=>setTab("source")}>Детальный исходник</button></>:<p>Подготовка полного снимка Ladder и исходника…</p>}</div>}
          </div>}
          {tab==="blocks"&&<div style={{flex:1,overflow:"auto",padding:15}}>
            <p style={{color:"var(--mlad-warning)",fontSize:12}}>
              Визуализируются только подтверждённые простые топологии. Остальные доступны в исходнике.
            </p>
            {(activeBlock?[activeBlock]:[]).map(b=>{
              const overlay=toReadOnlyAdvanced(b);
              return <div style={{...panel,marginBottom:12}} key={b.line}>
                <div style={{display:"flex",gap:10,alignItems:"center",
                  justifyContent:"space-between",flexWrap:"wrap",marginBottom:10}}>
                  <strong>{b.kind} · L{b.line}–{b.end_line} · {b.operands.join(", ")}</strong>
                  <button type="button" style={btn} onClick={()=>void showLine(b.line)}>К исходнику ↗</button>
                </div>
                {overlay?<AdvancedBlockDiagram block={overlay} zoom={blockZoom} nameForAddress={showOemNames?(a=>oemNames.get(a)):undefined}
                  onEditComment={address=>beginEdit("addresses",address,
                    "Комментарий адреса "+address,annotations.addresses[address]??"")}
                  commentForAddress={address=>annotations.addresses[address]??""}/>:
                  <div style={{color:"var(--mlad-warning)"}}>Граф не построен: топология не подтверждена.</div>}
              </div>;
            })}
            {!allBlocks.length&&<p>Поддерживаемые блоки не найдены.</p>}
            {allBlocks.length>0&&!activeBlock&&<p>Выберите блок в дереве слева.</p>}
            {!currentViewer&&report.advanced.blocks_truncated&&<p>Предпросмотр блоков ограничен.</p>}
          </div>}
          {tab==="ioname"&&<div style={{flex:1,overflow:"auto",padding:15}}>
            <SignalNamesPanel key={nameKey} records={records} available={activeNames?.available??[]} busy={nameBusy||ionameBusy||busy||projectBusy} profile={activeNames?.profile??false} canProfile={report.controller==="YRC1000"&&!!activeNames?.files.some(f=>f.kind==="IOMNAME.DAT")} bindings={nameBindings.filter(b=>!!bindingRecord(records,b))} onBind={bindName} onRemove={removeNameBinding} onDetach={detachNameFile} onProfile={profile=>{setNameSession(old=>old.key===nameKey?{...old,profile}:old);if(projectRevision)setProjectDirty(true);}} onDiscover={()=>void discoverNames()} onLoad={kind=>void loadNameCompanion(kind)}/>
            <h3 style={{margin:"0 0 8px"}}>IONAME.DAT · локальные комментарии</h3>
            <p style={{fontSize:12,color:"var(--mlad-warning)"}}>
              IONAME хранит имена I/O по секциям и порядковым позициям. Соответствие
              //IN или //OUT конкретному адресу #XXXXX здесь не подтверждено.
              Двойной щелчок меняет только локальную заметку MLAD, не файл робота.
            </p>
            {!ioname?<p>Укажите путь к копии IONAME.DAT в верхней панели и нажмите «Загрузить имена I/O».</p>:
            <>
              <div style={{fontSize:12,marginBottom:10}}>
                {ioname.header_valid?"Заголовок /IONAME подтверждён":"Структура не подтверждена"} ·
                {ioname.byte_length} байт · SHA-256 {ioname.source_sha256.slice(0,16)}… ·
                {ioname.encoding} · Автоматическая карта I/O: <b>НЕ ВЕРИФИЦИРОВАНА</b>
              </div>
              {!!ioname.warnings.length&&<div style={{color:"var(--mlad-warning)",fontSize:12,marginBottom:10}}>
                {ioname.warnings.slice(0,10).map((w,i)=><div key={i}>{w}</div>)}
              </div>}
              <input aria-label="Фильтр IONAME" value={ionameQuery} onChange={e=>setIonameQuery(e.target.value)}
                placeholder="Поиск по секции, позиции или имени"
                style={{...field,width:"100%",boxSizing:"border-box",marginBottom:8}}/>
              <div style={{fontSize:12,color:"var(--mlad-muted)",marginBottom:7}}>
                Найдено {filteredIoname.length} записей · страница {ionamePage+1} из {Math.max(1,Math.ceil(filteredIoname.length/300))}.
                {ioname.entries_truncated&&" Объём файла превышает лимит безопасного предпросмотра."}
              </div>
              <div style={{display:"flex",gap:6}}><button type="button" disabled={ionamePage===0} onClick={()=>setIonamePage(p=>p-1)}>←</button><button type="button" disabled={(ionamePage+1)*300>=filteredIoname.length} onClick={()=>setIonamePage(p=>p+1)}>→</button></div>
              {filteredIoname.slice(ionamePage*300,(ionamePage+1)*300).map(entry=>{
                const key=ionameKey(entry);
                const label=annotations.ioname[key]??entry.label;
                return <div key={key} style={{display:"flex",gap:8,alignItems:"center",
                  borderBottom:"1px solid var(--mlad-border)",padding:"6px 4px",fontSize:12}}>
                  <code style={{flex:"0 0 120px",color:"var(--mlad-info)"}}>
                    {entry.section} · поз. {entry.ordinal}
                  </code>
                  <button type="button" style={{...btn,flex:1,textAlign:"left",
                      color:"var(--mlad-success)",minWidth:100}}
                    onDoubleClick={()=>beginEdit("ioname",key,
                      "Локальное имя "+entry.section+" / "+entry.ordinal,label)}
                    title="Двойной щелчок — редактировать локальное имя">
                    {label||"— без имени —"}
                  </button>
                  <button type="button" style={btn}
                    title="Назначить значение из этой позиции выбранному CIO адресу вручную"
                    onClick={()=>{setLinkEntry(entry);setLinkAddress("");}}>Связать с адресом</button>
                </div>;
              })}
              {linkEntry&&<div style={{...panel,marginTop:10}}>
                <strong>Ручная привязка OEM-имени {linkEntry.section} {linkEntry.ordinal}</strong>
                <p style={{fontSize:12,color:"var(--mlad-warning)"}}>
                  Укажите точный адрес из CIOPRG.LST вручную; порядок в IONAME
                  НЕ подтверждает соответствие Relay-адресам.
                </p>
                <input aria-label="Адрес CIO для ручной привязки" value={linkAddress}
                  onChange={e=>setLinkAddress(e.target.value)} placeholder="#20010 или M021"
                  style={field}/>
                <button type="button" style={{...btn,marginLeft:8}} onClick={bindIonameLabel}>Привязать имя отдельно от комментария</button>
                <button type="button" style={{...btn,marginLeft:8}} onClick={()=>setLinkEntry(null)}>Отмена</button>
              </div>}
            </>}
          </div>}
        </section>
        {bottomVisible&&<ResizeHandle label="Высота нижней панели" axis="y" reverse value={layout.height} min={100} max={360} onChange={height=>changeLayout({height})}/>}
        <section className="native-bottom-panel" aria-label="Нижняя панель результатов" style={{display:bottomVisible?"flex":"none",height:layout.height}}>
          <nav className="native-bottom-tabs">
            <button type="button" style={btn} aria-pressed={bottomTab==="search"} onClick={()=>setBottomTab("search")}>Поиск ({hits.length})</button>
            <button type="button" style={btn} aria-pressed={bottomTab==="diagnostics"} onClick={()=>setBottomTab("diagnostics")}>Диагностика ({diags.length})</button>
          </nav>
          <div className="native-bottom-content" hidden={bottomTab!=="search"}>          <strong>Поиск по всему файлу</strong>
          <div style={{display:"flex",gap:6,marginTop:8}}>
            <input aria-label="Строка поиска" value={search} onChange={e=>setSearch(e.target.value)}
              onKeyDown={e=>{if(e.key==="Enter")void searchAll();}}
              placeholder="MOV, M010, #70010" style={{...field,minWidth:0,flex:1}}/>
            <button type="button" style={btn} onClick={()=>void searchAll()}
              disabled={searchBusy||search.trim().length<2}>Найти</button>
          </div>
          {!!hits.length&&<div style={{maxHeight:190,overflowY:"auto",marginTop:8}}>
            <small>{hits.length} совпадений {searchTruncated?"(лимит 100)":""}</small>
            {hits.map(h=><button type="button" key={h.line} style={itemStyle}
              title={h.preview} onClick={()=>void showLine(h.line)}>
              L{h.line}: {h.preview}
            </button>)}
          </div>}
</div>
          <div className="native-bottom-content" hidden={bottomTab!=="diagnostics"}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:5,flexWrap:"wrap"}}>
            <strong>Диагностика ({diags.length})</strong>
            <select aria-label="Фильтр сообщений" style={{...field,padding:4}} value={filter}
              onChange={e=>setFilter(e.target.value as typeof filter)}>
              <option value="all">Все</option><option value="Error">Ошибки</option>
              <option value="Warning">Предупр.</option>
            </select>
          </div>
          <label style={{display:"flex",gap:6,alignItems:"center",fontSize:11,marginTop:7}}>
            <input aria-label="Группировать диагностику" type="checkbox" checked={groupedDiagnostics}
              onChange={e=>setGroupedDiagnostics(e.target.checked)}/>
            Группировать по коду ({diagnosticGroups.length} групп)
          </label>
          <p style={{fontSize:11,color:"var(--mlad-warning)"}}>
            Частичная семантика, не OEM-верификация. Группировка не исключает исходные строки.
          </p>
          <div style={{maxHeight:"45%",overflowY:"auto"}}>
            {groupedDiagnostics?
              diagnosticGroups.map(g=><details key={g.severity+":"+g.code}
                style={{border:"1px solid var(--mlad-border)",borderRadius:4,marginBottom:5,padding:"4px 5px"}}>
                <summary style={{fontSize:11,cursor:"pointer",color:g.severity==="Error"?"var(--mlad-danger)":"var(--mlad-warning)"}}>
                  {g.severity==="Error"?"ERROR":"WARN"} · {g.code} · {g.items.length} · первая L{g.firstLine}
                </summary>
                <div style={{maxHeight:240,overflowY:"auto",marginTop:6}}>
                  {g.items.map((d,i)=><button type="button" key={i}
                    onClick={()=>void showLine(d.line)}
                    style={{...itemStyle,whiteSpace:"normal",borderBottom:"1px solid var(--mlad-border)"}}>
                    L{d.line}: {d.message}
                  </button>)}
                </div>
              </details>):
              diags.map((d,i)=><button type="button" key={i}
                onClick={()=>void showLine(d.line)}
                style={{...itemStyle,whiteSpace:"normal",borderBottom:"1px solid var(--mlad-border)"}}>
                <b style={{color:d.severity==="Error"?"var(--mlad-danger)":"var(--mlad-warning)"}}>
                  {d.severity==="Error"?"ERROR":"WARN"} · L{d.line}</b>
                <div>{d.code}</div><div style={{fontSize:11,color:"var(--mlad-muted)"}}>{d.message}</div>
              </button>)}
            {!diags.length&&<small>В доступном подмножестве сообщений нет.</small>}
          </div>
          {(report.diagnostics.length>=500||report.semantic.diagnostics_truncated)&&
            <p style={{fontSize:11,color:"var(--mlad-warning)"}}>
              Backend ограничил число сообщений: часть диагностик может отсутствовать.
            </p>}
</div>
        </section>
        </div>
        {inspectorVisible?<ResizeHandle label="Ширина инспектора" axis="x" reverse value={layout.right} min={200} max={480} onChange={right=>changeLayout({right})}/>:<span/>}
        <aside style={{...sideStyle,display:inspectorVisible?"block":"none",borderRight:0,borderLeft:"1px solid var(--mlad-border)"}}
          aria-label="Диагностика и поиск">
          <strong>Inspector</strong>
          {selectedLine!==null&&<div ref={selectedDiagnosticsRef}
            aria-label="Диагностика выбранной строки"
            style={{marginBottom:12,padding:9,border:"1px solid var(--mlad-border)",borderRadius:5,background:"var(--mlad-surface)"}}>
            <strong>Диагностика L{selectedLine} ({selectedLineDiagnostics.length})</strong>
            {selectedLineDiagnostics.map((d,i)=><div key={i} style={{fontSize:11,marginTop:5}}>
              <b style={{color:d.severity==="Error"?"var(--mlad-danger)":"var(--mlad-warning)"}}>{d.code}</b>
              <div>{d.message}</div>
            </div>)}
            {!selectedLineDiagnostics.length&&<small>
              В доступном preview диагностики для строки нет; полная фильтрация неизвестных конструкций доступна ниже.
            </small>}
            {(report.diagnostics.length>=500||report.semantic.diagnostics_truncated)&&<small>
              Список диагностики ограничен, отсутствие сообщения не означает подтверждение синтаксиса.
            </small>}
          </div>}
          <section aria-label="Фильтр исходного CIOPRG" style={{
            marginBottom:12,padding:9,border:"1px solid var(--mlad-border)",borderRadius:5,
            background:"var(--mlad-surface)",fontSize:12,
          }}>
            <strong>Фильтрация всего CIOPRG · до 200 000 строк</strong>
            <p style={{fontSize:11,color:"var(--mlad-warning)",lineHeight:1.5}}>
              По физическому исходнику, не по выполняемой логике. Результаты по 100 строк,
              снимок привязан к SHA-256; неизвестное содержимое не скрывается.
            </p>
            <form onSubmit={event=>{event.preventDefault();void filterFullSource(0);}}
              style={{display:"grid",gap:6}}>
              <label style={{display:"grid",gap:3}}>
                Класс синтаксиса
                <select aria-label="Фильтр класса синтаксиса" value={sourceClass} disabled={sourceFilterBusy}
                  onChange={event=>{
                    setSourceClass(event.target.value as ""|SyntaxClass);
                    setSourceFilterResult(null);
                  }} style={{...field,width:"100%",boxSizing:"border-box"}}>
                  <option value="">Все классы</option>
                  <option value="Recognized">Recognized</option>
                  <option value="TypedCandidate">TypedCandidate</option>
                  <option value="Unsupported">Unsupported</option>
                  <option value="Malformed">Malformed</option>
                  <option value="Opaque">Opaque</option>
                  <option value="PostEndData">PostEndData</option>
                  <option value="Structural">Structural</option>
                </select>
              </label>
              <label style={{display:"grid",gap:3}}>
                Opcode (точное ASCII-имя)
                <input aria-label="Фильтр opcode" value={sourceOpcode} maxLength={20} disabled={sourceFilterBusy}
                  onChange={event=>{setSourceOpcode(event.target.value);setSourceFilterResult(null);}}
                  placeholder="STR / OUT / MOV / TMR" style={{...field,width:"100%",boxSizing:"border-box"}}/>
              </label>
              <label style={{display:"grid",gap:3}}>
                Адрес (текстовый токен)
                <input aria-label="Фильтр адреса" value={sourceAddress} maxLength={6} disabled={sourceFilterBusy}
                  onChange={event=>{setSourceAddress(event.target.value);setSourceFilterResult(null);}}
                  placeholder="#70010 / M010" style={{...field,width:"100%",boxSizing:"border-box"}}/>
              </label>
              <button type="submit" style={btn} disabled={sourceFilterBusy||pageBusy}>
                {sourceFilterBusy?"Фильтрация…":"Применить фильтр"}
              </button>
            </form>
            {sourceFilterResult&&<div style={{marginTop:8}} aria-live="polite">
              <div style={{fontSize:11,color:"var(--mlad-muted)"}}>
                Совпадений {sourceFilterResult.total_matches}; показано
                {" "}{sourceFilterResult.hits.length===0?0:sourceFilterResult.offset+1}–
                {sourceFilterResult.offset+sourceFilterResult.hits.length}
              </div>
              <div style={{display:"flex",gap:7,marginTop:5,marginBottom:5}}>
                <button type="button" style={btn}
                  disabled={sourceFilterBusy||sourceFilterResult.offset===0}
                  onClick={()=>void filterFullSource(Math.max(0,sourceFilterResult.offset-100))}>
                  ← 100
                </button>
                <button type="button" style={btn}
                  disabled={sourceFilterBusy||sourceFilterResult.next_offset===null}
                  onClick={()=>void filterFullSource(sourceFilterResult.next_offset!)}>
                  100 →
                </button>
              </div>
              <div style={{maxHeight:190,overflowY:"auto"}}>
                {sourceFilterResult.hits.map(hit=><button type="button" key={hit.line}
                  style={itemStyle} title={"Byte offset: "+hit.byte_offset}
                  onClick={()=>void showLine(hit.line)}>
                  L{hit.line} · {hit.syntax_class} · {hit.preview}
                </button>)}
              </div>
              {!sourceFilterResult.hits.length&&<small>Совпадения отсутствуют на этой странице.</small>}
            </div>}
          </section>
          <section aria-label="Типизированные инструкции" style={{
            marginBottom:12,padding:9,border:"1px solid var(--mlad-border)",borderRadius:5,
            background:"var(--mlad-surface)",fontSize:12,
          }}>
            <strong>Типизированные формы ({report.typed_candidate_count})</strong>
            <p style={{fontSize:11,color:"var(--mlad-warning)",lineHeight:1.4}}>
              MOV / ADD / SUB / SHL / SHR · Только синтаксис. Семантика, флаги,
              System/User и разрешение записи не подтверждены.
            </p>
            <div style={{display:"flex",gap:6,flexWrap:"wrap",fontSize:11}}>
              {Object.entries(report.typed_mnemonic_counts).map(([code,count])=>
                <span key={code} title="Только инвентаризация форм"
                  style={{border:"1px solid var(--mlad-border)",padding:"3px 6px",borderRadius:4}}>
                  {code}: {count}
                </span>)}
            </div>
            {selectedTyped&&<div style={{marginTop:10,paddingTop:8,borderTop:"1px solid var(--mlad-border)"}}>
              <strong>{selectedTyped.instruction.mnemonic} · L{selectedTyped.instruction.line}</strong>
              <div style={{fontSize:11,color:selectedTyped.instruction.syntax_valid?"var(--mlad-success)":"var(--mlad-warning)"}}>
                {selectedTyped.instruction.syntax_valid?
                  "Типы/количество операндов соответствуют проверяемой форме":
                  "Форма не соответствует проверяемому подмножеству"}
              </div>
              {!selectedTyped.controller_form_verified&&<div style={{fontSize:11,color:"var(--mlad-warning)"}}>
                Для выбранного семейства форма отдельно не подтверждена документацией; отображается только синтаксис.
              </div>}
              {selectedTyped.instruction.operands.map((operand,index)=>
                <div key={index} style={{display:"flex",gap:6,fontFamily:"Consolas,monospace",
                  marginTop:5,fontSize:11,overflowWrap:"anywhere"}}>
                  <b>{index+1}.</b><span>{operand.spelling}</span>
                  <span style={{color:"var(--mlad-muted)"}}>{operand.kind}</span>
                </div>)}
              <div style={{fontSize:11,color:"var(--mlad-warning)",marginTop:7}}>
                Не участвует в реконструкции Ladder. Изменение файла запрещено.
              </div>
              <InstructionHelp mnemonic={selectedTyped.instruction.mnemonic} controller={controller}/>
            </div>}
            {!selectedTyped&&<p style={{fontSize:11,color:"var(--mlad-muted)"}}>
              Выберите типизированную строку в исходном тексте, чтобы увидеть операнды.
            </p>}
          </section>
          <section aria-label="Статический аудит регистров" style={{
            marginBottom:12,padding:9,border:"1px solid var(--mlad-border)",borderRadius:5,
            background:"var(--mlad-surface)",fontSize:12,
          }}>
            <strong>Статические связи · только гипотезы</strong>
            <p style={{fontSize:11,color:"var(--mlad-warning)",lineHeight:1.5}}>
              Здесь показаны только совпадения имён M-регистров в соседних
              типизированных командах. Это НЕ граф фактического исполнения:
              условия, порядок сканирования и арифметические флаги не подтверждены.
            </p>
            <div style={{fontSize:11,color:"var(--mlad-muted)",display:"grid",gap:3}}>
              <span>Форм в документе: {report.dataflow.total_candidates}</span>
              <span>Потенциальных текстовых связей: {report.dataflow.possible_source_order_links}</span>
              <span>Разрывов непрерывности: {report.dataflow.continuity_barriers}</span>
              {report.dataflow.events_truncated&&<span style={{color:"var(--mlad-warning)"}}>
                Подробные записи ограничены первыми {report.dataflow.events.length} строками-кандидатами.
              </span>}
            </div>
            {selectedStatic&&<div style={{borderTop:"1px solid var(--mlad-border)",marginTop:9,paddingTop:7}}>
              <strong>Строка L{selectedStatic.line} · {selectedStatic.mnemonic}</strong>
              {!selectedStatic.controller_form_verified&&<p style={{fontSize:11,color:"var(--mlad-warning)"}}>
                Семейство контроллера: форма не подтверждена.
              </p>}
              <div style={{display:"grid",gap:5,marginTop:6}}>
                {selectedStatic.sites.map((site,i)=><div key={i} style={{fontSize:11,
                  display:"flex",flexWrap:"wrap",alignItems:"center",gap:6}}>
                  <code>{site.role==="Destination"?"D?":
                    site.role==="ShiftAmount"?"n?":"S?"} {site.spelling}</code>
                  <span style={{color:"var(--mlad-muted)"}}>{site.kind}</span>
                  {site.possible_previous_definition!==null&&
                    <button type="button" style={{...btn,padding:"3px 6px",fontSize:10}}
                      title="Только возможная текстовая связь, не подтверждённое значение"
                      onClick={()=>void showLine(site.possible_previous_definition!)}>
                      Возможный источник: L{site.possible_previous_definition} ↗
                    </button>}
                </div>)}
              </div>
              <small style={{display:"block",color:"var(--mlad-warning)",marginTop:7}}>
                Роли S?/D? обозначают только позиции операндов. Ни одна запись не верифицирована как действие робота.
              </small>
            </div>}
            {!selectedStatic&&<p style={{fontSize:11,color:"var(--mlad-muted)"}}>
              Выберите типизированную строку исходника для анализа соседних ссылок.
            </p>}
          </section>
          <section aria-label="READ WRITE UNKNOWN — статический аудит" style={{
            marginBottom:12,padding:9,border:"1px solid var(--mlad-border)",borderRadius:5,
            background:"var(--mlad-surface)",fontSize:12,
          }}>
            <strong>READ / WRITE / UNKNOWN · только роли операндов</strong>
            <p style={{fontSize:11,color:"var(--mlad-warning)",lineHeight:1.5}}>
              READ и WRITE — предполагаемые роли адресов по руководству OEM,
              НЕ выполненные чтения/записи. Нет расчёта EN, scan, alias,
              переходов флагов или разрешения записи на робот.
            </p>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",fontSize:11}}>
              <span>READ: {report.static_access.read_sites}</span>
              <span>WRITE: {report.static_access.write_sites}</span>
              <span>UNKNOWN: {report.static_access.unknown_sites}</span>
              <span>Неполная модель: {report.static_access.unmodeled_lines} строк</span>
            </div>
            <small style={{display:"block",color:"var(--mlad-muted)",marginTop:5}}>
              Всего адресных/неизвестных мест {report.static_access.total_sites}.
              Числовых констант без доступа {report.static_access.skipped_literal_operands};
              post-END строк данных {report.static_access.post_end_lines}.
              {report.static_access.sites_truncated&&
                " Preview ограничен первыми "+report.static_access.sites.length+
                " местами; ниже доступен поиск по всему файлу."}
            </small>
            {selectedLine!==null&&<div style={{marginTop:9,paddingTop:7,borderTop:"1px solid var(--mlad-border)"}}>
              <strong>L{selectedLine} · роли исходных операндов</strong>
              {selectedAccessSites.map((site,i)=><div key={i} style={{
                display:"flex",flexWrap:"wrap",gap:6,alignItems:"center",marginTop:4,fontSize:11,
              }}>
                <b style={{color:site.access==="Unknown"?"var(--mlad-warning)":"var(--mlad-success)"}}>
                  {site.access.toUpperCase()}</b>
                <code>{site.symbol}</code>
                <span>{site.mnemonic} · байты {site.span.start}–{site.span.end}</span>
                <small style={{color:"var(--mlad-muted)"}}>{site.basis}</small>
              </div>)}
              {!selectedAccessSites.length&&<small style={{display:"block",color:"var(--mlad-muted)"}}>
                Для строки нет сведений в ограниченном preview; полная выборка ниже.
                Отсутствие записи не подтверждает отсутствие обращения.
              </small>}
            </div>}
            <form onSubmit={event=>{event.preventDefault();void queryStaticAccess(0);}}
              style={{display:"grid",gap:6,marginTop:10}}>
              <label style={{display:"grid",gap:3}}>
                Вид предполагаемого доступа
                <select aria-label="Фильтр вида READ WRITE UNKNOWN" value={accessKind}
                  disabled={accessBusy} style={{...field,width:"100%"}}
                  onChange={event=>{
                    accessRequestSeq.current++;
                    setAccessKind(event.target.value as ""|StaticAccessKind);
                    setAccessResult(null);
                  }}>
                  <option value="">Любой (укажите адрес)</option>
                  <option value="Read">READ — роль источника</option>
                  <option value="Write">WRITE — роль назначения</option>
                  <option value="Unknown">UNKNOWN — требуется проверка</option>
                </select>
              </label>
              <label style={{display:"grid",gap:3}}>
                Точный текстовый адрес
                <input aria-label="Адрес для статического аудита" value={accessSymbol}
                  disabled={accessBusy} maxLength={7}
                  onChange={event=>{
                    accessRequestSeq.current++;
                    setAccessSymbol(event.target.value);
                    setAccessResult(null);
                  }} placeholder="#70010 / M010 / W#70010"
                  style={{...field,width:"100%",boxSizing:"border-box"}}/>
              </label>
              <button type="submit" style={btn} disabled={accessBusy||pageBusy}>
                {accessBusy?"Проверка…":"Показать адресные роли"}
              </button>
            </form>
            {accessResult&&<div style={{marginTop:8}} aria-live="polite">
              <small>Совпадений: {accessResult.total_matches}; показано
                {" "}{accessResult.hits.length?accessResult.offset+1:0}–
                {accessResult.offset+accessResult.hits.length}</small>
              <div style={{display:"flex",gap:6,marginTop:6}}>
                <button type="button" style={btn} disabled={accessBusy||accessResult.offset===0}
                  onClick={()=>void queryStaticAccess(Math.max(0,accessResult.offset-100))}>
                  ← 100</button>
                <button type="button" style={btn}
                  disabled={accessBusy||accessResult.next_offset===null}
                  onClick={()=>void queryStaticAccess(accessResult.next_offset!)}>
                  100 →</button>
              </div>
              <div style={{maxHeight:230,overflowY:"auto",marginTop:5}}>
                {accessResult.hits.map((site,i)=><button type="button"
                  key={site.line+":"+site.span.start+":"+i} style={itemStyle}
                  title={"Оригинальный byte offset: "+site.span.start+
                    "; только синтаксическая роль"}
                  onClick={()=>void showLine(site.line)}>
                  L{site.line} · {site.access.toUpperCase()} · {site.mnemonic}
                  {" "}{site.symbol} · {site.basis}
                </button>)}
              </div>
              {!accessResult.hits.length&&<small>
                В этой выборке нет совпадений. Это не доказательство отсутствия
                аппаратного чтения/записи.
              </small>}
            </div>}
          </section>
          <section aria-label="Переносимый offline sidecar" style={{
            marginBottom:14,padding:9,border:"1px solid var(--mlad-border)",borderRadius:5,background:"var(--mlad-surface)",
            fontSize:12,
          }}>
            <strong>Переносимый проект · *.mlad.json</strong>
            <p style={{fontSize:11,color:"var(--mlad-warning)",lineHeight:1.5}}>
              Только заметки и закладки, привязанные к SHA-256 CIOPRG.
              Не содержит исходный Ladder и не создаёт файл для контроллера.
            </p>
            <label style={{display:"grid",gap:4,marginBottom:7}}>
              Путь к отдельному sidecar JSON
              <input aria-label="Путь к MLAD sidecar" value={sidecarPath}
                disabled={sidecarBusy} style={{...field,width:"100%",boxSizing:"border-box"}}
                onChange={event=>{
                  setSidecarPath(event.target.value);setSidecarRevision(null);
                  if(projectRevision)setProjectDirty(true);
                }} placeholder="CIOPRG.mlad.json"/>
            </label>
            <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
              <button type="button" style={btn}
                disabled={sidecarBusy||busy||!sidecarPath.trim()}
                onClick={()=>void loadPortableSidecar()}>
                {sidecarBusy?"Обработка…":"Загрузить sidecar"}
              </button>
              <button type="button" style={btn}
                disabled={sidecarBusy||busy||!sidecarPath.trim()||!!editing}
                onClick={()=>void savePortableSidecar()}>
                {sidecarBusy?"Обработка…":"Сохранить sidecar"}
              </button>
            </div>
            {sidecarDirty&&<div style={{marginTop:7,fontSize:11,color:"var(--mlad-warning)"}}>
              Несохранённые в sidecar изменения.
              <button type="button" style={{...btn,padding:"3px 6px",marginTop:5,width:"100%"}}
                disabled={sidecarBusy||busy}
                onClick={()=>void loadPortableSidecar(true)}>
                Загрузить и заменить несохранённые заметки
              </button>
              <button type="button" style={{...btn,padding:"3px 6px",marginTop:5,width:"100%"}}
                disabled={sidecarBusy} onClick={discardUnsavedSidecarNotes}>
                Отменить несохранённые изменения sidecar
              </button>
            </div>}
            <div aria-live="polite" style={{marginTop:7,fontSize:11,color:"var(--mlad-muted)"}}>
              {sidecarRevision?"Sidecar открыт/сохранён; ревизия "+sidecarRevision.slice(0,12)+"…":
                "Новый sidecar: если файл уже существует, сначала загрузите его."}
            </div>
            <div style={{borderTop:"1px solid var(--mlad-border)",marginTop:9,paddingTop:8}}>
              <strong>Закладки ({bookmarks.length})</strong>
              <small style={{display:"block",color:"var(--mlad-muted)",marginTop:4}}>
                Выберите физическую строку исходника и добавьте закладку.
              </small>
              <input aria-label="Подпись закладки" value={bookmarkLabel}
                maxLength={80} onChange={event=>setBookmarkLabel(event.target.value)}
                placeholder={selectedLine!==null?"Строка L"+selectedLine:"Сначала выберите строку"}
                style={{...field,width:"100%",boxSizing:"border-box",marginTop:5}}/>
              <button type="button" style={{...btn,width:"100%",marginTop:6}}
                disabled={selectedLine===null||bookmarks.length>=500}
                onClick={addBookmark}>
                Добавить закладку L{selectedLine??"—"}
              </button>
            </div>
          </section>
          <section aria-label="Редактор локальных комментариев" style={{
            marginBottom:14,padding:9,border:"1px solid var(--mlad-border)",borderRadius:5,
            background:"var(--mlad-surface)",
          }}>
            <strong>Комментарии · локально и в sidecar по запросу</strong>
            <p style={{fontSize:11,color:"var(--mlad-warning)",lineHeight:1.4}}>
              Двойной щелчок по заголовку цепи, адресу на схеме или имени IONAME.
              CIOPRG.LST и IONAME.DAT не изменяются. Переносной sidecar сохраняется только отдельной командой.
            </p>
            {editing?<div>
              <label style={{display:"grid",gap:5,fontSize:12}}>
                {editing.caption}
                <input autoFocus aria-label="Введите комментарий" value={commentText}
                  maxLength={200} onChange={e=>setCommentText(e.target.value)}
                  onKeyDown={e=>{
                    if(e.key==="Enter"){e.preventDefault();saveEdit();}
                    if(e.key==="Escape"){e.preventDefault();cancelEdit();}
                  }} style={{...field,width:"100%",boxSizing:"border-box"}}/>
              </label>
              <div style={{display:"flex",gap:7,marginTop:9}}>
                <button type="button" style={btn} onClick={saveEdit}>Сохранить</button>
                <button type="button" style={btn} onClick={cancelEdit}>Отмена</button>
              </div>
              <small>Enter — сохранить · Esc — отменить</small>
            </div>:<small style={{color:"var(--mlad-muted)"}}>Выберите элемент двойным щелчком.</small>}
          </section>
          <hr style={{borderColor:"var(--mlad-border)"}}/>
          <div>Выбрана строка: {selectedLine??"—"}</div>
          <div style={{marginTop:8,fontSize:11}}>
            Локальных комментариев: цепей {Object.values(annotations.rungs).filter(Boolean).length} ·
            адресов {Object.values(annotations.addresses).filter(Boolean).length}
          </div>
          <button type="button" onClick={reportAsJson} style={{...btn,marginTop:9,width:"100%"}}>
            JSON-отчёт диагностики
          </button>
          {json&&<textarea aria-label="JSON отчёт" readOnly value={json} rows={11}
            style={{...field,marginTop:8,width:"100%",boxSizing:"border-box",fontSize:11}}/>}
          <p style={{fontSize:11,color:"var(--mlad-warning)"}}>
            В отчёте могут быть технологические адреса. Проверьте его перед отправкой.
          </p>
        </aside>
      </div>
      <footer style={{padding:"5px 12px",fontSize:11,color:"var(--mlad-muted)",
        borderTop:"1px solid var(--mlad-border)",background:"var(--mlad-panel)"}}>
        SHA-256 исходника неизменен · Запись только отдельного *.mlad.json и *.mladproj.json · Native CIOPRG/IONAME, FTP, HSES — только чтение/запрет
      </footer>
    </>}
  </main>;
}
