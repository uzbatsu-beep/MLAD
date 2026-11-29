#!/usr/bin/env python3
"""Compare immutable baseline and candidate on one runner; raw measurements only."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import signal
import urllib.error
import urllib.request
import subprocess
import tempfile
import time

def measure_cli(root, env, log):
    """Same process/HTTP startup measurement for Vite 5 and 8."""
    url="http://localhost:5173"
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with log.open("w",encoding="utf-8") as stream:
        started=time.perf_counter()
        proc=subprocess.Popen(["node",str(root/"node_modules/vite/bin/vite.js"),
                               "--host","localhost","--port","5173","--strictPort"],
                              cwd=root,env=env,stdout=stream,stderr=subprocess.STDOUT,
                              start_new_session=os.name!="nt")
        try:
            deadline=started+40
            while True:
                if proc.poll() is not None:
                    raise RuntimeError("Vite CLI exited before readiness: "+str(proc.returncode))
                if time.perf_counter()>deadline:
                    raise TimeoutError("Vite CLI HTTP readiness")
                try:
                    with opener.open(url,timeout=1) as res:
                        html=res.read().decode("utf-8")
                        if res.status==200 and "/src/main.tsx" in html:
                            break
                except (OSError,urllib.error.URLError):
                    pass
                time.sleep(.05)
            listen_ms=round((time.perf_counter()-started)*1000,2)
            with opener.open(url+"/src/main.tsx",timeout=30) as res:
                if res.status!=200 or b"react" not in res.read().lower():
                    raise RuntimeError("Vite entry transform failed")
            return {"http_ready_ms":listen_ms,
                    "entry_ready_ms":round((time.perf_counter()-started)*1000,2)}
        finally:
            if proc.poll() is None:
                if os.name=="nt":
                    subprocess.run(["taskkill","/PID",str(proc.pid),"/T","/F"],
                                   stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=False)
                    if proc.poll() is None:
                        proc.terminate()
                else:
                    os.killpg(proc.pid,signal.SIGTERM)
                try:
                    proc.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    if os.name!="nt":
                        os.killpg(proc.pid,signal.SIGKILL)
                    else:
                        proc.kill()
                    proc.wait()

def main():
    p=argparse.ArgumentParser()
    p.add_argument("root",type=Path)
    p.add_argument("output",type=Path)
    p.add_argument("--candidate",action="store_true")
    p.add_argument("--exe",action="store_true")
    args=p.parse_args()
    args.output=args.output.resolve()
    args.output.parent.mkdir(parents=True,exist_ok=True)
    root=args.root.resolve()
    script=Path(__file__).with_name("frontend-dev-probe.mjs").resolve()
    npm=shutil.which("npm.cmd" if os.name=="nt" else "npm")
    if not npm:
        raise RuntimeError("npm not found")
    env={**os.environ,"TAURI_ENV_PLATFORM":"windows"}
    env.pop("TAURI_ENV_DEBUG",None)
    def digest(path):
        return hashlib.sha256(path.read_bytes()).hexdigest()
    lock=root/"package-lock.json"
    package=root/"package.json"
    hashes={f.name:digest(f) for f in [lock,package]}
    result={"platform":platform.platform(),"cpu_count":os.cpu_count(),
            "node":subprocess.check_output(["node","-v"],text=True).strip(),
            "npm":subprocess.check_output([npm,"-v"],text=True).strip(),
            "commit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=root,text=True).strip(),
            "lock_sha256":hashes[lock.name],"target":"chrome105",
            "kind":"candidate" if args.candidate else "baseline",
            "measurements":{},"memory_note":"Linux GNU time max RSS of measured command; Windows RSS not measured"}
    with tempfile.TemporaryDirectory(prefix="mlad-bench-") as tmp:
        def run(name,command,measure_memory=False,capture=False):
            mem=Path(tmp)/"rss"
            use_time=measure_memory and Path("/usr/bin/time").is_file() and platform.system()=="Linux"
            cmd=["/usr/bin/time","-f","%M","-o",str(mem),*command] if use_time else command
            t=time.perf_counter()
            completed=subprocess.run(cmd,cwd=root,env=env,check=False,text=True,capture_output=capture)
            if completed.returncode:
                if capture:
                    print(completed.stdout)
                    print(completed.stderr)
                completed.check_returncode()
            data={"wall_ms":round((time.perf_counter()-t)*1000,2),"peak_rss_kib":int(mem.read_text().strip()) if use_time else None}
            result["measurements"][name]=data
            return completed.stdout if capture else None
        run("npm_ci_cold_cache",[npm,"ci","--strict-peer-deps","--no-audit","--no-fund","--cache",str(Path(tmp)/"npm-cache")])
        shutil.rmtree(root/"dist",ignore_errors=True)
        run("frontend_cold",[npm,"run","build"],True)
        run("frontend_warm",[npm,"run","build"],True)
        dist=list((root/"dist").rglob("*"))
        result["dist_bytes"]=sum(f.stat().st_size for f in dist if f.is_file())
        result["js_bytes"]=sum(f.stat().st_size for f in dist if f.suffix==".js")
        result["css_bytes"]=sum(f.stat().st_size for f in dist if f.suffix==".css")
        result["dev"]=measure_cli(root,env,args.output.with_suffix(".dev.log"))
        if args.candidate:
            probe=run("dev_probe",["node",str(script),str(root),"--candidate"],capture=True)
            print(probe)
            result["dev_contract"]=json.loads(next(s.removeprefix("MLAD_DEV_PROBE ") for s in probe.splitlines() if s.startswith("MLAD_DEV_PROBE ")))
        if args.exe:
            run("tauri_exe",[npm,"run","tauri","--","build","--no-bundle"])
            exe=root/"src-tauri/target/release/yaskawa-ladder-ide.exe"
            result["exe_bytes"]=exe.stat().st_size
        else:
            result["exe_bytes"]=None
        if hashes!={f.name:digest(f) for f in [lock,package]}:
            raise RuntimeError("dependency manifests changed during measurement")
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(result,indent=2))

if __name__=="__main__":
    main()
