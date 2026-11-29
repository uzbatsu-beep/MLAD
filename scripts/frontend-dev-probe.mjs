/** Actual Vite HTTP, loopback and HMR protocol probe. No robot or browser UI. */
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import http from "node:http";
import {performance} from "node:perf_hooks";
const root=resolve(process.argv[2]||".");
const candidate=process.argv.includes("--candidate");
const {createServer}=await import(pathToFileURL(join(root,"node_modules/vite/dist/node/index.js")).href);
let server,ws,probe,outside;
const t=performance.now();
function waitMessage(socket,predicate){
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{cleanup();reject(Error("HMR message timeout"));},15000);
    function cleanup(){clearTimeout(timeout);socket.removeEventListener("message",onMessage);socket.removeEventListener("error",onError);}
    function onError(){cleanup();reject(Error("HMR websocket error"));}
    function onMessage(e){try{const data=JSON.parse(e.data);if(predicate(data)){cleanup();resolve(data);}}catch(error){cleanup();reject(error);}}
    socket.addEventListener("message",onMessage);socket.addEventListener("error",onError);
  });
}
function hostStatus(port){
  return new Promise((resolve,reject)=>{
    const req=http.get({hostname:"localhost",port,path:"/",headers:{Host:"untrusted.invalid"}},res=>{res.resume();resolve(res.statusCode);});
    req.on("error",reject);req.setTimeout(5000,()=>req.destroy(Error("HTTP timeout")));
  });
}
try{
  server=await createServer({root,configFile:join(root,"vite.config.ts"),server:{port:5173,strictPort:true},logLevel:"error"});
  await server.listen();
  const listenMs=performance.now()-t;
  const url="http://localhost:5173";
  const html=await fetch(url);
  assert.equal(html.status,200);
  assert.match(await html.text(),/\/src\/main\.tsx/);
  const entry=await fetch(url+"/src/main.tsx");
  assert.equal(entry.status,200);
  assert.match(await entry.text(),/React|react/);
  const entryMs=performance.now()-t;
  const metrics={listen_ms:listenMs,entry_ready_ms:entryMs,hmr:"NOT RUN",hardening:"NOT RUN"};
  if(candidate){
    const address=server.httpServer.address();
    assert.ok(["127.0.0.1","::1"].includes(address.address),"must bind loopback: "+address.address);
    assert.equal(await hostStatus(address.port),403);
    outside=await mkdtemp(join(tmpdir(),"mlad-outside-"));
    const external=join(outside,"outside.txt");
    await writeFile(external,"synthetic boundary probe");
    const externalUri=encodeURI("/@fs/"+external.replaceAll("\\","/"));
    assert.equal((await fetch(url+externalUri)).status,403);
    probe=await mkdtemp(join(root,"src","eng03b-probe-"));
    const sensitive=join(probe,"synthetic.LST");
    await writeFile(sensitive,"synthetic native data");
    const prefix="/src/"+probe.split(/[\\/]/).at(-1);
    assert.equal((await fetch(url+prefix+"/synthetic.LST")).status,403);
    const module=join(probe,"probe.ts"),moduleUrl=prefix+"/probe.ts";
    await writeFile(module,"export const probe=1; if(import.meta.hot) import.meta.hot.accept();\n");
    server.watcher.add(module);
    const transformed=await fetch(url+moduleUrl);
    assert.equal(transformed.status,200);
    assert.match(await transformed.text(),/hot\.accept/);
    assert.ok(server.config.webSocketToken,"Vite HMR token missing");
    ws=new WebSocket("ws://localhost:5173/?token="+encodeURIComponent(server.config.webSocketToken),"vite-hmr");
    await waitMessage(ws,m=>m.type==="connected");
    const update=waitMessage(ws,m=>m.type==="update"&&m.updates.some(u=>u.path===moduleUrl||u.acceptedPath===moduleUrl));
    await writeFile(module,"export const probe=2; if(import.meta.hot) import.meta.hot.accept();\n");
    await update;
    metrics.hmr="PASS_PROTOCOL_UPDATE";metrics.hardening="PASS_LOOPBACK_HOST_FS";
  }
  console.log("MLAD_DEV_PROBE "+JSON.stringify(metrics));
}finally{
  ws?.close();if(server)await server.close();
  if(probe)await rm(probe,{recursive:true,force:true});
  if(outside)await rm(outside,{recursive:true,force:true});
}
