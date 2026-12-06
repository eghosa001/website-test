"use client";
import { useEffect,useMemo,useState } from "react";
import { demoFeed } from "../packages/data-providers/demo";
import type { Feed,Match } from "../packages/football-core/model";
import { displayScore,filterMatches,groupMatches,shiftDate } from "../packages/football-core/model";
const filters=[["all","All matches"],["live","Live"],["scheduled","Upcoming"],["finished","Finished"],["favourites","Favourites"]];
const statusLabels:Record<Match["status"],string>={scheduled:"Upcoming",live:"Live",finished:"Full time","half-time":"Half time",postponed:"Postponed",cancelled:"Cancelled",suspended:"Suspended",unknown:"Unknown"};
function status(m:Match){return m.status==="live"&&m.minute!==null?m.minute+"′":statusLabels[m.status];}
function time(m:Match){return new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:"Africa/Lagos"}).format(new Date(m.kickoff));}
function club(name:string){return name.split(" ").slice(0,2).map(s=>s[0]).join("").toUpperCase();}
function Club({name}:{name:string}){return <span className="club"><span className="crest" aria-hidden="true">{club(name)}</span><span>{name}</span></span>}
export default function Dashboard({initial,today,staticPreview=false}:{initial:Feed;today:string;staticPreview?:boolean}){
  const [feed,setFeed]=useState(initial),[date,setDate]=useState(initial.date),[filter,setFilter]=useState("all"),[query,setQuery]=useState(""),[league,setLeague]=useState(""),[selected,setSelected]=useState<string|null>(null),[fav,setFav]=useState<string[]>([]),[ready,setReady]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(""),[dark,setDark]=useState(true),[low,setLow]=useState(false);
  useEffect(()=>{try{const saved=JSON.parse(localStorage.getItem("matchday-favourites")??"[]");if(Array.isArray(saved))setFav(saved.filter((x):x is string=>typeof x==="string"));const theme=localStorage.getItem("matchday-theme");if(theme==="light")setDark(false);}catch{}setReady(true);},[]);
  useEffect(()=>{if(ready){try{localStorage.setItem("matchday-favourites",JSON.stringify(fav));localStorage.setItem("matchday-theme",dark?"dark":"light");}catch{}}},[fav,dark,ready]);
  useEffect(()=>{
    if(staticPreview)return;
    let stopped=false;let controller:AbortController|undefined;let timer:ReturnType<typeof setTimeout>|undefined;
    async function refresh(){
      if(stopped)return;
      if(document.hidden){timer=setTimeout(refresh,low?120000:60000);return;}
      controller=new AbortController();
      setLoading(true);
      try{const res=await fetch("/api/matches?date="+encodeURIComponent(date),{signal:controller.signal});const data=await res.json() as Feed;if(stopped)return;if(data.date!==date||!Array.isArray(data.matches))throw Error("Invalid response");setFeed(data);setError("");}
      catch(e){if(!stopped&&!(e instanceof Error&&e.name==="AbortError"))setError("Could not refresh. Previously loaded data may be outdated.");}
      finally{if(!stopped){setLoading(false);timer=setTimeout(refresh,low?120000:60000);}}
    }
    if(date!==initial.date||initial.source!=="demo") void refresh(); else timer=setTimeout(refresh,low?120000:60000);
    return()=>{stopped=true;controller?.abort();if(timer)clearTimeout(timer);};
  },[date,initial.date,initial.source,low,staticPreview]);
  const current=feed.date===date?feed.matches:[];
  const leagues=useMemo(()=>groupMatches(current),[current]);
  const filtered=filterMatches(current.filter(m=>!league||m.country+" · "+m.competition===league),filter,query,fav);
  const groups=groupMatches(filtered),active=filtered.find(m=>m.id===selected)??filtered[0],live=current.filter(m=>m.status==="live"||m.status==="half-time").length;
  const toggle=(id:string)=>setFav(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  function changeDate(value:string){if(staticPreview)setFeed(demoFeed(value,new Date(today+"T12:00:00+01:00")));setDate(value);setSelected(null);setLeague("");setError("");}
  return <div className={dark?"shell dark":"shell light"}>
    <header className="top"><div className="brand"><span className="logo" aria-hidden="true">M</span><div>matchday<span>.</span><small>FOOTBALL CENTRE</small></div></div><span className="navactive">Matches</span><label className="search"><span aria-hidden="true">⌕</span><input aria-label="Search clubs or competitions" placeholder="Search teams, leagues..." value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="iconbutton" onClick={()=>setDark(!dark)} aria-label={dark?"Switch to light theme":"Switch to dark theme"}>{dark?"☀":"☾"}</button></header>
    <main className="wrap"><div className="intro"><div><p className="eyebrow">MATCH CENTRE / FOOTBALL</p><h1>Every match.<br/><span>Every moment.</span></h1><p className="subtle">Fixtures, results and match updates in one place.</p></div><div className="todaycard"><span className="muted">Matches on selected date</span><strong>{current.length}</strong><span className="livelabel"><i/>{live} {feed.source==="demo"?"demo live":"in progress"}</span></div></div>
    <div className={"notice "+(feed.state!=="ok"?"warning":"")} role="status"><strong>{feed.source==="demo"?"DEMO MODE":feed.state.toUpperCase()}</strong><span>{feed.notice}{feed.updatedAt?" Last fetched "+new Date(feed.updatedAt).toISOString().slice(11,19)+" UTC.":""}</span>{loading&&<span>Refreshing…</span>}</div>
    {error&&<p role="alert" className="notice warning">{error}</p>}
    <div className="columns">
      <aside className="panel leagues"><div className="paneltitle">Competitions <span>{leagues.length}</span></div><button className={!league?"league active":"league"} onClick={()=>setLeague("")}>All competitions</button>{leagues.map(([key,ms])=><button key={key} className={league===key?"league active":"league"} onClick={()=>setLeague(key)}><span><small>{ms[0].country}</small>{ms[0].competition}</span><span className="muted">{ms.length}</span></button>)}<div className="preferences"><label><input type="checkbox" checked={low} onChange={e=>setLow(e.target.checked)}/> Low-data mode</label><small>{staticPreview?"No network requests in this preview.":"Refreshes less frequently."}</small></div></aside>
      <section className="panel matches"><div className="paneltitle">Football matches <button className="textbutton" onClick={()=>changeDate(today)}>Today</button></div>
        <div className="datebar"><button disabled={date<=shiftDate(today,-30)} onClick={()=>changeDate(shiftDate(date,-1))} aria-label="Previous day">‹</button><input aria-label="Match date" type="date" min={shiftDate(today,-30)} max={shiftDate(today,30)} value={date} onChange={e=>{if(e.target.value&&e.target.value>=shiftDate(today,-30)&&e.target.value<=shiftDate(today,30))changeDate(e.target.value);}}/><button disabled={date>=shiftDate(today,30)} onClick={()=>changeDate(shiftDate(date,1))} aria-label="Next day">›</button></div>
        <div className="filters" aria-label="Match filters">{filters.map(([id,label])=><button key={id} aria-pressed={filter===id} className={filter===id?"selected":""} onClick={()=>setFilter(id)}>{label}{id==="live"?" "+live:""}</button>)}</div>
        <div className="mobileleagues"><select aria-label="Filter competition" value={league} onChange={e=>setLeague(e.target.value)}><option value="">All competitions</option>{leagues.map(([key])=><option key={key} value={key}>{key}</option>)}</select></div>
        {groups.length===0&&<div className="empty">{loading||feed.date!==date?"Loading fixtures…":feed.state==="unavailable"?"Feed unavailable.":"No matches for this filter."}</div>}
        {groups.map(([key,ms])=><section key={key} className="matchgroup"><h2>{key}</h2>{ms.map(m=><div key={m.id} className={"matchrow "+(active?.id===m.id?"chosen":"")}><button className="matchselect" aria-pressed={active?.id===m.id} onClick={()=>setSelected(m.id)}><span className={"matchstatus "+(["live","half-time"].includes(m.status)?"live":"")}>{m.status==="scheduled"?time(m):status(m)}</span><span className="teams"><Club name={m.home}/><Club name={m.away}/></span><span className="scores"><b>{displayScore(m.homeScore)}</b><b>{displayScore(m.awayScore)}</b></span></button><button className={"star "+(fav.includes(m.id)?"saved":"")} aria-label={(fav.includes(m.id)?"Remove":"Add")+" favourite: "+m.home+" vs "+m.away} aria-pressed={fav.includes(m.id)} onClick={()=>toggle(m.id)}>{fav.includes(m.id)?"★":"☆"}</button></div>)}</section>)}
      </section>
      <aside className="panel details"><div className="paneltitle">Match details <span>WAT</span></div>{active?<><div className="detailcontent"><p className="eyebrow">{active.competition}</p><div className="scoreboard"><div><span className="bigcrest">{club(active.home)}</span><strong>{active.home}</strong></div><div><b className="bigscore">{displayScore(active.homeScore)} : {displayScore(active.awayScore)}</b><span className="muted">{status(active)}</span></div><div><span className="bigcrest">{club(active.away)}</span><strong>{active.away}</strong></div></div><div className="detailrow"><span>Kickoff</span><strong>{time(active)} WAT</strong></div><div className="detailrow"><span>Competition</span><strong>{active.competition}</strong></div><div className="detailrow"><span>Region</span><strong>{active.country}</strong></div><button className="favbutton" onClick={()=>toggle(active.id)}>{fav.includes(active.id)?"★ Remove favourite":"☆ Add favourite"}</button><p className="subtle small">Lineups, verified events and detailed statistics are not available in this first build.</p></div></>:<div className="empty">Select a match to view details.</div>}</aside>
    </div></main><footer>Matchday · Development preview · Times in West Africa Time (UTC+1)</footer>
  </div>
}
