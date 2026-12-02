/** Source-only Boolean reconstruction for typed terminal networks.
 * Mirrors the existing semantic analyzer's STR stack; never evaluates EN,
 * flags, scan order or instruction effects. */
import type {GraphExpr} from "./graphModel.ts";
import type {ViewerLine} from "./viewerModel.ts";
import {isConditionLine,instructionView} from "./instructionCatalog.ts";
export type SourceTerminal=NonNullable<ReturnType<typeof instructionView>>;
export function sourceCondition(lines:readonly ViewerLine[]):GraphExpr|null {
 if(!lines.length||lines.length>63)return null;
 let current:GraphExpr|null=null;
 const stack:GraphExpr[]=[];
 let previous=lines[0].line-1;
 for(const l of lines){
  if(l.line!==previous+1||!isConditionLine(l))return null;
  previous=l.line;
  const m=l.mnemonic;
  if(m==="AND-STR"||m==="OR-STR"){
   const left=stack.pop();
   if(!left||!current)return null;
   current={kind:m==="AND-STR"?"and":"or",id:"join-L"+l.line,left,right:current};
   continue;
  }
  const raw=l.operands[0];
  if(l.operand_kinds[0]!=="RelayBit"||!raw||!/^#?[0-9]{4}[0-7]$/.test(raw))return null;
  const contact:GraphExpr={kind:"contact",id:"contact-L"+l.line,relay:raw.startsWith("#")?raw:"#"+raw,normallyClosed:m?.endsWith("-NOT")===true};
  if(m==="STR"||m==="STR-NOT"){
   if(current)stack.push(current);
   current=contact;
  }else if(m==="AND"||m==="AND-NOT"||m==="OR"||m==="OR-NOT"){
   if(!current)return null;
   current={kind:m.startsWith("AND")?"and":"or",id:"join-L"+l.line,left:current,right:contact};
  }else return null;
 }
 return stack.length===0?current:null;
}
