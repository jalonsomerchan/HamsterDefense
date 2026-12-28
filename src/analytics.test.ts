import { test, expect, vi } from "vitest";
import { track } from "./analytics";
test("anonymous analytics honours origin and privacy signals", () => {
  const calls: {payload: unknown; init: RequestInit}[] = [];
  const nav = {doNotTrack:"0", globalPrivacyControl:false};
  const win = {location:{origin:"https://other.invalid"}};
  vi.stubGlobal("navigator",nav);
  vi.stubGlobal("window",win);
  vi.stubGlobal("fetch",async (_url:string, init:RequestInit)=>{calls.push({payload:JSON.parse(String(init.body)),init});return {ok:true}});
  try {
    track("page_view");expect(calls).toHaveLength(0);
    win.location.origin="https://hamsterdefense.alon.one";
    nav.globalPrivacyControl=true;track("page_view");expect(calls).toHaveLength(0);
    nav.globalPrivacyControl=false;nav.doNotTrack="1";track("page_view");expect(calls).toHaveLength(0);
    nav.doNotTrack="0";track("page_view");track("page_view");
    track("game_start");track("game_end",{outcome:"win",score:5});
    track("unregistered");
    expect(calls.map(x=>x.payload)).toEqual([
      {game_slug:"hamsterdefense",event:"page_view"},{game_slug:"hamsterdefense",event:"game_start"},
      {game_slug:"hamsterdefense",event:"game_end",outcome:"win",score:5}]);
    for(const {init} of calls){expect(init.credentials).toBe("omit");expect(init.referrerPolicy).toBe("no-referrer")}
    vi.stubGlobal("fetch",()=>{throw Error("offline")});expect(()=>track("game_start")).not.toThrow();
  } finally {vi.unstubAllGlobals()}
});
