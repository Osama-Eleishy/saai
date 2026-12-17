"use strict";
/* Anonymous usage events for the owner's dashboard (Supabase log_event). Names come from a fixed list, props are tiny and never
   contain habit names, goal titles, journal text or anything a player typed. Fire-and-forget: it can never break the app. */
const TRACK_GAP = { app_open: 30*60*1000 };
const trackLast = {};
function track(name, props){
  try{
    if(!user||!sb||!sb.rpc) return;
    const now=Date.now(); if(TRACK_GAP[name]&&now-(trackLast[name]||0)<TRACK_GAP[name]) return; trackLast[name]=now;
    Promise.resolve(sb.rpc("log_event",{p_name:name,p_props:props||{}})).then(()=>{},()=>{});
  }catch(e){}
}
