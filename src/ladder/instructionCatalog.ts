import {oemManualEntry} from "./oemReference.ts";
import type {ViewerLine,ViewerOperandKind} from "./viewerModel.ts";
type Family="logic"|"arithmetic"|"conversion"|"transfer"|"bitwise"|"shift"|"comparison"|"pulse"|"stateful"|"group"|"structure";
type Port={label:string;direction:"input"|"output"|"parameter"};
const input=(label:string):Port=>({label,direction:"input"});
const output=(label:string):Port=>({label,direction:"output"});
const parameter=(label:string):Port=>({label,direction:"parameter"});
type Definition={family:Family;ports:readonly Port[]};
const definitions:Record<string,Definition>=Object.create(null);
function add(names:string,family:Family,ports:readonly Port[]){for(const name of names.split(" "))definitions[name]={family,ports};}
add("STR STR-NOT AND AND-NOT OR OR-NOT","logic",[input("Relay")]);
add("AND-STR OR-STR","logic",[]);
add("OUT","logic",[output("Relay")]);
add("ADD SUB DIV MOD","arithmetic",[input("S1"),input("S2"),output("D")]);
add("MUL","arithmetic",[input("S1"),input("S2"),output("Dn")]);
add("BIN BCD","conversion",[input("S"),output("D")]);
add("MOV","transfer",[input("S"),output("D")]);
add("BMOV","transfer",[input("S"),parameter("n (byte)"),output("D")]);
add("WAND WOR WXOR","bitwise",[input("S1"),input("S2"),output("D")]);
add("WNOT","bitwise",[input("S"),output("D")]);
add("SHL SHR ROL ROR","shift",[input("S"),parameter("n"),output("D")]);
add("CMP","comparison",[input("S1"),input("S2")]);
add("PLS PLF","pulse",[output("Relay")]);
add("TMR CNT","stateful",[parameter("M"),parameter("Preset")]);
add("GSTR","group",[input("Group")]);
add("GOUT","group",[output("Group")]);
add("PART","structure",[parameter("Part")]);
add("END","structure",[]);
export const catalogMnemonics=Object.freeze(Object.keys(definitions));
export function instructionDefinition(mnemonic:string){
 const d=definitions[mnemonic];if(!d)return null;
 return {mnemonic,...d,manual:oemManualEntry(mnemonic),evidence:oemManualEntry(mnemonic)?"ManualDerived" as const:"ProjectGrammar" as const};
}
export function instructionView(line:ViewerLine){
 if(line.syntax_class!=="Recognized"&&line.syntax_class!=="TypedCandidate")return null;
 const d=instructionDefinition(line.mnemonic??"");
 if(!d||line.text_truncated||line.operands.length!==d.ports.length||line.operand_kinds.length!==d.ports.length||line.operand_kinds.some(k=>k==="Unrecognized"))return null;
 return {...d,operands:d.ports.map((port,i)=>({...port,value:line.operands[i],kind:line.operand_kinds[i]}))};
}
export function isAddressKind(kind:ViewerOperandKind){return kind==="RelayBit"||kind==="RelayByte"||kind==="RelayWord"||kind==="MRegister";}
export function isConditionLine(line:ViewerLine){
 const view=instructionView(line);return view?.family==="logic"&&view.mnemonic!=="OUT"&&line.syntax_class==="Recognized";
}
export function isTypedTerminal(line:ViewerLine){return line.syntax_class==="TypedCandidate"&&instructionView(line)!==null;}
