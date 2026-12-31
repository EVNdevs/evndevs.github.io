"use strict";(()=>{var tr=Object.create;var Te=Object.defineProperty;var rr=Object.getOwnPropertyDescriptor;var nr=Object.getOwnPropertyNames;var sr=Object.getPrototypeOf,ar=Object.prototype.hasOwnProperty;var s=(e,t)=>Te(e,"name",{value:t,configurable:!0}),R=(e=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(e,{get:(t,n)=>(typeof require<"u"?require:t)[n]}):e)(function(e){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+e+'" is not supported')});var or=(e,t,n,l)=>{if(t&&typeof t=="object"||typeof t=="function")for(let a of nr(t))!ar.call(e,a)&&a!==n&&Te(e,a,{get:()=>t[a],enumerable:!(l=rr(t,a))||l.enumerable});return e};var z=(e,t,n)=>(n=e!=null?tr(sr(e)):{},or(t||!e||!e.__esModule?Te(n,"default",{value:e,enumerable:!0}):n,e));var Ve="https://evn-notebook.invalid/pyodide/",me=class extends Error{static{s(this,"NetworkBlocked")}constructor(t){super(`NetworkBlocked: ${t} is blocked: the notebook makes no network requests`),this.name="NetworkBlocked"}toString(){return this.message}},ir=["fetch","XMLHttpRequest","WebSocket","EventSource","WebTransport","importScripts","Worker","SharedWorker","FontFace","WebSocketStream"],He=["caches","indexedDB","BroadcastChannel","webkitRequestFileSystem","webkitRequestFileSystemSync","webkitResolveLocalFileSystemURL","webkitResolveLocalFileSystemSyncURL"],Ye=["storage","storageBuckets","locks","serviceWorker","webkitTemporaryStorage","webkitPersistentStorage","serial","usb","hid"],Qe=s(e=>String(e&&typeof e=="object"&&"url"in e?e.url:e),"urlOf");function he(e,t){let n=s(function(l){throw new me(t&&l!==void 0?`${e}(${Qe(l)})`:e)},"f");return Object.defineProperty(n,"name",{value:e}),n}s(he,"blocker");function Ze(){let e={};for(let t of ir)e[t]=he(t,t!=="XMLHttpRequest");return e}s(Ze,"blockingStubs");var Xe=s(e=>new Error(`Python does not start here: ${e.join(", ")} could not be closed to its programs. Update the browser, or use another`),"notClosed");function et(e){let t={},n,l=Ze(),a=s(c=>{let S=typeof c.body=="string"||c.body instanceof Uint8Array?c.body:new Uint8Array(c.body);return new Response(S,{status:200,headers:{"Content-Type":c.type}})},"respond"),o=s(function(S){let T=Qe(S);if(T.startsWith(Ve)){let C=T.slice(Ve.length),U=t[C];if(U)return Promise.resolve(a(U));let N=n?.(C);if(N)return N.then(a)}throw new me(`fetch(${T})`)},"fetch"),i=[];for(let c=Object.getPrototypeOf(e);c&&c!==Object.prototype;c=Object.getPrototypeOf(c))i.push(c);let _=s((c,S,T)=>{try{Object.defineProperty(c,S,{value:T,writable:!1,configurable:!1,enumerable:!1})}catch{try{c[S]=T}catch{}}},"defineOn"),g=s((c,S)=>{_(e,c,S);for(let T of i)Object.prototype.hasOwnProperty.call(T,c)&&_(T,c,S)},"define"),k=s((c,S,T)=>{let C=Object.getOwnPropertyDescriptor(c,S);if(C)try{return C.get?C.get.call(T):C.value}catch{return}},"valueOn"),x=typeof e.importScripts=="function"?e.importScripts.bind(e):void 0;g("fetch",o);for(let c of["XMLHttpRequest","WebSocket","EventSource","WebTransport","Worker","SharedWorker","FontFace","WebSocketStream"])g(c,l[c]);if("fonts"in e){let c={add:he("fonts.add",!1),load:he("fonts.load",!1),check:s(()=>!1,"check")};g("fonts",c)}for(let c of He)c in e&&g(c,void 0);let w=e.navigator,E=[];for(let c=w;c&&c!==Object.prototype;c=Object.getPrototypeOf(c))E.push(c);for(let c of Ye)if(!(!w||!(c in w)))for(let S of E)(S===w||Object.prototype.hasOwnProperty.call(S,c))&&_(S,c,void 0);let O=[...He.filter(c=>[e,...i].some(S=>k(S,c,e)!==void 0)),...Ye.filter(c=>E.some(S=>k(S,c,w)!==void 0)).map(c=>`navigator.${c}`),...["fetch","XMLHttpRequest","WebSocket","Worker"].filter(c=>e[c]!==(c==="fetch"?o:l[c]))];if(O.length)throw Xe(O);return{serve(c){Object.assign(t,c)},provide(c){n=c},closeImportScripts(){if(!x)return;g("importScripts",l.importScripts);let c=e.URL;if(c&&"createObjectURL"in c){let S=he("URL.createObjectURL",!1);if(_(c,"createObjectURL",S),c.createObjectURL!==S)throw Xe(["URL.createObjectURL"])}},importScripts:x}}s(et,"installNetworkGuard");function tt(e){let t=["setTimeout","clearTimeout","setInterval","clearInterval","queueMicrotask","Array","Object","Date","WeakRef","Math","JSON","console","eval","Promise","Error","TypeError","RangeError","Symbol","Number","String","Boolean","BigInt","Map","Set","WeakMap","Reflect","Proxy","ArrayBuffer","DataView","Int8Array","Uint8Array","Uint8ClampedArray","Int16Array","Uint16Array","Int32Array","Uint32Array","Float32Array","Float64Array","BigInt64Array","BigUint64Array","TextEncoder","TextDecoder","FinalizationRegistry","AbortController","AbortSignal","Headers","Request","Response","Blob","URL","performance","structuredClone","isNaN","isFinite","parseInt","parseFloat"],n={};for(let l of t)e[l]!==void 0&&(n[l]=typeof e[l]=="function"&&/^[a-z]/.test(l)&&l!=="eval"?e[l].bind(e):e[l]);return Object.assign(n,Ze()),n}s(tt,"jsGlobals");var Q=et(globalThis);var lr=Object.defineProperty,m=s((e,t)=>lr(e,"name",{value:t,configurable:!0}),"o"),nt=(e=>typeof R<"u"?R:typeof Proxy<"u"?new Proxy(e,{get:s((t,n)=>(typeof R<"u"?R:t)[n],"get")}):e)(function(e){if(typeof R<"u")return R.apply(this,arguments);throw Error('Dynamic require of "'+e+'" is not supported')}),dr=(()=>{for(var e=new Uint8Array(128),t=0;t<64;t++)e[t<26?t+65:t<52?t+71:t<62?t-4:t*4-205]=t;return n=>{for(var l=n.length,a=new Uint8Array((l-(n[l-1]=="=")-(n[l-2]=="="))*3/4|0),o=0,i=0;o<l;){var _=e[n.charCodeAt(o++)],g=e[n.charCodeAt(o++)],k=e[n.charCodeAt(o++)],x=e[n.charCodeAt(o++)];a[i++]=_<<2|g>>4,a[i++]=g<<4|k>>2,a[i++]=k<<6|x}return a}})();function st(e){return!isNaN(parseFloat(e))&&isFinite(e)}s(st,"se");m(st,"_isNumber");function G(e){return e.charAt(0).toUpperCase()+e.substring(1)}s(G,"S");m(G,"_capitalize");function ge(e){return function(){return this[e]}}s(ge,"L");m(ge,"_getter");var Z=["isConstructor","isEval","isNative","isToplevel"],ee=["columnNumber","lineNumber"],te=["fileName","functionName","source"],cr=["args"],pr=["evalOrigin"],_e=Z.concat(ee,te,cr,pr);function D(e){if(e)for(var t=0;t<_e.length;t++)e[_e[t]]!==void 0&&this["set"+G(_e[t])](e[_e[t]])}s(D,"p");m(D,"StackFrame");D.prototype={getArgs:m(function(){return this.args},"getArgs"),setArgs:m(function(e){if(Object.prototype.toString.call(e)!=="[object Array]")throw new TypeError("Args must be an Array");this.args=e},"setArgs"),getEvalOrigin:m(function(){return this.evalOrigin},"getEvalOrigin"),setEvalOrigin:m(function(e){if(e instanceof D)this.evalOrigin=e;else if(e instanceof Object)this.evalOrigin=new D(e);else throw new TypeError("Eval Origin must be an Object or StackFrame")},"setEvalOrigin"),toString:m(function(){var e=this.getFileName()||"",t=this.getLineNumber()||"",n=this.getColumnNumber()||"",l=this.getFunctionName()||"";return this.getIsEval()?e?"[eval] ("+e+":"+t+":"+n+")":"[eval]:"+t+":"+n:l?l+" ("+e+":"+t+":"+n+")":e+":"+t+":"+n},"toString")};D.fromString=m(function(e){var t=e.indexOf("("),n=e.lastIndexOf(")"),l=e.substring(0,t),a=e.substring(t+1,n).split(","),o=e.substring(n+1);if(o.indexOf("@")===0)var i=/@(.+?)(?::(\d+))?(?::(\d+))?$/.exec(o,""),_=i[1],g=i[2],k=i[3];return new D({functionName:l,args:a||void 0,fileName:_,lineNumber:g||void 0,columnNumber:k||void 0})},"StackFrame$$fromString");for(J=0;J<Z.length;J++)D.prototype["get"+G(Z[J])]=ge(Z[J]),D.prototype["set"+G(Z[J])]=(function(e){return function(t){this[e]=!!t}})(Z[J]);var J;for(V=0;V<ee.length;V++)D.prototype["get"+G(ee[V])]=ge(ee[V]),D.prototype["set"+G(ee[V])]=(function(e){return function(t){if(!st(t))throw new TypeError(e+" must be a Number");this[e]=Number(t)}})(ee[V]);var V;for(H=0;H<te.length;H++)D.prototype["get"+G(te[H])]=ge(te[H]),D.prototype["set"+G(te[H])]=(function(e){return function(t){this[e]=String(t)}})(te[H]);var H,Ie=D;function at(){var e=/^\s*at .*(\S+:\d+|\(native\))/m,t=/^(eval@)?(\[native code])?$/;return{parse:m(function(n){if(n.stack&&n.stack.match(e))return this.parseV8OrIE(n);if(n.stack)return this.parseFFOrSafari(n);throw new Error("Cannot parse given Error object")},"ErrorStackParser$$parse"),extractLocation:m(function(n){if(n.indexOf(":")===-1)return[n];var l=/(.+?)(?::(\d+))?(?::(\d+))?$/,a=l.exec(n.replace(/[()]/g,""));return[a[1],a[2]||void 0,a[3]||void 0]},"ErrorStackParser$$extractLocation"),parseV8OrIE:m(function(n){var l=n.stack.split(`
`).filter(function(a){return!!a.match(e)},this);return l.map(function(a){a.indexOf("(eval ")>-1&&(a=a.replace(/eval code/g,"eval").replace(/(\(eval at [^()]*)|(,.*$)/g,""));var o=a.replace(/^\s+/,"").replace(/\(eval code/g,"(").replace(/^.*?\s+/,""),i=o.match(/ (\(.+\)$)/);o=i?o.replace(i[0],""):o;var _=this.extractLocation(i?i[1]:o),g=i&&o||void 0,k=["eval","<anonymous>"].indexOf(_[0])>-1?void 0:_[0];return new Ie({functionName:g,fileName:k,lineNumber:_[1],columnNumber:_[2],source:a})},this)},"ErrorStackParser$$parseV8OrIE"),parseFFOrSafari:m(function(n){var l=n.stack.split(`
`).filter(function(a){return!a.match(t)},this);return l.map(function(a){if(a.indexOf(" > eval")>-1&&(a=a.replace(/ line (\d+)(?: > eval line \d+)* > eval:\d+:\d+/g,":$1")),a.indexOf("@")===-1&&a.indexOf(":")===-1)return new Ie({functionName:a});var o=/((.*".+"[^@]*)?[^@]*)(?:@)/,i=a.match(o),_=i&&i[1]?i[1]:void 0,g=this.extractLocation(a.replace(o,""));return new Ie({functionName:_,fileName:g[0],lineNumber:g[1],columnNumber:g[2],source:a})},this)},"ErrorStackParser$$parseFFOrSafari")}}s(at,"le");m(at,"ErrorStackParser");var ur=new at,fr=ur,q=typeof process=="object"&&typeof process.versions=="object"&&typeof process.versions.node=="string"&&!process.browser,ot=q&&typeof module<"u"&&typeof module.exports<"u"&&typeof nt<"u"&&typeof __dirname<"u",hr=q&&!ot,Or=typeof globalThis.Bun<"u",mr=typeof Deno<"u",it=!q&&!mr,_r=it&&typeof window=="object"&&typeof document=="object"&&typeof document.createElement=="function"&&"sessionStorage"in window&&typeof importScripts!="function",gr=it&&typeof importScripts=="function"&&typeof self=="object",Br=typeof navigator=="object"&&typeof navigator.userAgent=="string"&&navigator.userAgent.indexOf("Chrome")==-1&&navigator.userAgent.indexOf("Safari")>-1,ye=typeof read=="function"&&typeof load=="function",lt,Ce,dt,rt,Re;async function Oe(){if(!q||(lt=(await import("node:url")).default,rt=await import("node:fs"),Re=await import("node:fs/promises"),dt=(await import("node:vm")).default,Ce=await import("node:path"),Be=Ce.sep,typeof nt<"u"))return;let e=rt,t=await import("node:crypto"),n=await import("ws"),l=await import("node:child_process"),a={fs:e,crypto:t,ws:n,child_process:l};globalThis.require=function(o){return a[o]}}s(Oe,"C");m(Oe,"initNodeModules");function ct(e,t){return Ce.resolve(t||".",e)}s(ct,"fe");m(ct,"node_resolvePath");function pt(e,t){return t===void 0&&(t=location),new URL(e,t).toString()}s(pt,"me");m(pt,"browser_resolvePath");var ie;q?ie=ct:ye?ie=m(e=>e,"resolvePath"):ie=pt;var Be;q||(Be="/");function ut(e,t){return e.startsWith("file://")&&(e=e.slice(7)),e.includes("://")?{response:fetch(e)}:{binary:Re.readFile(e).then(n=>new Uint8Array(n.buffer,n.byteOffset,n.byteLength))}}s(ut,"pe");m(ut,"node_getBinaryResponse");function ft(e,t){if(e.startsWith("file://")&&(e=e.slice(7)),e.includes("://"))throw new Error("Shell cannot fetch urls");return{binary:Promise.resolve(new Uint8Array(readbuffer(e)))}}s(ft,"ge");m(ft,"shell_getBinaryResponse");function ht(e,t){let n=new URL(e,location);return{response:fetch(n,t?{integrity:t}:{})}}s(ht,"ye");m(ht,"browser_getBinaryResponse");var le;q?le=ut:ye?le=ft:le=ht;async function mt(e,t){let{response:n,binary:l}=le(e,t);if(l)return l;let a=await n;if(!a.ok)throw new Error(`Failed to load '${e}': request failed.`);return new Uint8Array(await a.arrayBuffer())}s(mt,"K");m(mt,"loadBinaryFile");var ae;if(_r)ae=m(async e=>await import(e),"loadScript");else if(gr)ae=m(async e=>{try{globalThis.importScripts(e)}catch(t){if(t instanceof TypeError)await import(e);else throw t}},"loadScript");else if(q)ae=_t;else if(ye)ae=load;else throw new Error("Cannot determine runtime environment");async function _t(e){e.startsWith("file://")&&(e=e.slice(7)),e.includes("://")?dt.runInThisContext(await(await fetch(e)).text()):await import(lt.pathToFileURL(e).href)}s(_t,"be");m(_t,"nodeLoadScript");async function gt(e){if(q){await Oe();let t=await Re.readFile(e,{encoding:"utf8"});return JSON.parse(t)}else if(ye){let t=read(e);return JSON.parse(t)}else return await(await fetch(e)).json()}s(gt,"G");m(gt,"loadLockFile");async function yt(){if(ot)return __dirname;let e;try{throw new Error}catch(l){e=l}let t=fr.parse(e)[0].fileName;if(q&&!t.startsWith("file://")&&(t=`file://${t}`),hr){let l=await import("node:path");return(await import("node:url")).fileURLToPath(l.dirname(t))}let n=t.lastIndexOf(Be);if(n===-1)throw new Error("Could not extract indexURL path from pyodide module location");return t.slice(0,n)}s(yt,"X");m(yt,"calculateDirname");function bt(e){return e.substring(0,e.lastIndexOf("/")+1)||globalThis.location?.toString()||"."}s(bt,"Q");m(bt,"calculateInstallBaseUrl");function wt(e){let t=e.FS,n=e.FS.filesystems.MEMFS,l=e.PATH,a={DIR_MODE:16895,FILE_MODE:33279,mount:m(function(o){if(!o.opts.fileSystemHandle)throw new Error("opts.fileSystemHandle is required");return n.mount.apply(null,arguments)},"mount"),syncfs:m(async(o,i,_)=>{try{let g=a.getLocalSet(o),k=await a.getRemoteSet(o),x=i?k:g,w=i?g:k;await a.reconcile(o,x,w),_(null)}catch(g){_(g)}},"syncfs"),getLocalSet:m(o=>{let i=Object.create(null);function _(x){return x!=="."&&x!==".."}s(_,"c"),m(_,"isRealDir");function g(x){return w=>l.join2(x,w)}s(g,"l"),m(g,"toAbsolute");let k=t.readdir(o.mountpoint).filter(_).map(g(o.mountpoint));for(;k.length;){let x=k.pop(),w=t.stat(x);t.isDir(w.mode)&&k.push.apply(k,t.readdir(x).filter(_).map(g(x))),i[x]={timestamp:w.mtime,mode:w.mode}}return{type:"local",entries:i}},"getLocalSet"),getRemoteSet:m(async o=>{let i=Object.create(null),_=await yr(o.opts.fileSystemHandle);for(let[g,k]of _)g!=="."&&(i[l.join2(o.mountpoint,g)]={timestamp:k.kind==="file"?new Date((await k.getFile()).lastModified):new Date,mode:k.kind==="file"?a.FILE_MODE:a.DIR_MODE});return{type:"remote",entries:i,handles:_}},"getRemoteSet"),loadLocalEntry:m(o=>{let i=t.lookupPath(o).node,_=t.stat(o);if(t.isDir(_.mode))return{timestamp:_.mtime,mode:_.mode};if(t.isFile(_.mode))return i.contents=n.getFileDataAsTypedArray(i),{timestamp:_.mtime,mode:_.mode,contents:i.contents};throw new Error("node type not supported")},"loadLocalEntry"),storeLocalEntry:m((o,i)=>{if(t.isDir(i.mode))t.mkdirTree(o,i.mode);else if(t.isFile(i.mode))t.writeFile(o,i.contents,{canOwn:!0});else throw new Error("node type not supported");t.chmod(o,i.mode),t.utime(o,i.timestamp,i.timestamp)},"storeLocalEntry"),removeLocalEntry:m(o=>{var i=t.stat(o);t.isDir(i.mode)?t.rmdir(o):t.isFile(i.mode)&&t.unlink(o)},"removeLocalEntry"),loadRemoteEntry:m(async o=>{if(o.kind==="file"){let i=await o.getFile();return{contents:new Uint8Array(await i.arrayBuffer()),mode:a.FILE_MODE,timestamp:new Date(i.lastModified)}}else{if(o.kind==="directory")return{mode:a.DIR_MODE,timestamp:new Date};throw new Error("unknown kind: "+o.kind)}},"loadRemoteEntry"),storeRemoteEntry:m(async(o,i,_)=>{let g=o.get(l.dirname(i)),k=t.isFile(_.mode)?await g.getFileHandle(l.basename(i),{create:!0}):await g.getDirectoryHandle(l.basename(i),{create:!0});if(k.kind==="file"){let x=await k.createWritable();await x.write(_.contents),await x.close()}o.set(i,k)},"storeRemoteEntry"),removeRemoteEntry:m(async(o,i)=>{await o.get(l.dirname(i)).removeEntry(l.basename(i)),o.delete(i)},"removeRemoteEntry"),reconcile:m(async(o,i,_)=>{let g=0,k=[];Object.keys(i.entries).forEach(function(E){let O=i.entries[E],c=_.entries[E];(!c||t.isFile(O.mode)&&O.timestamp.getTime()>c.timestamp.getTime())&&(k.push(E),g++)}),k.sort();let x=[];if(Object.keys(_.entries).forEach(function(E){i.entries[E]||(x.push(E),g++)}),x.sort().reverse(),!g)return;let w=i.type==="remote"?i.handles:_.handles;for(let E of k){let O=l.normalize(E.replace(o.mountpoint,"/")).substring(1);if(_.type==="local"){let c=w.get(O),S=await a.loadRemoteEntry(c);a.storeLocalEntry(E,S)}else{let c=a.loadLocalEntry(E);await a.storeRemoteEntry(w,O,c)}}for(let E of x)if(_.type==="local")a.removeLocalEntry(E);else{let O=l.normalize(E.replace(o.mountpoint,"/")).substring(1);await a.removeRemoteEntry(w,O)}},"reconcile")};e.FS.filesystems.NATIVEFS_ASYNC=a}s(wt,"Z");m(wt,"initializeNativeFS");var yr=m(async e=>{let t=[];async function n(a){for await(let o of a.values())t.push(o),o.kind==="directory"&&await n(o)}s(n,"r"),m(n,"collect"),await n(e);let l=new Map;l.set(".",e);for(let a of t){let o=(await e.resolve(a)).join("/");l.set(o,a)}return l},"getFsHandles"),br=dr("AGFzbQEAAAABDANfAGAAAW9gAW8BfwMDAgECByECD2NyZWF0ZV9zZW50aW5lbAAAC2lzX3NlbnRpbmVsAAEKEwIHAPsBAPsbCwkAIAD7GvsUAAs="),wr=(async function(){if(!(globalThis.navigator&&(/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&typeof navigator.maxTouchPoints<"u"&&navigator.maxTouchPoints>1)))try{let e=await WebAssembly.compile(br);return await WebAssembly.instantiate(e)}catch(e){if(e instanceof WebAssembly.CompileError)return;throw e}})();async function kt(){let e=await wr;if(e)return e.exports;let t=Symbol("error marker");return{create_sentinel:m(()=>t,"create_sentinel"),is_sentinel:m(n=>n===t,"is_sentinel")}}s(kt,"te");m(kt,"getSentinelImport");function vt(e){let t={noImageDecoding:!0,noAudioDecoding:!0,noWasmDecoding:!1,preRun:Pt(e),print:e.stdout,printErr:e.stderr,onExit(n){t.exitCode=n},thisProgram:e._sysExecutable,arguments:e.args,API:{config:e},locateFile:m(n=>e.indexURL+n,"locateFile"),instantiateWasm:jt(e.indexURL)};return t}s(vt,"ne");m(vt,"createSettings");function xt(e){return function(t){let n="/";try{t.FS.mkdirTree(e)}catch(l){console.error(`Error occurred while making a home directory '${e}':`),console.error(l),console.error(`Using '${n}' for a home directory instead`),e=n}t.FS.chdir(e)}}s(xt,"we");m(xt,"createHomeDirectory");function St(e){return function(t){Object.assign(t.ENV,e)}}s(St,"Ee");m(St,"setEnvironment");function Nt(e){return e?[async t=>{t.addRunDependency("fsInitHook");try{await e(t.FS,{sitePackages:t.API.sitePackages})}finally{t.removeRunDependency("fsInitHook")}}]:[]}s(Nt,"Pe");m(Nt,"callFsInitHook");function Et(e){let t=e.HEAPU32[e._Py_Version>>>2],n=t>>>24&255,l=t>>>16&255,a=t>>>8&255;return[n,l,a]}s(Et,"ke");m(Et,"computeVersionTuple");function At(e){let t=mt(e);return async n=>{n.API.pyVersionTuple=Et(n);let[l,a]=n.API.pyVersionTuple;n.FS.mkdirTree("/lib"),n.API.sitePackages=`/lib/python${l}.${a}/site-packages`,n.FS.mkdirTree(n.API.sitePackages),n.addRunDependency("install-stdlib");try{let o=await t;n.FS.writeFile(`/lib/python${l}${a}.zip`,o)}catch(o){console.error("Error occurred while installing the standard library:"),console.error(o)}finally{n.removeRunDependency("install-stdlib")}}}s(At,"Ie");m(At,"installStdlib");function Pt(e){let t;return e.stdLibURL!=null?t=e.stdLibURL:t=e.indexURL+"python_stdlib.zip",[At(t),xt(e.env.HOME),St(e.env),wt,...Nt(e.fsInit)]}s(Pt,"Ne");m(Pt,"getFileSystemInitializationFuncs");function jt(e){if(typeof WasmOffsetConverter<"u")return;let{binary:t,response:n}=le(e+"pyodide.asm.wasm"),l=kt();return function(a,o){return(async function(){a.sentinel=await l;try{let i;n?i=await WebAssembly.instantiateStreaming(n,a):i=await WebAssembly.instantiate(await t,a);let{instance:_,module:g}=i;o(_,g)}catch(i){console.warn("wasm instantiation failed!"),console.warn(i)}})(),{}}}s(jt,"Fe");m(jt,"getInstantiateWasmFunc");var kr="0.28.3";function oe(e){return e===void 0||e.endsWith("/")?e:e+"/"}s(oe,"_");m(oe,"withTrailingSlash");var Fe=kr;async function Me(e={}){if(e.lockFileContents&&e.lockFileURL)throw new Error("Can't pass both lockFileContents and lockFileURL");await Oe();let t=e.indexURL||await yt();t=oe(ie(t));let n=e;if(n.packageBaseUrl=oe(n.packageBaseUrl),n.cdnUrl=oe(n.packageBaseUrl??`https://cdn.jsdelivr.net/pyodide/v${Fe}/full/`),!e.lockFileContents){let w=e.lockFileURL??t+"pyodide-lock.json";n.lockFileContents=gt(w),n.packageBaseUrl??=bt(w)}n.indexURL=t,n.packageCacheDir&&(n.packageCacheDir=oe(ie(n.packageCacheDir)));let l={fullStdLib:!1,jsglobals:globalThis,stdin:globalThis.prompt?globalThis.prompt:void 0,args:[],env:{},packages:[],packageCacheDir:n.packageBaseUrl,enableRunUntilComplete:!0,checkAPIVersion:!0,BUILD_ID:"cc7a4bb4c6f36f12592fef0934292b5fddb0e313ca5dc4a5a9519bb7610c67e3"},a=Object.assign(l,n);a.env.HOME??="/home/pyodide",a.env.PYTHONINSPECT??="1";let o=vt(a),i=o.API;if(i.lockFilePromise=Promise.resolve(n.lockFileContents),typeof _createPyodideModule!="function"){let w=`${a.indexURL}pyodide.asm.js`;await ae(w)}let _;if(e._loadSnapshot){let w=await e._loadSnapshot;ArrayBuffer.isView(w)?_=w:_=new Uint8Array(w),o.noInitialRun=!0,o.INITIAL_MEMORY=_.length}let g=await _createPyodideModule(o);if(o.exitCode!==void 0)throw new g.ExitStatus(o.exitCode);if(e.pyproxyToStringRepr&&i.setPyProxyToStringMethod(!0),e.convertNullToNone&&i.setCompatNullToNone(!0),i.version!==Fe&&a.checkAPIVersion)throw new Error(`Pyodide version does not match: '${Fe}' <==> '${i.version}'. If you updated the Pyodide version, make sure you also updated the 'indexURL' parameter passed to loadPyodide.`);g.locateFile=w=>{throw w.endsWith(".so")?new Error(`Failed to find dynamic library "${w}"`):new Error(`Unexpected call to locateFile("${w}")`)};let k;_&&(k=i.restoreSnapshot(_));let x=i.finalizeBootstrap(k,e._snapshotDeserializer);return i.sys.path.insert(0,""),i._pyodide.set_excepthook(),await i.packageIndexReady,i.initializeStreams(a.stdin,a.stdout,a.stderr),x}s(Me,"at");m(Me,"loadPyodide");var Tt=String.raw`
import sys, os, builtins, linecache, traceback, importlib.util, json as _json
# a worker has no page to draw on (§3.7): Matplotlib's agg backend, set before any learner cell can import it
os.environ['MPLBACKEND'] = 'agg'
# review nb3_r1 S2: plt.show() under agg warns "FigureCanvasAgg is non-interactive"; the notebook shows every open
# figure after the cell, as Jupyter's inline backend does, so show() is quiet here
import warnings as _warnings
_warnings.filterwarnings('ignore', message='FigureCanvasAgg is non-interactive')
# the probe machinery's own modules (§3.8 "Isolation"), captured here before any learner cell, from the standard
# library: a learner's json.py, copy.py or random.py in the working folder cannot change a probe's reply
import io as _io, contextlib as _contextlib, copy as _copy, base64 as _base64, math as _math, random as _random
import gc as _gc
# the worker's own routes (kernelWorker.ts): mask() defers a Stop's SIGINT until the worker takes control back;
# unmask() puts the real signal buffer back (run()'s first step, a call starting masked: lane todo-ext-a-1204p);
# resume() puts it back unless a Stop is waiting in it (then True, and the mask kept: after a package load, extide-c-1204p)
import _evn_nb_host as _host
from pyodide.code import eval_code as _eval_code, eval_code_async as _eval_code_async, find_imports as _find_imports
# a KeyboardInterrupt that leaves an event-loop callback (webloop's run_handle re-raises it into JavaScript's timer, an
# uncaught error that ends a Node worker: the kernel restarted, the learner's variables lost) is let go there (lane
# extide-c-1204p, review nbres-1203o r1 S3): a task it reached already holds it as its exception, so run()'s promise
# rejects with it and the worker replies KeyboardInterrupt (kernelWorker.ts). The task keeps the exception and its
# traceback (asyncio's Future holds its own copy of it), so the frames it was raised through stay held with the task:
# the kernel's own frames only (run() catches one raised in a cell's frames). Pyodide 0.28.3's WebLoop calls this
# attribute, with no arguments, inside its except clause
def _ki_let_go():
    pass
try:
    import asyncio as _asyncio
    _loop = _asyncio.get_event_loop()
    if hasattr(_loop, '_keyboard_interrupt_handler'):
        _loop._keyboard_interrupt_handler = _ki_let_go
    del _loop
except BaseException:
    pass

# Invariant (review tools-follow-nb r3 S1, lane nb-restore): no learner code runs under the mask (_restore, the replies)
# through what a learner can rebind; the routes still open are listed at run()'s invariant comment. The kernel shares
# builtins, os, random and json with the learner, who can rebind their functions, so what it calls under the mask is
# bound here, before any learner cell: this module's functions read a private copy of builtins (a learner's builtins.any
# = hook, or a deleted builtins.any: review tools-follow-nb r1 N1); os.chdir / os.getcwd; random's state read and put
# back through the C base class (random.setstate is Python: it looks up super and sets gauss_next by attribute); and
# json's C encoder (json.dumps / JSONEncoder are Python, and read isinstance from builtins). _restore also reads no
# attribute of a learner object and calls no key's __hash__ (_restore_dict, review nb-restore r1 S1); a key a learner
# gave the same hash as another key in a dict still has its __eq__ called on a lookup there (review nb-restore r2 S1),
# and an audit hook still sees the os.chdir of a probe that moved the folder (lane nb-kernel). What can still run
# learner code after the mask is listed at run()'s invariant comment
__builtins__ = dict(builtins.__dict__)
_chdir, _getcwd = os.chdir, os.getcwd
# the dicts _restore works on, read here (review nb-restore r1 N1: a learner can swap a shared module's class, so a later
# sys.path / sys.modules read could run its __getattribute__): sys.modules is the interpreter's own dict
_MODULES, _BUILTINS, _SYS = sys.modules, builtins.__dict__, sys.__dict__
_BUILTIN_NAMES = frozenset(_BUILTINS)    # the names Python itself gives, before any learner cell (probe_rule)
# _probe's masked lines read sys's dict and a bound sys.exception, not through sys's class (review nb-restore r2 N1)
_exception = sys.exception
# list's own C methods, which call no override of a learner's list subclass (review nb-restore r1 N4)
_list_copy, _list_setitem, _ALL = list.copy, list.__setitem__, slice(None)
import _random as _random_c
_RNG = _random._inst                              # the instance random.random() and the module's functions draw from
_RNG_DICT = _RNG.__dict__                         # its gauss_next lives here
_rng_get, _rng_set = _random_c.Random.getstate, _random_c.Random.setstate
from _json import make_encoder as _c_make_encoder, encode_basestring_ascii as _c_encode_ascii
from itertools import islice as _islice
# _frames_text's parts, bound here (lane nbwin): the record class and formatter traceback prints with, linecache's two
# calls extract_tb makes, and the repeat cutoff of traceback's StackSummary.format (CPython's _RECURSIVE_CUTOFF, 3)
_FrameSummary, _format_list = traceback.FrameSummary, traceback.format_list
_lazycache, _checkcache = linecache.lazycache, linecache.checkcache
_CUTOFF = 3
_dict_get = dict.get                              # dict's own C get: a learner dict subclass's overrides are never called
_ABSENT = object()


def _lazy_globals(g):
    """the module globals linecache.lazycache reads, taken from a frame's f_globals in C (lane nbres-1203o, review
    nbstr-1203o r1 S1). f_globals is a dict or a learner dict subclass (exec takes one), whose own __len__,
    __contains__, get and __getitem__ lazycache would call, after the mask on run()'s cut path. Only the three names it
    reads are copied, through dict.get (C), into an exact dict; __name__ as an exact str (''.join), as None when it is
    not a str (lazycache then names the module by __spec__.name, as it does for a falsy __name__; review nbres-1203o r1
    N1: a learner object there would have its __bool__ called), and left out when absent (lazycache then registers no
    loader, as before). __spec__ and __loader__ are handed on as they are: a learner module that sets its own is the
    route run()'s invariant comment lists"""
    d = {'__spec__': _dict_get(g, '__spec__'), '__loader__': _dict_get(g, '__loader__')}
    name = _dict_get(g, '__name__', _ABSENT)
    if name is not _ABSENT:
        d['__name__'] = ''.join((name,)) if issubclass(type(name), str) else None
    return d
_TYPE_MRO = type.__dict__['__mro__'].__get__
_TYPE_DICT = type.__dict__['__dict__'].__get__
_SLOT = type(int.__dict__['__index__'])           # a C slot wrapper (int's, NumPy's), never a learner function
from operator import index as _index
_INT_INDEX = int.__index__                        # an int's own value as an exact int (an int subclass's too)


def _tb_limit():
    """sys.tracebacklimit as extract_tb uses it (review nbwin r1 F2, r2 F1): None when unset; else the int islice reads
    from it, negative as 0. An int or int subclass (a bool as 0 / 1) gives its own value, as PyNumber_Index takes it,
    with no __index__ called (one a learner subclass defines is ignored, as in CPython). Another type's __index__ is
    called only when it is C (the first class in the type's MRO that defines it holds a slot wrapper: a NumPy integer's,
    by reading; no row loads NumPy), so no learner code runs; a learner-defined __index__, or a value with none or one
    that fails (extract_tb would raise), is ignored: no cap"""
    limit = _SYS.get('tracebacklimit')
    if limit is None:
        return None
    mro = _TYPE_MRO(type(limit))
    is_int = False
    for c in mro:
        if c is int:                       # identity (review nbwin r3): int in mro compares with ==, which would run a
            is_int = True                  # learner metaclass's __eq__ after the mask
            break
    if is_int:
        limit = _INT_INDEX(limit)
        return 0 if limit < 0 else limit
    for c in mro:
        d = _TYPE_DICT(c)
        if '__index__' in d:
            if type(d['__index__']) is not _SLOT:
                return None
            try:
                limit = _index(limit)          # an exact int (PyNumber_Index copies an int subclass)
            except Exception:
                return None                    # a C slot that refuses this value (int.__index__ bound on another class)
            return 0 if limit < 0 else limit
    return None


def _enc_default(o):
    raise TypeError('not JSON serializable')


def _dumps(o):
    """json.dumps(o) (its separators, ASCII and NaN rules) in C only: the C encoder, a fresh circular-check dict"""
    return ''.join(_c_make_encoder({}, _enc_default, _c_encode_ascii, None, ': ', ', ', False, False, True)(o, 0))

import sysconfig as _sysconfig
# where loadPackage installs the notebook packages (NB-3; sysconfig gives '//lib/...', which normpath keeps): their modules
# are never dropped after a probe (_restore)
_SITE = tuple(sorted(set('/' + os.path.normpath(p).lstrip('/') + '/' for p in (_sysconfig.get_paths()['purelib'], _sysconfig.get_paths()['platlib']))))


def _package_module(m):
    f = getattr(m, '__file__', None)
    return isinstance(f, str) and f.startswith(_SITE)


# BCAM-3 (docs/design/BCAM.md §3.4): in the browser IDE a JPEG reaches Python as pixels the browser decoded, as on the
# desktop, so a program prints the page's numbers (Pyodide's OpenCV decodes JPEG differently: 3.2 % of G10.1's pixels).
# The worker decodes the folder's .jpg files before a run that imports cv2 (_host.jpeg_prepare, kernelWorker.ts), keyed
# by the bytes' sha256; cv2.imdecode and cv2.imread are wrapped once the wheel's cv2 is imported (_evn_wrap_cv2). A JPEG
# with the default IMREAD_COLOR gets the browser's pixels; anything else, and any bytes the browser cannot decode, falls
# through to OpenCV's own decoder. A JPEG not in the cache (one the program made) is decoded on demand under JSPI
# (run_sync); without JSPI OpenCV decodes it and one line says its numbers may differ. Bound here, before any cell
import hashlib as _hashlib
try:
    from pyodide.ffi import to_js as _to_js, run_sync as _run_sync, can_run_sync as _can_run_sync
except ImportError:                                  # an older Pyodide: no on-demand decode
    _to_js = _run_sync = _can_run_sync = None
_JPEG_SOI = b'\xff\xd8\xff'
_JPEG_NOTE = ("Note: this browser cannot decode a JPEG while your program runs (one it made, one past the 64 MB "
              "of pictures decoded before the run, or one the browser could not read), so OpenCV decodes it: its "
              "numbers may differ a little from the desktop's.\n")
_JPEG_STATE = {'noted': False}


def _jpeg_pixels(b):
    """the browser's decode of JPEG bytes b as an (h, w, 3) BGR uint8 array, or None (OpenCV then decodes them)"""
    f = _host.jpeg_get(_hashlib.sha256(b).hexdigest())
    if f is None:
        if _can_run_sync is not None and _can_run_sync():
            f = _run_sync(_host.jpeg_decode(_to_js(b)))
        elif not _JPEG_STATE['noted']:
            _JPEG_STATE['noted'] = True
            sys.stdout.write(_JPEG_NOTE)
    if f is None:
        return None
    import numpy as _np
    a = _np.empty((int(f.h), int(f.w), 3), _np.uint8)
    f.bgr.assign_to(a)
    return a


def _evn_wrap_cv2(cv2):
    """cv2.imdecode / cv2.imread take a JPEG's pixels from the browser's decode (IMREAD_COLOR only); once per module"""
    if getattr(cv2.imdecode, '_evn_browser_jpeg', False):
        return
    imdecode, imread, color = cv2.imdecode, cv2.imread, cv2.IMREAD_COLOR

    def _flags(args, kw, default):
        # the flags of a call OpenCV would take as (x, flags) - positional or flags= - else None: any other call (and a
        # flags value that is no integer) goes to OpenCV as it was made, so its own errors are the learner's (review
        # bcam_r2_slices C-N1: imdecode(buf) raises cv2.error, not a TypeError of ours)
        if not args and not kw:
            f = default
        elif len(args) == 1 and not kw:
            f = args[0]
        elif not args and list(kw) == ['flags']:
            f = kw['flags']
        else:
            return None
        try:
            return _index(f)
        except Exception:
            return None

    def _imdecode(buf, *args, **kw):
        if _flags(args, kw, None) == color:
            try:
                import numpy as _np
                if isinstance(buf, _np.ndarray) and buf.dtype == _np.uint8 and buf.size > 3:
                    b = buf.tobytes()
                    if b[:3] == _JPEG_SOI:
                        px = _jpeg_pixels(b)
                        if px is not None:
                            return px
            except KeyboardInterrupt:
                raise
            except Exception:
                pass
        return imdecode(buf, *args, **kw)

    def _imread(filename, *args, **kw):
        if _flags(args, kw, color) == color:
            try:
                fn = os.fspath(filename)
                if isinstance(fn, str):              # OpenCV takes no bytes file name (C-N1)
                    with open(fn, 'rb') as fh:
                        b = fh.read(3)
                        if b == _JPEG_SOI:
                            px = _jpeg_pixels(b + fh.read())
                            if px is not None:
                                return px
            except KeyboardInterrupt:
                raise
            except Exception:
                pass
        return imread(filename, *args, **kw)

    for f, g in ((_imdecode, imdecode), (_imread, imread)):
        f._evn_browser_jpeg = True
        f.__name__, f.__qualname__, f.__doc__ = g.__name__, g.__name__, g.__doc__
    cv2.imdecode, cv2.imread = _imdecode, _imread


# BCAM-3 (docs/design/BCAM.md §4, §5.2): a PC program in the browser IDE. Under JSPI it can pause (run_sync), and its
# pauses are where the worker's messages are handled: input() waits for the learner's line from the output view,
# time.sleep waits without spinning, cv2.waitKey waits for a key pressed in the view, and a Stop ends each pause with
# KeyboardInterrupt (the cooperative stop: the program's finally blocks and the copy-out run). Without JSPI, input()
# refuses with one line, time.sleep is Pyodide's own, and cv2.waitKey returns -1 at once
_PC_INPUT_NO_JSPI = ("input() needs a browser that can pause a running program (JSPI), and this one cannot: put the "
                     "value in the program instead, or use the lesson's saved frame files.")
import time as _time
_SLEEP0 = _time.sleep


def _pc_can_pause():
    return _can_run_sync is not None and _can_run_sync()


def _pc_resume(v=None):
    """after a pause: a Stop pressed meanwhile raises KeyboardInterrupt here"""
    if _host.stopping():
        raise KeyboardInterrupt
    return v


def _pc_input(prompt=''):
    if not _pc_can_pause():
        raise RuntimeError(_PC_INPUT_NO_JSPI)
    p = str(prompt)
    sys.stdout.write(p)
    sys.stdout.flush()
    line = _pc_resume(_run_sync(_host.ask_input(p)))
    if line is None:
        raise EOFError('EOF when reading a line')
    return str(line)


def _pc_sleep(secs):
    # CPython's own checks (review bcam_rA_runtime N2): a float, else an integer (operator.index's TypeError for a
    # string); NaN and a negative length are ValueError, one past C's time range OverflowError
    import operator as _operator
    s = float(secs) if isinstance(secs, float) else float(_operator.index(secs))
    if s != s:
        raise ValueError('Invalid value NaN (not a number)')
    if s < 0:
        raise ValueError('sleep length must be non-negative')
    if s > 9.2e9:
        raise OverflowError('timestamp too large to convert to C _PyTime_t')
    if not _pc_can_pause():
        return _SLEEP0(s)
    _run_sync(_host.sleep(s * 1000.0))
    _pc_resume()


def _evn_gui_cv2(cv2):
    """cv2's window calls draw in the PC program's output view (one picture a window name); once per module"""
    if getattr(cv2.imshow, '_evn_view', False):
        return
    imencode = cv2.imencode

    def imshow(winname, mat):
        import numpy as _np
        a = _np.asarray(mat)
        # as OpenCV's own imshow: 16-bit divided by 256, floating point scaled by 255 and rounded (its saturate_cast;
        # review bcam_rA_runtime N1)
        if a.dtype in (_np.uint16, _np.int16):
            a = (a.astype(_np.int32) // 256).clip(0, 255).astype(_np.uint8)
        elif a.dtype.kind == 'f':
            a = _np.rint(a * 255.0).clip(0, 255).astype(_np.uint8)
        elif a.dtype == _np.bool_:
            a = a.astype(_np.uint8) * 255
        ok, buf = imencode('.png', a)
        if not ok:
            raise cv2.error('imshow: this picture cannot be shown')
        _host.show(str(winname), _to_js(buf.tobytes()))

    def waitKey(delay=0):
        d = _index(delay)
        if not _pc_can_pause():
            return -1
        return int(_pc_resume(_run_sync(_host.wait_key(d if d > 0 else 0))))

    def pollKey():
        if not _pc_can_pause():
            return -1
        return int(_pc_resume(_run_sync(_host.wait_key(-1))))

    def destroyWindow(winname):
        _host.show(str(winname), None)

    def destroyAllWindows():
        _host.show('', None)

    def _none(*args, **kw):
        return None

    for f, n in ((imshow, 'imshow'), (waitKey, 'waitKey'), (pollKey, 'pollKey'), (destroyWindow, 'destroyWindow'),
                 (destroyAllWindows, 'destroyAllWindows')):
        f._evn_view = True
        f.__name__ = f.__qualname__ = n
        setattr(cv2, n, f)
    for n in ('namedWindow', 'resizeWindow', 'moveWindow', 'setWindowTitle', 'startWindowThread'):
        if hasattr(cv2, n):
            setattr(cv2, n, _none)


# the interpreter's own library (review nb3_r2 R2-S1): the standard library (its zip, lib/python3.13, lib-dynload) and
# site-packages, read here before any learner cell can change sys.path
_LIB = tuple(sorted(set('/' + os.path.normpath(p).lstrip('/') + '/' for p in
                        [_sysconfig.get_paths()[k] for k in ('stdlib', 'platstdlib', 'purelib', 'platlib')]
                        + [q for q in sys.path if q.startswith('/lib/')])))


def _library_module(m):
    """a module of the interpreter's own library: built in, frozen, or read from under _LIB (a namespace package: every
    folder of it under _LIB). Anything else - a learner's file anywhere, a module made in a cell, a namespace package in
    the learner's folders - is not"""
    spec = getattr(m, '__spec__', None)
    origin = getattr(spec, 'origin', None) if spec is not None else getattr(m, '__file__', None)
    if origin in ('built-in', 'frozen'):
        return True
    if isinstance(origin, str):
        return origin.startswith(_LIB)
    locs = list(getattr(spec, 'submodule_search_locations', None) or []) if spec is not None else []
    return bool(locs) and all(isinstance(q, str) and q.startswith(_LIB) for q in locs)


# ---- figures (§3.7, NB-3) ------------------------------------------------------------------------------------------
_FIG_ROWS = 2000           # a series' rows in the data table; a longer one is stated as cut


def _num(v):
    """a value for the alt text: 4 significant figures"""
    try:
        f = float(v)
    except (TypeError, ValueError):
        return str(v)
    if f != f:
        return 'nan'
    if _math.isinf(f):
        return 'infinity' if f > 0 else 'minus infinity'
    return '{:.4g}'.format(f)


def _cell(v):
    """a value for the data table: exact (repr), whole numbers without a point, nan as an empty cell"""
    try:
        f = float(v)
    except (TypeError, ValueError):
        t = str(v)
        return '"' + t.replace('"', '""') + '"' if (',' in t or '"' in t or '\n' in t) else t
    if f != f:
        return ''
    if f.is_integer() and abs(f) < 1e15:
        return str(int(f))
    return repr(f)


def _py(o):
    """review nb3_r1 B1: every value bound for the reply as a plain Python value - a NumPy scalar (int32 heights on
    wasm32, bool, float32) as its Python number, a tuple or array as a list, nan and infinity as None (the client's
    JSON.parse refuses NaN)"""
    if o is None or isinstance(o, bool):
        return o
    if isinstance(o, str):
        return ''.join((o,))        # an exact str: a learner str subclass (a title) dies here, unmasked (nb-restore r1 S1)
    if isinstance(o, dict):
        return {''.join((str(k),)): _py(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [_py(v) for v in o]
    item = getattr(o, 'item', None)
    if callable(item) and getattr(o, 'ndim', 1) == 0:
        o = item()
        if isinstance(o, str):
            return ''.join((o,))    # an exact str (review nb-restore r2 N3: an item() that gives a learner str subclass)
        if isinstance(o, bool) or o is None:
            return o
    if hasattr(o, 'tolist'):
        return _py(o.tolist())
    if isinstance(o, int):
        return int(o)
    try:
        f = float(o)
    except (TypeError, ValueError):
        return ''.join((str(o),))   # an exact str (review nb-restore r2 N3: a __str__ that gives a learner str subclass)
    return f if _math.isfinite(f) else None


def _range(vals):
    """[min, max] of the finite values (NumPy's nanmin / nanmax over an array: review nb3_r1 S4), None when none"""
    import numpy as np
    try:
        a = np.asarray(vals, dtype=float).ravel()
    except (TypeError, ValueError):
        a = np.asarray([v for v in vals if isinstance(v, (int, float))], dtype=float)
    a = a[np.isfinite(a)]
    return [float(a.min()), float(a.max())] if a.size else None


def _date(v):
    """a Matplotlib date number as the date it is (review nb3_r2 R2-S3): a whole day as YYYY-MM-DD, else with the time"""
    from matplotlib.dates import num2date
    f = float(v)
    if not _math.isfinite(f):
        return _num(f)
    d = num2date(f)
    return d.strftime('%Y-%m-%d') if f.is_integer() else d.strftime('%Y-%m-%d %H:%M:%S')


def _is_date_axis(axis):
    """True when the axis' units converter is Matplotlib's date converter (datetime, date, datetime64 data)"""
    conv = axis.get_converter() if hasattr(axis, 'get_converter') else getattr(axis, 'converter', None)
    return conv is not None and type(conv).__module__ == 'matplotlib.dates'


def _span(r, date=False):
    f = _date if date else _num
    return (f(r[0]) + ' to ' + f(r[1])) if r else 'no values'


def _label(text):
    t = str(text or '')
    return None if not t or t.startswith('_') else t


def _join_ranges(rs):
    rs = [r for r in rs if r]
    return [min(r[0] for r in rs), max(r[1] for r in rs)] if rs else None


def _xy_rows(xy):
    """the first rows of an (n, 2) array, as lists (review nb3_r1 S4: never all of a long series)"""
    return xy[:_FIG_ROWS + 1].tolist()


def _grid_rows(arr):
    """the first cells of a 2-D array as [row, column, value] (review nb3_r1 S4: never the whole grid)"""
    w = int(arr.shape[1])
    flat = arr.ravel()
    return [[i // w, i % w, flat[i]] for i in range(min(flat.size, _FIG_ROWS + 1))]


def _describe_axes(ax):
    """the axes' artists: [{kind, label, n, x, y, ...}], each with its table rows (_cols, _rows), and the names of the
    parts this description does not cover"""
    import numpy as np
    import matplotlib.patches as mpatches
    from matplotlib.collections import PathCollection, PolyCollection, QuadMesh
    from matplotlib.container import BarContainer
    arts, other, in_bars = [], [], set()
    for ln in ax.get_lines():
        if not ln.get_visible():
            continue
        xy = np.asarray(ln.get_xydata(), dtype=float).reshape(-1, 2)
        arts.append({'kind': 'line', 'label': _label(ln.get_label()), 'n': int(len(xy)),
                     'x': _range(xy[:, 0]), 'y': _range(xy[:, 1]), '_cols': ('x', 'y'), '_rows': _xy_rows(xy), '_total': len(xy)})
    for c in ax.containers:
        if not isinstance(c, BarContainer) or not len(c.patches):
            continue
        in_bars.update(id(p) for p in c.patches)
        horiz = getattr(c, 'orientation', 'vertical') == 'horizontal'
        ps = list(c.patches)
        start = [float(p.get_y() if horiz else p.get_x()) for p in ps]
        width = [float(p.get_height() if horiz else p.get_width()) for p in ps]
        value = [float(p.get_width() if horiz else p.get_height()) for p in ps]
        edges_meet = len(ps) > 1 and all(abs(start[j] + width[j] - start[j + 1]) <= 1e-9 * max(1.0, abs(start[j + 1]))
                                         for j in range(len(ps) - 1))
        # review nb3_r2 R2-S2: the tallest among the finite heights (max() with a nan key keeps the first index); the
        # bars whose height is nan or infinite are named apart
        finite = [j for j in range(len(ps)) if _math.isfinite(value[j])]
        top = max(finite, key=lambda j: value[j]) if finite else None
        # hist(label=...) labels the bars, not their container
        a = {'label': _label(c.get_label()) or _label(ps[0].get_label()), 'n': len(ps), 'values': _range(value)}
        if edges_meet:
            a.update({'kind': 'histogram', 'bins': len(ps), 'range': [start[0], start[-1] + width[-1]],
                      'tallest': [start[top], start[top] + width[top], value[top]] if top is not None else None,
                      '_cols': ('bin_start', 'bin_end', 'count'),
                      '_rows': [[start[j], start[j] + width[j], value[j]] for j in range(len(ps))]})
        else:
            mid = [start[j] + width[j] / 2 for j in range(len(ps))]
            a.update({'kind': 'bars', 'tallest': [mid[top], value[top]] if top is not None else None, '_cols': ('y' if horiz else 'x', 'value'),
                      '_rows': [[mid[j], value[j]] for j in range(len(ps))]})
            # a categorical axis (bar(['a', 'b'], ...)): its units' mapping (Matplotlib's category UnitData) names the bars
            mapping = getattr((ax.yaxis if horiz else ax.xaxis).get_units(), '_mapping', None) or {}
            names = {round(float(v), 9): str(k) for k, v in dict(mapping).items()}
            cats = [names.get(round(m, 9)) for m in mid]
            if names and all(cats):
                a['categories'] = cats
                a['_cols'] = ('category', 'value')
                a['_rows'] = [[cats[j], value[j]] for j in range(len(ps))]
                a['tallest'] = [cats[top], value[top]] if top is not None else None
        a['_total'] = len(ps)
        a['horizontal'] = horiz
        bad = [j for j in range(len(ps)) if j not in finite]
        if bad:
            where_ = (a.get('categories') or [None] * len(ps)) if not edges_meet else [None] * len(ps)
            pos_ = [start[j] + width[j] / 2 for j in range(len(ps))]
            a['not_finite'] = [[where_[j] if where_[j] is not None else pos_[j], 'nan' if value[j] != value[j] else ('infinity' if value[j] > 0 else 'minus infinity')]
                               for j in bad]
        pos = _range([start[0], start[-1] + width[-1]])
        vals = _join_ranges([[0.0, 0.0], a['values']])
        a['x'], a['y'] = (vals, pos) if horiz else (pos, vals)
        arts.append(a)
    for p in ax.patches:
        if id(p) in in_bars or not p.get_visible():
            continue
        if isinstance(p, mpatches.Wedge):
            continue                                   # a pie: below, all its wedges together
        if isinstance(p, mpatches.Polygon):
            xy = np.asarray(p.get_xy(), dtype=float).reshape(-1, 2)
            arts.append({'kind': 'area' if p.get_fill() else 'outline', 'label': _label(p.get_label()), 'n': int(len(xy)),
                         'x': _range(xy[:, 0]), 'y': _range(xy[:, 1]), '_cols': ('x', 'y'), '_rows': _xy_rows(xy), '_total': len(xy)})
        else:
            other.append(type(p).__name__)
    wedges = [p for p in ax.patches if isinstance(p, mpatches.Wedge) and p.get_visible()]
    if wedges:
        frac = [(float(w.theta2) - float(w.theta1)) / 360.0 for w in wedges]
        names = [_label(w.get_label()) or 'wedge %d' % (i + 1) for i, w in enumerate(wedges)]
        top = max(range(len(wedges)), key=lambda j: frac[j])
        arts.append({'kind': 'pie', 'label': None, 'n': len(wedges), 'largest': [names[top], frac[top]],
                     '_cols': ('wedge', 'fraction'), '_rows': [[names[j], frac[j]] for j in range(len(wedges))], '_total': len(wedges)})
    for coll in ax.collections:
        if not coll.get_visible():
            continue
        if isinstance(coll, QuadMesh):
            arr = np.ma.filled(np.ma.asarray(coll.get_array(), dtype=float), np.nan)
            coords = np.asarray(coll.get_coordinates(), dtype=float)
            h, w = (int(coords.shape[0]) - 1, int(coords.shape[1]) - 1) if coords.ndim == 3 else (1, int(arr.size))
            grid = arr.reshape(h, w) if arr.size == h * w else arr.reshape(1, -1)
            arts.append({'kind': 'mesh', 'label': _label(coll.get_label()), 'size': [w, h], 'n': w * h,
                         'cmap': coll.get_cmap().name, 'values': _range(grid),
                         'x': _range(coords[..., 0]) if coords.ndim == 3 else None, 'y': _range(coords[..., 1]) if coords.ndim == 3 else None,
                         '_cols': ('row', 'column', 'value'), '_rows': _grid_rows(grid), '_total': int(grid.size)})
        elif isinstance(coll, PathCollection):
            off = np.ma.filled(np.ma.asarray(coll.get_offsets(), dtype=float), np.nan).reshape(-1, 2)
            arts.append({'kind': 'scatter', 'label': _label(coll.get_label()), 'n': int(len(off)),
                         'x': _range(off[:, 0]), 'y': _range(off[:, 1]), '_cols': ('x', 'y'), '_rows': _xy_rows(off), '_total': len(off)})
        elif isinstance(coll, PolyCollection) and len(coll.get_paths()) == 1:
            xy = np.asarray(coll.get_paths()[0].vertices, dtype=float).reshape(-1, 2)
            arts.append({'kind': 'area', 'label': _label(coll.get_label()), 'n': int(len(xy)),
                         'x': _range(xy[:, 0]), 'y': _range(xy[:, 1]), '_cols': ('x', 'y'), '_rows': _xy_rows(xy), '_total': len(xy)})
        else:
            other.append(type(coll).__name__)
    for im in ax.get_images():
        arr = np.ma.filled(np.ma.asarray(im.get_array(), dtype=float), np.nan)
        h = int(arr.shape[0])
        w = int(arr.shape[1]) if arr.ndim > 1 else 1
        a = {'kind': 'image', 'label': _label(im.get_label()), 'size': [w, h], 'n': w * h}
        if arr.ndim == 2:
            a['cmap'] = im.get_cmap().name
            a['values'] = _range(arr)
            a['_cols'] = ('row', 'column', 'value')
            a['_rows'] = _grid_rows(arr)
            a['_total'] = w * h
        else:
            # review nb3_r1 N2: a colour image's pixels are not given as a table, and the table says so
            a['cmap'] = None
            a['_note'] = 'a colour image: its pixels are not given as a table'
        arts.append(a)
    return arts, other


_KIND = {'line': 'Line plot', 'histogram': 'Histogram', 'bars': 'Bar chart', 'scatter': 'Scatter plot', 'image': 'Image',
         'pie': 'Pie chart', 'mesh': 'Colour mesh', 'area': 'Filled area', 'outline': 'Outline'}


def _axes_sentence(ax, arts, texts, other, xd=False, yd=False):
    kinds = sorted(set(a['kind'] for a in arts))
    if len(kinds) == 1:
        head = _KIND[kinds[0]]
    elif kinds:
        head = 'Plot'
    elif other or texts:
        # review nb3_r1 S3: never "Empty" for a figure that holds something
        head = 'A figure'
    else:
        head = 'Empty plot'
    title = ax.get_title()
    if title:
        head += " '" + title + "'"
    parts = [head]
    for axis, scale, lab in (('x', ax.get_xscale(), ax.get_xlabel()), ('y', ax.get_yscale(), ax.get_ylabel())):
        r = _join_ranges([a.get(axis) for a in arts if a['kind'] not in ('image', 'pie')])
        if r or lab:
            parts.append(axis + ': ' + (lab + ' ' if lab else '') + _span(r, xd if axis == 'x' else yd)
                         + (' (' + scale + ' scale)' if scale != 'linear' else ''))
    lines = [a for a in arts if a['kind'] == 'line']
    if lines:
        names = [(a['label'] or 'line %d' % (i + 1)) + (' (x ' + _span(a['x'], xd) + ', y ' + _span(a['y'], yd) + ')' if len(lines) > 1 else '')
                 for i, a in enumerate(lines)]
        parts.append('%d line%s: %s' % (len(lines), '' if len(lines) == 1 else 's', ', '.join(names)))
    for a in arts:
        name = (" '" + a['label'] + "'") if a['label'] else ''
        pd = yd if a.get('horizontal') else xd          # a bar set's positions lie on this axis
        nf = ''
        if a.get('not_finite'):
            nf = '; height not finite: ' + ', '.join((("'" + w + "'") if isinstance(w, str) else (_date(w) if pd else _num(w))) + ' (' + v + ')'
                                                      for w, v in a['not_finite'])
        if a['kind'] == 'histogram':
            t = a['tallest']
            tall = (', tallest bin %s (%s)' % (_span(t[:2], pd), _num(t[2]))) if t else ', no finite count'
            parts.append('histogram%s: %d bins from %s%s%s' % (name, a['bins'], _span(a['range'], pd), tall, nf))
        elif a['kind'] == 'bars':
            t = a['tallest']
            cats = (': ' + ', '.join(a['categories'])) if a.get('categories') else ''
            if t:
                at = ("'" + t[0] + "'") if isinstance(t[0], str) else (_date(t[0]) if pd else _num(t[0]))
                tall = ', tallest at %s (%s)' % (at, _num(t[1]))
            else:
                tall = ', no finite height'
            parts.append('%d bars%s%s, values %s%s%s' % (a['n'], name, cats, _span(a['values']), tall, nf))
        elif a['kind'] == 'scatter':
            parts.append('scatter%s: %d points, x %s, y %s' % (name, a['n'], _span(a['x'], xd), _span(a['y'], yd)))
        elif a['kind'] in ('area', 'outline'):
            parts.append('%s%s: x %s, y %s' % ('filled area' if a['kind'] == 'area' else 'outline', name, _span(a['x'], xd), _span(a['y'], yd)))
        elif a['kind'] == 'pie':
            parts.append('pie: %d wedges, largest %s (%s %%)' % (a['n'], a['largest'][0], _num(100 * a['largest'][1])))
        elif a['kind'] == 'mesh':
            parts.append('colour mesh%s %d x %d cells, colour map %s, values %s' % (name, a['size'][0], a['size'][1], a['cmap'], _span(a['values'])))
        elif a['kind'] == 'image':
            parts.append('image%s %d x %d pixels' % (name, a['size'][0], a['size'][1])
                         + (', colour map ' + a['cmap'] + ', values ' + _span(a['values']) if a['cmap'] else ', colour'))
    if other:
        counts = {}
        for o in other:
            counts[o] = counts.get(o, 0) + 1
        parts.append('and parts this description does not cover: ' + ', '.join('%d %s' % (n, k) for k, n in sorted(counts.items())))
    if texts:
        parts.append('text: ' + ', '.join("'" + t + "'" for t in texts))
    return '; '.join(parts)


def _describe_figure(fig):
    """(alt text, structure, data table) of a figure (§3.7); structure is plain Python values (_py)"""
    axes = [ax for ax in fig.get_axes() if ax.get_visible() and not hasattr(ax, '_colorbar')]
    sentences, structure, sections = [], [], []
    for i, ax in enumerate(axes):
        where = ('subplot %d of %d' % (i + 1, len(axes))) if len(axes) > 1 else 'the plot'
        try:
            arts, other = _describe_axes(ax)
        except Exception as e:
            sentences.append(where + ' could not be described (' + type(e).__name__ + ')')
            continue
        texts = [t.get_text() for t in ax.texts if t.get_visible() and t.get_text().strip()]
        xd, yd = _is_date_axis(ax.xaxis), _is_date_axis(ax.yaxis)
        s = _axes_sentence(ax, arts, texts, other, xd, yd)
        sentences.append(('Subplot %d of %d: ' % (i + 1, len(axes)) + s) if len(axes) > 1 else s)
        structure.append({'title': ax.get_title(), 'xlabel': ax.get_xlabel(), 'ylabel': ax.get_ylabel(),
                          'xscale': ax.get_xscale(), 'yscale': ax.get_yscale(), 'texts': texts, 'other': other,
                          'xdates': xd, 'ydates': yd,
                          'artists': [{k: v for k, v in a.items() if not k.startswith('_')} for a in arts]})
        for j, a in enumerate(arts):
            name = (" '" + a['label'] + "'") if a['label'] else ' %d' % (j + 1)
            if a.get('_note'):
                sections.append('# %s, %s%s: %s' % (where, a['kind'], name, a['_note']))
                continue
            rows = a.get('_rows') or []
            total = a.get('_total', len(rows))
            head = '# %s, %s%s: %d row%s' % (where, a['kind'], name, total, '' if total == 1 else 's')
            # R2-S3: a column on a date axis is written as dates
            hz = a.get('horizontal')
            on_x = {'x', 'bin_start', 'bin_end'} if not hz else {'value'}
            on_y = {'y'} if not hz else {'y', 'bin_start', 'bin_end'}
            dcols = [(xd and c in on_x and a['kind'] not in ('image', 'mesh', 'pie')) or (yd and c in on_y and a['kind'] not in ('image', 'mesh', 'pie'))
                     for c in a['_cols']]
            body = [','.join(a['_cols'])] + [','.join(_date(v) if dcols[i] else _cell(v) for i, v in enumerate(r)) for r in rows[:_FIG_ROWS]]
            if total > _FIG_ROWS:
                body.append('# cut: the first %d of %d rows' % (_FIG_ROWS, total))
            sections.append('\n'.join([head] + body))
    if not axes:
        sentences.append('An empty figure')
    return '. '.join(sentences), _py({'axes': structure}), '\n\n'.join(sections) + ('\n' if sections else '')


def _render_figures():
    """every open figure as one output (§3.7), then closed; [] when Matplotlib was never imported. A figure whose
    description cannot be made or serialised is still shown, with a plain alt text and no table (review nb3_r1 B1: the
    figure never fails the cell)"""
    plt = sys.modules.get('matplotlib.pyplot')
    if plt is None:
        return []
    nums = plt.get_fignums()
    if not nums:
        return []
    nbm = sys.modules.get('evn_nb')
    st = getattr(nbm, '_STATE', None) if nbm is not None else None
    fmt = st.get('format', 'png') if isinstance(st, dict) else 'png'
    out = []
    for num in nums:
        fig = plt.figure(num)
        try:
            try:
                alt, structure, table = _describe_figure(fig)
                _json.dumps({'alt': alt, 'table': table, 'structure': structure}, allow_nan=False)
            except Exception as e:
                alt, structure, table = 'A figure (its description could not be made: ' + type(e).__name__ + ')', {'axes': []}, ''
            buf = _io.BytesIO()
            if fmt == 'svg':
                fig.savefig(buf, format='svg', bbox_inches='tight')
                mime, data = 'image/svg+xml', buf.getvalue().decode('utf-8')
            else:
                fig.savefig(buf, format='png', dpi=150, bbox_inches='tight')
                mime, data = 'image/png', _base64.b64encode(buf.getvalue()).decode('ascii')
            try:
                fig._evn_table = table
            except Exception:
                pass
            if isinstance(st, dict):
                st['last'] = table
                # lane checks11-1222q: what the figure's titles say, for a lesson's check (G11.1.3's #plot reads T there)
                try:
                    st['title'] = ' / '.join(t for t in [fig.get_suptitle()] + [ax.get_title(loc=w) for ax in fig.get_axes() for w in ('left', 'center', 'right')] if t)
                except Exception:
                    st['title'] = ''
            out.append({'mime': mime, 'data': data, 'alt': alt, 'table': table, 'structure': structure})
        finally:
            plt.close(fig)
    return out


_TYPE_NAME = type.__dict__['__name__'].__get__
_CONTEXT = BaseException.__dict__['__context__'].__get__
_TB = BaseException.__dict__['__traceback__']     # C descriptors: a learner property of these names is never called
_CTX = BaseException.__dict__['__context__']
_CAUSE = BaseException.__dict__['__cause__']
_ARGS = BaseException.__dict__['args'].__get__
_GROUP_EXCS = BaseExceptionGroup.__dict__['exceptions'].__get__
_REFS = sys.getrefcount


def _unlink_tracebacks(held):
    """the held errors' tracebacks taken apart one entry at a time (lane nbcut, s1202o, review nbcut r1 R1-R3). Freeing
    a long traceback at once recurses once per entry in CPython's dealloc; about 7000 entries (one error re-raised in a
    loop) overflow the stack on Windows, a fatal Pyodide error that loses the kernel. The walk covers each held error
    and, through __context__ / __cause__ and an exception group's members, the errors they hold (a visited set against
    cycles). An error is cut only when the kernel's hold is all that keeps it (its refcount is the walk's own edges,
    read in C), and only when every error that holds it is cut too: an error the learner still reaches keeps its
    traceback (R1). In a cut error, tb_next is cleared before each entry is dropped, so no free recurses. After it the
    cut errors' __context__ / __cause__ are cleared, and they are let go holders first. A Stop is held back: the walk
    is resumable at every point where one can be raised (a call's end, a loop's back edge; a __del__ run by a free
    only prints it), so it finishes, then the Stop is raised (R3). Only C is called (the class through type(), the
    slots through their descriptors); an error the learner still holds, or a group whose sequences someone else holds,
    is left whole, and its free later is the learner's own (a limit, docs/NOTEBOOK_DESIGN.md 3.8)"""
    probe = object()
    sole = _REFS(probe)                  # an object only one local holds, read the way x and t are below
    probe = None
    stopped = False
    while True:                          # 1. the graph: nodes, each one's edges in (held slots, slots of other nodes)
        try:
            nodes, index, inref, parents = [], {}, [], []
            x = c = r = a = g = s = kids = None
            for r in held:
                if issubclass(type(r), BaseException):
                    k = id(r)
                    if k in index:
                        inref[index[k]] += 1
                    else:
                        index[k] = len(nodes)
                        nodes.append(r)
                        inref.append(1)
                        parents.append([])
            r = None
            j = 0
            while j < len(nodes):
                x = nodes[j]
                kids = [_CTX.__get__(x), _CAUSE.__get__(x)]
                if issubclass(type(x), BaseExceptionGroup):
                    # BaseExceptionGroup keeps its members in a tuple and its args (message, the sequence it was given):
                    # the members are walked only when nothing else holds those three
                    a = _ARGS(x)
                    g = _GROUP_EXCS(x)
                    s = a[1] if len(a) == 2 else None
                    if s is g:
                        s = None
                        mine = _REFS(g) == sole + 2
                    else:
                        seq = s is None or ((type(s) is list or type(s) is tuple) and _REFS(s) == sole + 1)
                        mine = _REFS(g) == sole + 1 and seq
                    if mine and _REFS(a) == sole + 1:
                        kids.extend(g)
                        if s is not None:
                            kids.extend(s)
                    a = g = s = None
                for c in kids:
                    if c is not None and issubclass(type(c), BaseException):
                        k = id(c)
                        if k in index:
                            inref[index[k]] += 1
                            parents[index[k]].append(j)
                        else:
                            index[k] = len(nodes)
                            nodes.append(c)
                            inref.append(1)
                            parents.append([j])
                c = kids = x = None
                j += 1
            # 2. which nodes are the kernel's alone: no other reference, and every holder one too
            cut = []
            for j in range(len(nodes)):
                x = nodes[j]
                cut.append(_REFS(x) == sole + 1 + inref[j])
            x = None
            more = True
            while more:
                more = False
                for j in range(len(nodes)):
                    if cut[j]:
                        for p in parents[j]:
                            if not cut[p]:
                                cut[j] = False
                                more = True
                                break
            break
        except KeyboardInterrupt:
            stopped = True               # nothing is cut yet, and held keeps every node: start again
    i, n, t, own = 0, len(nodes), None, 0
    while True:                          # 3. each cut node's traceback, one entry at a time
        try:
            while True:
                if t is not None:
                    if _REFS(t) == own:
                        t.tb_next, t, own = None, t.tb_next, sole
                    else:
                        t = None         # held beyond here (a learner's saved traceback): left whole
                    continue
                if i == n:
                    break
                if cut[i]:
                    t, own = _TB.__get__(nodes[i]), sole + 1
                i += 1
            break
        except KeyboardInterrupt:
            stopped = True               # resumed where it was (t still holds the rest)
    while True:                          # 4. the cut nodes' links cleared
        try:
            for j in range(n):
                if cut[j]:
                    _CTX.__set__(nodes[j], None)
                    _CAUSE.__set__(nodes[j], None)
            break
        except KeyboardInterrupt:
            stopped = True
    while True:                          # 5. let go holders first (a group before the members its tuple holds)
        try:
            while nodes:
                nodes.pop(0)
            break
        except KeyboardInterrupt:
            stopped = True
    if stopped:
        raise KeyboardInterrupt


def _cname(o):
    """the class name of o read through type's own descriptor: C only, so it is safe under the mask (a learner metaclass's
    __name__ is never called)"""
    return _TYPE_NAME(type(o))


class _EvnKernel:
    def __init__(self, cfg):
        self.workdir = cfg['workdir']
        self.roots = tuple(cfg['roots'])
        self.unvendored = frozenset(cfg['unvendored'])
        self.packages = dict(cfg['packages'])       # import name -> package name (the NB packages this host has)
        self.missing = frozenset(cfg['missing'])     # NB packages this host lacks (the desktop before NB-6's install)
        # NB-6: the desktop's line names what is missing and the install prompt; {name} is the import
        self.missing_line = cfg.get('missing_line') or '{name}: the notebook packages are not installed here (the browser IDE has them).'
        self.install = None
        self.has = cfg['has']
        os.makedirs(self.workdir, exist_ok=True)
        os.chdir(self.workdir)
        self.ns = {'__name__': '__main__', '__builtins__': builtins}
        # what the masked restore dropped, the figures it left open, and gc's state before the mask: let go, closed
        # and put back at the next call's start (_release)
        self._held, self._figs, self._gc_was = [], None, None
        builtins.input = self._input
        for name, src in cfg['modules'].items():
            self._preload(name, src)
        # BCAM-3: the import path a PC program's Run starts from (review bcam_r3_slices P-S2)
        self._path0 = list(sys.path)
        # BCAM-3: set by the first PC program run in this kernel (a folder's kernel runs programs only)
        self.pc = False

    @staticmethod
    def _input(prompt=''):
        raise RuntimeError("input() does not work in the notebook: put the value in the cell instead, for example name = 'Ada'")

    @staticmethod
    def _preload(name, src):
        import types
        m = types.ModuleType(name)
        m.__file__ = '<' + name + '>'
        m.__builtins__ = builtins                # the real builtins, not this module's private copy (exec's default)
        exec(compile(src, '<' + name + '>', 'exec'), m.__dict__)
        sys.modules[name] = m

    def _program(self, path):
        """BCAM-3: a PC program runs as 'python file.py' would: a fresh __main__ (new globals, __file__, sys.argv), and
        the modules of its own folder imported again, so an edited helper module is the one that runs. Its globals are
        sys.modules['__main__']'s (pickle, typing, unittest.main read them there; review bcam_r3_slices P-S1), and each Run
        starts in the working folder with the import path the kernel started with (P-S2)"""
        import types
        os.chdir(self.workdir)
        sys.path[:] = self._path0
        folder = path.rsplit('/', 1)[0] + '/'
        for n, m in list(sys.modules.items()):
            f = getattr(m, '__file__', None)
            if isinstance(f, str) and f.startswith(folder):
                del sys.modules[n]
        importlib.invalidate_caches()
        # input(), time.sleep and cv2's window calls as a program's (_pc_input, _pc_sleep, _evn_gui_cv2)
        self.pc = True
        builtins.input = _pc_input
        _time.sleep = _pc_sleep
        # BCAM-3 (docs/design/BCAM.md §5.2): the transport shim (media/nb/pcshim.py, the web PC kernel's only): urlopen of
        # the loopback camera URLs, and cv2.VideoCapture of a stream once cv2 is imported (_wrap_cv2 for a later import)
        shim = sys.modules.get('_evn_pcshim')
        if shim is not None:
            shim.install(sys.modules.get('cv2'))
        m = types.ModuleType('__main__')
        m.__file__ = path
        m.__builtins__ = builtins
        sys.modules['__main__'] = m
        self.ns = m.__dict__
        sys.argv = [path]

    def _learner_path(self, p):
        return isinstance(p, str) and p.startswith(self.roots)

    def _wrap_cv2(self):
        """BCAM-3: import the wheel's cv2 (never a learner's cv2.py) and wrap its JPEG decode (§3.4)"""
        m = sys.modules.get('cv2')
        if m is None:
            spec = importlib.util.find_spec('cv2')
            if spec is None or not isinstance(spec.origin, str) or not spec.origin.startswith(_SITE):
                return
            m = importlib.import_module('cv2')
        if _package_module(m):
            _evn_wrap_cv2(m)
            if self.pc:
                _evn_gui_cv2(m)
                shim = sys.modules.get('_evn_pcshim')
                if shim is not None:
                    shim.install(m)

    def _wrap_cv2_quiet(self):
        """_wrap_cv2, its own failure swallowed (review bcam_r2_slices C-S4): cv2's import failing here (a learner's
        sys.modules['numpy'] = None) is shown by the cell's own import, which the learner's code may catch; a Stop
        still leaves"""
        try:
            self._wrap_cv2()
        except KeyboardInterrupt:
            raise
        except Exception:
            pass

    def _learner_frame(self, fn):
        return fn.startswith('<cell') or self._learner_path(fn)

    def check_imports(self, code):
        """None, or the plain line that stops the cell; the packages to load go into self.to_load"""
        self.to_load = set()
        self.install = None
        # BCAM-3: the names the scan met (a cell's and its own modules'), so run() knows a cell reaches cv2
        self.seen = seen = set()
        return self._scan(code, seen)

    def _scan(self, code, seen):
        try:
            names = _find_imports(code)
        except SyntaxError:
            return None                              # the run shows Python's own SyntaxError
        for full in names:
            top = full.split('.')[0]
            if not top or top in seen:
                continue
            seen.add(top)
            if top in sys.modules:
                continue
            try:
                spec = importlib.util.find_spec(top)
            except (ImportError, ValueError):
                spec = None
            origin = getattr(spec, 'origin', None) if spec else None
            if origin and self._learner_path(origin):
                try:
                    with open(origin, encoding='utf-8') as f:
                        src = f.read()
                except (OSError, UnicodeDecodeError):
                    continue
                stop = self._scan(src, seen)
                if stop:
                    return stop
                continue
            if top in self.unvendored:
                return top + ' arrives with the notebook packages'
            if spec is not None:
                continue
            if top in self.packages:
                self.to_load.add(self.packages[top])
                continue
            if top in self.missing:
                self.install = top
                return self.missing_line.replace('{name}', top)
            return top + ' is not in the offline notebook (' + self.has + ').'
        return None

    # review nb2_r2 R2-S2: the client stores a Stop's SIGINT again every 100 ms until the cell ends (nb2_r1 S2), so one
    # can land in the kernel's own bookkeeping after a cell or probe. Before that bookkeeping the kernel calls
    # _host.mask() in a guard (while True: try: _host.mask(); break; except KeyboardInterrupt: continue): from then
    # until the worker takes control back (kernelWorker.ts unmask) the interpreter reads a blank signal buffer, so no
    # new SIGINT is seen. The real mask is a JS function, not a Python one, so no signal check comes before it (a
    # learner can rebind _host.mask to a Python one, which then runs there instead: review nb-kernel r3 S1, not closed);
    # a SIGINT taken in just before is raised at the check after the call, inside the guard, and the guard calls it
    # again

    def _frames_text(self, e):
        """the learner's frames of e's traceback as Python prints them ('' when none): the text of format_list over
        extract_tb's learner records, at a cost set by the frames shown, not by the traceback's length (lane nbwin,
        s1202o). format_list shows the first _CUTOFF records of a run of one (file, line, function) and then one
        "[Previous line repeated N more times]" line, but builds every record first: on Pyodide 0.28 (Python 3.13) a
        40,000-entry traceback (one error re-raised in a loop) took 0.4 s to extract and 1.9 s to format, twice when a
        Stop cuts format_error, and the second time is after the mask, where a Stop cannot end it: past the client's 3 s
        stop wait on a loaded Windows host the worker was ended and the learner's variables lost (NB-2 s1 / cutkeep in the
        0.2.79 gate). So the chain is walked here once, reading only C slots, the runs counted, and records built for
        each run's first _CUTOFF entries only, as extract_tb builds them (the line from co_positions, else tb_lineno;
        linecache.lazycache per record and checkcache per file); sys.tracebacklimit caps the entries as extract_tb's
        limit does (_tb_limit). test_notebook.js' fttext row holds the text equal to the old one on the
        shapes that differ. It calls no learner code: the slots are C, a code object's filename and name are copied to
        exact strs first (a learner str subclass there: lane nbstr-1203o), lazycache is handed an exact copy of the
        frame's globals (_lazy_globals: a learner dict subclass there, lane nbres-1203o), linecache reads a cell's text
        from linecache.cache and a file from disk, and format_list formats those records. Aside, as run()'s invariant
        comment lists them: a learner module that sets its own __spec__ / __loader__ (whose get_source linecache would
        call); a key in linecache.cache a learner gave the same hash as a filename (its __eq__ on the lookup: a str
        subclass with str's own hash, put there by a getline of a learner filename, review nbstr-1203o r1 N1); and
        linecache.cache entries a learner wrote (format_list strips their lines: a str subclass's rstrip, r1 N2)"""
        limit = _tb_limit()
        runs, run, tb = [], None, _TB.__get__(e)
        while tb is not None and limit != 0:
            if limit is not None:
                limit -= 1
            code = tb.tb_frame.f_code
            # exact strs (lane nbstr-1203o): code.replace keeps a learner str subclass as co_filename / co_name, whose own
            # startswith, __eq__, __hash__, __format__ and __str__ the test, the fold, the set, linecache and format_list
            # would call, after the mask. str.join reads the characters in C and calls none of them (an exact str is
            # returned as itself), as _tb_limit takes an int subclass's value through int.__index__
            fn = ''.join((code.co_filename,))
            if self._learner_frame(fn):
                pos = (None, None, None, None)
                if tb.tb_lasti >= 0:
                    pos = next(_islice(code.co_positions(), tb.tb_lasti // 2, None))
                key = (fn, tb.tb_lineno if pos[0] is None else pos[0], ''.join((code.co_name,)))
                # a line of None is never folded: StackSummary.format starts a new run there (review nbwin r1 F1)
                if run is not None and key[1] is not None and run[0] == key:
                    run[2] += 1
                    if run[2] <= _CUTOFF:
                        run[1].append((tb.tb_frame, pos))
                else:
                    run = [key, [(tb.tb_frame, pos)], 1]
                    runs.append(run)
            tb = tb.tb_next
        if not runs:
            return ''
        files = set()
        for (fn, lineno, name), kept, count in runs:
            for i in range(len(kept)):
                f, pos = kept[i]
                files.add(fn)
                _lazycache(fn, _lazy_globals(f.f_globals))
                kept[i] = _FrameSummary(fn, lineno, name, lookup_line=False, end_lineno=pos[1], colno=pos[2], end_colno=pos[3])
        for fn in files:
            _checkcache(fn)
        out = ['Traceback (most recent call last):\n']
        for key, kept, count in runs:
            out.extend(_format_list(kept))
            if count > _CUTOFF:
                count -= _CUTOFF
                out.append('  [Previous line repeated ' + str(count) + ' more time' + ('s' if count > 1 else '') + ']\n')
        return ''.join(out)

    def format_error(self, e):
        """the cell's error: its learner frames, then the exception's own text. The learner's __str__ runs here (in
        format_exception_only, whose _safe_string catches any exception from it, a KeyboardInterrupt too, and in str(e)),
        so run() calls this before the mask"""
        text = self._frames_text(e)
        text += ''.join(traceback.format_exception_only(type(e), e))
        try:
            message = ''.join((str(e),))   # an exact str: a learner str subclass is let go here (r1 S3a)
        except KeyboardInterrupt:
            raise                          # a Stop inside the learner's __str__: run() replies KeyboardInterrupt
        except BaseException:
            message = ''                   # review nbstr_r1 S2: only str(e) failed; the text above is kept
        # the class name read in C (review tools-follow-nb r1 S2: a learner metaclass's __name__ can give a str subclass,
        # kept in the reply to run()'s end, under the mask)
        return {'name': _cname(e), 'message': message, 'stack': text.rstrip('\n')}

    def _release(self):
        """at each call's start, unmasked: gc put back as it was before the last mask (review nb-runq r1 S3c), then
        what the last masked restore dropped (_held: only what a probe's own unwinding could not let go, _unwind) let go,
        and the figures it left open (_figs) closed, so a learner __del__ or close callback in them is stoppable. True
        when a Stop landed in them (review nb-runq r1 N2): Python ignores a KeyboardInterrupt in __del__ (it only prints
        it), so the unraisable hook is watched; the call then replies KeyboardInterrupt. Figures whose close was stopped
        are kept for the next call's start (N3), not left for the next cell to draw"""
        was, self._gc_was = self._gc_was, None
        if was:
            _gc.enable()
        held, figs = self._held, self._figs
        self._held, self._figs = [], None
        if not held and figs is None:
            return False

        def close():
            plt, before = figs
            try:
                for n in plt.get_fignums():
                    if n not in before:
                        plt.close(n)
            except KeyboardInterrupt:
                self._figs = figs
                raise
        unlink = lambda: _unlink_tracebacks(held)
        return self._stoppable(*((close, unlink, held.clear) if figs is not None else (unlink, held.clear)))

    @staticmethod
    def _stoppable(*steps):
        """each step called in turn, unmasked; True when a Stop landed in one: raised there (the step ends, the next
        runs), or raised in a __del__, where Python ignores it and only prints it (so the unraisable hook is watched)"""
        stopped = []
        hook = sys.unraisablehook

        def seen(u):
            if isinstance(u.exc_value, KeyboardInterrupt):
                stopped.append(1)
            hook(u)
        sys.unraisablehook = seen
        try:
            for step in steps:
                try:
                    step()
                except KeyboardInterrupt:
                    stopped.append(1)
                except BaseException:
                    pass
        finally:
            if sys.unraisablehook is seen:       # review nb-runq r2 N3: a hook a __del__ installed here is kept
                sys.unraisablehook = hook
        return bool(stopped)

    def _gc_hold(self):
        """review nb-runq r1 S3c: no automatic collection under the mask (it would run a learner __del__ in cyclic
        garbage there); called just before it, and _release puts gc back. The state is stored before gc is turned off,
        so a Stop between the two leaves gc on, never off for good; a cell that turned gc off itself keeps it off"""
        if self._gc_was is None:
            self._gc_was = _gc.isenabled()
            _gc.disable()

    async def run(self, code, label):
        # called masked (kernelWorker.ts run(), review nbres-1203o r1 S3; lane todo-ext-a-1204p): a Stop stored before this
        # line - while the event loop's Python started the coroutine, or at run()'s first instructions, where it left
        # through webloop's run_handle and the kernel was restarted - is read only after _host.unmask() opens the real
        # buffer, at the interpreter's next signal check (CPython's emscripten clock: one in 50 eval-breaker checks): in
        # this try, the import check's below, or _eval_code_async's own compile before the cell's first line, each of
        # which run() catches: the cell replies KeyboardInterrupt without running, as when a Stop lands in _release's
        # steps. _release takes its held objects before _stoppable's try, so a Stop raised between the two lets them go
        # here by refcount (unmasked, a learner __del__ stoppable; held long tracebacks freed whole)
        try:
            _host.unmask()
            released = self._release()
        except KeyboardInterrupt:
            released = True
        if released:
            try:
                self._gc_hold()                  # review nb-runq r2 N4: this mask too
            except BaseException:
                pass
            while True:
                try:
                    _host.mask()
                    break
                except KeyboardInterrupt:
                    continue
            return _dumps({'ok': False, 'error': {'name': 'KeyboardInterrupt', 'message': '', 'stack': 'KeyboardInterrupt'}, 'figures': []})
        # a Stop inside the import check (lane nbres-1203o, review nbcut r2 F3): the import check can run learner code (a
        # finder a cell put in sys.meta_path: importlib.util.find_spec calls its find_spec) and reads the learner's own
        # modules, so a Stop can land there. Escaped from run(), it reached the worker as the kernel's own failure and the
        # kernel was restarted (the learner's variables lost). Caught here, the cell replies KeyboardInterrupt without
        # running, as when a Stop lands in _release above; its traceback (the learner's frames) is let go at this
        # clause's end, unmasked. The package load runs masked (lanes extide-c-1204p and todo-ext-a-1204p, review
        # nbres-1203o r1 S3): a Stop stored while the packages load (seconds for NumPy / Matplotlib on the desktop) is read
        # neither by loadPackage's own Python (a package half installed) nor by the event loop's Python that resumes run()
        # (where it left through webloop's run_handle and the kernel was restarted). So the load is never cut: a Stop
        # during it waits in the real buffer, and after a load that succeeded resume() reports it (the mask kept: the
        # cell replies KeyboardInterrupt without running, the packages loaded). A load that FAILED leaves run() with the
        # loader's own error, still masked, whether or not a Stop waits (review todo-ext-a-1204p r1 S1; owner ruling
        # 2026-12-04 at the int16-1204p merge: a failed load's own error wins over a waiting Stop); the cell never runs
        # either way, the kernel kept. A load still running 3 s after the Stop ends the worker (kernel.ts STOP_WAIT_MS),
        # as a cell would. A KeyboardInterrupt that still leaves run() (belt and braces, lane extide-c-1204p: run()'s
        # first instructions now run masked) is the task's exception: the event loop lets it go (_ki_let_go) and the
        # worker replies KeyboardInterrupt (kernelWorker.ts), the kernel kept
        stopped = False
        program = None
        try:
            # BCAM-3: the worker sets _host.program before every run() (kernelWorker.ts), a PC program's file or ''
            program = str(_host.program) or None
            if program is not None:
                # BCAM-3: a PC program's frames are its file's (a learner path, so the traceback keeps them)
                label = program
                self._program(program)
            linecache.cache[label] = (len(code), None, code.splitlines(True), label)
            stop = self.check_imports(code)
            if stop:
                # masked before it returns, as every other exit (review todo-ext-a-1204p r1 N4): a Stop is not read
                # by the event loop's Python that finishes the coroutine
                try:
                    self._gc_hold()
                except BaseException:
                    pass
                while True:
                    try:
                        _host.mask()
                        break
                    except KeyboardInterrupt:
                        continue
                return _dumps({'ok': False, 'refused': stop, 'install': self.install})
            # BCAM-3: a cell that reaches cv2 in the browser IDE has the folder's JPEG files decoded first (§3.4),
            # masked with the package load (an empty load, when cv2 is loaded already, resolves at once); the worker's
            # own errors never stop the cell (jpeg_prepare resolves)
            jpeg = 'cv2' in self.seen and bool(_host.jpeg_ready)
            if self.to_load or jpeg:
                import pyodide_js
                while True:
                    try:
                        _host.mask()
                        break
                    except KeyboardInterrupt:
                        stopped = True
                try:
                    if not stopped:
                        await pyodide_js.loadPackage(sorted(self.to_load))
                    if not stopped and jpeg:
                        await _host.jpeg_prepare()
                except BaseException:
                    # the loader's own failure (a refused URL, a file it could not read) leaves run() as before, the
                    # worker replying with the loader's text, still masked (review todo-ext-a-1204p r1 S1): a Stop
                    # stored during the load is not read by the event loop's Python on the way out, and the loader's
                    # error is the reply even when a Stop waits (owner ruling 2026-12-04 at the int16-1204p merge, rows
                    # loaderr / loadrej); gc held off across that mask, as at every masked exit
                    try:
                        self._gc_hold()
                    except BaseException:
                        pass
                    raise
                if not stopped and _host.resume():
                    stopped = True
            if not stopped and jpeg:
                self._wrap_cv2_quiet()
        except KeyboardInterrupt:
            stopped = True
        if stopped:
            try:
                self._gc_hold()
            except BaseException:
                pass
            while True:
                try:
                    _host.mask()
                    break
                except KeyboardInterrupt:
                    continue
            return _dumps({'ok': False, 'error': {'name': 'KeyboardInterrupt', 'message': '', 'stack': 'KeyboardInterrupt'}, 'figures': []})
        value, error, text, figures = None, None, None, []
        try:
            value = await _eval_code_async(code, self.ns, filename=label, return_mode='none' if program is not None else 'last_expr')
            if value is not None:
                # the learner's __repr__: still stoppable. ''.join makes an exact str, so a str subclass it returned is
                # let go here, not when run() returns, under the mask (review nb-runq r1 S3a)
                text = ''.join((repr(value),))
        except BaseException as e:
            error = e
        # the figures the cell left open (§3.7), drawn even when it raised, as Jupyter does; a drawing error is the
        # cell's error when it had none
        try:
            figures = _render_figures()
        except BaseException as e:
            if error is None:
                error = e
        # BCAM-3 (review bcam_r3_slices P-B2): a program's SystemExit ends it as 'python file.py' does: a code of None or 0
        # a clean end; another int a failed end with that code and no traceback; any other value printed to stderr (its
        # str, stoppable here, before the mask) and the code 1
        exited = 0
        if program is not None and isinstance(error, SystemExit):
            try:
                code = error.code
                if code is None:
                    exited = 0
                elif type(code) is int or type(code) is bool:
                    exited = int(code)
                else:
                    sys.stderr.write(''.join((str(code),)) + '\n')
                    exited = 1
                error = None
            except BaseException:
                exited = 0                              # cut by a Stop: the SystemExit stays the error
        # Invariant (review gf5nb_r3 S1, nbstr_r1 S1 / N1 / N2): no learner code runs after the mask. So, before it: the
        # error text (format_error: the learner's __str__), the learner's value and error let go (their __del__, and the
        # cell's frames the traceback holds), and the streams flushed (a learner's sys.stdout.flush). All of that is
        # stoppable, and a looping __str__ is stopped only because the client stores the SIGINT again every 100 ms
        # (kernel.ts SIGINT_REPEAT_MS): format_exception_only's _safe_string swallows the first KeyboardInterrupt and
        # str(e) enters the __str__ again. The same re-store can land in format_error's own frames step (a Stop that
        # caught a cell in C code, at any phase of the 100 ms grid): then the error is kept, and after the mask the
        # reply is its learner frames (_frames_text: no learner code) and KeyboardInterrupt, not a bare name (S1). gc is
        # held off from just before the mask to the next call's start (_gc_hold, review nb-runq r1 S3c). What can still
        # run learner code after the mask: a Stop that cuts these steps leaves their part to it (a str subclass, a value
        # or error dying at run()'s end), and, in _frames_text on that cut path (failure None: a Stop, or an error such
        # as a learner traceback function that raises, cut format_error; review nb-kernel r2 S1), a learner module's own
        # __spec__ / __loader__ that linecache calls, a traceback / linecache function a learner rebound, and a builtin
        # they read (those modules' own code reads the shared builtins and their functions at call time; lane nb-restore
        # bound the restore's and the replies' calls only), and linecache.cache entries a learner wrote itself (a str or
        # list subclass among a file's lines: format_list's rstrip / strip, the list's own methods; review nbstr-1203o r1
        # N2). A frame's f_globals is no route: _frames_text hands lazycache an exact copy (_lazy_globals, lane
        # nbres-1203o). And a learner who reaches the kernel's own globals (import
        # __main__), a dict key a learner gave the same hash as another key (its __eq__, on a masked lookup), and an
        # audit hook (sys.addaudithook: _restore's os.chdir is audited, called only when a probe moved the folder, and
        # the cut path's traceback raises audit events, frame reads and linecache's file opens; review nb-restore r2 S1,
        # lane nb-kernel); and a learner who rebinds the worker's _evn_nb_host.mask (the kernel looks it up at each
        # call, so a learner function runs where the mask starts, and one that does not call the real mask leaves a Stop
        # live there; review nb-kernel r3 S1, not closed); and Pyodide's own event loop, which finishes this coroutine
        # after the mask, before the worker unmasks: its Python (webloop's _decrement_in_progress, call_soon /
        # call_later, asyncio's Handle) reads shared names a learner can rebind - builtins.getattr, asyncio.Handle's
        # methods, WebLoop's - so a learner's rebinding runs there (lane nbres-1203o, found by test_notebook.js' general
        # row nolearn, which rebinds every other builtin and module function and sees none run masked; review
        # nbres-1203o r1 N2; not closed); and, as a call now starts masked (lane todo-ext-a-1204p, run()'s first lines),
        # the event loop's Python that starts this coroutine: asyncio's isfuture (ensure_future, as the worker awaits
        # run()) reads builtins.hasattr, and the Handle it schedules is asyncio.Handle's; and a learner who rebinds the
        # worker's _evn_nb_host.unmask (looked up at each call's start, as mask is): a no-op leaves every later call
        # masked, each Stop then the client's 3 s restart (review todo-ext-a-1204p r1 N2, not closed). Also not closed
        # (r1 N3): a Stop raised at _stoppable's entry, after _release took _figs, drops figures a probe left open, so
        # the learner's next cell draws them. The same event-loop Python resumes run() after a cell's masked package
        # load (lane extide-c-1204p), so on a cell that loads a package those names run masked there too; and while that
        # load is awaited the event loop runs whatever else is due under the mask - a learner's background task from an
        # earlier cell, the loader's own Python (importlib.invalidate_caches: hasattr, the sys.meta_path finders;
        # _package_loader's unpack: shutil, zipfile, tarfile) or a learner's own pyodide_js.loadPackage - review
        # extide-c r1 S1 and todo-ext-a-1204p r2 N6, not closed, NOTEBOOK_DESIGN §3.8; a learner who rebinds
        # _evn_nb_host.resume keeps the mask after a load (review extide-c r1 N2, not closed). BCAM-3 (review
        # bcam_r2_slices C-S3): a browser IDE cell that reaches cv2 awaits _evn_nb_host.jpeg_prepare in that branch, even
        # with nothing to load, so a background task runs there too and jpeg_prepare is one more rebindable name called
        # there; neither changes a Stop: the browser IDE's worker has no interrupt buffer (its mask does nothing, a Stop
        # ends the worker) and the desktop's never prepares (NOTEBOOK_DESIGN §3.8). Also masked (review
        # todo-ext-a-1204p r2 N5): a failed load's re-raise out of run() - Pyodide prints it (sys.excepthook, traceback /
        # linecache, print to sys.stderr) and _gc_hold's gc.isenabled / gc.disable run after the mask
        failed, failure, cut = error is not None, None, False
        if failed:
            try:
                failure = self.format_error(error)
            except KeyboardInterrupt:
                cut = True
            except BaseException:
                pass
        value = None
        if failure is not None:
            error = None
        try:
            sys.stdout.flush()
        except BaseException:
            pass
        try:
            sys.stderr.flush()
        except BaseException:
            pass
        try:
            self._gc_hold()
        except BaseException:
            pass
        # the cell has ended: the rest is the kernel's own, with the SIGINT deferred (R2-S2)
        while True:
            try:
                _host.mask()
                break
            except KeyboardInterrupt:
                continue
        if failed and failure is None:
            name = 'KeyboardInterrupt' if cut else _cname(error)
            failure = {'name': name, 'message': '', 'stack': self._frames_text(error) + name}
            # review nb-runq r1 S3b: its traceback holds run()'s frame, which holds it, so dropped here it would wait for
            # the cyclic gc; held, it is let go at the next call's start (_release)
            self._held.append(error)
            error = None
        if failure is not None:
            return _dumps({'ok': False, 'error': failure, 'figures': figures})
        if exited:
            return _dumps({'ok': False, 'exit': exited, 'figures': figures})
        return _dumps({'ok': True, 'value': text, 'figures': figures})

    # ---- the check probes (§3.8) ----------------------------------------------------------------------------------

    CAP_ITEMS = 10000          # a list, tuple, range or dict summarised up to this many items
    CAP_ELEMENTS = 100000      # a NumPy array up to this many elements
    CAP_REPR = 200             # anything else: its repr, cut here

    def _snapshot(self):
        # random's state and the folder read in C (bound at kernel import), so _restore puts back exact values. sys.path:
        # the object itself, and its items copied by list's C copy when it is a list (a learner's list subclass
        # included, its overrides never called), else None (nothing to copy without running learner code)
        p = _SYS.get('path')
        s = {'modules': dict(_MODULES), 'builtins': dict(_BUILTINS), 'pathobj': p,
             'path': _list_copy(p) if issubclass(type(p), list) else None,
             'ns': dict(self.ns), 'random': (_rng_get(_RNG), _RNG_DICT.get('gauss_next')), 'cwd': _getcwd()}
        p = None
        np = _MODULES.get('numpy')       # sys's dict, not its class (review nb-restore r2 N2)
        if np is not None:
            try:
                s['np'] = (np, np.random.get_state())
            except KeyboardInterrupt:
                raise                            # a Stop ends the probe (_probe's clause; lane nb-kernel, review r1 S2)
            except BaseException:
                pass
        plt = _MODULES.get('matplotlib.pyplot')
        if plt is not None:
            try:
                s['figs'] = (plt, set(plt.get_fignums()))
            except KeyboardInterrupt:
                raise                            # a Stop ends the probe (as above)
            except BaseException:
                pass
        return s

    def _unwind(self, s):
        """review nb-runq r1 B1: the first, unmasked half of a probe's restore, run as its call ends (work's wrapper in
        _probe), inside its redirect: the names the call added to the learner's namespace are taken out, the values it
        replaced put back, and all of them let go here; then the figures it opened are closed. So their __del__ and
        close callbacks run before the mask: stoppable, their printing in the probe's reply, and whatever they rebind
        undone by the masked _restore after it, as when _restore let them go itself. A Stop cuts a step short and is
        reported: True, and the probe replies KeyboardInterrupt (a Stop in a __del__ is otherwise only printed). What it
        cut off is left to the masked _restore, which holds it to the next call's start (_release): those finalizers
        then run after the restore, the B1 effect, on a stopped probe only (review nb-runq r2 N4).
        builtins and sys.modules are unwound here too (review nb-runq r2 S1: left to _restore, what a call bound there
        died at the next call's start, after the restore), sys.modules keeping the notebook packages' modules by
        _restore's own rule (_kept_modules); _restore keeps its copy of both for what a finalizer rebinds or a Stop
        cuts, so review nb2_r1 S4's mutants (nb_test_rows.js) take both copies out, and its finalizer row has a mutant
        per _restore copy. Its last step puts numpy.random's legacy state back (rng below: unmasked, as NumPy's
        set_state is a name a learner can rebind)"""
        dropped = []

        def unbind(d, snap, keep):
            for k in [k for k in d if k not in snap and k not in keep]:
                dropped.append(d.pop(k))
            for k, v in snap.items():
                if k in d and d[k] is not v:
                    dropped.append(d[k])
                    d[k] = v

        plt = None

        def take():
            # pyplot taken first, before the modules the call imported are dropped, and handed to _restore in the
            # snapshot (it closes what a Stop left open here); inside _stoppable, so a Stop here is caught and reported
            # (review tools-follow-nb r1 N2)
            nonlocal plt
            figs = s.get('figs')
            plt = sys.modules.get('matplotlib.pyplot') if figs is None else figs[0]
            if figs is None and plt is not None:
                s['figs'] = (plt, set())
            unbind(self.ns, s['ns'], ())
            unbind(builtins.__dict__, s['builtins'], ())
            # the modules that stay (NB-3) are read here, unmasked (_package_module / _library_module read module
            # attributes, which a learner object in sys.modules can hook), and _restore keeps the same set (review
            # nb-restore r1 S1 A)
            s['kept'] = kept = self._kept_modules(s)
            unbind(sys.modules, s['modules'], kept)

        def close():
            if plt is not None:
                # take() sets s['figs'] on the line after plt, before it drops anything (review tools-follow-nb r2 N2);
                # only a Stop between those two lines leaves it unset, and the KeyError then ends this step inside
                # _stoppable (except BaseException), with nothing dropped by close() yet: harmless
                before = s['figs'][1]
                for n in plt.get_fignums():
                    if n not in before:
                        plt.close(n)

        def rng():
            # numpy.random's legacy state is put back here, unmasked, not in _restore (review tools-follow-nb r3 S1):
            # np.random.set_state is NumPy's Python-level name, which a learner can rebind, and NumPy is imported after
            # the kernel, so it cannot be bound before any learner cell. A hook there runs where a Stop or the timeout
            # reaches it. A Stop as the call ends (here, or anywhere in _unwind before this step: review nb-restore r1 N3)
            # skips it, nothing masked does it again, and that state stays as the call left it; the probe then replies
            # KeyboardInterrupt. Last, so a finalizer the steps above ran cannot change it after
            if 'np' in s:
                np, st = s['np']
                np.random.set_state(st)
        return self._stoppable(take, dropped.clear, close, rng)

    @staticmethod
    def _kept_modules(s):
        """the modules a call imported that stay after it (NB-3, _restore's comment): all of the interpreter's library
        ones when it imported a notebook package, else none"""
        new = {k: m for k, m in sys.modules.items() if k not in s['modules']}
        if any(_package_module(m) for m in new.values()):
            # this exact line is test_notebook_packages.js' NB-3 r2 R2-S1 mutant anchor ('kept = dict(new)'), and
            # nb_test_rows.js' pkgRow mutant's, beside one mutant per site (_unwind's s['kept'], _restore's update)
            kept = {k: m for k, m in new.items() if _library_module(m)}
            return kept
        return {}

    def _restore_dict(self, d, snap):
        """d made snap again; the old d returned. What is dropped or replaced goes to self._held, not away: its
        __del__ would run here, under the mask (after _unwind that is only what a finalizer bound there, or what a Stop
        left it). No key's __hash__ runs (review nb-restore r1 S1 B): d is copied (held), cleared and refilled from snap,
        exact dicts whose stored hashes are used; d keeps its identity. A key a learner gave the same hash as another key
        in that dict still has its __eq__ called on a lookup there (review nb-restore r2 S1)"""
        old = dict(d)
        self._held.append(old)
        d.clear()
        d.update(snap)
        return old

    def _restore(self, s):
        # runs under the mask (R2-S2), after _unwind, so it runs no learner code (review nbstr r3 N1): it undoes what
        # the call's finalizers rebound; what it still drops (a finalizer's new binding, or what a Stop kept _unwind
        # from) is kept in self._held, and figures still open (plt.close runs close callbacks, and pyplot may be a
        # learner's module) are closed, both at the next call's start (_release). pyplot is taken now, as it may be a
        # module the call imported, which the next lines drop
        figs = s.get('figs')
        plt = _MODULES.get('matplotlib.pyplot') if figs is None else figs[0]
        if plt is not None:
            self._figs = (plt, figs[1] if figs else set())
        # NB-3: when the call first imported a notebook package (NumPy, Matplotlib: site-packages), every module it
        # imported from the interpreter's own library stays (review nb3_r2 R2-S1: by that positive list; a learner's
        # file outside /evn/, a module made in the call, a namespace package of the learner's are dropped). A package's C extensions cannot be imported twice in one process
        # (dropped, the next import makes a second NumPy: "The NumPy module was reloaded", and Matplotlib then fails), and
        # the standard-library modules it pulled in are the ones it holds (review nb3_r1 S1: dropped, the next 'import
        # numbers' made a second 'numbers', and isinstance(np.int64(1), numbers.Integral) was False). A call that imported
        # no package drops what it imported, as before (NB-2's colorsys row). The set is the one _unwind read, unmasked
        # (s['kept']); when a Stop or an error cut _unwind before it, every module the call added stays (telling a
        # library module from a learner's would read their attributes here, masked; test_notebook.js maskRows' kept0,
        # lane nb-kernel). Then the snapshot's entries win
        kept = s.get('kept')
        old = self._restore_dict(_MODULES, s['modules'])
        _MODULES.update(old if kept is None else kept)
        _MODULES.update(s['modules'])
        old = None
        self._restore_dict(_BUILTINS, s['builtins'])
        # sys.path: the learner's own object put back when the call rebound it, and its items by list's C methods (no
        # override of a list subclass runs; review tools-follow-nb r3 S1, nb-restore r1 N4)
        p0, cur = s['pathobj'], _SYS.get('path')
        if cur is not p0:
            self._held.append(cur)
            _SYS['path'] = p0
        if s['path'] is not None:
            self._held.append(_list_copy(p0))
            _list_setitem(p0, _ALL, s['path'])
        p0 = cur = None
        self._restore_dict(self.ns, s['ns'])
        # random's state through the C base class, bound at kernel import (random.setstate may be a learner's); the old
        # gauss_next held, as a learner object there would die here
        st, gauss = s['random']
        _rng_set(_RNG, st)
        self._held.append(_RNG_DICT.get('gauss_next'))
        _RNG_DICT['gauss_next'] = gauss
        # numpy.random's legacy state was put back by _unwind (unmasked)
        # the folder: os.chdir only when the call moved it (lane nb-kernel, review nb-restore r2 S1: os.chdir raises an
        # audit event, so a learner's audit hook runs there, masked; os.getcwd raises none). A probe that moved the
        # folder still has its chdir audited; so would one whose folder cannot be read (getcwd raising: not seen in
        # Pyodide, where removing the current folder fails; review nb-kernel r1 N2)
        try:
            here = _getcwd()
        except BaseException:
            here = None
        if here != s['cwd']:
            try:
                _chdir(s['cwd'])
            except BaseException:
                pass

    def _summary(self, v, depth=0):
        """(summary, truncated): §3.8's probe.get form"""
        if v is None or isinstance(v, bool):
            return v, False
        if isinstance(v, str):
            return ''.join((v,)), False        # an exact str (r1 S3a: a learner subclass never reaches the reply)
        if isinstance(v, int):
            if -2 ** 53 <= v <= 2 ** 53:
                return int(v), False
            return {'type': 'int', 'text': ''.join((str(v),))}, False   # an exact str (an int subclass's __str__)
        if isinstance(v, float):
            if _math.isfinite(v):
                return float(v), False
            return {'type': 'float', 'text': repr(float(v))}, False
        np = sys.modules.get('numpy')
        if np is not None:
            if isinstance(v, np.generic):
                return self._summary(v.item(), depth)
            if isinstance(v, np.ndarray):
                flat = v.ravel()
                cut = flat.size > self.CAP_ELEMENTS
                data = [self._summary(x, depth + 1)[0] for x in flat[:self.CAP_ELEMENTS].tolist()]
                # plain ints and an exact str (review tools-follow-nb r2 S1: a learner ndarray subclass's shape / dtype
                # can give an int or str subclass, kept in the reply under the mask); int() copies an int subclass
                d = {'type': 'ndarray', 'shape': [int(x) for x in v.shape], 'dtype': ''.join((str(v.dtype),)), 'data': data}
                if cut:
                    d['truncated'] = True
                return d, cut
        if depth < 50:
            if isinstance(v, range):
                return {'type': 'range', 'start': v.start, 'stop': v.stop, 'step': v.step, 'len': len(v)}, False
            if isinstance(v, (list, tuple)):
                cut = len(v) > self.CAP_ITEMS
                items = []
                for x in v[:self.CAP_ITEMS]:
                    sx, tx = self._summary(x, depth + 1)
                    cut = cut or tx
                    items.append(sx)
                d = {'type': 'list' if isinstance(v, list) else 'tuple', 'items': items}
                if cut:
                    d['truncated'] = True
                return d, cut
            if isinstance(v, dict):
                cut = len(v) > self.CAP_ITEMS
                items = {}
                for i, (k, x) in enumerate(v.items()):
                    if i >= self.CAP_ITEMS:
                        break
                    sx, tx = self._summary(x, depth + 1)
                    cut = cut or tx
                    items[''.join((str(k),))] = sx
                d = {'type': 'dict', 'items': items}
                if cut:
                    d['truncated'] = True
                return d, cut
        try:
            r = ''.join((repr(v),))
        except KeyboardInterrupt:
            raise                              # a Stop inside the learner's __repr__ stops the probe (nbstr)
        except BaseException as e:
            r = '<repr failed: ' + _cname(e) + '>'    # class names read in C: no learner metaclass __name__ (r1 S2)
        d = {'type': _cname(v), 'repr': r[:self.CAP_REPR]}
        if len(r) > self.CAP_REPR:
            d['truncated'] = True
        return d, len(r) > self.CAP_REPR

    def _probe(self, work):
        """run work() between snapshot and restore, its printing captured; the reply as a JSON text. The streams are
        put back and the state restored with the SIGINT deferred (R2-S2), so a timed-out probe always restores and never
        leaves sys.stdout / sys.stderr pointing at its buffer. As the call ends (returned or raised), still unmasked and
        inside the redirect, _unwind lets go of what it bound (review nb-runq r1 B1) and gc is held off for the mask"""
        if self._release():
            try:
                self._gc_hold()                  # review nb-runq r2 N4: this mask too
            except BaseException:
                pass
            while True:
                try:
                    _host.mask()
                    break
                except KeyboardInterrupt:
                    continue
            return _dumps({'ok': False, 'error': {'type': 'KeyboardInterrupt', 'message': ''}, 'stdout': ''})
        out = _io.StringIO()
        snap = streams = None
        learner = work

        def work():
            try:
                return learner()
            finally:
                stopped = self._unwind(snap)
                self._gc_hold()
                if stopped:
                    raise KeyboardInterrupt
        reply = {'ok': False, 'error': {'type': 'KeyboardInterrupt', 'message': ''}}
        try:
            try:
                # review nb-restore r2 N2: the snapshot and the streams are read inside the try, so a Stop there (a
                # learner key's __eq__ in a dict copy, a learner numpy / pyplot's own functions) ends in the clauses below
                # with the KeyboardInterrupt reply; nothing taken, nothing restored. Both through sys's dict, not its class,
                # and so is the redirect (review nb-kernel r1 S1: a learner's sys class with a stdout property kept the
                # probe's buffer when the redirect went through the class and the put-back through the dict)
                snap = self._snapshot()
                streams = (_SYS.get('stdout'), _SYS.get('stderr'))
                _SYS['stdout'] = _SYS['stderr'] = out
                try:
                    reply = work()
                except BaseException as e:
                    # review nb-runq r2 S2: exact strs (the class name read in C; ''.join copies a learner str
                    # subclass __str__ gave), so it is let go here, unmasked, not with the reply under the mask
                    reply = {'ok': False, 'error': {'type': _cname(e), 'message': ''.join((str(e),))}}
            finally:
                while True:
                    try:
                        _host.mask()
                        break
                    except KeyboardInterrupt:
                        continue
                # review nb-restore r2 N1: masked, so through sys's dict, not its class (a learner's sys.__class__)
                if streams is not None:
                    _SYS['stdout'], _SYS['stderr'] = streams
                if snap is not None:
                    self._restore(snap)
        except KeyboardInterrupt:
            # review gf5nb_r3 S1: a Stop inside the handler's str(e) (the learner's __str__) escapes it; it ends here,
            # masked, as the default KeyboardInterrupt reply. Invariant: no exception leaves _probe (this clause and the
            # next), so Pyodide never formats one whose __context__ is the learner's exception (that would run its
            # __str__ masked). The learner's exception is that __context__: held to the next call's start (its __del__
            # unmasked, _release)
            self._held.append(_exception())
        except BaseException as x:
            # review nbstr_r1 S3, nb-runq r1 S2: the handler's str(e) raised (a learner __str__ that calls str(self):
            # RecursionError; or SystemExit, GeneratorExit, a learner's own BaseException class), or the snapshot did (a
            # learner key's __eq__ that raises: its class is the reply's type; review nb-restore r2 N2).
            # Masked here, so the reply is made in C only: the learner exception's class name (x's __context__) and
            # traceback's own text for an unprintable message
            c = _CONTEXT(x)
            reply = {'ok': False, 'error': {'type': _cname(x if c is None else c), 'message': '<exception str() failed>'}}
            self._held.append(x)
            c = None
        reply['stdout'] = out.getvalue()
        return _dumps(reply)

    def probe_call(self, fn, args, kwargs):
        def work():
            f = self.ns.get(fn)
            if f is None or not callable(f):
                return {'ok': False, 'error': {'type': 'NameError', 'message': fn + ' is not a function in the notebook: run its cell first'}}
            value = f(*_json.loads(args), **_json.loads(kwargs))
            return {'ok': True, 'value': self._summary(value)[0]}
        return self._probe(work)

    def probe_get(self, names):
        def work():
            values = {}
            for n in _json.loads(names):
                values[n] = self._summary(self.ns[n])[0] if n in self.ns else {'missing': True}
            return {'ok': True, 'value': values}
        return self._probe(work)

    def probe_rule(self, code):
        """probe.rule (lane chkC-1222p): the check's own code, run between the snapshot and the restore as a call is, over a
        copy of the learner's names (a name the rule binds is never the learner's), its last expression summarised.
        Invariant (review chkC_r1 B1): a rule sees Python's own max, sum, len ..., whatever a cell named so"""
        def work():
            ns = {k: v for k, v in self.ns.items() if k not in _BUILTIN_NAMES}
            ns['__name__'] = '__check__'
            return {'ok': True, 'value': self._summary(_eval_code(code, ns, filename='<check>'))[0]}
        return self._probe(work)

    def _ser(self, v, depth=0):
        """lossless, for the reference worker (§3.8 probe.ref); raises TypeError for a value it cannot copy"""
        if depth > 100:
            raise TypeError('a value nested this deep cannot be copied into the check')
        if v is None or isinstance(v, (bool, str)):
            return v
        if isinstance(v, int):
            return {'$int': str(int(v))}
        if isinstance(v, float):
            return {'$float': repr(float(v))}
        if isinstance(v, complex):
            return {'$complex': [repr(v.real), repr(v.imag)]}
        np = sys.modules.get('numpy')
        if np is not None:
            if isinstance(v, np.ndarray):
                if v.dtype.hasobject:
                    raise TypeError('an array of Python objects cannot be copied into the check')
                a = np.ascontiguousarray(v)
                return {'$nd': [a.dtype.str, list(a.shape), _base64.b64encode(a.tobytes()).decode('ascii')]}
            if isinstance(v, np.generic):
                a = np.asarray(v)
                return {'$np': [a.dtype.str, _base64.b64encode(a.tobytes()).decode('ascii')]}
        if isinstance(v, range):
            return {'$range': [v.start, v.stop, v.step]}
        if isinstance(v, list):
            return {'$list': [self._ser(x, depth + 1) for x in v]}
        if isinstance(v, tuple):
            return {'$tuple': [self._ser(x, depth + 1) for x in v]}
        if isinstance(v, (set, frozenset)):
            return {'$set' if isinstance(v, set) else '$frozenset': [self._ser(x, depth + 1) for x in v]}
        if isinstance(v, dict):
            return {'$dict': [[self._ser(k, depth + 1), self._ser(x, depth + 1)] for k, x in v.items()]}
        raise TypeError('a ' + type(v).__name__ + ' cannot be copied into the check')

    def _deser(self, o):
        if o is None or isinstance(o, (bool, str)):
            return o
        (tag, body), = o.items()
        if tag == '$int':
            return int(body)
        if tag == '$float':
            return float(body)
        if tag == '$complex':
            return complex(float(body[0]), float(body[1]))
        if tag == '$range':
            return range(*body)
        if tag == '$list':
            return [self._deser(x) for x in body]
        if tag == '$tuple':
            return tuple(self._deser(x) for x in body)
        if tag == '$set':
            return set(self._deser(x) for x in body)
        if tag == '$frozenset':
            return frozenset(self._deser(x) for x in body)
        if tag == '$dict':
            return {self._deser(k): self._deser(x) for k, x in body}
        if tag in ('$nd', '$np'):
            import numpy as np
            if tag == '$np':
                return np.frombuffer(_base64.b64decode(body[1]), dtype=np.dtype(body[0]))[0]
            return np.frombuffer(_base64.b64decode(body[2]), dtype=np.dtype(body[0])).reshape(body[1]).copy()
        raise TypeError('unknown value in the check: ' + tag)

    def probe_ser(self, names, limit):
        was, self._gc_was = self._gc_was, None      # gc back on as before the last mask (r1 S3c; no mask here)
        if was:
            _gc.enable()
        try:
            values = {}
            for n in _json.loads(names):
                if n not in self.ns:
                    return _json.dumps({'ok': False, 'error': {'type': 'NameError', 'message': n + ' is not defined in the notebook: run its cell first'}})
                values[n] = self._ser(self.ns[n])
            text = _json.dumps(values)
        except TypeError as e:
            return _json.dumps({'ok': False, 'error': {'type': 'TypeError', 'message': str(e)}})
        if len(text) > limit:
            return _json.dumps({'ok': False, 'error': {'type': 'TooLarge', 'message': 'too large to check'}})
        return _json.dumps({'ok': True, 'value': text})

    async def ref_run(self, code, inputs):
        """the reference worker: the check's own code in this fresh interpreter, the learner's values bound by name"""
        out = _io.StringIO()
        try:
            stop = self.check_imports(code)
            if stop:
                return _json.dumps({'ok': False, 'error': {'type': 'Refused', 'message': stop}})
            # NB-3: a learner's NumPy value copied in needs NumPy here too
            if ('"$nd"' in inputs or '"$np"' in inputs) and 'numpy' in self.packages:
                self.to_load.add(self.packages['numpy'])
            if self.to_load:
                import pyodide_js
                await pyodide_js.loadPackage(sorted(self.to_load))
            # BCAM-3: a check's reference reads a JPEG as the learner's run does (§3.4)
            if 'cv2' in self.seen and _host.jpeg_ready:
                await _host.jpeg_prepare()
                self._wrap_cv2_quiet()
            ns = {'__name__': '__reference__', '__builtins__': builtins}
            for k, v in _json.loads(inputs).items():
                ns[k] = self._deser(v)
            with _contextlib.redirect_stdout(out), _contextlib.redirect_stderr(out):
                value = await _eval_code_async(code, ns, filename='<reference>')
            return _json.dumps({'ok': True, 'value': self._summary(value)[0], 'stdout': out.getvalue()})
        except BaseException as e:
            return _json.dumps({'ok': False, 'error': {'type': type(e).__name__, 'message': str(e)}, 'stdout': out.getvalue()})
`;function Ue(e){return e.startsWith(".")||e==="Submissions"||e==="__pycache__"}s(Ue,"skippedFolder");function vr(e){return e.length>3&&e[0]===255&&e[1]===216&&e[2]===255}s(vr,"isJpeg");function It(e){if(!vr(e))return;let t=2;for(;t+3<e.length;){if(e[t]!==255)return;let n=e[t+1];if(n===255){t++;continue}if(n===1||n>=208&&n<=217){t+=2;continue}let l=e[t+2]<<8|e[t+3];if(n>=192&&n<=207&&n!==196&&n!==200&&n!==204){if(t+8>=e.length)return;let a=e[t+5]<<8|e[t+6],o=e[t+7]<<8|e[t+8];return o&&a?{w:o,h:a}:void 0}if(n===218||l<2)return;t+=2+l}}s(It,"jpegSize");function Ft(e){return/\.jpe?g$/i.test(e)}s(Ft,"jpegName");function xr(e,t,n){let l=new Uint8Array(t*n*3);for(let a=0,o=0;o<l.length;a+=4,o+=3)l[o]=e[a+2],l[o+1]=e[a+1],l[o+2]=e[a];return l}s(xr,"rgbaToBgr");function Ct(e=globalThis){if(!(typeof e.createImageBitmap!="function"||typeof e.OffscreenCanvas!="function"||typeof e.Blob!="function"))return async t=>{let n=await e.createImageBitmap(new e.Blob([t],{type:"image/jpeg"}),{colorSpaceConversion:"none",premultiplyAlpha:"none"});try{let a=new e.OffscreenCanvas(n.width,n.height).getContext("2d",{willReadFrequently:!0});a.drawImage(n,0,0);let o=a.getImageData(0,0,n.width,n.height).data;return{w:n.width,h:n.height,bgr:xr(o,n.width,n.height)}}finally{n.close?.()}}}s(Ct,"browserJpegDecoder");async function de(e,t=globalThis){let n=new Uint8Array(await t.crypto.subtle.digest("SHA-256",e)),l="";for(let a of n)l+=a.toString(16).padStart(2,"0");return l}s(de,"sha256Hex");var be=class{constructor(t=67108864){this.cap=t;this.map=new Map;this.used=0}static{s(this,"JpegCache")}get bytes(){return this.used}get size(){return this.map.size}has(t){return this.map.has(t)}get(t){let n=this.map.get(t);return n&&(this.map.delete(t),this.map.set(t,n)),n}retain(t){for(let[n,l]of[...this.map])t.has(n)||(this.map.delete(n),this.used-=l.bgr.length)}sizeOf(t){return this.map.get(t)?.bgr.length??0}fits(t){return this.used+t<=this.cap}put(t,n){if(n.bgr.length>this.cap)return!1;let l=this.map.get(t);for(l&&(this.used-=l.bgr.length,this.map.delete(t));this.used+n.bgr.length>this.cap&&this.map.size;){let[a,o]=this.map.entries().next().value;this.map.delete(a),this.used-=o.bgr.length}return this.map.set(t,n),this.used+=n.bgr.length,!0}};var Rt=s(()=>performance.timeOrigin+performance.now(),"hopNow");var Sr="this level pads LINK to the frames your program fetches: use `grab()` (frame.jpg)";function Bt(e){let t=new Map(e.cams.map(n=>[n.id,n.format]));return{port:e.port,token:e.token,requireToken:e.requireToken,run:e.run,formats:t,newest:new Map(e.frames.filter(n=>t.has(n.cam)).map(n=>[n.cam,n])),serial:{},stopped:!1,padActive:e.padActive}}s(Bt,"snapshotState");function Ot(e,t,n){return e.run>t||e.run===t&&e.k>n}s(Ot,"newer");function Nr(e,t){if(e.length!==t.length)return!1;let n=0;for(let l=0;l<e.length;l++)n|=e.charCodeAt(l)^t.charCodeAt(l);return n===0}s(Nr,"sameSecret");var Mt=new TextEncoder,L=s((e,t)=>({status:e,headers:{"Content-Type":"text/plain"},body:Mt.encode(t+`
`)}),"refusal");function Ut(e,t){return{u:new URL(t.url,`http://127.0.0.1:${e.port}`),method:(t.method??"GET").toUpperCase()}}s(Ut,"parse");var Er=s(()=>L(401,"token required (see ~/.evn/sim-endpoints.json)"),"refusal401");function Dt(e,t,n,l){let a=t.headers?.authorization??t.headers?.Authorization??"",o=n.searchParams.get("token")||(a.startsWith("Bearer ")?a.slice(7).trim():""),i=Nr(o,e.token);return e.requireToken&&!i?Er():l!=="GET"&&l!=="HEAD"?L(405,"GET only"):{known:i}}s(Dt,"gate");function Lt(e,t,n,l,a){let{u:o,method:i}=Ut(e,t),_=Dt(e,t,o,i);if("status"in _)return _;if(e.stopped)return L(503,"the simulator panel closed");if(n)return L(499,"the request was abandoned");if(o.pathname==="/meta")return{status:200,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:Mt.encode(JSON.stringify({port:e.port,run:e.run,serial:e.serial,cameras:[...e.formats.keys()].map(N=>{let M=e.newest.get(N);return{id:N,frame:M?M.k:null,run:M?M.run:null}})}))};if(o.pathname.startsWith("/lidar/"))return L(404,"no such lidar or path");let g=/^\/cam\/(\d+)\/(stream\.mjpg|frame\.(jpg|png))$/.exec(o.pathname),k=g?Number(g[1]):0;if(!g||!e.formats.has(k))return L(404,"no such camera or path");if(g[2]==="stream.mjpg")return L(400,"stream.mjpg is a stream: open it with cv2.VideoCapture");let x=g[3]==="png"?"image/png":"image/jpeg",w=o.searchParams.get("after"),E=w===null?-1:Number(w),O=Number(o.searchParams.get("wait")??(w===null?0:2e3))||0,c=Math.max(0,Math.min(1e4,O)),S=o.searchParams.get("run"),T=S===null?e.run:Number(S),C=s(()=>{let N=e.newest.get(k);if(!N||w!==null&&!Ot(N,T,E))return{status:204,headers:{"X-EVN-Run":String(e.run)},body:new Uint8Array(0)};if(N.mime!==x)return L(406,`camera ${k} is configured for ${N.mime}`);let M=w===null?0:N.run===T?Math.max(0,N.k-E-1):N.k;return i!=="HEAD"&&a(N),{status:200,headers:{"Content-Type":x,"Content-Length":String(N.bytes.length),"Cache-Control":"no-store","X-EVN-Run":String(N.run),"X-EVN-Frame":String(N.k),"X-EVN-Exposure-Us":String(N.tExpUs),"X-EVN-Exposure-Len-Us":String(N.eLenUs),"X-EVN-Available-Us":String(N.tAvailUs),"X-EVN-Dropped":String(M)},body:i==="HEAD"?new Uint8Array(0):N.bytes}},"send"),U=e.newest.get(k);return U&&Ot(U,T,E)||c===0||l?C():{known:_.known,cam:k,after:E,clientRun:T,wait:c,send:C}}s(Lt,"prepareFrame");function $t(e,t){let{u:n,method:l}=Ut(e,t),a=Dt(e,t,n,l);if("status"in a)return a;if(e.stopped)return L(503,"the simulator panel closed");let o=/^\/cam\/(\d+)\/stream\.mjpg$/.exec(n.pathname),i=o?Number(o[1]):0;return!o||!e.formats.has(i)?L(404,"no such camera or path"):e.formats.get(i)==="png"?L(406,`camera ${i} is configured for image/png: use frame.png`):e.padActive?L(409,Sr):{cam:i,known:a.known}}s($t,"streamGate");var zt=["/evn","/work"],Ar=1e3,Pr=64;function qt(e){let t=null,n=null,l={},a=-1,o=!1,i=Promise.resolve(),_=new Map,g=new Map,k=new Map,x=0,w=new Map,E=[],O=new Set,c=!1,S=s((r,d)=>new Promise(v=>{let b,P=s(I=>{b!==void 0&&clearTimeout(b),O.delete(j),v(I)},"end"),j=s(()=>{if(c){P(void 0);return}let I=d?.();I!==void 0&&P(I)},"check");if(c){setTimeout(()=>P(void 0),0);return}O.add(j),r>=0&&r<=2147483647&&(b=setTimeout(()=>P(void 0),r))}),"pause"),T=s(()=>{for(let r of[...O])r()},"wake"),C=new Map,U=new Map,N=new Map,M,ke,ve="",De=s(()=>{if(!t||!ve)return;let r=`${ve}/.evn`,d=`${r}/sim-endpoints.json`;try{ke===void 0?t.FS.analyzePath(d).exists&&t.FS.unlink(d):(t.FS.mkdirTree(r),t.FS.writeFile(d,ke))}catch{}},"writeEndpoints"),Wt=s(()=>{for(let r of C.values())r(void 0);C.clear();for(let r of U.values())r(void 0);U.clear(),N.clear(),M=void 0,Kt()},"camEnd"),$=new Map,Y=new Map,re=new Map,ce=new Set,Kt=s(()=>{for(let r of[...ce])r();for(let r of re.values())r(!1);Y.clear(),re.clear(),$.clear()},"serEnd"),xe=s((r,d)=>new Promise(v=>{let b=s(j=>{ce.delete(P),v(j)},"end"),P=s(()=>b(d),"f");if(ce.add(P),c){P();return}r.then(b)}),"orStop"),Se,Le=[],Ne=s(()=>new Promise(r=>{if(!Se){let d=new MessageChannel;d.port1.onmessage=()=>{Le.shift()?.()},Se=d.port2}Le.push(r),Se.postMessage(0)}),"turn"),Gt=s((r,d,v,b)=>{if(!d.n||v<=0)return;let P=[],j=0,I=!1;for(;d.chunks.length&&j<v&&!I;){let u=d.chunks[0],y=Math.min(u.length,v-j);if(b){let p=u.subarray(0,y).indexOf(10);p>=0&&(y=p+1,I=!0)}P.push(u.subarray(0,y)),j+=y,y===u.length?d.chunks.shift():d.chunks[0]=u.subarray(y)}d.n-=j,e.post({t:"serTook",sid:r,n:j});let h=new Uint8Array(j),f=0;for(let u of P)h.set(u,f),f+=u.length;return h},"serTake"),Jt=s(r=>({status:r.status,headers:JSON.stringify(r.headers),body:r.body}),"asAnswer"),$e=s((r,d,v,b)=>{a>=0&&e.post({t:"camServed",id:a,cam:r,run:d,k:v,stamp:b})},"lookServed"),ze=s(()=>Number(t?._module?.HEAP8?.length??0),"memory"),qe=s(r=>{let d=new TextDecoder;return{write(v){let b=d.decode(v,{stream:!0});return b&&a>=0&&e.post({t:r,id:a,text:b}),v.length}}},"streams"),Ee=s(r=>`${r.size}:${+r.mtime}`,"keyOf"),W,Vt=new Uint8Array(1),Ae=s(()=>{W&&t&&t.setInterruptBuffer(W)},"unmask"),We=s(()=>{W&&t&&t.setInterruptBuffer(Vt)},"mask"),Ht=s(()=>!W||!t?!1:Atomics.load(W,0)!==0?!0:(t.setInterruptBuffer(W),!1),"resume"),Yt={ok:!1,error:{name:"KeyboardInterrupt",message:"",stack:"KeyboardInterrupt"}},X=[],B=new be,ne=new Map,se=new Set,pe=new Set,ue={decodes:0,prepared:0,failed:0};async function Pe(r,d){if(!(!e.jpegDecode||se.has(d)))try{let v=await e.jpegDecode(r);return ue.decodes++,v}catch{se.add(d),ue.failed++;return}}s(Pe,"jpegOne");let fe=new Set;async function Xt(r){if(fe=new Set,!(!r||!e.jpegDecode)){for(let d of r.newest.values())if(d.mime==="image/jpeg")try{let v=await de(d.bytes);if(fe.add(v),B.has(v)||se.has(v))continue;let b=await Pe(d.bytes,v);b&&B.put(v,b)}catch{}}}s(Xt,"lookPrepare");async function Qt(){if(!e.jpegDecode)return;let r=t.FS,d=[],v=s(p=>{let F;try{F=r.readdir(p)}catch{return}for(let A of F){if(A==="."||A==="..")continue;let K=`${p}/${A}`,je;try{je=r.stat(K)}catch{continue}if(r.isDir(je.mode)){Ue(A)||v(K);continue}r.isFile(je.mode)&&Ft(A)&&d.push(K)}},"walk");for(let p of zt)v(p);let b="";try{b=String(r.cwd()).replace(/\/+$/,"")+"/"}catch{}let P=d.filter(p=>b&&p.startsWith(b)).sort(),j=d.filter(p=>!(b&&p.startsWith(b))).sort(),I=[];for(let p of[...P,...j])try{let F=Ee(r.stat(p)),A=ne.get(p);(!A||A.key!==F)&&(A={key:F,sha:await de(r.readFile(p))},ne.set(p,A)),I.push({p,sha:A.sha})}catch{}let h=new Set(d);for(let p of[...ne.keys()])h.has(p)||ne.delete(p);let f=B.cap;for(let p of fe)f-=B.sizeOf(p);let u=new Set(fe),y=[];for(let p of I){if(u.has(p.sha)||se.has(p.sha)||pe.has(p.sha))continue;let F=B.sizeOf(p.sha);if(!F){try{let A=It(r.readFile(p.p));if(A&&(F=A.w*A.h*3,F>B.cap)){pe.add(p.sha);continue}}catch{continue}y.push(p)}F>f||(u.add(p.sha),f-=F)}B.retain(u);for(let p of y)if(u.has(p.sha))try{let F=r.readFile(p.p),A=await de(F);if(A!==p.sha&&ne.delete(p.p),B.has(A)||se.has(A)||pe.has(A))continue;let K=await Pe(F,A);if(!K)continue;if(K.bgr.length>B.cap){pe.add(A);continue}if(!B.fits(K.bgr.length))continue;B.put(A,K),ue.prepared++}catch{}}s(Qt,"jpegPrepare");function Ke(r){let d=t.FS,v=[];for(let b of r??[])try{let P=b.path.slice(0,b.path.lastIndexOf("/"));P&&d.mkdirTree(P),d.writeFile(b.path,b.data),typeof b.mtime=="number"&&d.utime(b.path,b.mtime,b.mtime),_.set(b.path,Ee(d.stat(b.path)))}catch{v.push(b.path)}return X.push(...v),v}s(Ke,"writeMirror");function Ge(){let r=t.FS,d=[],v=s(b=>{let P;try{P=r.readdir(b)}catch{return}for(let j of P){if(j==="."||j==="..")continue;let I=`${b}/${j}`,h;try{h=r.stat(I)}catch{continue}if(r.isDir(h.mode)){Ue(j)||v(I);continue}if(!r.isFile(h.mode))continue;let f=Ee(h);_.get(I)!==f&&(d.push({path:I,data:r.readFile(I)}),_.set(I,f))}},"walk");for(let b of zt)v(b);return d}s(Ge,"scanChanged");async function Zt(r){let d=Date.now();r.files&&(Q?.serve({"pyodide.asm.wasm":{body:r.files.wasm,type:"application/wasm"},"python_stdlib.zip":{body:r.files.stdlib,type:"application/zip"}}),e.loadGlue?.(r.files.asm),Q?.closeImportScripts());let v=new Set(Object.values(JSON.parse(r.lock).packages||{}).map(h=>String(h.file_name)));Q?.provide(h=>v.has(h)?new Promise((f,u)=>{let y=++x;k.set(y,{resolve:f,reject:u}),e.post({t:"file",req:y,name:h})}):void 0),t=await Me({indexURL:r.indexURL,packageBaseUrl:r.packageDir??r.indexURL,...r.packageDir?{packageCacheDir:r.packageDir}:{},lockFileContents:r.lock,jsglobals:tt(globalThis),stdout:s(()=>{},"stdout"),stderr:s(()=>{},"stderr")});let b=typeof WebAssembly.Suspending=="function"&&t._module?._PyEM_CountArgsPtr!==0;!b&&t._module&&(t._module.jspiSupported=!1);let P=t.loadPackage.bind(t);t.loadPackage=async(h,f={})=>{let u=[],y=await P(h,{...f,messageCallback:f.messageCallback??(()=>{}),errorCallback:s(p=>{u.push(p),f.errorCallback?.(p)},"errorCallback")});if(u.length)throw new Error(u.join(`
`));return y},t.setStdout(qe("stdout")),t.setStderr(qe("stderr")),r.interrupt&&(W=new Uint8Array(r.interrupt),t.setInterruptBuffer(W)),o=!!r.mirror,t.registerJsModule("_evn_nb_host",l={program:"",mask:We,unmask:Ae,resume:Ht,jpeg_ready:!!e.jpegDecode,jpeg_prepare:s(()=>Qt().catch(()=>{}),"jpeg_prepare"),jpeg_get:s(h=>B.get(String(h)),"jpeg_get"),jpeg_decode:s(async h=>{let f=new Uint8Array(h),u=await de(f),y=B.get(u);if(y)return y;let p=await Pe(f,u);return p&&B.put(u,p),p},"jpeg_decode"),jpeg_stats:s(()=>JSON.stringify({...ue,cached:B.size,bytes:B.bytes}),"jpeg_stats"),stopping:s(()=>{let h=c;return c=!1,h},"stopping"),ask_input:s(h=>new Promise(f=>{if(c||a<0){f(void 0);return}let u=++x;w.set(u,f),e.post({t:"ask",id:a,req:u,prompt:String(h)})}),"ask_input"),sleep:s(h=>S(Math.max(0,Number(h)||0)).then(()=>{}),"sleep"),wait_key:s(async h=>{let f=Number(h)||0;return await S(E.length||f<0?0:f>0?f:-1,()=>E.shift())??E.shift()??-1},"wait_key"),show:s((h,f)=>{if(a<0)return;if(f==null){e.post({t:"show",id:a,name:String(h),close:!0});return}let u=f.toJs?f.toJs():f;e.post({t:"show",id:a,name:String(h),png:new Uint8Array(u)})},"show"),cam_request:s((h,f,u)=>new Promise(y=>{if(c||a<0){y(void 0);return}let p=++x;C.set(p,y),e.post({t:"cam",id:a,req:p,method:String(h),url:String(f),headers:String(u)})}),"cam_request"),cam_now:s((h,f,u)=>{if(!M||a<0)return;let y=Lt(M,{method:String(h),url:String(f),headers:JSON.parse(String(u)||"{}")},!1,!0,p=>$e(p.cam,p.run,p.k,!0));return Jt("status"in y?y:y.send())},"cam_now"),cam_open:s((h,f)=>new Promise(u=>{if(c||a<0){u(void 0);return}let y=++x;U.set(y,u),e.post({t:"camOpen",id:a,req:y,url:String(h),headers:String(f)})}),"cam_open"),cam_next:s(async h=>{let f=N.get(Number(h));if(!f)return;let u=s(()=>f.held?f.held:f.ended?null:void 0,"take"),y=u()??await S(-1,u);if(y)return f.held=void 0,e.post({t:"camReady",sid:Number(h)}),y},"cam_next"),cam_close:s(h=>{N.delete(Number(h))&&e.post({t:"camClose",sid:Number(h)})},"cam_close"),cam_stream_now:s((h,f)=>{if(!M||a<0)return;let u=$t(M,{url:String(h),headers:JSON.parse(String(f)||"{}")});if("status"in u)return{status:u.status,body:u.body};let y=M.newest.get(u.cam);return!y||y.mime!=="image/jpeg"?{status:204,body:new Uint8Array(0)}:($e(y.cam,y.run,y.k,!1),{status:200,body:y.bytes})},"cam_stream_now"),serial:!1,ser_open:s(async h=>{let f={sid:0,why:""};if(a<0)return f;let u=++x;e.post({t:"serOpen",id:a,req:u,port:Number(h)});let y=await xe(new Promise(p=>{Y.set(u,p)}),void 0);return!y&&Y.has(u)&&Y.set(u,p=>{p.sid&&($.delete(p.sid),e.post({t:"serClose",sid:p.sid}))}),y??f},"ser_open"),ser_read:s(async(h,f,u,y)=>{let p=$.get(Number(h));if(await Ne(),!p||p.gone!==void 0||c)return;let F=s(()=>p.gone!==void 0?null:Gt(Number(h),p,Number(f),!!y),"take"),A=F();return(A===void 0?await S(Number(u),F):A)??void 0},"ser_read"),ser_waiting:s(async h=>{let f=$.get(Number(h));return await Ne(),f&&!f.n&&f.gone===void 0&&await S(0,()=>f.n||f.gone!==void 0?!0:void 0),f?.n??0},"ser_waiting"),ser_gone:s(h=>{let f=$.get(Number(h));return f?f.gone:"the port is closed"},"ser_gone"),ser_write:s(async(h,f)=>{let u=$.get(Number(h)),y=new Uint8Array(f.toJs?f.toJs():f);if(await Ne(),!u||(await xe(u.writing,void 0),u.gone!==void 0||c))return!1;let p=++x,F=new Promise(A=>{re.set(p,A)});return u.writing=F,e.post({t:"serWrite",sid:Number(h),req:p,bytes:y}),xe(F,!1)},"ser_write"),ser_close:s(h=>{$.delete(Number(h))&&e.post({t:"serClose",sid:Number(h)})},"ser_close"),copy_in:s((h,f)=>new Promise(u=>{let y=++x;g.set(y,u),e.post({t:"copyIn",id:a,req:y,path:String(h),cwd:String(f)})}),"copy_in")}),ve=String(t.runPython('__import__("os").path.expanduser("~")')),De(),t.runPython(Tt,{filename:"<evn-kernel>"});let j=t.globals.get("_EvnKernel"),I=t.toPy({workdir:r.workdir,roots:r.roots,unvendored:r.unvendored,packages:r.packages,missing:r.missing??[],missing_line:r.missingLine??null,has:r.has,modules:r.modules});n=j(I),I.destroy(),j.destroy(),e.post({t:"ready",ms:Date.now()-d,memory:ze(),jspi:b})}s(Zt,"init");async function er(r,d,v,b,P,j,I,h){a=r,l.serial=!!(j&&h),M=j&&I?Bt(I):void 0,X=[],c=!1,E.length=0;let f=j&&o?setInterval(()=>{if(a===r)try{let p=Ge();p.length&&e.post({t:"files",id:r,changed:p,unwritten:X.length?[...X]:void 0})}catch{}},Ar):void 0;for(let p of P??[])_.delete(p);let u;try{Ke(b),await Xt(M),l.program=j||"",We();try{u=JSON.parse(await n.run(d,v))}finally{Ae()}}catch(p){u=p?.type==="KeyboardInterrupt"?Yt:{ok:!1,error:{name:String(p?.name??"Error"),message:String(p?.message??p),stack:String(p?.message??p)}}}finally{a=-1,f!==void 0&&clearInterval(f);for(let p of w.values())p(void 0);w.clear(),Wt(),c=!1,T()}let y;if(o)try{y=Ge()}catch(p){e.post({t:"stderr",id:r,text:`The notebook could not read back the cell's files: ${p?.message??p}
`})}e.post({t:"done",id:r,ok:!!u.ok,value:u.value??null,error:u.error,refused:u.refused,install:u.install??void 0,exit:u.exit||void 0,memory:ze(),changed:y,unwritten:X.length?X:void 0,figures:u.figures&&u.figures.length?u.figures:void 0})}s(er,"run");let Je=s(r=>JSON.stringify({ok:!1,error:{type:String(r?.type??r?.name??"Error"),message:String(r?.message??r)}}),"failReply");e.onMessage(r=>{if(r.t==="init")i=i.then(()=>Zt(r)).catch(d=>e.post({t:"failed",message:String(d?.message??d)}));else if(r.t==="run")i=i.then(()=>n?er(r.id,r.code,r.label,r.files,r.dirty,r.program,r.cam,r.serial):e.post({t:"done",id:r.id,ok:!1,error:{name:"KernelError",message:"the notebook's Python did not start",stack:""},memory:0}));else if(r.t==="copyInReply"){let d=g.get(r.req);g.delete(r.req);let v=r.error,b=Ke(r.files);b.length&&(v=`could not put ${b.join(", ")} into the notebook's copy (a folder there has that name?)`),d?.(JSON.stringify({copied:(r.copied??r.files.map(P=>P.path)).filter(P=>!b.includes(P)),error:v??null}))}else if(r.t==="answer"){let d=w.get(r.req);w.delete(r.req),d?.(r.text??void 0)}else if(r.t==="stop"){if(a>=0){c=!0;for(let d of[...ce])d();for(let d of w.values())d(void 0);w.clear();for(let d of C.values())d(void 0);C.clear();for(let d of U.values())d(void 0);U.clear(),T()}}else if(r.t==="camAnswer"){let d=C.get(r.req);r.at!==void 0&&a>=0&&e.post({t:"camHop",id:a,ms:Rt()-r.at}),C.delete(r.req),d?.(r.status===void 0?void 0:{status:r.status,headers:r.headers??"{}",body:r.body??new Uint8Array(0)})}else if(r.t==="camOpened"){let d=U.get(r.req);U.delete(r.req),d&&r.status===200&&!N.has(r.req)&&N.set(r.req,{ended:!1}),(!d||r.status!==200)&&N.delete(r.req),d?.(r.status===void 0?void 0:{status:r.status,sid:r.req,refusal:r.refusal??""})}else if(r.t==="camPart"){!N.has(r.sid)&&U.has(r.sid)&&N.set(r.sid,{ended:!1});let d=N.get(r.sid);d&&(r.bytes?d.held=r.bytes:d.ended=!0,T())}else if(r.t==="serOpened"){let d=Y.get(r.req);Y.delete(r.req),r.ok&&d&&$.set(r.req,{chunks:[],n:0,writing:Promise.resolve()}),d?.({sid:r.ok?r.req:0,why:r.why??""})}else if(r.t==="serBytes"){let d=$.get(r.sid);d&&(d.chunks.push(r.bytes),d.n+=r.bytes.length,T())}else if(r.t==="serWrote"){let d=re.get(r.req);re.delete(r.req),d?.(r.ok)}else if(r.t==="serGone"){let d=$.get(r.sid);d&&(d.gone=r.why,T())}else if(r.t==="camEndpoints")ke=r.json,De();else if(r.t==="key")a>=0&&(E.push(Number(r.code)),E.length>Pr&&E.shift(),T());else if(r.t==="fileReply"){let d=k.get(r.req);k.delete(r.req),d&&(r.data?d.resolve({body:r.data,type:"application/octet-stream"}):d.reject(new Error(r.error??"the package file could not be read")))}else r.t==="probe"?i=i.then(async()=>{let d;try{if(!n)throw new Error("the notebook's Python did not start");try{r.kind==="call"?d=n.probe_call(r.fn,r.args,r.kwargs):r.kind==="get"?d=n.probe_get(JSON.stringify(r.names)):r.kind==="rule"?d=n.probe_rule(r.code):d=n.probe_ser(JSON.stringify(r.names),r.limit)}finally{Ae()}}catch(v){d=Je(v)}e.post({t:"probeDone",id:r.id,reply:d})}):r.t==="ref"&&(i=i.then(async()=>{let d;try{if(!n)throw new Error("the reference's Python did not start");d=await n.ref_run(r.code,r.inputs)}catch(v){d=Je(v)}e.post({t:"refDone",id:r.id,reply:d})}))})}s(qt,"serveKernel");var we=globalThis;qt({post:s(e=>we.postMessage(e),"post"),onMessage:s(e=>{we.onmessage=t=>e(t.data)},"onMessage"),loadGlue:s(e=>{let t=URL.createObjectURL(new Blob([e],{type:"text/javascript"}));try{(Q?.importScripts??we.importScripts)(t)}finally{URL.revokeObjectURL(t)}},"loadGlue"),jpegDecode:Ct(we)});})();
