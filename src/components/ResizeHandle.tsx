import {useRef} from "react";
type Props={label:string;axis:"x"|"y";reverse?:boolean;value:number;min:number;max:number;onChange:(v:number)=>void};
export function ResizeHandle({label,axis,reverse=false,value,min,max,onChange}:Props){
 const drag=useRef<{pointer:number;start:number;value:number}|null>(null);
 const apply=(v:number)=>onChange(Math.max(min,Math.min(max,v)));
 const direction=reverse?-1:1;
 return <div role="separator" tabIndex={0} className="workbench-resize" data-axis={axis}
   aria-label={label} aria-orientation={axis==="x"?"vertical":"horizontal"} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
   onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);drag.current={pointer:e.pointerId,start:axis==="x"?e.clientX:e.clientY,value};}}
   onPointerMove={e=>{const d=drag.current;if(d?.pointer===e.pointerId)apply(d.value+direction*((axis==="x"?e.clientX:e.clientY)-d.start));}}
   onLostPointerCapture={()=>{drag.current=null;}}
   onKeyDown={e=>{const delta=e.key===(axis==="x"?"ArrowRight":"ArrowDown")?1:e.key===(axis==="x"?"ArrowLeft":"ArrowUp")?-1:0;if(delta){e.preventDefault();apply(value+direction*delta*16);}else if(e.key==="Home"||e.key==="End"){e.preventDefault();apply(e.key==="Home"?min:max);}}}/>;
}
