"use strict";var N=Object.create;var m=Object.defineProperty;var M=Object.getOwnPropertyDescriptor;var P=Object.getOwnPropertyNames;var L=Object.getPrototypeOf,R=Object.prototype.hasOwnProperty;var c=(n,e)=>m(n,"name",{value:e,configurable:!0});var O=(n,e)=>{for(var s in e)m(n,s,{get:e[s],enumerable:!0})},x=(n,e,s,t)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of P(e))!R.call(n,r)&&r!==s&&m(n,r,{get:()=>e[r],enumerable:!(t=M(e,r))||t.enumerable});return n};var H=(n,e,s)=>(s=n!=null?N(L(n)):{},x(e||!n||!n.__esModule?m(s,"default",{value:n,enumerable:!0}):s,n)),_=n=>x(m({},"__esModule",{value:!0}),n);var U={};O(U,{ColorCalPanel:()=>v,calBrief:()=>T,colorCalHtml:()=>E,colorPanelReady:()=>D,newColorCalPanel:()=>I});module.exports=_(U);var u=H(require("vscode")),S=require("src/panelColumn.ts"),$=require("src/shownTime.ts"),A=require("src/sim/pcFolderWalk.ts");var y=["shutter","gain","program","manual"],C="evn.colorPanel.advanced",b={page:!1,ports:[]},w=c(n=>n==="gain"?70:85,"defTarget"),z={line:{mode:"shutter",target:85,flicker:0},sorter:{mode:"program",target:85,minRate:25},room:{mode:"gain",target:70,flicker:50}},B=[10,25,50,100,200,400],W=[["NONE",0,0,0],["BLACK",0,0,10],["GRAY",0,0,50],["WHITE",0,0,100],["RED",0,100,100],["BROWN",30,100,50],["ORANGE",30,100,100],["YELLOW",60,100,100],["GREEN",120,100,100],["CYAN",180,100,100],["BLUE",240,100,100],["VIOLET",270,100,100],["MAGENTA",300,100,100]];function j(n){if(n==null)return"None";if(typeof n!="object")return String(n);let e=W.find(([,s,t,r])=>n.h===s&&n.s===t&&n.v===r);return e?e[0]:`Color(h=${n.h}, s=${n.s}, v=${n.v})`}c(j,"colorName");var G={ColorSensor:"cs",GestureSensor:"gs",TCS3430:"tcs",HiTechnicColorSensor:"hc"},D=c(()=>Promise.resolve(""),"colorPanelReady"),I=c((n,e,s)=>new v(n,e,s),"newColorCalPanel"),k=class k{constructor(e,s,t){this.host=s;this.cards=new Map;this.subs=[];this.jobs=new Set;this.everHeld=new Set;this.stored=null;this.storedErr="";this.observes=!1;this.shown=!0;this.batch=null;this.rescanning=null;this.rescanAgain=!1;this.link=!1;this.running=!1;this.guide="white";this.disposed=!1;this.ready=!1;this.lastSig="";this.closed=new u.EventEmitter;this.onDidClose=this.closed.event;this.done=new Promise(d=>{this.finish=d});let r=u.Uri.joinPath(e,"media","fonts");this.panel=u.window.createWebviewPanel("evn.colorCalibration","Colour calibration",{viewColumn:(0,S.panelColumn)(),preserveFocus:!0},{enableScripts:!0,retainContextWhenHidden:!0,localResourceRoots:[r]});let a=this.panel.webview;a.html=E({cspSource:a.cspSource,font:a.asWebviewUri(u.Uri.joinPath(r,"jost-latin-wght-normal.woff2")).toString()}),this.focusPort=t,this.wasLive=s.live();let i=s.memento?.get(C)??b;this.adv={page:!!i?.page,ports:Array.isArray(i?.ports)?i.ports.filter(d=>typeof d=="number"):[]},this.subs.push(this.panel.onDidDispose(()=>{this.close()}),this.panel.onDidChangeViewState(d=>{this.track(this.onShown(d.webviewPanel.visible))}),a.onDidReceiveMessage(d=>{this.track(this.onMessage(d))}),s.onTelemetry(d=>this.onTele(d)),s.onDevices(d=>{this.track(this.onDevices(d))}),s.onConsole(()=>{this.track(this.onConsole())}));let o=s.devices();o&&this.track(this.onDevices(o)),this.refreshStored()}reveal(e){this.disposed||(this.panel.reveal(void 0,!0),e!==void 0&&(this.focusPort=e,this.post({type:"focus",port:e})))}has(e){return this.cards.get(e)?.held===!0}dispose(){this.disposed||this.panel.dispose()}track(e){this.jobs.add(e);let s=c(()=>{this.jobs.delete(e)},"drop");return e.then(s,s),e}call(e,s,t=[],r,a=2e4){let i={cmd:"call",port:e.port,kind:e.kind,method:s,args:t};return r&&Object.keys(r).length&&(i.kwargs=r),this.host.request(i,a).catch(o=>({ok:!1,err:String(o?.message??o)}))}expoKw(e){let s={target:e.target};return e.mode==="program"&&(s.min_rate=e.minRate),(e.mode==="program"||e.mode==="gain")&&e.flicker&&(s.flicker=e.flicker),s}expoArgs(e){return e.kind==="HiTechnicColorSensor"||!this.adv.ports.includes(e.port)?[]:[e.mode,e.target,e.minRate,e.mode==="program"||e.mode==="gain"?e.flicker:0]}seen(e){return e.visible&&this.shown}setUp(e,s=!1){if(e.setup)return e.setup;if(!s&&(!this.ready||!this.seen(e)))return Promise.resolve();let t=this.track(this.doSetUp(e)).finally(()=>{e.setup===t&&(e.setup=void 0),this.track(this.reconcile(e,!1))});return e.setup=t,t}async doSetUp(e){if(this.disposed||!this.host.live()||!e.present||e.kind==="GestureSensor"&&(await this.gestureEngines(e),this.disposed))return;let s=this.seen(e),t=s?await this.sendWatch(e):await this.call(e,"exposure",[],void 0,1e4);if(!this.disposed){if(!t?.ok&&/AttributeError/.test(t?.err??"")){if(e.expo="no",e.watched=!1,await this.enginesBack(e),this.disposed)return;this.release(e),this.say(e,"This firmware has no exposure(): update it for the live view, or calibrate with the dialogs (black, then white).",""),this.pushCard(e);return}if(!(this.cards.get(e.port)!==e||!e.present)){if(!t?.ok){this.say(e,`The sensor did not answer: ${t?.err??"no answer"}. A step tries it again.`,"err"),this.pushCard(e);return}e.expo="yes",!s&&t.value&&typeof t.value=="object"&&(e.last=t.value),e.held||(e.held=!0,this.everHeld.add(e.port),this.host.hold(e.port,!0)),this.pushCard(e)}}}async gestureEngines(e){let s=await this.call(e,"engines");if(this.disposed)return;if(!(s?.ok&&Array.isArray(s.value)&&s.value.length>=3)){this.say(e,`Could not read the gesture sensor's engines: ${s?.err??"no answer"}. Nothing was changed.`,"err");return}let t={};if(s.value[2]!==!1&&(t.gesture=!1),s.value[0]===!1&&(t.colour=!0),!Object.keys(t).length)return;"gesture"in t&&(e.backEngines.gesture=!0),"colour"in t&&(e.backEngines.colour=!1);let r=await this.call(e,"engines",[],t);if(!this.disposed){if(!r?.ok){this.say(e,`Could not set the gesture sensor's engines: ${r?.err??"no reason given"}`,"err");return}this.say(e,["gesture"in e.backEngines?"Its gesture engine is off":"","colour"in e.backEngines?"its colour engine on":""].filter(Boolean).join(" and ")+" while the panel is open.","")}}async enginesBack(e){let s=e.backEngines;e.backEngines={},Object.keys(s).length&&this.host.live()&&await this.call(e,"engines",[],s)}sendWatch(e){return this.track((async()=>{e.rewatchAt=Date.now()+2500,e.painted=!1,e.watchSent=!0;let s=[["exposure",this.expoArgs(e)],["hsv",[]],["color_match",[]]],t=await this.host.request({cmd:"watch",port:e.port,kind:e.kind,methods:s,delta:!0},1e4).catch(r=>({ok:!1,err:String(r?.message??r)}));return this.disposed||(e.watched=!!t?.ok),t})())}watch(e){return this.track(this.doWatch(e))}async doWatch(e){if(this.disposed||e.expo!=="yes"||!e.present||!this.host.live()||!this.seen(e))return;let s=await this.sendWatch(e);this.disposed||(s?.ok||this.say(e,`Could not read the sensor live: ${s?.err??"no answer"}`,"err"),e.watched&&!this.seen(e)&&await this.unwatch(e))}unwatch(e){return this.track((async()=>{e.watched&&(e.watched=!1,!(this.disposed||!this.host.live())&&await this.host.request({cmd:"watch",port:e.port},1e4).catch(()=>{}))})())}async applyVisible(){for(let e of[...this.cards.values()].sort((s,t)=>s.port-t.port)){if(this.disposed)return;await this.reconcile(e,!0)}}async reconcile(e,s){this.disposed||!e.present||e.busy||e.setup||(this.seen(e)?e.expo==="unknown"?s&&await this.setUp(e):e.expo==="yes"&&!e.watched&&await this.watch(e):e.watched&&await this.unwatch(e))}async onShown(e){this.disposed||e===this.shown||(this.shown=e,await this.applyVisible())}refreshStored(e){return this.track((async()=>{if(this.disposed||!this.host.live())return;let s={cmd:"colorcal"};e?.length&&(s.ports=e);let t=await this.host.request(s,1e4).catch(r=>({ok:!1,err:String(r?.message??r)}));if(!this.disposed){if(t?.ok&&Array.isArray(t.ports)){let r=new Map((this.stored??[]).map(a=>[Number(a?.port),a]));for(let a of t.ports)a&&typeof a=="object"&&r.set(Number(a.port),a);this.stored=[...r.values()].sort((a,i)=>Number(a.port)-Number(i.port)),this.storedErr=""}else(!e?.length||this.stored===null)&&(this.stored=null,this.storedErr=String(t?.err??"no answer"));this.push()}})())}calOf(e){return this.stored?.find(t=>Number(t?.port)===e.port&&!t?.err)??this.host.devices()?.find(t=>t.port===e.port&&t.kind===e.kind)?.cal}async afterStore(e){if(!this.disposed){if(this.batch){this.batch.ports.add(e.port);return}await this.refreshStored([e.port]),this.rescanRows()}}rescanRows(){if(!this.disposed){if(this.rescanning){this.rescanAgain=!0;return}this.rescanning=this.track((async()=>{try{do this.rescanAgain=!1,await this.host.rescan();while(this.rescanAgain&&!this.disposed)}finally{this.rescanning=null}})())}}onTele(e){if(this.disposed||!this.ready)return;let s=Date.now();for(let t of this.cards.values()){if(!t.present||!t.watchSent||t.expo==="no")continue;let r=e.watch?.[String(t.port)];if(!r?.ms||r.ms[0]!=="exposure"){t.watched&&t.expo==="yes"&&this.seen(t)&&s>=t.rewatchAt&&this.watch(t);continue}if(r.same&&t.painted)continue;t.painted=!0;let a=r.vs??[],i=a[0]?.v;i&&typeof i=="object"&&(t.last=i),this.post({type:"live",port:t.port,expo:a[0]?.v??null,expoErr:a[0]?.e??"",hsv:a[1]?.v??null,hsvErr:a[1]?.e??"",match:a[2]?.v??null})}}async onDevices(e){if(this.disposed)return;let s=new Set,t=[];for(let a of e){if(!a.kind||!["ColorSensor","GestureSensor","TCS3430","HiTechnicColorSensor"].includes(a.kind))continue;s.add(a.port);let i=this.cards.get(a.port);if(i&&i.kind!==a.kind&&(i.present=!1,i.watched=!1,i=void 0),!i||i.kind!==a.kind){let o=this.cards.get(a.port);i={port:a.port,kind:a.kind,name:a.name,chip:this.host.chipOf(a.kind,a.name),present:!0,ticked:!0,mode:a.kind==="GestureSensor"?"gain":"shutter",target:a.kind==="GestureSensor"?70:85,targetSet:!1,minRate:100,flicker:0,expo:"unknown",watched:!1,watchSent:o?.watchSent??!1,rewatchAt:0,backEngines:{},check:[],checkOpen:!1,step:null,doneW:!1,doneB:!1,busy:!1,held:o?.held??!1,msg:{text:"",cls:""},visible:o?.visible??!this.observes,painted:!1};let d=a.cal?.exposure?.mode;d&&y.includes(d)&&(i.mode=d,i.targetSet||(i.target=w(i.mode))),this.cards.set(a.port,i),t.push(i)}else i.present||(i.present=!0,t.push(i));i.name=a.name,a.cal&&this.stored&&(this.stored=[...this.stored.filter(o=>Number(o?.port)!==a.port),{...a.cal,port:a.port}].sort((o,d)=>Number(o.port)-Number(d.port)))}for(let a of this.cards.values())!s.has(a.port)&&a.present&&(a.present=!1,a.watched=!1,a.expo==="yes"&&(a.expo="unknown"),this.say(a,"Not on the port any more: plug it back in, and the card picks it up again.",""));let r=this.devSig(e);(t.length||r!==this.lastSig)&&(this.lastSig=r,this.push());for(let a of t){if(this.disposed)return;await this.setUp(a)}}devSig(e){let s=[...this.cards.values()].map(r=>`${r.port}:${r.kind}:${r.present}`).join(","),t=e.filter(r=>this.cards.has(r.port)).map(r=>`${r.port}:${JSON.stringify(r.cal??null)}`).join(",");return`${s}|${t}`}async onConsole(){if(this.disposed)return;let e=this.host.live();if(e===this.wasLive){this.push();return}if(this.wasLive=e,!e){for(let s of this.cards.values())s.watched=!1,s.watchSent=!1,s.backEngines={},s.expo="unknown";this.push();return}this.push();for(let s of[...this.cards.values()].sort((t,r)=>t.port-r.port)){if(this.disposed)return;await this.setUp(s)}await this.refreshStored()}post(e){this.disposed||this.panel.webview.postMessage(e)}say(e,s,t,r){e.msg={text:s,cls:t,...r?{brief:r}:{}},this.post({type:"msg",port:e.port,...e.msg})}cardState(e){let s=this.calOf(e),t=s?this.host.calText(e.kind,s,e.name):"";return{port:e.port,kind:e.kind,name:e.name,chip:e.chip,present:e.present,ticked:e.ticked,mode:e.mode,target:e.target,minRate:e.minRate,flicker:e.flicker,expo:e.expo,busy:e.busy,noise:e.noise??null,cal:s??null,calText:t,calBrief:T(t),otherChip:s?.calibrated&&s.chip&&s.chip!==e.chip?this.host.chipName(s.chip):"",check:e.check,checkOpen:e.checkOpen,checkLine:this.checkLine(e),msg:e.msg,last:e.last??null,step:e.step,doneW:e.doneW,doneB:e.doneB}}pushCard(e){!this.ready||this.disposed||this.cards.get(e.port)!==e||this.post({type:"card",card:this.cardState(e)})}push(){if(!this.ready||this.disposed)return;let e=[...this.cards.values()].sort((t,r)=>t.port-r.port).map(t=>this.cardState(t)),s=this.stored===null?null:this.stored.filter(t=>t&&(t.calibrated||t.exposure||t.gain_steps||t.err)).map(t=>{let r=t.chip?[...this.cards.values()].find(i=>i.present&&i.chip===t.chip&&i.port===t.port):void 0,a=(0,$.calDateText)(t.stamp,!1)??"";return{...t,chipName:t.chip?this.host.chipName(t.chip):"",date:a,clearable:!!r&&r.expo!=="no"}});this.post({type:"state",live:this.host.live(),rate:this.host.rateText(),link:this.link,running:this.running,cards:e,stored:s,storedErr:this.storedErr,focus:this.focusPort,guide:this.guide,adv:this.adv}),this.focusPort=void 0}checkLine(e){if(!e.check.length)return"";let s=e.check.map(t=>`Color(h=${t.h}, s=${t.s}, v=${t.v})`);return`${G[e.kind]}.detectable_colors((${[...s,"Color.NONE"].join(", ")}))`}async onMessage(e){if(!e||typeof e!="object"||this.disposed)return;if(e.type==="ready"){if(this.ready=!0,e.observes&&!this.observes){this.observes=!0;for(let t of this.cards.values())t.visible=!1}this.push();for(let t of[...this.cards.values()].sort((r,a)=>r.port-a.port)){if(this.disposed)return;await this.setUp(t)}return}if(e.type==="visible"){let t=new Set(Array.isArray(e.ports)?e.ports.map(Number):[]);for(let r of this.cards.values())r.visible=t.has(r.port);await this.applyVisible();return}if(e.type==="link"){this.link=!!e.on,this.push();return}if(e.type==="refreshStored"){await this.refreshStored();return}if(e.type==="all"){await this.runAll(String(e.act));return}if(e.type==="guide"){this.startGuide();return}if(e.type==="adv"){await this.remember(e.port===void 0||e.port===null?void 0:Number(e.port),!!e.open);return}let s=this.cards.get(Number(e.port));if(s){if(e.type==="set"){await this.set(s,String(e.key),e.value);return}e.type==="act"&&await this.act(s,String(e.act))}}async set(e,s,t){let r=!1;switch(s){case"ticked":e.ticked=!!t;break;case"mode":y.includes(t)&&(e.mode=t,e.targetSet||(e.target=w(e.mode)),r=!0);break;case"target":e.target=Math.max(40,Math.min(90,Math.round(Number(t)||w(e.mode)))),e.targetSet=!0,r=!0;break;case"minRate":B.includes(Number(t))&&(e.minRate=Number(t),r=!0);break;case"flicker":[0,50,60].includes(Number(t))&&(e.flicker=Number(t),r=!0);break;case"scene":{let a=z[String(t)];if(!a)break;e.mode=a.mode,e.target=a.target,e.targetSet=!1,a.minRate&&(e.minRate=a.minRate),a.flicker!==void 0&&(e.flicker=a.flicker),r=!0;break}case"checkOpen":e.checkOpen=!!t;break;case"gain":{if(e.expo!=="yes"||e.busy)break;let a=Number(t),i=e.kind==="GestureSensor"?await this.call(e,"gain",[],{colour:a}):await this.call(e,"gain",[a]);if(this.disposed)return;i?.ok?this.say(e,`${a}\xD7 for now (this program only).${e.mode==="manual"?" Save as default stores it, or Take white stores it with the white.":""}`,""):this.say(e,`gain(${a}) was refused: ${i?.err??"no answer"}`,"err");break}case"shutter":{let a=Number(e.last?.integration_time);if(!(a>0)||e.expo!=="yes"||e.busy)break;let i=Number(t)>0?a*2:a/2,o=await this.call(e,"integration_time",[Math.round(i*100)/100]);if(this.disposed)return;o?.ok?this.say(e,`${typeof o.value=="number"?o.value:i} ms for now (this program only).`,""):this.say(e,`integration_time() was refused: ${o?.err??"no answer"}`,"err");break}}r&&this.adv.ports.includes(e.port)&&await this.watch(e),this.pushCard(e)}async act(e,s){if(!this.disposed){if(s==="dialogs"){this.host.dialogs(e.port,e.kind).then(()=>this.disposed?void 0:this.host.rescan().then(()=>this.refreshStored([e.port])).catch(t=>{let r=String(t?.message??t);this.host.log(`colour panel: the records could not be read again after the dialogs on port ${e.port}: ${r}`),this.disposed||this.say(e,`Calibrated, but the stored records could not be read again (${r}); the rows show it at the next scan.`,"err")}),t=>{let r=String(t?.message??t);this.host.log(`colour panel: the calibration dialogs on port ${e.port} failed: ${r}`),this.disposed||this.say(e,`The calibration failed: ${r}`,"err"),u.window.showErrorMessage((0,A.plainNote)(`EVN: the calibration of port ${e.port} failed: ${r}`))});return}if(s==="checkAdd"||s==="checkClear"||s==="checkCopy"){await this.colourCheck(e,s,void 0);return}if(s.startsWith("checkDrop:")){await this.colourCheck(e,"checkDrop",Number(s.slice(10)));return}if(s==="calibrate"){e.busy||(e.step="white",e.doneW=!1,e.doneB=!1,this.pushCard(e));return}if(s==="calCancel"){e.step=null,this.pushCard(e);return}if(!e.busy){if(!this.host.live()){this.say(e,"The live console is not connected.","err");return}if(!e.present){this.say(e,"The sensor is not on the port.","err");return}if(e.expo==="unknown"){e.busy=!0;try{await this.setUp(e,!0)}finally{e.busy=!1}if(this.disposed)return}if(e.expo!=="yes"){e.expo==="unknown"&&this.say(e,"The sensor still does not answer exposure(): check its cable, then press again.","err");return}e.busy=!0,this.pushCard(e);try{switch(s){case"white":await this.white(e);break;case"black":await this.black(e);break;case"auto":await this.auto(e);break;case"save":await this.save(e);break;case"gains":await this.gains(e);break;case"clear":await this.clear(e);break}}finally{e.busy=!1,this.pushCard(e),this.track(this.reconcile(e,!1))}}}}settingText(e){return e&&typeof e.gain=="number"?`${e.gain}\xD7 \xB7 ${F(e.integration_time)} ms`:""}async white(e){let t=e.kind==="HiTechnicColorSensor"?await this.call(e,"calibrate_white"):await this.call(e,"calibrate_white",[],{auto:e.mode,...e.mode==="manual"?{}:this.expoKw(e)},3e4);return this.disposed?!1:t?.ok?(t.value&&typeof t.value.noise=="number"&&(e.noise=t.value.noise),e.doneW=!0,e.step==="white"&&(e.step="black"),this.batch?(this.say(e,`White taken${this.settingText(t.value)?` with ${this.settingText(t.value)}`:""}; reading the stored record...`,""),this.batch.ports.add(e.port),this.batch.after.push(()=>this.whiteSaid(e,t)),!0):(await this.afterStore(e),this.disposed?!1:(this.whiteSaid(e,t),!0))):(this.say(e,`The white was refused: ${t?.err??"no answer"}`,"err"),await this.afterStore(e),!1)}whiteSaid(e,s){if(this.disposed)return;let t=this.calOf(e),r=t?.pending?" (not yet in flash: a motor is driving; it is stored once every motor is stopped)":"",a=t?.black?"":e.kind==="GestureSensor"?" Now the black at this setting: cover the sensor completely (a hand or a black card on it).":" Now the black at this setting: a black card at the same height, or nothing in front.",i=this.settingText(s.value),o=typeof s.value?.warning=="string"?` But: ${s.value.warning}`:"";this.say(e,(i?`White stored with ${i} as the port's default${r}: every ${e.kind}(${e.port}) starts there. White at ${f(s.value?.level)}, noise ${f(s.value?.noise,1)}.${a}`:`White stored for the port${r}.${a}`)+o,o?"err":"good",o||r?void 0:i?`White stored with ${i}: ${f(s.value?.level)}, noise ${f(s.value?.noise,1)}.`:"White stored.")}async black(e){let s=await this.call(e,"calibrate_black");if(this.disposed)return!1;let t=!s?.ok&&/the white was cleared/.test(s?.err??"");return await this.afterStore(e),this.disposed?!1:!s?.ok&&!t?(this.say(e,`The black was refused: ${s?.err??"no answer"}`,"err"),!1):(e.doneB=!0,t?(e.doneW=!1,e.step&&(e.step="white")):e.step==="black"&&(e.step=null),this.say(e,t?"Black stored. It left the old white no room, so the white was cleared: take the white again.":e.kind==="HiTechnicColorSensor"?"Black stored.":"Black stored at the setting in force (the white's, after Take white).",t?"err":"good",t?void 0:"Black stored."),!0)}async auto(e){let s=this.settingText(e.last),t=await this.call(e,"auto_exposure",[e.mode,e.target,e.minRate,e.mode==="program"||e.mode==="gain"?e.flicker:0],void 0,3e4);if(!this.disposed){if(!t?.ok){this.say(e,`Auto refused: ${t?.err??"no answer"}`,"err");return}return e.noise=t.value?.noise,this.say(e,`Metered: ${s?`${s} \u2192 `:""}${this.settingText(t.value)}${typeof t.value?.rate=="number"?` (${Math.round(t.value.rate)} /s)`:""}, the target in front at ${f(t.value?.level)}, noise ${f(t.value?.noise,1)} (${t.value?.steps??0} setting change${t.value?.steps===1?"":"s"}). Applied for now; Take white stores it with the white.`,"good"),t.value}}async save(e){let s=await this.call(e,"store_exposure");if(!this.disposed&&(await this.afterStore(e),!this.disposed)){if(!s?.ok){this.say(e,`Could not store the setting: ${s?.err??"no answer"}`,"err");return}this.say(e,`Stored ${this.settingText(e.last)} as the port's default: every ${e.kind}(${e.port}) starts there.`,"good")}}async gains(e){let s=e.kind==="GestureSensor"?"a hand cupped over the sensor (not pressed on it)":"a black card at the sensor's height";if(!await this.host.confirm(`Measure the gain steps of the ${e.kind} on port ${e.port}? Hold ${s} still in front of it for about a second. The board reads it at every gain and stores the measured steps for the port, so a later gain change keeps the calibrated white white.`,"Measure")||this.disposed)return;let t=await this.call(e,"calibrate_gains",[],void 0,3e4);if(this.disposed||(await this.afterStore(e),this.disposed))return;if(!t?.ok){this.say(e,`The gain steps were not measured: ${t?.err??"no answer"}`,"err");return}let r=Array.isArray(e.last?.gains)?e.last.gains:[],a=Array.isArray(t.value)?t.value:[];this.say(e,`Gain steps measured and stored: ${a.map((i,o)=>`${r[o]??"?"}\xD7 ${Number(i).toFixed(2)}`).join(", ")}.`,"good")}async clear(e){let s=this.host.devices()?.find(a=>a.port===e.port&&a.kind===e.kind)?.cal;if(s?.chip&&s.chip!==e.chip){this.say(e,`The record on port ${e.port} was made by a ${this.host.chipName(s.chip)}, which only that sensor, plugged into the port, can clear. Calibrating this sensor replaces it.`,"err");return}if(!await this.host.confirm(`Clear the colour calibration of port ${e.port}${s?` (${this.host.calText(e.kind,s,e.name)})`:""}? The black, the white, the stored exposure and the gain steps are forgotten: the sensor goes back to its uncalibrated reading at the chip default.`,"Clear")||this.disposed)return;let t=await this.call(e,"clear_calibration");if(this.disposed||(await this.afterStore(e),this.disposed))return;let r=!t?.ok&&/^OSError\b/.test(t?.err??"")&&/\bEIO\b|Errno 5\b/.test(t?.err??"");if(!t?.ok&&!r){this.say(e,`Could not clear it: ${t?.err??"the board refused"}`,"err");return}e.doneW=!1,e.doneB=!1,this.say(e,r?"Cleared, but the flash write failed: the board keeps the clear and retries it at every read of the calibration.":t.value===!1?"Cleared; the flash is cleared once every motor is stopped.":"Cleared: the chip default and no calibration from the next start.","good")}async colourCheck(e,s,t){if(s==="checkClear"&&(e.check=[]),s==="checkDrop"&&t!==void 0&&e.check.splice(t,1),s==="checkAdd"){let r=await this.call(e,"hsv"),a=await this.call(e,"color_match");if(this.disposed)return;if(!r?.ok||!r.value)this.say(e,`Could not read the colour: ${r?.err??"no answer"}`,"err");else{let i={h:Number(r.value.h),s:Number(r.value.s),v:Number(r.value.v)};e.check.push({...i,name:j(a?.ok?a.value?.[0]:void 0),conf:a?.ok&&typeof a.value?.[1]=="number"?a.value[1]:null}),this.say(e,`Added Color(h=${i.h}, s=${i.s}, v=${i.v}). Show the next colour the program looks for and add it.`,"")}}if(s==="checkCopy"){let r=this.checkLine(e);r&&(await this.host.copy(`from evn import Color
${r}
`),this.say(e,"Copied: paste it after the sensor's line in your program.","good"))}this.push()}async runAll(e){if(!this.running){this.running=!0,this.push();try{let s=[...this.cards.values()].filter(r=>r.ticked&&r.present&&r.expo!=="no");for(let r of s.filter(a=>!a.busy))e==="white"?r.doneW=!1:e==="black"&&(r.doneB=!1);let t={ports:new Set,after:[]};this.batch=t;try{await this.runAllNow(e)}finally{this.batch=null,!this.disposed&&t.ports.size&&(await this.refreshStored([...t.ports].sort((r,a)=>r-a)),this.rescanRows());for(let r of t.after)r()}e==="white"&&this.guide==="white"&&s.some(r=>r.doneW)?this.guide="black":e==="black"&&this.guide==="black"&&(s.some(r=>r.doneW&&r.doneB)?this.guide="done":s.some(r=>r.doneB&&!r.doneW)&&(this.guide="white"))}finally{this.running=!1,this.push()}}}startGuide(){if(!this.running){if(this.guide==="done")for(let e of this.cards.values())e.ticked&&e.present&&(e.doneW=!1,e.doneB=!1);this.guide="white",this.push()}}async remember(e,s){if(e===void 0)this.adv.page=s;else if(Number.isInteger(e)){let r=new Set(this.adv.ports);s?r.add(e):r.delete(e),this.adv.ports=[...r].sort((a,i)=>a-i)}b={page:this.adv.page,ports:[...this.adv.ports]},Promise.resolve(this.host.memento?.update(C,b)).catch(()=>{}),this.push();let t=e===void 0?void 0:this.cards.get(e);t&&t.watched&&await this.watch(t)}async runAllNow(e){let s=[...this.cards.values()].filter(a=>a.ticked&&a.present&&!a.busy&&a.expo!=="no").sort((a,i)=>a.port-i.port);for(let a of s){if(this.disposed)return;if(a.expo==="unknown"){a.busy=!0;try{await this.setUp(a,!0)}finally{a.busy=!1,this.track(this.reconcile(a,!1))}}}if(s=s.filter(a=>a.expo!=="no"),!s.length)return;if(e==="black"){for(let a of s){if(this.disposed)return;await this.act(a,"black")}return}let t=c(a=>a.kind!=="HiTechnicColorSensor","meters");if(!this.link){for(let a of s){if(this.disposed)return;e==="white"?await this.act(a,"white"):t(a)&&await this.act(a,"auto")}return}let r=new Map;for(let a of s.filter(i=>t(i)&&i.expo==="yes"))r.set(a.chip,[...r.get(a.chip)??[],a]);for(let a of s.filter(i=>(r.get(i.chip)?.length??0)<2||!r.get(i.chip).includes(i))){if(this.disposed)return;e==="white"?await this.act(a,"white"):t(a)&&await this.act(a,"auto")}for(let[a,i]of r)if(!(i.length<2||this.disposed)){for(let o of i)o.busy=!0;this.push();try{let o=[];for(let l of i){let p=await this.auto(l);if(this.disposed)return;p&&o.push({c:l,v:p})}if(!o.length)continue;let d=o.reduce((l,p)=>p.v.gain<l.v.gain?p:l);for(let{c:l,v:p}of o){let g=!0;if(p.gain!==d.v.gain){let h=l.kind==="GestureSensor"?await this.call(l,"gain",[],{colour:d.v.gain}):await this.call(l,"gain",[d.v.gain]);h?.ok||(g=!1,this.say(l,`gain(${d.v.gain}) was refused: ${h?.err??"no answer"}`,"err"))}if(g&&p.integration_time!==d.v.integration_time){let h=await this.call(l,"integration_time",[d.v.integration_time]);h?.ok||(g=!1,this.say(l,`integration_time() was refused: ${h?.err??"no answer"}`,"err"))}if(this.disposed)return;if(g)if(e==="white"){let h=await this.call(l,"calibrate_white",[],{auto:"manual"},3e4);if(this.disposed)return;if(await this.afterStore(l),!h?.ok){this.say(l,`The white was refused: ${h?.err??"no answer"}`,"err");continue}typeof h.value?.noise=="number"&&(l.noise=h.value.noise),l.doneW=!0,l.step==="white"&&(l.step="black"),this.say(l,`Linked (${o.length} \xD7 ${this.host.chipName(a)}): white stored with ${this.settingText(d.v)}, the lowest gain any of them needs, as the port's default.`,"good",`White stored with ${this.settingText(d.v)}, linked.`)}else this.say(l,`Linked (${o.length} \xD7 ${this.host.chipName(a)}): ${this.settingText(d.v)}, the lowest gain any of them needs, applied for now. Calibrate all's 1. Take white (or Take white: selected) stores it.`,"good")}}finally{for(let o of i)o.busy=!1,this.track(this.reconcile(o,!1))}}}release(e){e.held&&(e.held=!1,this.host.hold(e.port,!1))}async close(){if(!this.disposed){this.disposed=!0,this.closed.fire();for(let e of this.subs)e.dispose();try{let e=Date.now()+35e3;for(;this.jobs.size&&Date.now()<e;)await Promise.race([Promise.allSettled([...this.jobs]),new Promise(t=>setTimeout(t,Math.max(0,e-Date.now())))]);let s=this.host.live();for(let t of this.cards.values())s&&(t.watchSent&&await this.host.restoreWatch(t.port).catch(()=>{}),await this.enginesBack(t)),this.release(t);for(let t of this.everHeld)this.host.hold(t,!1)}finally{this.closed.dispose(),this.finish()}}}};c(k,"ColorCalPanel");var v=k;function F(n){return typeof n=="number"?n<10?n.toFixed(2).replace(/0$/,""):n.toFixed(1):"?"}c(F,"fmtMs");function f(n,e=0){return typeof n=="number"?`${n.toFixed(e)} %`:"?"}c(f,"fmtPct");function T(n){return n.replace(/^calibrated ([^(].*) \((white|black) only\)$/,"$2 only, $1")}c(T,"calBrief");function E(n){let e=Array.from({length:24},()=>"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[Math.floor(Math.random()*62)]).join(""),s=["default-src 'none'","style-src 'unsafe-inline'",`script-src 'nonce-${e}'`,...n?[`font-src ${n.cspSource}`]:[]].join("; "),t=n?`@font-face { font-family: 'Jost'; font-style: normal; font-weight: 100 900; font-display: swap; src: url('${n.font}') format('woff2'); }`:"";return`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${s}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Colour calibration</title>
<style>
  ${t}
  /* EVN (CORE) palette: media/theme/evn-palette.json (scripts/test_theme.js checks these) */
  :root {
    --page: #ffffff; --card: #ffffff; --surface: #f4f4f5; --surface2: #eeeeee;
    --line: #eaeaec; --line-strong: #d3d3d3;
    --heading: #111518; --text: #3f4245; --muted: #6d7072;
    --accent: #a8977b; --accent-ink: #7f715c; --accent-deep: #6a5e4c; --on-accent: #ffffff;
    --ok: #5f9e88; --ok-ink: #497968; --danger: #b5493f;
    --ch-r: #c25e4f; --ch-g: #58937f; --ch-b: #3a93a6;
    --font-ui: 'Jost', 'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif;
    --font-data: ui-monospace, 'Cascadia Mono', Consolas, monospace;
  }
  body.vscode-dark, body.vscode-high-contrast:not(.vscode-high-contrast-light) {
    --page: #111518; --card: #171c21; --surface: #1a1f24; --surface2: #22282e;
    --line: #2a3138; --line-strong: #3a424a;
    --heading: #f4f5f6; --text: #d7dade; --muted: #a3a8ad;
    --accent: #c9b99c; --accent-ink: #c9b99c; --accent-deep: #ddd0b8; --on-accent: #111518;
    --ok: #7fbba6; --ok-ink: #7fbba6; --danger: #d8776d;
    --ch-r: #d8776d; --ch-g: #7fbba6; --ch-b: #6cc3d6;
  }
  /* high contrast: the borders in the text colour, as VS Code draws its own */
  body.vscode-high-contrast .card, body.vscode-high-contrast .toolbar, body.vscode-high-contrast .track,
  body.vscode-high-contrast button, body.vscode-high-contrast .seg { border-color: var(--heading); }
  * { box-sizing: border-box; }
  body { background: var(--page); color: var(--text); font-family: var(--font-ui); font-size: 14px; line-height: 1.45;
         letter-spacing: 0.01em; margin: 0; padding: 12px 16px 32px; }
  .wrap { max-width: 1240px; margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
  h1 { font-size: 1.25rem; font-weight: 600; color: var(--heading); margin: 0; }
  h2 { font-size: 1.02rem; font-weight: 600; color: var(--heading); margin: 6px 0 0; }
  .lede { margin: 0; color: var(--muted); max-width: 80ch; font-size: 0.9rem; }
  code, .mono { font-family: var(--font-data); font-size: 0.85em; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 9px 12px; background: var(--surface);
             border: 1px solid var(--line); border-radius: 8px; }
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
  .live { margin-left: auto; font-size: 0.85rem; color: var(--muted); display: flex; align-items: center; gap: 6px; }
  .pulse { width: 8px; height: 8px; border-radius: 50%; background: var(--ok); animation: blink 1s steps(2) infinite; }
  .pulse.off { background: var(--danger); animation: none; }
  @keyframes blink { 50% { opacity: 0.35; } }
  @media (prefers-reduced-motion: reduce) { .pulse { animation: none; } .fill { transition: none !important; } }
  button { font: inherit; font-size: 0.86rem; font-weight: 500; color: var(--heading); background: var(--card);
           border: 1px solid var(--line-strong); border-radius: 6px; padding: 4px 11px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--accent); }
  button.primary { background: var(--accent-ink); color: var(--on-accent); border-color: var(--accent-ink); }
  button.primary:hover:not(:disabled) { background: var(--accent-deep); border-color: var(--accent-deep); }
  button[aria-pressed="true"].toggle { background: var(--accent-ink); color: var(--on-accent); }
  button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  button:disabled { opacity: 0.45; cursor: default; }
  select { font: inherit; font-size: 0.84rem; color: var(--text); background: var(--card); border: 1px solid var(--line-strong); border-radius: 5px; padding: 2px 4px; }
  /* UX-01: the cards fill the width (one column under 2 x 420 px, two from there), each as tall as its content */
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(420px, 100%), 1fr)); gap: 10px; align-items: start; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 10px; display: flex; flex-direction: column; min-width: 0; container-type: inline-size; }
  .card.ticked { border-color: var(--line-strong); }
  .card.gone { opacity: 0.55; }
  .card.focus { outline: 2px solid var(--accent); outline-offset: 2px; }
  /* text before bars (2026-10-20, "text have priority when the panel is narrow"): nothing is cut short with an
   * ellipsis or a line clamp; a header that does not fit wraps (the pill to its own line), and in the row the bars
   * give way first - they shrink, then move under the text (the container query) - while the words keep their width */
  .chead { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; padding: 6px 12px; border-bottom: 1px solid var(--line); min-width: 0; }
  .chead .chip { flex: 1 1 8em; min-width: 0; overflow-wrap: anywhere; }
  .chead label { display: flex; align-items: center; gap: 8px; cursor: pointer; }
  .chead input { accent-color: var(--accent-ink); width: 16px; height: 16px; }
  .port { font-weight: 600; color: var(--heading); }
  .chip { color: var(--muted); font-size: 0.85rem; }
  .pill { margin-left: auto; font-size: 0.76rem; font-weight: 500; letter-spacing: 0.03em; padding: 2px 9px; border-radius: 999px;
          border: 1px solid currentColor; flex: 0 1 auto; min-width: 0; overflow-wrap: anywhere; }
  .pill.ok { color: var(--ok-ink); } .pill.part { color: var(--accent-deep); } .pill.none { color: var(--muted); } .pill.err { color: var(--danger); }
  /* UX-01: one compact row per sensor - a 40 px swatch (never a share of the width), the colour, thin bars, the one
   * action - 70 px tall with four channels. The words take their whole width first (an auto column), the bars what is
   * left but never under 96 px (their labels and values; under it they overlapped the action, review r1 SF-4): a long
   * text wraps at its spaces instead, whole; a card under 460 px puts the bars under the rest */
  .crow { display: grid; grid-template-columns: 40px minmax(min-content, auto) minmax(96px, 1fr) auto; grid-template-areas: "sw seen bars one"; gap: 10px; align-items: center; padding: 8px 12px; }
  @container (max-width: 460px) { .crow { grid-template-columns: 40px minmax(0, 1fr) auto; grid-template-areas: "sw seen one" "bars bars bars"; } }
  .swatch { grid-area: sw; width: 40px; height: 40px; border-radius: 6px; border: 1px solid var(--line-strong); background: var(--surface); transition: background 0.2s; }
  .seen { grid-area: seen; display: flex; flex-direction: column; gap: 2px; min-width: 0; line-height: 1.3; }
  .cname { font-weight: 600; color: var(--heading); font-size: 0.92rem; letter-spacing: 0.04em; overflow-wrap: break-word; }
  .cname small { font-weight: 400; color: var(--muted); letter-spacing: 0; }
  .hsv, .kv { font-family: var(--font-data); font-size: 0.72rem; color: var(--muted); font-variant-numeric: tabular-nums; }
  .seen .hsv { overflow-wrap: break-word; }
  .ticks { font-size: 0.72rem; color: var(--muted); display: flex; gap: 8px; }
  .ticks .on { color: var(--ok-ink); font-weight: 600; }
  .one { grid-area: one; display: flex; flex-direction: column; align-items: flex-end; gap: 3px; }
  button.link { border: 0; background: transparent; padding: 1px 2px; font-size: 0.78rem; color: var(--accent-deep); text-decoration: underline; text-underline-offset: 2px; }
  .bars { grid-area: bars; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .bar { display: grid; grid-template-columns: minmax(12px, auto) minmax(0, 1fr) minmax(34px, auto); align-items: center; gap: 6px; height: 12px; }
  .bar .lab { font-family: var(--font-data); font-size: 0.68rem; color: var(--muted); line-height: 12px; }
  .track { position: relative; height: 6px; background: var(--surface); border-radius: 3px; overflow: hidden; border: 1px solid transparent; }
  .advsee { padding: 8px 12px; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 4px; }
  .guide { padding: 0 12px 8px; font-size: 0.82rem; color: var(--text); }
  .cwarn { padding: 0 12px 6px; font-size: 0.8rem; color: var(--danger); }
  .cwarn:empty, .card.advopen .cwarn { display: none; }
  .fill { position: absolute; inset: 0 auto 0 0; width: 0; border-radius: 3px 0 0 3px; transition: width 0.22s ease-out; }
  .fill.c { background: var(--muted); } .fill.r { background: var(--ch-r); } .fill.g { background: var(--ch-g); } .fill.b { background: var(--ch-b); }
  .clipzone { position: absolute; inset: 0 0 0 95%; background: repeating-linear-gradient(135deg, var(--line-strong) 0 3px, transparent 3px 6px); }
  .bar.clipped .fill { background: var(--danger); }
  .bar.clipped .clipzone { background: repeating-linear-gradient(135deg, var(--danger) 0 3px, transparent 3px 6px); }
  .mark { position: absolute; top: -1px; bottom: -1px; width: 2px; }
  .mark.w { background: var(--heading); } .mark.k { background: var(--accent-ink); }
  .mark.t { width: 0; border-left: 1.5px dashed var(--muted); }
  .bar .val { font-family: var(--font-data); font-size: 0.68rem; line-height: 12px; text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .bar.clipped .val { color: var(--danger); font-weight: 600; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 0.75rem; color: var(--muted); }
  .legend i { display: inline-block; width: 10px; height: 10px; vertical-align: -1px; margin-right: 4px; border-radius: 2px; }
  .legend i.w { background: var(--heading); } .legend i.k { background: var(--accent-ink); } .legend i.t { border: 1px dashed var(--muted); }
  .meters { display: flex; flex-wrap: wrap; gap: 3px 16px; margin-top: 2px; }
  .meters .kv b { color: var(--text); font-weight: 500; }
  .meters .kv.warn b, .meters .kv.warn { color: var(--danger); }
  .expo { padding: 11px 14px; border-top: 1px solid var(--line); background: var(--surface); display: flex; flex-direction: column; gap: 8px; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
  .row > .rl { font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); min-width: 70px; }
  .seg { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--line-strong); border-radius: 6px; overflow: hidden; background: var(--card); }
  .seg button { border: 0; border-radius: 0; border-right: 1px solid var(--line); padding: 3px 10px; font-size: 0.82rem; color: var(--text); background: transparent; }
  .seg button:last-child { border-right: 0; }
  .seg button[aria-pressed="true"] { background: var(--accent-ink); color: var(--on-accent); }
  .seg button.pick { box-shadow: inset 0 -3px 0 var(--accent); }
  .held { font-family: var(--font-data); font-size: 0.82rem; color: var(--heading); display: inline-flex; align-items: center; gap: 5px; }
  .lock { width: 11px; height: 12px; display: inline-block; position: relative; }
  .lock::before { content: ""; position: absolute; left: 1px; right: 1px; bottom: 0; height: 7px; background: var(--accent-ink); border-radius: 1.5px; }
  .lock::after { content: ""; position: absolute; left: 2.5px; right: 2.5px; top: 0; height: 7px; border: 1.6px solid var(--accent-ink); border-bottom: 0; border-radius: 4px 4px 0 0; }
  .preview { font-size: 0.85rem; color: var(--text); }
  .preview b { color: var(--heading); font-weight: 600; }
  .stepper { display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-data); font-size: 0.82rem; }
  .stepper button { padding: 0 8px; }
  .fixed { font-size: 0.85rem; color: var(--muted); }
  .actions { display: flex; flex-wrap: wrap; gap: 7px; padding: 11px 14px; border-top: 1px solid var(--line); align-items: center; }
  /* the message only when there is one (UX-01), whole: clamped to one line (round 2's SF-1, four cards above an
   * 800 px fold) it cut the step's instructions short in a narrow panel (2026-10-20, text first) */
  .msg { padding: 0 12px 8px; font-size: 0.8rem; line-height: 1.4; color: var(--muted); overflow-wrap: anywhere; }
  .msg:empty { display: none; }
  .adv { border-top: 1px dashed var(--line-strong); }
  .gstrip { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; flex: 1 1 0; min-width: 0; }
  .gstrip .gt { font-size: 0.86rem; color: var(--text); }
  .gstrip .gt b { color: var(--heading); }
  .pageadv { display: flex; flex-direction: column; gap: 8px; padding: 9px 12px; background: var(--surface); border: 1px dashed var(--line-strong); border-radius: 8px; }
  .pageadv[hidden] { display: none; }
  .msg.err { color: var(--danger); } .msg.good { color: var(--ok-ink); }
  .check { padding: 10px 14px; border-top: 1px dashed var(--line-strong); display: flex; flex-direction: column; gap: 7px; }
  .check table { border-collapse: collapse; width: 100%; font-size: 0.82rem; }
  .check td, .check th { text-align: left; padding: 3px 8px 3px 0; border-bottom: 1px solid var(--line); vertical-align: middle; }
  th { font-weight: 500; color: var(--muted); font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.06em; }
  .dot { display: inline-block; width: 14px; height: 14px; border-radius: 3px; border: 1px solid var(--line-strong); vertical-align: -2px; }
  .line { font-family: var(--font-data); font-size: 0.8rem; background: var(--surface); border: 1px solid var(--line); border-radius: 5px; padding: 6px 8px; overflow-wrap: anywhere; color: var(--heading); }
  .near { color: var(--danger); }
  .stored { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 4px 14px; display: grid; grid-template-columns: 1fr; }
  @media (min-width: 900px) { .stored { grid-template-columns: 1fr 1fr; column-gap: 24px; } }
  .rec { padding: 9px 0; border-bottom: 1px solid var(--line); min-width: 0; }
  .rec:last-child { border-bottom: 0; }
  .rhead { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 10px; font-size: 0.86rem; color: var(--text); }
  .rhead b { color: var(--heading); font-weight: 600; }
  .rhead span + span::before { content: "\\00b7"; margin-right: 10px; color: var(--muted); }
  .rhead button { margin-left: auto; padding: 1px 10px; }
  .rec dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 2px 12px; margin: 6px 0 0; font-size: 0.8rem; }
  .rec dt { color: var(--muted); font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; align-self: center; }
  .rec dd { margin: 0; color: var(--text); overflow-wrap: anywhere; }
  .empty { color: var(--muted); font-size: 0.88rem; padding: 8px 0; }
  .foot { font-size: 0.8rem; color: var(--muted); max-width: 100ch; margin: 0; }
  .foot.more summary { cursor: pointer; }
</style></head>
<body>
<div class="wrap">
  <div><div class="top"><h1>Colour calibration</h1><span class="live"><span class="pulse" id="pulse" aria-hidden="true"></span><span id="live-text">connecting...</span></span></div>
  <p class="lede">Calibrate all takes the white (metered first, so it never clips), then the black, on every selected sensor. Advanced holds the exposure.</p></div>
  <div class="toolbar" role="toolbar" aria-label="Calibrate all">
    <div class="gstrip" id="gstrip"></div>
    <button id="adv-page" class="link" aria-expanded="false" aria-controls="page-adv">Advanced</button>
  </div>
  <div class="pageadv" id="page-adv" hidden>
    <div class="row" role="toolbar" aria-label="One step on every selected sensor">
      <button id="all-auto">Auto-expose selected</button>
      <button id="all-white">Take white: selected</button>
      <button id="all-black">Take black: selected</button>
      <button id="link" class="toggle" aria-pressed="false" title="Auto-expose and Take white on the selected sensors of one chip pick one common setting: the lowest gain any of them needs">Link sensors</button>
    </div>
    <p class="foot">Bars: % of full scale; the striped end clips (95 % and up). Dark mark: stored white; tan: stored black; dashed: the target.</p>
    <details class="foot more"><summary>The target and the exposure modes</summary>The target is the white's highest allowed level. Shutter priority holds the integration time (the sample rate) and picks the highest gain that keeps the white's brightest channel at or under it (85 % unless you step it); Gain priority holds the gain and lengthens the integration up to it (70 %); Program holds a minimum sample rate; Manual holds both. A program's own <code>gain()</code> / <code>integration_time()</code> lasts for that program only.</details>
  </div>
  <div class="grid" id="grid"><p class="empty" id="none">Looking for colour sensors...</p></div>
  <h2>Stored on the board</h2>
  <div class="stored" id="stored"><p class="empty">Reading the board's colour records...</p></div>
</div>
<script nonce="${e}">
(function () {
  const vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : { postMessage: function () {} };
  const send = (m) => vscode.postMessage(m);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* each chip's shortest and longest integration_time() (the API's own limits): Manual's - and + stop there */
  const IT_RANGE = { ColorSensor: [2.4, 614.4], GestureSensor: [2.78, 711.7], TCS3430: [2.78, 711.7] };
  const num = (x) => { const n = Number(x); return Number.isFinite(n) ? n : 0; };
  const CHANNELS = { ColorSensor: ['C', 'R', 'G', 'B'], GestureSensor: ['C', 'R', 'G', 'B'], TCS3430: ['X', 'Y', 'Z'], HiTechnicColorSensor: ['R', 'G', 'B'] };
  const FILL = { C: 'c', R: 'r', G: 'g', B: 'b', X: 'r', Y: 'g', Z: 'b' };
  /* the level a height / ambient ratio reads: clear, the TCS3430's Y, the HiTechnic's three summed */
  const LEAD = { ColorSensor: 0, GestureSensor: 0, TCS3430: 1 };
  const MODES = [['shutter', 'Shutter priority'], ['gain', 'Gain priority'], ['program', 'Program'], ['manual', 'Manual']];
  const NAMES = [['NONE',0,0,0],['BLACK',0,0,10],['GRAY',0,0,50],['WHITE',0,0,100],['RED',0,100,100],['BROWN',30,100,50],['ORANGE',30,100,100],
    ['YELLOW',60,100,100],['GREEN',120,100,100],['CYAN',180,100,100],['BLUE',240,100,100],['VIOLET',270,100,100],['MAGENTA',300,100,100]];
  const colorName = (c) => { if (!c || typeof c !== 'object') return 'None'; const n = NAMES.find((x) => x[1] === c.h && x[2] === c.s && x[3] === c.v); return n ? n[0] : 'h ' + c.h; };
  const ms = (x) => typeof x === 'number' ? (x < 10 ? x.toFixed(2).replace(/0$/, '') : x.toFixed(1)) : '?';
  // EV against the mode's default target (85 % Shutter / Program, 70 % Gain priority)
  const ev = (t, m) => { const e = Math.log2(t / (m === 'gain' ? 70 : 85)); return (e >= 0 ? '+' : '\\u2212') + Math.abs(e).toFixed(1) + ' EV'; };
  function hsvRgb(h, s, v) {
    s /= 100; v = Math.max(0, v) / 100;
    const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    const t = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return 'rgb(' + t.map((q) => Math.round((q + m) * 255)).join(',') + ')';
  }
  let state = { cards: [], stored: null, live: false, guide: 'white', adv: { page: false, ports: [] } };
  const live = {};      /* port -> the latest live message */

  /* the stored black and white on the bars' scale, % of full scale at the setting in force: exposure()'s own
   * black_levels / white_levels (the firmware converts; nothing here knows a gain table), or a HiTechnic's
   * record, whose 0..255 counts are its scale already */
  function refLevels(card, ex) {
    if (card.kind === 'HiTechnicColorSensor') {
      const cal = card.cal && !card.otherChip ? card.cal : null;
      const pct = (v) => Array.isArray(v) ? v.map((x) => num(x) / 2.55) : null;
      return { black: pct(cal && cal.black), white: pct(cal && cal.white) };
    }
    return { black: Array.isArray(ex.black_levels) ? ex.black_levels.map(num) : null, white: Array.isArray(ex.white_levels) ? ex.white_levels.map(num) : null };
  }

  /* #60: the compact row draws a message's one-line wording when it has one, a card with Advanced open the whole text */
  const isOpen = (port) => !!(state.adv && Array.isArray(state.adv.ports) && state.adv.ports.indexOf(port) >= 0);
  const said = (msg, open) => (!open && msg.brief) || msg.text;

  function cardHtml(c) {
    const id = 'p' + c.port, ch = CHANNELS[c.kind] || [];
    const expo = c.kind !== 'HiTechnicColorSensor';
    /* UX-02: the card's Advanced disclosure, remembered per user (state.adv from the extension) */
    const open = isOpen(c.port);
    const pill = !c.present ? ['none', 'not plugged in'] : c.otherChip ? ['err', 'record of the ' + c.otherChip]
      : c.cal && c.cal.calibrated ? [c.cal.black && c.cal.white ? 'ok' : 'part', c.calText || 'calibrated', open ? '' : c.calBrief] : ['none', c.calText || 'uncalibrated'];
    const what = c.kind + (c.name ? ' \xB7 ' + c.name : '');
    let h = '<div class="chead"><label title="Calibrate all includes the selected sensors"><input type="checkbox" data-set="ticked"' + (c.ticked ? ' checked' : '') + ' aria-label="Include port ' + c.port + ' in Calibrate all"><span class="port">Port ' + c.port + '</span></label>'
      + '<span class="chip" title="' + esc(what) + '">' + esc(what) + '</span>'
      + '<span class="pill ' + pill[0] + '" title="' + esc(pill[1]) + '">' + esc(pill[2] || pill[1]) + '</span></div>';
    const msg = '<div class="msg ' + esc(c.msg.cls) + '" id="msg-' + id + '" role="status" aria-live="polite" title="' + esc(c.msg.text) + '">' + esc(said(c.msg, open)) + '</div>';
    if (c.expo === 'no') {
      return h + '<div class="actions"><button class="primary" data-act="dialogs">Calibrate with dialogs...</button></div>' + msg;
    }
    const busy = c.busy || state.running || !state.live || !c.present ? ' disabled' : '';
    /* UX-01: the compact row - the swatch, what a program sees, thin bars, the one action */
    let bars = '';
    for (const k of ch) {
      bars += '<div class="bar" id="bar-' + id + '-' + k + '"><span class="lab">' + k + '</span><div class="track"><div class="fill ' + FILL[k] + '"></div><div class="clipzone"></div>'
        + (expo ? '<div class="mark t" style="left:' + c.target + '%"></div>' : '') + '<div class="mark k" hidden></div><div class="mark w" hidden></div></div><span class="val">&ndash;</span></div>';
    }
    const full = !!(c.cal && c.cal.calibrated && c.cal.black && c.cal.white && !c.otherChip);
    const one = (c.step === 'white' ? '<button class="primary" data-act="white"' + busy + '>1. Take white</button>'
        : c.step === 'black' ? '<button class="primary" data-act="black"' + busy + '>2. Take black</button>'
        : '<button' + (full ? '' : ' class="primary"') + ' data-act="calibrate"' + busy + ' title="The white, then the black, step by step">Calibrate</button>')
      + '<button class="link" data-adv="' + c.port + '" aria-expanded="' + open + '"' + (open ? ' aria-controls="adv-' + id + '"' : '') + '>' + (open ? 'Hide advanced' : 'Advanced') + '</button>';
    const tick = (on, t) => '<span class="' + (on ? 'on' : '') + '">' + (on ? '&#10003; ' : '&#9675; ') + t + '</span>';
    const ticks = c.step || c.doneW || c.doneB || (c.ticked && state.guide && state.guide !== 'white');
    h += '<div class="crow"><div class="swatch" id="sw-' + id + '"></div><div class="seen"><div class="cname" id="cn-' + id + '">&ndash;</div><div class="hsv" id="hsv-' + id + '"></div>'
      + (ticks ? '<div class="ticks">' + tick(c.doneW, 'white') + tick(c.doneB, 'black') + '</div>' : '') + '</div>'
      + '<div class="bars">' + bars + '</div><div class="one">' + one + '</div></div>'
      + '<div class="cwarn" id="warn-' + id + '"></div>';
    if (c.step) {
      h += '<div class="guide">' + (c.step === 'white' ? '<b>Step 1 of 2.</b> Hold the white sheet under the sensor at the robot&#39;s height, then press <b>1. Take white</b>.'
        : c.kind === 'GestureSensor' ? '<b>Step 2 of 2.</b> Cover the sensor completely (a hand or a black card on it), then press <b>2. Take black</b>.'
        : '<b>Step 2 of 2.</b> A black card at the same height, or nothing in front, then press <b>2. Take black</b>.')
        + ' <button class="link" data-act="calCancel">Cancel</button></div>';
    }
    h += msg;
    if (!open) return h;
    /* UX-02 Advanced: the legend and the meters, the exposure, every other step, the colour check */
    h += '<div class="adv" id="adv-' + id + '"><div class="advsee"><div class="legend"><span><i class="w"></i>stored white</span><span><i class="k"></i>stored black</span>' + (expo ? '<span><i class="t"></i>target</span>' : '') + '</div>'
      + '<div class="meters" id="met-' + id + '"></div></div>';
    if (!expo) {
      h += '<div class="expo"><div class="row"><span class="rl">Exposure</span><span class="fixed">Exposure fixed by the sensor: it has no gain or integration time to set.</span></div></div>';
    } else {
      const ex = c.last || {};
      const manual = c.mode === 'manual', gainHeld = c.mode === 'gain' || manual, shutHeld = c.mode === 'shutter' || manual;
      const busyAny = c.busy || state.running || !state.live || !c.present || c.expo !== 'yes';
      h += '<div class="expo">'
        + '<div class="row"><span class="rl">Mode</span><div class="seg" role="group" aria-label="Exposure mode">'
        + MODES.map((m) => '<button data-set="mode" data-v="' + m[0] + '" aria-pressed="' + (c.mode === m[0]) + '">' + m[1] + '</button>').join('') + '</div>'
        + '<select data-set="scene" aria-label="Scene preset"><option value="">Scene...</option><option value="line">Line follower</option><option value="sorter">Colour sorter</option><option value="room">Room light</option></select></div>'
        + '<div class="row"><span class="rl">Shutter</span>'
        + (manual ? '<span class="stepper"><button data-set="shutter" data-v="-1" aria-label="shorter"' + (num(ex.integration_time) <= (IT_RANGE[c.kind] || [0])[0] + 1e-6 || busyAny ? ' disabled' : '') + '>&minus;</button><span id="it-' + id + '">' + ms(ex.integration_time) + ' ms</span><button data-set="shutter" data-v="1" aria-label="longer"' + (num(ex.integration_time) * 2 > (IT_RANGE[c.kind] || [0, 1e9])[1] + 0.01 || busyAny ? ' disabled' : '') + '>+</button></span>'
          : '<span class="held">' + (shutHeld ? '<span class="lock" role="img" aria-label="held"></span>' : '') + '<span id="it-' + id + '">' + ms(ex.integration_time) + ' ms</span>' + (shutHeld ? '' : ' &middot; auto') + '</span>')
        + '<span class="kv" id="rate-' + id + '"></span>'
        + (c.mode === 'program' ? '<span class="held"><span class="lock" role="img" aria-label="held"></span>min <select data-set="minRate" aria-label="Minimum sample rate">' + [10, 25, 50, 100, 200, 400].map((r) => '<option value="' + r + '"' + (r === c.minRate ? ' selected' : '') + '>' + r + ' /s</option>').join('') + '</select></span>' : '')
        + (c.mode === 'program' || c.mode === 'gain' ? '<label class="kv">anti-flicker <select data-set="flicker" aria-label="Anti-flicker">' + [[0, 'off'], [50, '50 Hz'], [60, '60 Hz']].map((f) => '<option value="' + f[0] + '"' + (f[0] === c.flicker ? ' selected' : '') + '>' + f[1] + '</option>').join('') + '</select></label>' : '')
        + '</div><div class="row"><span class="rl">Gain</span><div class="seg" role="group" aria-label="Gain" id="gains-' + id + '">'
        + (Array.isArray(ex.gains) ? ex.gains : []).map((g) => '<button data-set="gain" data-v="' + num(g) + '" aria-pressed="' + (ex.gain === g) + '"' + (gainHeld && !busyAny ? '' : ' disabled') + '>' + num(g) + '&times;</button>').join('') + '</div>'
        + (gainHeld ? '<span class="held"><span class="lock" role="img" aria-label="held"></span>held</span>' : '<span class="kv">auto</span>') + '</div>'
        + '<div class="row"><span class="rl">Target</span><span class="stepper"><button data-set="target" data-v="' + (c.target - 5) + '" aria-label="lower target"' + (c.target <= 40 ? ' disabled' : '') + '>&#9664;</button>' + c.target + ' %<button data-set="target" data-v="' + (c.target + 5) + '" aria-label="higher target"' + (c.target >= 90 ? ' disabled' : '') + '>&#9654;</button></span>'
        + '<span class="kv">' + ev(c.target, c.mode) + '</span><span class="preview" id="pv-' + id + '"></span></div></div>';
    }
    h += '<div class="actions"><button data-act="white"' + busy + '>Take white</button><button data-act="black"' + busy + '>Take black</button>'
      + (expo ? '<button data-act="auto"' + busy + '>Auto</button>' : '')
      + (expo && c.mode === 'manual' ? '<button data-act="save"' + busy + '>Save as default</button>' : '')
      + '<button data-set="checkOpen" data-v="' + (!c.checkOpen) + '" aria-pressed="' + c.checkOpen + '" class="toggle">Colour check...</button>'
      + (expo ? '<button data-act="gains"' + busy + '>Measure gain steps</button>' : '')
      + '<button data-act="clear"' + busy + '>Clear</button></div>';
    if (c.checkOpen) {
      h += '<div class="check"><div class="row"><span class="rl">Colour check</span><span class="fixed">Show the sensor each colour the program looks for, at the robot\\'s height, and add it.</span></div>';
      if (c.check.length) {
        h += '<table><tr><th></th><th>hsv()</th><th>color()</th><th>match</th><th>nearest entry</th><th></th></tr>';
        c.check.forEach((e, i) => {
          let near = '', dmin = 999;
          c.check.forEach((o, j) => { if (j === i) return; const dh = Math.min(Math.abs(o.h - e.h), 360 - Math.abs(o.h - e.h)); const d = Math.max(dh, Math.abs(o.s - e.s), Math.abs(o.v - e.v)); if (d < dmin) { dmin = d; near = 'entry ' + (j + 1) + ': \\u0394h ' + dh + ', \\u0394s ' + Math.abs(o.s - e.s) + ', \\u0394v ' + Math.abs(o.v - e.v); } });
          h += '<tr><td><span class="dot" style="background:' + hsvRgb(num(e.h), num(e.s), num(e.v)) + '"></span> ' + (i + 1) + '</td><td class="mono">h ' + num(e.h) + ' s ' + num(e.s) + ' v ' + num(e.v) + '</td><td>' + esc(e.name)
            + '</td><td class="mono">' + (e.conf == null ? '&ndash;' : Math.round(e.conf * 100) + ' %') + '</td><td class="mono' + (dmin < 15 ? ' near' : '') + '">' + (near || '&ndash;') + (dmin < 15 ? ' (close: the matcher may confuse them)' : '') + '</td>'
            + '<td><button data-act="checkDrop:' + i + '" aria-label="remove">&times;</button></td></tr>';
        });
        h += '</table><div class="line" id="line-' + id + '">' + esc(c.checkLine) + '</div>';
      }
      h += '<div class="row"><button data-act="checkAdd"' + busy + '>Add what it sees</button><button data-act="checkCopy"' + (c.check.length ? '' : ' disabled') + '>Copy the detectable_colors line</button>'
        + '<button data-act="checkClear"' + (c.check.length ? '' : ' disabled') + '>Clear the list</button></div></div>';
    }
    return h + '</div>';
  }

  /* one block per record: a heading line (port, chip, date, state, Clear) and a labelled two-column grid, so
   * nothing needs a sideways scroll in a narrow editor column */
  function storedHtml() {
    if (state.stored === null) return '<p class="empty">' + (state.storedErr ? 'Could not read the records: ' + esc(state.storedErr) : state.live ? 'Reading the board\\'s colour records...' : 'The live console is not connected.') + '</p>';
    if (!state.stored.length) return '<p class="empty">No colour records on the board.</p>';
    const ref = (v) => Array.isArray(v) ? v.map((x) => { const n = num(x); return Math.abs(n) >= 100 ? Math.round(n) : n.toFixed(1); }).join(' / ') : '&ndash;';
    let h = '';
    for (const r of state.stored) {
      const port = num(r.port);
      if (r.err) { h += '<div class="rec" data-port="' + port + '"><div class="rhead"><b>Port ' + port + '</b> &middot; ' + esc(r.err) + '</div></div>'; continue; }
      const x = r.exposure;
      const st = r.pending ? 'pending (a motor is driving)' : r.stored ? 'stored' : 'not in flash';
      h += '<div class="rec" data-port="' + port + '"><div class="rhead"><b>Port ' + port + '</b><span>' + esc(r.chipName || r.chip || '') + '</span><span>'
        + esc(r.date || 'date unknown') + '</span><span>' + st + (r.error ? ': ' + esc(r.error) : '') + '</span>'
        + (r.clearable ? '<button data-clear="' + port + '">Clear</button>' : '') + '</div><dl>'
        + '<dt>Black</dt><dd class="mono">' + ref(r.black) + '</dd><dt>White</dt><dd class="mono">' + ref(r.white) + '</dd>'
        + '<dt>Exposure</dt><dd class="mono">' + (x ? num(x.gain) + '&times; &middot; ' + ms(num(x.integration_time)) + ' ms' + (x.mode ? ' (' + esc(x.mode) + ')' : '') : 'chip default') + '</dd>'
        + '<dt>Gain steps</dt><dd class="mono">' + (Array.isArray(r.gain_steps) ? r.gain_steps.map((q) => num(q).toFixed(2)).join(' / ') : 'nominal') + '</dd></dl></div>';
    }
    return h;
  }

  /* which cards are on screen (2026-10-20): the extension watches only those, so sixteen sensors cost the board the
   * few in view; a page without an IntersectionObserver (the headless checks) reports nothing and is watched whole */
  const onScreen = new Set();
  let sentVis = '', visTimer = 0;
  const seer = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => {
    for (const e of es) { const p = Number(e.target.dataset.port); if (e.isIntersecting) onScreen.add(p); else onScreen.delete(p); }
    reportVisible();
  }, { rootMargin: '120px 0px' }) : null;
  function reportVisible() {
    clearTimeout(visTimer);
    visTimer = setTimeout(() => {
      const ports = [...onScreen].sort((a, b) => a - b), k = ports.join(',');
      if (k === sentVis) return;
      sentVis = k;
      send({ type: 'visible', ports });
    }, 150);
  }

  /* the title line and the toolbar: what depends on every card (the selection, the guide) */
  function drawBar() {
    $('live-text').textContent = state.live ? state.cards.length + ' sensor' + (state.cards.length === 1 ? '' : 's') + ' \\u00b7 ' + state.rate : 'not connected: the panel resumes with the live console';
    $('pulse').classList.toggle('off', !state.live);
    $('link').setAttribute('aria-pressed', String(!!state.link));
    for (const b of ['all-auto', 'all-white', 'all-black', 'link']) $(b).disabled = !!state.running || !state.live || !state.cards.some((c) => c.ticked && c.present);
    /* UX-02 one click: Calibrate all, step 1 (the white) then step 2 (the black), each the toolbar's own run */
    const sel = state.cards.filter((c) => c.ticked && c.present && c.expo !== 'no');
    const off = state.running || !state.live || !sel.length ? ' disabled' : '';
    const g = state.guide || 'white';
    /* round 2: the gesture sensor's own case (SF-4, the card's and the firmware's words), Link sensors named while on
       (SF-3: it changes what Take white stores), and done with a tick only when every selected sensor has both (SF-2) */
    const gest = sel.some((c) => c.kind === 'GestureSensor');
    const linked = state.link ? '<span class="gt"><b>Linked:</b> one common setting per chip (Advanced).</span>' : '';
    const both = sel.filter((c) => c.doneW && c.doneB).length;
    $('gstrip').innerHTML = g === 'white'
      ? '<span class="gt"><b>Step 1 of 2.</b> A white sheet under every selected sensor' + (gest ? ' (a gesture sensor: a few cm in front, in the room light)' : '') + '.</span>' + linked + '<button class="primary" id="g-white"' + off + ' title="Calibrate all: hold the sheet at the robot&#39;s height">1. Take white</button>'
      : g === 'black'
      ? '<span class="gt"><b>Step 2 of 2.</b> A black card under each, or nothing in front' + (gest ? ' (a gesture sensor: cover it completely, a hand or a black card on it)' : '') + '.</span><button class="primary" id="g-black"' + off + '>2. Take black</button><button class="link" id="g-again"' + (state.running ? ' disabled' : '') + '>Back to step 1</button>'
      : '<span class="gt">' + (both === sel.length && both > 0 ? '<b>&#10003; Calibrated:</b> ' + both + ' of ' + sel.length + ' selected sensor' + (sel.length === 1 ? '' : 's') + ' stored the white and the black.'
        : '<b>Calibrated ' + both + ' of ' + sel.length + '.</b> Each card says why the rest did not store; calibrate them again, or one by one with their Calibrate.') + '</span><button class="link" id="g-again"' + (state.running ? ' disabled' : '') + '>Calibrate again</button>';
    const pageOpen = !!(state.adv && state.adv.page);
    $('page-adv').hidden = !pageOpen;
    $('adv-page').setAttribute('aria-expanded', String(pageOpen));
    $('adv-page').textContent = pageOpen ? 'Hide advanced' : 'Advanced';
  }

  /* one card, made the first time (and observed for the screen) */
  function drawCard(c) {
    let el = $('card-p' + c.port);
    if (!el) {
      el = document.createElement('section'); el.className = 'card'; el.id = 'card-p' + c.port; el.dataset.port = String(c.port); $('grid').appendChild(el);
      if (seer) seer.observe(el);
    }
    el.innerHTML = cardHtml(c);
    el.classList.toggle('ticked', !!c.ticked);
    el.classList.toggle('gone', !c.present);
    el.classList.toggle('advopen', isOpen(c.port));
    if (live[c.port]) paint(c, live[c.port]);
  }

  function draw() {
    drawBar();
    const grid = $('grid');
    const keep = new Set();
    for (const c of state.cards) { keep.add('card-p' + c.port); drawCard(c); }
    for (const el of [...grid.querySelectorAll('section.card')]) if (!keep.has(el.id)) {
      if (seer) { seer.unobserve(el); onScreen.delete(Number(el.dataset.port)); reportVisible(); }
      el.remove();
    }
    const none = $('none'); if (none) none.hidden = state.cards.length > 0;
    if (none && !state.cards.length) none.textContent = state.live ? 'No colour sensor on the board: plug one into an I2C port.' : 'The live console is not connected.';
    [...grid.querySelectorAll('section.card')].sort((a, b) => a.dataset.port - b.dataset.port).forEach((el) => grid.appendChild(el));
    $('stored').innerHTML = storedHtml();
    if (state.focus) {
      const el = $('card-p' + state.focus);
      if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('focus'); setTimeout(() => el.classList.remove('focus'), 1600); }
      state.focus = undefined;              /* once: a local redraw (an Advanced toggle) does not scroll again */
    }
  }

  /* one live message on its card: the bars, the marks, what the program sees, the meters, the preview */
  function paint(c, m) {
    const id = 'p' + c.port, ex = m.expo, ch = CHANNELS[c.kind] || [];
    if (ex && typeof ex === 'object' && Array.isArray(ex.levels)) {
      const refs = refLevels(c, ex), white = refs.white, black = refs.black;
      ch.forEach((k, i) => {
        const bar = $('bar-' + id + '-' + k); if (!bar) return;
        const pct = ex.levels[i];
        const clipped = typeof pct === 'number' && (pct >= 95 || (ex.saturated && pct >= Math.max.apply(null, ex.levels) - 0.01));
        bar.classList.toggle('clipped', !!clipped);
        bar.querySelector('.fill').style.width = Math.max(0, Math.min(100, pct || 0)) + '%';
        bar.querySelector('.val').textContent = typeof pct !== 'number' ? '\\u2013' : pct >= 99.9 ? 'CLIP' : pct.toFixed(0) + ' %';
        const wm = bar.querySelector('.mark.w'), km = bar.querySelector('.mark.k');
        const wp = white && typeof white[i] === 'number' ? white[i] : null, kp = black && typeof black[i] === 'number' ? black[i] : null;
        wm.hidden = wp == null; km.hidden = kp == null;
        if (wp != null) wm.style.left = Math.min(99.5, wp) + '%';
        if (kp != null) km.style.left = Math.min(99.5, kp) + '%';
      });
      const meters = [];
      let warn = '';
      /* the height match: the level now as % of the calibrated white (100 % = the height it was taken at) */
      /* both on the same scale (% of full scale now): the lead channel - clear, the TCS3430's Y - or a HiTechnic's three summed */
      const lead = (v) => c.kind === 'HiTechnicColorSensor' ? v.reduce((q, x) => q + num(x), 0) : num(v[LEAD[c.kind]]);
      if (white && lead(white) > 0) {
        meters.push('<span class="kv">' + (c.kind === 'GestureSensor' ? 'level' : 'height') + ' <b>' + Math.round(lead(ex.levels) / lead(white) * 100) + ' %</b> of the white' + (ex.saturated ? ' (clipped: more)' : '') + '</span>');
      }
      /* ambient / flare: the black as a share of the white (room light reaching a sensor lit by its own LED) */
      if (white && black && c.kind !== 'GestureSensor') {
        const amb = lead(white) > 0 ? lead(black) / lead(white) * 100 : 0;
        if (amb > 10) warn = 'Ambient ' + amb.toFixed(1) + ' % of the white: room light reaches the sensor - shade it, or lower it toward the surface.';
        meters.push('<span class="kv' + (amb > 10 ? ' warn' : '') + '">ambient <b>' + amb.toFixed(1) + ' %</b> of the white' + (amb > 10 ? ': room light reaches the sensor - shade it, or lower it toward the surface' : '') + '</span>');
      }
      if (typeof c.noise === 'number') meters.push('<span class="kv">noise <b>' + c.noise.toFixed(1) + ' %</b> of the white</span>');
      if (c.kind !== 'HiTechnicColorSensor') {
        meters.push(ex.default ? '<span class="kv">default <b>' + num(ex.default.gain) + '&times; &middot; ' + ms(num(ex.default.integration_time)) + ' ms</b>' + (ex.default.mode ? ' (' + esc(ex.default.mode) + ')' : '') + '</span>' : '<span class="kv">default <b>the chip\\'s own</b></span>');
        meters.push('<span class="kv">gain steps <b>' + (Array.isArray(ex.gain_steps) ? 'measured' : 'nominal') + '</b></span>');
      }
      const met = $('met-' + id); if (met) met.innerHTML = meters.join('');
      /* the compact row's one line of warning (Advanced shows it among the meters) */
      const wn = $('warn-' + id); if (wn) wn.textContent = warn;
      const it = $('it-' + id); if (it && typeof ex.integration_time === 'number') it.textContent = ms(ex.integration_time) + ' ms';
      const rate = $('rate-' + id); if (rate && typeof ex.rate === 'number') rate.textContent = Math.round(ex.rate) + ' samples/s';
      const gs = $('gains-' + id);
      if (gs) gs.querySelectorAll('button').forEach((b) => {
        const g = Number(b.dataset.v);
        b.setAttribute('aria-pressed', String(ex.gain === g));
        b.classList.toggle('pick', !!(ex.auto && ex.auto.gain === g && ex.gain !== g));
      });
      const pv = $('pv-' + id);
      if (pv) {
        const a = ex.auto;
        const top = Math.max.apply(null, ex.levels);
        if (c.mode === 'manual' || !a) pv.innerHTML = 'brightest channel at <b>' + (ex.saturated ? 'clip' : top.toFixed(0) + ' %') + '</b>';
        else if (a.error) pv.innerHTML = '<b>Auto would refuse:</b> ' + esc(a.error);
        else if (a.level == null) pv.innerHTML = 'clipped: auto would step down to <b>' + num(a.gain) + '&times;</b> first and read again';
        else pv.innerHTML = 'Auto would pick <b>' + num(a.gain) + '&times; &middot; ' + ms(num(a.integration_time)) + ' ms</b>' + (typeof a.rate === 'number' ? ' (' + Math.round(a.rate) + ' /s)' : '') + ', the target in front at ' + num(a.level).toFixed(0) + ' %';
      }
    } else if (m.expoErr) {
      const met = $('met-' + id); if (met) met.textContent = m.expoErr;
      const wn = $('warn-' + id); if (wn) wn.textContent = m.expoErr;
    }
    const sw = $('sw-' + id), cn = $('cn-' + id), hs = $('hsv-' + id);
    if (m.hsv && typeof m.hsv === 'object' && sw) {
      sw.style.background = hsvRgb(m.hsv.h, m.hsv.s, m.hsv.v);
      hs.textContent = 'h ' + m.hsv.h + '  s ' + m.hsv.s + '  v ' + m.hsv.v + (c.cal && c.cal.calibrated && !c.otherChip ? '' : '  (uncalibrated)');
    } else if (hs && m.hsvErr) { hs.textContent = m.hsvErr; }
    if (cn && Array.isArray(m.match)) {
      cn.textContent = colorName(m.match[0]) + ' ';
      const sm = document.createElement('small'); sm.textContent = typeof m.match[1] === 'number' ? Math.round(m.match[1] * 100) + ' % match' : '';
      cn.appendChild(sm);
    }
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t || t.disabled) return;
    if (t.id === 'all-auto') return send({ type: 'all', act: 'auto' });
    if (t.id === 'all-white') return send({ type: 'all', act: 'white' });
    if (t.id === 'all-black') return send({ type: 'all', act: 'black' });
    if (t.id === 'link') return send({ type: 'link', on: t.getAttribute('aria-pressed') !== 'true' });
    if (t.dataset.clear) return send({ type: 'act', port: Number(t.dataset.clear), act: 'clear' });
    /* UX-02: Calibrate all's steps are the toolbar's own runs; the Advanced disclosures open at once and are remembered */
    if (t.id === 'g-white') return send({ type: 'all', act: 'white' });
    if (t.id === 'g-black') return send({ type: 'all', act: 'black' });
    if (t.id === 'g-again') return send({ type: 'guide' });
    if (t.id === 'adv-page') {
      const open = !(state.adv && state.adv.page);
      state.adv = { page: open, ports: (state.adv && state.adv.ports) || [] };
      draw();
      return send({ type: 'adv', open });
    }
    if (t.dataset.adv) {
      const port = Number(t.dataset.adv), ports = ((state.adv && state.adv.ports) || []).filter((p) => p !== port);
      const open = t.getAttribute('aria-expanded') !== 'true';
      if (open) ports.push(port);
      state.adv = { page: !!(state.adv && state.adv.page), ports };
      draw();
      return send({ type: 'adv', port, open });
    }
    const card = t.closest('section.card'); if (!card) return;
    const port = Number(card.dataset.port);
    if (t.dataset.act) return send({ type: 'act', port, act: t.dataset.act });
    if (t.dataset.set) {
      const v = t.dataset.v;
      send({ type: 'set', port, key: t.dataset.set, value: t.dataset.set === 'mode' ? v : t.dataset.set === 'checkOpen' ? v === 'true' : Number(v) });
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target, card = t.closest && t.closest('section.card'); if (!card || !t.dataset.set) return;
    const port = Number(card.dataset.port);
    if (t.dataset.set === 'ticked') return send({ type: 'set', port, key: 'ticked', value: t.checked });
    send({ type: 'set', port, key: t.dataset.set, value: t.dataset.set === 'scene' ? t.value : Number(t.value) });
  });
  window.addEventListener('message', (e) => {
    const m = e.data; if (!m || typeof m !== 'object') return;
    if (m.type === 'state') { state = m; draw(); }
    else if (m.type === 'card' && m.card) {
      /* one card changed: it alone is drawn again (and the toolbar, which counts the selection) */
      const i = state.cards.findIndex((x) => x.port === m.card.port);
      if (i >= 0) { state.cards[i] = m.card; drawBar(); drawCard(m.card); }
    }
    else if (m.type === 'live') { live[m.port] = m; const c = state.cards.find((x) => x.port === m.port); if (c) paint(c, m); }
    else if (m.type === 'msg') {
      const c = state.cards.find((x) => x.port === m.port); if (c) c.msg = { text: m.text, cls: m.cls, brief: m.brief };
      const el = $('msg-p' + m.port); if (el) { el.textContent = said(m, isOpen(m.port)); el.title = m.text; el.className = 'msg' + (m.cls ? ' ' + m.cls : ''); }
    }
    else if (m.type === 'focus') { state.focus = m.port; const el = $('card-p' + m.port); if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('focus'); setTimeout(() => el.classList.remove('focus'), 1600); } }
  });
  send({ type: 'ready', observes: !!seer });
})();
</script>
</body></html>`}c(E,"colorCalHtml");
