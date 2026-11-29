import React,{useEffect,useState} from "react";
import {supabase} from "@/integrations/supabase/client";
import {isGateOpen} from "@/lib/gatekeeper";

const MODS=[{k:"auth",n:"Auth & UI",g:"profile_view"},{k:"feed",n:"Feed & Profile Link",g:"profile_view"},{k:"stories",n:"Stories",g:"stories_enabled"},{k:"reels",n:"Reels",g:"reels_enabled"},{k:"market",n:"Marketplace",g:"marketplace_enabled"}];
const TBLS=["profiles","posts","stories","reels","notifications","messages","marketplace_items"];

export function ZukaDiagPanel(){
  const [open,setOpen]=useState(false);
  const [rep,setRep]=useState<any>(null);
  const scan=async()=>{
    let errs=[];try{errs=JSON.parse(localStorage.getItem("zuka_flytrap_logs")||"[]");}catch{}
    const tRes:Record<string,string>={};let ok=0;
    for(const t of TBLS){try{const {error}=await supabase.from(t).select("id").limit(1);tRes[t]=error?"ERR:"+error.message:"OK";if(!error)ok++;}catch(e:any){tRes[t]="OFFLINE";}}
    const act=MODS.filter(m=>isGateOpen(m.g)).length;
    const pct=Math.max(0,Math.min(100,Math.round(((act+ok-(errs.length?1:0))/(MODS.length+TBLS.length))*100)));
    const data={completion_pct:pct,remaining_pct:100-pct,tables:tRes,errors:errs.slice(0,10),updated_at:new Date().toISOString()};
    setRep(data);
    try{localStorage.setItem("zuka_ceo_health_report",JSON.stringify(data));if(window.parent!==window)window.parent.postMessage({type:"ZUKA_CEO_HEALTH",payload:data},"*");await supabase.from("app_settings").upsert({key:"zuka_ceo_health_report",value:data},{onConflict:"key"});}catch{}
  };
  useEffect(()=>{if(window.location.search.includes("diag=1")||window.location.search.includes("ceo_audit=1"))setOpen(true);scan();},[]);
  if(!open||!rep)return null;
  return(<div className="fixed inset-x-2 top-12 z-50 max-h-[80vh] overflow-y-auto rounded-2xl bg-slate-950 text-white p-4 border border-slate-700 text-xs space-y-2"><div className="flex justify-between font-bold text-sky-400"><span>ZUKA CEO AUDIT: {rep.completion_pct}% COMPLETE</span><button onClick={()=>setOpen(false)} className="px-2 py-0.5 bg-slate-800 rounded">X</button></div><pre className="whitespace-pre-wrap text-[11px] text-slate-300">{JSON.stringify(rep,null,2)}</pre></div>);
}
