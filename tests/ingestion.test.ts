import {test} from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FootballStore } from "../packages/database/store.ts";
import { syncDate,retryDelay } from "../packages/data-providers/ingestion.ts";
const date="2026-12-06",time=Date.parse(date+"T12:00:00Z");
const match={id:1,utcDate:date+"T12:00:00Z",status:"IN_PLAY",homeTeam:{name:"A"},awayTeam:{name:"B"},competition:{name:"League"},score:{fullTime:{home:2,away:1}}};
const mock=(body:unknown,status=200,headers?:HeadersInit):typeof fetch=>async()=>new Response(JSON.stringify(body),{status,headers});
test("persistent shared quota across processes, cooldown and UTC reset",()=>{
  const dir=mkdtempSync(join(tmpdir(),"football-"));const path=join(dir,"test.sqlite");
  const a=new FootballStore(path),b=new FootballStore(path);
  try{assert.equal(a.reserve(time,2,12000),true);assert.equal(b.reserve(time,2,12000),false);assert.equal(b.reserve(time+12000,2,12000),true);assert.equal(a.reserve(time+24000,2,12000),false);const next=Date.parse("2026-12-07T00:00:00Z");a.pause(next+60000);assert.equal(b.reserve(next,2,12000),false);assert.equal(b.reserve(next+60000,2,12000),true);}
  finally{a.close();b.close();rmSync(dir,{recursive:true,force:true});}
});
test("ingestion writes verified-shape snapshot, preserves it on provider failure and marks stale",async()=>{
  const s=new FootballStore(":memory:");let now=time;
  const opt={token:"test",budget:10,interval:12000,clock:()=>now};
  try{
    assert.equal((await syncDate(s,date,{...opt,fetcher:mock({matches:[match]})})).outcome,"success");
    assert.equal(s.read(date,now)?.matches[0].homeScore,2);
    now+=12000;
    assert.equal((await syncDate(s,date,{...opt,fetcher:mock({error:"quota"},429,{"retry-after":"120"})})).outcome,"failed");
    assert.equal(s.read(date,now)?.matches[0].homeScore,2);
    now+=60000;assert.equal((await syncDate(s,date,{...opt,fetcher:mock({matches:[]})})).outcome,"limited");
    now+=180000;assert.equal(s.read(date,now)?.state,"stale");
    assert.equal((await syncDate(s,date,{...opt,fetcher:mock({matches:[]})})).outcome,"success");assert.deepEqual(s.read(date,now)?.matches,[]);
  }finally{s.close();}
});
test("invalid payload cannot overwrite valid match data",async()=>{
  const s=new FootballStore(":memory:");let now=time;const opt={token:"test",budget:5,interval:12000,clock:()=>now};
  try{await syncDate(s,date,{...opt,fetcher:mock({matches:[match]})});now+=12000;assert.equal((await syncDate(s,date,{...opt,fetcher:mock({matches:[{}]})})).outcome,"failed");assert.equal(s.read(date,now)?.matches.length,1);}
  finally{s.close();}
});
test("retry-after supports seconds and HTTP date",()=>{assert.equal(retryDelay("120",time),120000);assert.equal(retryDelay(new Date(time+180000).toUTCString(),time),180000);assert.equal(retryDelay("invalid",time),60000);});
