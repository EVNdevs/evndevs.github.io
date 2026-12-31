"use strict";var Cn=Object.create;var Ye=Object.defineProperty;var On=Object.getOwnPropertyDescriptor;var An=Object.getOwnPropertyNames;var In=Object.getPrototypeOf,Rn=Object.prototype.hasOwnProperty;var a=(t,e)=>Ye(t,"name",{value:e,configurable:!0});var Fn=(t,e,r)=>()=>{if(r)throw r[0];try{return t&&(e=t(t=0)),e}catch(n){throw r=[n],n}};var $=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(r){throw e=0,r}},Bn=(t,e)=>{for(var r in e)Ye(t,r,{get:e[r],enumerable:!0})},jn=(t,e,r,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let s of An(e))!Rn.call(t,s)&&s!==r&&Ye(t,s,{get:()=>e[s],enumerable:!(n=On(e,s))||n.enumerable});return t};var U=(t,e,r)=>(r=t!=null?Cn(In(t)):{},jn(e||!t||!t.__esModule?Ye(r,"default",{value:t,enumerable:!0}):r,t));var Z=$((Aa,wr)=>{"use strict";var yr=["nodebuffer","arraybuffer","fragments"],br=typeof Blob<"u";br&&yr.push("blob");wr.exports={BINARY_TYPES:yr,CLOSE_TIMEOUT:3e4,EMPTY_BUFFER:Buffer.alloc(0),GUID:"258EAFA5-E914-47DA-95CA-C5AB0DC85B11",hasBlob:br,kForOnEventAttribute:Symbol("kIsForOnEventAttribute"),kListener:Symbol("kListener"),kStatusCode:Symbol("status-code"),kWebSocket:Symbol("websocket"),NOOP:a(()=>{},"NOOP")}});var Re=$((Ra,et)=>{"use strict";var{EMPTY_BUFFER:Mn}=Z(),Et=Buffer[Symbol.species];function Un(t,e){if(t.length===0)return Mn;if(t.length===1)return t[0];let r=Buffer.allocUnsafe(e),n=0;for(let s=0;s<t.length;s++){let i=t[s];r.set(i,n),n+=i.length}return n<e?new Et(r.buffer,r.byteOffset,n):r}a(Un,"concat");function kr(t,e,r,n,s){for(let i=0;i<s;i++)r[n+i]=t[i]^e[i&3]}a(kr,"_mask");function vr(t,e){for(let r=0;r<t.length;r++)t[r]^=e[r&3]}a(vr,"_unmask");function Dn(t){return t.length===t.buffer.byteLength?t.buffer:t.buffer.slice(t.byteOffset,t.byteOffset+t.length)}a(Dn,"toArrayBuffer");function Nt(t){if(Nt.readOnly=!0,Buffer.isBuffer(t))return t;let e;return t instanceof ArrayBuffer?e=new Et(t):ArrayBuffer.isView(t)?e=new Et(t.buffer,t.byteOffset,t.byteLength):(e=Buffer.from(t),Nt.readOnly=!1),e}a(Nt,"toBuffer");et.exports={concat:Un,mask:kr,toArrayBuffer:Dn,toBuffer:Nt,unmask:vr};if(!process.env.WS_NO_BUFFER_UTIL)try{let t=require("bufferutil");et.exports.mask=function(e,r,n,s,i){i<48?kr(e,r,n,s,i):t.mask(e,r,n,s,i)},et.exports.unmask=function(e,r){e.length<32?vr(e,r):t.unmask(e,r)}}catch{}});var Er=$((Ba,Sr)=>{"use strict";var xr=Symbol("kDone"),Tt=Symbol("kRun"),Pt=class{static{a(this,"Limiter")}constructor(e){this[xr]=()=>{this.pending--,this[Tt]()},this.concurrency=e||1/0,this.jobs=[],this.pending=0}add(e){this.jobs.push(e),this[Tt]()}[Tt](){if(this.pending!==this.concurrency&&this.jobs.length){let e=this.jobs.shift();this.pending++,e(this[xr])}}};Sr.exports=Pt});var ke=$((La,Cr)=>{"use strict";var Fe=require("zlib"),Nr=Re(),Wn=Er(),{kStatusCode:Tr}=Z(),$n=Buffer[Symbol.species],qn=Buffer.from([0,0,255,255]),rt=Symbol("permessage-deflate"),Q=Symbol("total-length"),be=Symbol("callback"),ie=Symbol("buffers"),we=Symbol("error"),tt,Ct=class{static{a(this,"PerMessageDeflate")}constructor(e){if(this._options=e||{},this._threshold=this._options.threshold!==void 0?this._options.threshold:1024,this._maxPayload=this._options.maxPayload|0,this._isServer=!!this._options.isServer,this._deflate=null,this._inflate=null,this.params=null,!tt){let r=this._options.concurrencyLimit!==void 0?this._options.concurrencyLimit:10;tt=new Wn(r)}}static get extensionName(){return"permessage-deflate"}offer(){let e={};return this._options.serverNoContextTakeover&&(e.server_no_context_takeover=!0),this._options.clientNoContextTakeover&&(e.client_no_context_takeover=!0),this._options.serverMaxWindowBits&&(e.server_max_window_bits=this._options.serverMaxWindowBits),this._options.clientMaxWindowBits?e.client_max_window_bits=this._options.clientMaxWindowBits:this._options.clientMaxWindowBits==null&&(e.client_max_window_bits=!0),e}accept(e){return e=this.normalizeParams(e),this.params=this._isServer?this.acceptAsServer(e):this.acceptAsClient(e),this.params}cleanup(){if(this._inflate&&(this._inflate.close(),this._inflate=null),this._deflate){let e=this._deflate[be];this._deflate.close(),this._deflate=null,e&&e(new Error("The deflate stream was closed while data was being processed"))}}acceptAsServer(e){let r=this._options,n=e.find(s=>!(r.serverNoContextTakeover===!1&&s.server_no_context_takeover||s.server_max_window_bits&&(r.serverMaxWindowBits===!1||typeof r.serverMaxWindowBits=="number"&&r.serverMaxWindowBits>s.server_max_window_bits)||typeof r.clientMaxWindowBits=="number"&&(typeof s.client_max_window_bits=="number"?r.clientMaxWindowBits>s.client_max_window_bits:!s.client_max_window_bits)));if(!n)throw new Error("None of the extension offers can be accepted");return r.serverNoContextTakeover&&(n.server_no_context_takeover=!0),r.clientNoContextTakeover&&(n.client_no_context_takeover=!0),typeof r.serverMaxWindowBits=="number"&&(n.server_max_window_bits=r.serverMaxWindowBits),typeof r.clientMaxWindowBits=="number"?n.client_max_window_bits=r.clientMaxWindowBits:(n.client_max_window_bits===!0||r.clientMaxWindowBits===!1)&&delete n.client_max_window_bits,n}acceptAsClient(e){let r=e[0];if(this._options.clientNoContextTakeover===!1&&r.client_no_context_takeover)throw new Error('Unexpected parameter "client_no_context_takeover"');if(!r.client_max_window_bits)typeof this._options.clientMaxWindowBits=="number"&&(r.client_max_window_bits=this._options.clientMaxWindowBits);else if(this._options.clientMaxWindowBits===!1||typeof this._options.clientMaxWindowBits=="number"&&r.client_max_window_bits>this._options.clientMaxWindowBits)throw new Error('Unexpected or invalid parameter "client_max_window_bits"');return r}normalizeParams(e){return e.forEach(r=>{Object.keys(r).forEach(n=>{let s=r[n];if(s.length>1)throw new Error(`Parameter "${n}" must have only a single value`);if(s=s[0],n==="client_max_window_bits"){if(s!==!0){let i=+s;if(!Number.isInteger(i)||i<8||i>15)throw new TypeError(`Invalid value for parameter "${n}": ${s}`);s=i}else if(!this._isServer)throw new TypeError(`Invalid value for parameter "${n}": ${s}`)}else if(n==="server_max_window_bits"){let i=+s;if(!Number.isInteger(i)||i<8||i>15)throw new TypeError(`Invalid value for parameter "${n}": ${s}`);s=i}else if(n==="client_no_context_takeover"||n==="server_no_context_takeover"){if(s!==!0)throw new TypeError(`Invalid value for parameter "${n}": ${s}`)}else throw new Error(`Unknown parameter "${n}"`);r[n]=s})}),e}decompress(e,r,n){tt.add(s=>{this._decompress(e,r,(i,o)=>{s(),n(i,o)})})}compress(e,r,n){tt.add(s=>{this._compress(e,r,(i,o)=>{s(),n(i,o)})})}_decompress(e,r,n){let s=this._isServer?"client":"server";if(!this._inflate){let i=`${s}_max_window_bits`,o=typeof this.params[i]!="number"?Fe.Z_DEFAULT_WINDOWBITS:this.params[i];this._inflate=Fe.createInflateRaw({...this._options.zlibInflateOptions,windowBits:o}),this._inflate[rt]=this,this._inflate[Q]=0,this._inflate[ie]=[],this._inflate.on("error",Gn),this._inflate.on("data",Pr)}this._inflate[be]=n,this._inflate.write(e),r&&this._inflate.write(qn),this._inflate.flush(()=>{let i=this._inflate[we];if(i){this._inflate.close(),this._inflate=null,n(i);return}let o=Nr.concat(this._inflate[ie],this._inflate[Q]);this._inflate._readableState.endEmitted?(this._inflate.close(),this._inflate=null):(this._inflate[Q]=0,this._inflate[ie]=[],r&&this.params[`${s}_no_context_takeover`]&&this._inflate.reset()),n(null,o)})}_compress(e,r,n){let s=this._isServer?"server":"client";if(!this._deflate){let i=`${s}_max_window_bits`,o=typeof this.params[i]!="number"?Fe.Z_DEFAULT_WINDOWBITS:this.params[i];this._deflate=Fe.createDeflateRaw({...this._options.zlibDeflateOptions,windowBits:o}),this._deflate[Q]=0,this._deflate[ie]=[],this._deflate.on("data",zn)}this._deflate[be]=n,this._deflate.write(e),this._deflate.flush(Fe.Z_SYNC_FLUSH,()=>{if(!this._deflate)return;let i=Nr.concat(this._deflate[ie],this._deflate[Q]);r&&(i=new $n(i.buffer,i.byteOffset,i.length-4)),this._deflate[be]=null,this._deflate[Q]=0,this._deflate[ie]=[],r&&this.params[`${s}_no_context_takeover`]&&this._deflate.reset(),n(null,i)})}};Cr.exports=Ct;function zn(t){this[ie].push(t),this[Q]+=t.length}a(zn,"deflateOnData");function Pr(t){if(this[Q]+=t.length,this[rt]._maxPayload<1||this[Q]<=this[rt]._maxPayload){this[ie].push(t);return}this[we]=new RangeError("Max payload size exceeded"),this[we].code="WS_ERR_UNSUPPORTED_MESSAGE_LENGTH",this[we][Tr]=1009,this.removeListener("data",Pr),this.reset()}a(Pr,"inflateOnData");function Gn(t){if(this[rt]._inflate=null,this[we]){this[be](this[we]);return}t[Tr]=1007,this[be](t)}a(Gn,"inflateOnError")});var ve=$((Ua,st)=>{"use strict";var{isUtf8:Or}=require("buffer"),{hasBlob:Vn}=Z(),Kn=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1,1,1,1,1,0,0,1,1,0,1,1,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,0,1,0];function Hn(t){return t>=1e3&&t<=1014&&t!==1004&&t!==1005&&t!==1006||t>=3e3&&t<=4999}a(Hn,"isValidStatusCode");function Ot(t){let e=t.length,r=0;for(;r<e;)if((t[r]&128)===0)r++;else if((t[r]&224)===192){if(r+1===e||(t[r+1]&192)!==128||(t[r]&254)===192)return!1;r+=2}else if((t[r]&240)===224){if(r+2>=e||(t[r+1]&192)!==128||(t[r+2]&192)!==128||t[r]===224&&(t[r+1]&224)===128||t[r]===237&&(t[r+1]&224)===160)return!1;r+=3}else if((t[r]&248)===240){if(r+3>=e||(t[r+1]&192)!==128||(t[r+2]&192)!==128||(t[r+3]&192)!==128||t[r]===240&&(t[r+1]&240)===128||t[r]===244&&t[r+1]>143||t[r]>244)return!1;r+=4}else return!1;return!0}a(Ot,"_isValidUTF8");function Jn(t){return Vn&&typeof t=="object"&&typeof t.arrayBuffer=="function"&&typeof t.type=="string"&&typeof t.stream=="function"&&(t[Symbol.toStringTag]==="Blob"||t[Symbol.toStringTag]==="File")}a(Jn,"isBlob");st.exports={isBlob:Jn,isValidStatusCode:Hn,isValidUTF8:Ot,tokenChars:Kn};if(Or)st.exports.isValidUTF8=function(t){return t.length<24?Ot(t):Or(t)};else if(!process.env.WS_NO_UTF_8_VALIDATE)try{let t=require("utf-8-validate");st.exports.isValidUTF8=function(e){return e.length<32?Ot(e):t(e)}}catch{}});var Bt=$((Wa,Lr)=>{"use strict";var{Writable:Yn}=require("stream"),Ar=ke(),{BINARY_TYPES:Xn,EMPTY_BUFFER:Ir,kStatusCode:Zn,kWebSocket:Qn}=Z(),{concat:At,toArrayBuffer:ei,unmask:ti}=Re(),{isValidStatusCode:ri,isValidUTF8:Rr}=ve(),nt=Buffer[Symbol.species],G=0,Fr=1,Br=2,jr=3,It=4,Rt=5,it=6,Ft=class extends Yn{static{a(this,"Receiver")}constructor(e={}){super(),this._allowSynchronousEvents=e.allowSynchronousEvents!==void 0?e.allowSynchronousEvents:!0,this._binaryType=e.binaryType||Xn[0],this._extensions=e.extensions||{},this._isServer=!!e.isServer,this._maxBufferedChunks=e.maxBufferedChunks|0,this._maxFragments=e.maxFragments|0,this._maxPayload=e.maxPayload|0,this._skipUTF8Validation=!!e.skipUTF8Validation,this[Qn]=void 0,this._bufferedBytes=0,this._buffers=[],this._compressed=!1,this._payloadLength=0,this._mask=void 0,this._fragmented=0,this._masked=!1,this._fin=!1,this._opcode=0,this._totalPayloadLength=0,this._messageLength=0,this._numFragments=0,this._fragments=[],this._errored=!1,this._loop=!1,this._state=G}_write(e,r,n){if(this._opcode===8&&this._state==G)return n();if(this._maxBufferedChunks>0&&this._buffers.length>=this._maxBufferedChunks){n(this.createError(RangeError,"Too many buffered chunks",!1,1008,"WS_ERR_TOO_MANY_BUFFERED_PARTS"));return}this._bufferedBytes+=e.length,this._buffers.push(e),this.startLoop(n)}consume(e){if(this._bufferedBytes-=e,e===this._buffers[0].length)return this._buffers.shift();if(e<this._buffers[0].length){let n=this._buffers[0];return this._buffers[0]=new nt(n.buffer,n.byteOffset+e,n.length-e),new nt(n.buffer,n.byteOffset,e)}let r=Buffer.allocUnsafe(e);do{let n=this._buffers[0],s=r.length-e;e>=n.length?r.set(this._buffers.shift(),s):(r.set(new Uint8Array(n.buffer,n.byteOffset,e),s),this._buffers[0]=new nt(n.buffer,n.byteOffset+e,n.length-e)),e-=n.length}while(e>0);return r}startLoop(e){this._loop=!0;do switch(this._state){case G:this.getInfo(e);break;case Fr:this.getPayloadLength16(e);break;case Br:this.getPayloadLength64(e);break;case jr:this.getMask();break;case It:this.getData(e);break;case Rt:case it:this._loop=!1;return}while(this._loop);this._errored||e()}getInfo(e){if(this._bufferedBytes<2){this._loop=!1;return}let r=this.consume(2);if((r[0]&48)!==0){let s=this.createError(RangeError,"RSV2 and RSV3 must be clear",!0,1002,"WS_ERR_UNEXPECTED_RSV_2_3");e(s);return}let n=(r[0]&64)===64;if(n&&!this._extensions[Ar.extensionName]){let s=this.createError(RangeError,"RSV1 must be clear",!0,1002,"WS_ERR_UNEXPECTED_RSV_1");e(s);return}if(this._fin=(r[0]&128)===128,this._opcode=r[0]&15,this._payloadLength=r[1]&127,this._opcode===0){if(n){let s=this.createError(RangeError,"RSV1 must be clear",!0,1002,"WS_ERR_UNEXPECTED_RSV_1");e(s);return}if(!this._fragmented){let s=this.createError(RangeError,"invalid opcode 0",!0,1002,"WS_ERR_INVALID_OPCODE");e(s);return}this._opcode=this._fragmented}else if(this._opcode===1||this._opcode===2){if(this._fragmented){let s=this.createError(RangeError,`invalid opcode ${this._opcode}`,!0,1002,"WS_ERR_INVALID_OPCODE");e(s);return}this._compressed=n}else if(this._opcode>7&&this._opcode<11){if(!this._fin){let s=this.createError(RangeError,"FIN must be set",!0,1002,"WS_ERR_EXPECTED_FIN");e(s);return}if(n){let s=this.createError(RangeError,"RSV1 must be clear",!0,1002,"WS_ERR_UNEXPECTED_RSV_1");e(s);return}if(this._payloadLength>125||this._opcode===8&&this._payloadLength===1){let s=this.createError(RangeError,`invalid payload length ${this._payloadLength}`,!0,1002,"WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH");e(s);return}}else{let s=this.createError(RangeError,`invalid opcode ${this._opcode}`,!0,1002,"WS_ERR_INVALID_OPCODE");e(s);return}if(!this._fin&&!this._fragmented&&(this._fragmented=this._opcode),this._masked=(r[1]&128)===128,this._isServer){if(!this._masked){let s=this.createError(RangeError,"MASK must be set",!0,1002,"WS_ERR_EXPECTED_MASK");e(s);return}}else if(this._masked){let s=this.createError(RangeError,"MASK must be clear",!0,1002,"WS_ERR_UNEXPECTED_MASK");e(s);return}this._payloadLength===126?this._state=Fr:this._payloadLength===127?this._state=Br:this.haveLength(e)}getPayloadLength16(e){if(this._bufferedBytes<2){this._loop=!1;return}this._payloadLength=this.consume(2).readUInt16BE(0),this.haveLength(e)}getPayloadLength64(e){if(this._bufferedBytes<8){this._loop=!1;return}let r=this.consume(8),n=r.readUInt32BE(0);if(n>Math.pow(2,21)-1){let s=this.createError(RangeError,"Unsupported WebSocket frame: payload length > 2^53 - 1",!1,1009,"WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH");e(s);return}this._payloadLength=n*Math.pow(2,32)+r.readUInt32BE(4),this.haveLength(e)}haveLength(e){if(this._payloadLength&&this._opcode<8&&(this._totalPayloadLength+=this._payloadLength,this._totalPayloadLength>this._maxPayload&&this._maxPayload>0)){let r=this.createError(RangeError,"Max payload size exceeded",!1,1009,"WS_ERR_UNSUPPORTED_MESSAGE_LENGTH");e(r);return}this._masked?this._state=jr:this._state=It}getMask(){if(this._bufferedBytes<4){this._loop=!1;return}this._mask=this.consume(4),this._state=It}getData(e){let r=Ir;if(this._payloadLength){if(this._bufferedBytes<this._payloadLength){this._loop=!1;return}r=this.consume(this._payloadLength),this._masked&&(this._mask[0]|this._mask[1]|this._mask[2]|this._mask[3])!==0&&ti(r,this._mask)}if(this._opcode>7){this.controlMessage(r,e);return}if(this._maxFragments>0&&++this._numFragments>this._maxFragments){let n=this.createError(RangeError,"Too many message fragments",!1,1008,"WS_ERR_TOO_MANY_BUFFERED_PARTS");e(n);return}if(this._compressed){this._state=Rt,this.decompress(r,e);return}r.length&&(this._messageLength=this._totalPayloadLength,this._fragments.push(r)),this.dataMessage(e)}decompress(e,r){this._extensions[Ar.extensionName].decompress(e,this._fin,(s,i)=>{if(s)return r(s);if(i.length){if(this._messageLength+=i.length,this._messageLength>this._maxPayload&&this._maxPayload>0){let o=this.createError(RangeError,"Max payload size exceeded",!1,1009,"WS_ERR_UNSUPPORTED_MESSAGE_LENGTH");r(o);return}this._fragments.push(i)}this.dataMessage(r),this._state===G&&this.startLoop(r)})}dataMessage(e){if(!this._fin){this._state=G;return}let r=this._messageLength,n=this._fragments;if(this._totalPayloadLength=0,this._messageLength=0,this._fragmented=0,this._numFragments=0,this._fragments=[],this._opcode===2){let s;this._binaryType==="nodebuffer"?s=At(n,r):this._binaryType==="arraybuffer"?s=ei(At(n,r)):this._binaryType==="blob"?s=new Blob(n):s=n,this._allowSynchronousEvents?(this.emit("message",s,!0),this._state=G):(this._state=it,setImmediate(()=>{this.emit("message",s,!0),this._state=G,this.startLoop(e)}))}else{let s=At(n,r);if(!this._skipUTF8Validation&&!Rr(s)){let i=this.createError(Error,"invalid UTF-8 sequence",!0,1007,"WS_ERR_INVALID_UTF8");e(i);return}this._state===Rt||this._allowSynchronousEvents?(this.emit("message",s,!1),this._state=G):(this._state=it,setImmediate(()=>{this.emit("message",s,!1),this._state=G,this.startLoop(e)}))}}controlMessage(e,r){if(this._opcode===8){if(e.length===0)this._loop=!1,this.emit("conclude",1005,Ir),this.end();else{let n=e.readUInt16BE(0);if(!ri(n)){let i=this.createError(RangeError,`invalid status code ${n}`,!0,1002,"WS_ERR_INVALID_CLOSE_CODE");r(i);return}let s=new nt(e.buffer,e.byteOffset+2,e.length-2);if(!this._skipUTF8Validation&&!Rr(s)){let i=this.createError(Error,"invalid UTF-8 sequence",!0,1007,"WS_ERR_INVALID_UTF8");r(i);return}this._loop=!1,this.emit("conclude",n,s),this.end()}this._state=G;return}this._allowSynchronousEvents?(this.emit(this._opcode===9?"ping":"pong",e),this._state=G):(this._state=it,setImmediate(()=>{this.emit(this._opcode===9?"ping":"pong",e),this._state=G,this.startLoop(r)}))}createError(e,r,n,s,i){this._loop=!1,this._errored=!0;let o=new e(n?`Invalid WebSocket frame: ${r}`:r);return Error.captureStackTrace(o,this.createError),o.code=i,o[Zn]=s,o}};Lr.exports=Ft});var Mt=$((za,Dr)=>{"use strict";var{Duplex:qa}=require("stream"),{randomFillSync:si}=require("crypto"),{types:{isUint8Array:ni}}=require("util"),Mr=ke(),{EMPTY_BUFFER:ii,kWebSocket:ai,NOOP:oi}=Z(),{isBlob:xe,isValidStatusCode:li}=ve(),{mask:Ur,toBuffer:le}=Re(),V=Symbol("kByteLength"),ci=Buffer.alloc(4),at=8*1024,ce,Se=at,H=0,di=1,fi=2,jt=class t{static{a(this,"Sender")}constructor(e,r,n){this._extensions=r||{},n&&(this._generateMask=n,this._maskBuffer=Buffer.alloc(4)),this._socket=e,this._firstFragment=!0,this._compress=!1,this._bufferedBytes=0,this._queue=[],this._state=H,this.onerror=oi,this[ai]=void 0}static frame(e,r){let n,s=!1,i=2,o=!1;r.mask&&(n=r.maskBuffer||ci,r.generateMask?r.generateMask(n):(Se===at&&(ce===void 0&&(ce=Buffer.alloc(at)),si(ce,0,at),Se=0),n[0]=ce[Se++],n[1]=ce[Se++],n[2]=ce[Se++],n[3]=ce[Se++]),o=(n[0]|n[1]|n[2]|n[3])===0,i=6);let c;typeof e=="string"?(!r.mask||o)&&r[V]!==void 0?c=r[V]:(e=Buffer.from(e),c=e.length):(c=e.length,s=r.mask&&r.readOnly&&!o);let u=c;c>=65536?(i+=8,u=127):c>125&&(i+=2,u=126);let d=Buffer.allocUnsafe(s?c+i:i);return d[0]=r.fin?r.opcode|128:r.opcode,r.rsv1&&(d[0]|=64),d[1]=u,u===126?d.writeUInt16BE(c,2):u===127&&(d[2]=d[3]=0,d.writeUIntBE(c,4,6)),r.mask?(d[1]|=128,d[i-4]=n[0],d[i-3]=n[1],d[i-2]=n[2],d[i-1]=n[3],o?[d,e]:s?(Ur(e,n,d,i,c),[d]):(Ur(e,n,e,0,c),[d,e])):[d,e]}close(e,r,n,s){let i;if(e===void 0)i=ii;else{if(typeof e!="number"||!li(e))throw new TypeError("First argument must be a valid error code number");if(r===void 0||!r.length)i=Buffer.allocUnsafe(2),i.writeUInt16BE(e,0);else{let c=Buffer.byteLength(r);if(c>123)throw new RangeError("The message must not be greater than 123 bytes");if(i=Buffer.allocUnsafe(2+c),i.writeUInt16BE(e,0),typeof r=="string")i.write(r,2);else if(ni(r))i.set(r,2);else throw new TypeError("Second argument must be a string or a Uint8Array")}}let o={[V]:i.length,fin:!0,generateMask:this._generateMask,mask:n,maskBuffer:this._maskBuffer,opcode:8,readOnly:!1,rsv1:!1};this._state!==H?this.enqueue([this.dispatch,i,!1,o,s]):this.sendFrame(t.frame(i,o),s)}ping(e,r,n){let s,i;if(typeof e=="string"?(s=Buffer.byteLength(e),i=!1):xe(e)?(s=e.size,i=!1):(e=le(e),s=e.length,i=le.readOnly),s>125)throw new RangeError("The data size must not be greater than 125 bytes");let o={[V]:s,fin:!0,generateMask:this._generateMask,mask:r,maskBuffer:this._maskBuffer,opcode:9,readOnly:i,rsv1:!1};xe(e)?this._state!==H?this.enqueue([this.getBlobData,e,!1,o,n]):this.getBlobData(e,!1,o,n):this._state!==H?this.enqueue([this.dispatch,e,!1,o,n]):this.sendFrame(t.frame(e,o),n)}pong(e,r,n){let s,i;if(typeof e=="string"?(s=Buffer.byteLength(e),i=!1):xe(e)?(s=e.size,i=!1):(e=le(e),s=e.length,i=le.readOnly),s>125)throw new RangeError("The data size must not be greater than 125 bytes");let o={[V]:s,fin:!0,generateMask:this._generateMask,mask:r,maskBuffer:this._maskBuffer,opcode:10,readOnly:i,rsv1:!1};xe(e)?this._state!==H?this.enqueue([this.getBlobData,e,!1,o,n]):this.getBlobData(e,!1,o,n):this._state!==H?this.enqueue([this.dispatch,e,!1,o,n]):this.sendFrame(t.frame(e,o),n)}send(e,r,n){let s=this._extensions[Mr.extensionName],i=r.binary?2:1,o=r.compress,c,u;typeof e=="string"?(c=Buffer.byteLength(e),u=!1):xe(e)?(c=e.size,u=!1):(e=le(e),c=e.length,u=le.readOnly),this._firstFragment?(this._firstFragment=!1,o&&s&&s.params[s._isServer?"server_no_context_takeover":"client_no_context_takeover"]&&(o=c>=s._threshold),this._compress=o):(o=!1,i=0),r.fin&&(this._firstFragment=!0);let d={[V]:c,fin:r.fin,generateMask:this._generateMask,mask:r.mask,maskBuffer:this._maskBuffer,opcode:i,readOnly:u,rsv1:o};xe(e)?this._state!==H?this.enqueue([this.getBlobData,e,this._compress,d,n]):this.getBlobData(e,this._compress,d,n):this._state!==H?this.enqueue([this.dispatch,e,this._compress,d,n]):this.dispatch(e,this._compress,d,n)}getBlobData(e,r,n,s){this._bufferedBytes+=n[V],this._state=fi,e.arrayBuffer().then(i=>{if(this._socket.destroyed){let c=new Error("The socket was closed while the blob was being read");process.nextTick(Lt,this,c,s);return}this._bufferedBytes-=n[V];let o=le(i);r?this.dispatch(o,r,n,s):(this._state=H,this.sendFrame(t.frame(o,n),s),this.dequeue())}).catch(i=>{process.nextTick(ui,this,i,s)})}dispatch(e,r,n,s){if(!r){this.sendFrame(t.frame(e,n),s);return}let i=this._extensions[Mr.extensionName];this._bufferedBytes+=n[V],this._state=di,i.compress(e,n.fin,(o,c)=>{if(this._socket.destroyed){let u=new Error("The socket was closed while data was being compressed");Lt(this,u,s);return}this._bufferedBytes-=n[V],this._state=H,n.readOnly=!1,this.sendFrame(t.frame(c,n),s),this.dequeue()})}dequeue(){for(;this._state===H&&this._queue.length;){let e=this._queue.shift();this._bufferedBytes-=e[3][V],Reflect.apply(e[0],this,e.slice(1))}}enqueue(e){this._bufferedBytes+=e[3][V],this._queue.push(e)}sendFrame(e,r){e.length===2?(this._socket.cork(),this._socket.write(e[0]),this._socket.write(e[1],r),this._socket.uncork()):this._socket.write(e[0],r)}};Dr.exports=jt;function Lt(t,e,r){typeof r=="function"&&r(e);for(let n=0;n<t._queue.length;n++){let s=t._queue[n],i=s[s.length-1];typeof i=="function"&&i(e)}}a(Lt,"callCallbacks");function ui(t,e,r){Lt(t,e,r),t.onerror(e)}a(ui,"onError")});var Jr=$((Va,Hr)=>{"use strict";var{kForOnEventAttribute:Be,kListener:Ut}=Z(),Wr=Symbol("kCode"),$r=Symbol("kData"),qr=Symbol("kError"),zr=Symbol("kMessage"),Gr=Symbol("kReason"),Ee=Symbol("kTarget"),Vr=Symbol("kType"),Kr=Symbol("kWasClean"),ee=class{static{a(this,"Event")}constructor(e){this[Ee]=null,this[Vr]=e}get target(){return this[Ee]}get type(){return this[Vr]}};Object.defineProperty(ee.prototype,"target",{enumerable:!0});Object.defineProperty(ee.prototype,"type",{enumerable:!0});var de=class extends ee{static{a(this,"CloseEvent")}constructor(e,r={}){super(e),this[Wr]=r.code===void 0?0:r.code,this[Gr]=r.reason===void 0?"":r.reason,this[Kr]=r.wasClean===void 0?!1:r.wasClean}get code(){return this[Wr]}get reason(){return this[Gr]}get wasClean(){return this[Kr]}};Object.defineProperty(de.prototype,"code",{enumerable:!0});Object.defineProperty(de.prototype,"reason",{enumerable:!0});Object.defineProperty(de.prototype,"wasClean",{enumerable:!0});var Ne=class extends ee{static{a(this,"ErrorEvent")}constructor(e,r={}){super(e),this[qr]=r.error===void 0?null:r.error,this[zr]=r.message===void 0?"":r.message}get error(){return this[qr]}get message(){return this[zr]}};Object.defineProperty(Ne.prototype,"error",{enumerable:!0});Object.defineProperty(Ne.prototype,"message",{enumerable:!0});var je=class extends ee{static{a(this,"MessageEvent")}constructor(e,r={}){super(e),this[$r]=r.data===void 0?null:r.data}get data(){return this[$r]}};Object.defineProperty(je.prototype,"data",{enumerable:!0});var hi={addEventListener(t,e,r={}){for(let s of this.listeners(t))if(!r[Be]&&s[Ut]===e&&!s[Be])return;let n;if(t==="message")n=a(function(i,o){let c=new je("message",{data:o?i:i.toString()});c[Ee]=this,ot(e,this,c)},"onMessage");else if(t==="close")n=a(function(i,o){let c=new de("close",{code:i,reason:o.toString(),wasClean:this._closeFrameReceived&&this._closeFrameSent});c[Ee]=this,ot(e,this,c)},"onClose");else if(t==="error")n=a(function(i){let o=new Ne("error",{error:i,message:i.message});o[Ee]=this,ot(e,this,o)},"onError");else if(t==="open")n=a(function(){let i=new ee("open");i[Ee]=this,ot(e,this,i)},"onOpen");else return;n[Be]=!!r[Be],n[Ut]=e,r.once?this.once(t,n):this.on(t,n)},removeEventListener(t,e){for(let r of this.listeners(t))if(r[Ut]===e&&!r[Be]){this.removeListener(t,r);break}}};Hr.exports={CloseEvent:de,ErrorEvent:Ne,Event:ee,EventTarget:hi,MessageEvent:je};function ot(t,e,r){typeof t=="object"&&t.handleEvent?t.handleEvent.call(t,r):t.call(e,r)}a(ot,"callListener")});var lt=$((Ha,Yr)=>{"use strict";var{tokenChars:Le}=ve();function J(t,e,r){t[e]===void 0?t[e]=[r]:t[e].push(r)}a(J,"push");function pi(t){let e=Object.create(null),r=Object.create(null),n=!1,s=!1,i=!1,o,c,u=-1,d=-1,m=-1,p=0;for(;p<t.length;p++)if(d=t.charCodeAt(p),o===void 0)if(m===-1&&Le[d]===1)u===-1&&(u=p);else if(p!==0&&(d===32||d===9))m===-1&&u!==-1&&(m=p);else if(d===59||d===44){if(u===-1)throw new SyntaxError(`Unexpected character at index ${p}`);m===-1&&(m=p);let T=t.slice(u,m);d===44?(J(e,T,r),r=Object.create(null)):o=T,u=m=-1}else throw new SyntaxError(`Unexpected character at index ${p}`);else if(c===void 0)if(m===-1&&Le[d]===1)u===-1&&(u=p);else if(d===32||d===9)m===-1&&u!==-1&&(m=p);else if(d===59||d===44){if(u===-1)throw new SyntaxError(`Unexpected character at index ${p}`);m===-1&&(m=p),J(r,t.slice(u,m),!0),d===44&&(J(e,o,r),r=Object.create(null),o=void 0),u=m=-1}else if(d===61&&u!==-1&&m===-1)c=t.slice(u,p),u=m=-1;else throw new SyntaxError(`Unexpected character at index ${p}`);else if(s){if(Le[d]!==1)throw new SyntaxError(`Unexpected character at index ${p}`);u===-1?u=p:n||(n=!0),s=!1}else if(i)if(Le[d]===1)u===-1&&(u=p);else if(d===34&&u!==-1)i=!1,m=p;else if(d===92)s=!0;else throw new SyntaxError(`Unexpected character at index ${p}`);else if(d===34&&t.charCodeAt(p-1)===61)i=!0;else if(m===-1&&Le[d]===1)u===-1&&(u=p);else if(u!==-1&&(d===32||d===9))m===-1&&(m=p);else if(d===59||d===44){if(u===-1)throw new SyntaxError(`Unexpected character at index ${p}`);m===-1&&(m=p);let T=t.slice(u,m);n&&(T=T.replace(/\\/g,""),n=!1),J(r,c,T),d===44&&(J(e,o,r),r=Object.create(null),o=void 0),c=void 0,u=m=-1}else throw new SyntaxError(`Unexpected character at index ${p}`);if(u===-1||i||d===32||d===9)throw new SyntaxError("Unexpected end of input");m===-1&&(m=p);let v=t.slice(u,m);return o===void 0?J(e,v,r):(c===void 0?J(r,v,!0):n?J(r,c,v.replace(/\\/g,"")):J(r,c,v),J(e,o,r)),e}a(pi,"parse");function _i(t){return Object.keys(t).map(e=>{let r=t[e];return Array.isArray(r)||(r=[r]),r.map(n=>[e].concat(Object.keys(n).map(s=>{let i=n[s];return Array.isArray(i)||(i=[i]),i.map(o=>o===!0?s:`${s}=${o}`).join("; ")})).join("; ")).join(", ")}).join(", ")}a(_i,"format");Yr.exports={format:_i,parse:pi}});var ut=$((Za,ls)=>{"use strict";var mi=require("events"),gi=require("https"),yi=require("http"),Qr=require("net"),bi=require("tls"),{randomBytes:wi,createHash:ki}=require("crypto"),{Duplex:Ya,Readable:Xa}=require("stream"),{URL:Dt}=require("url"),ae=ke(),vi=Bt(),xi=Mt(),{isBlob:Si}=ve(),{BINARY_TYPES:Xr,CLOSE_TIMEOUT:Ei,EMPTY_BUFFER:ct,GUID:Ni,kForOnEventAttribute:Wt,kListener:Ti,kStatusCode:Pi,kWebSocket:M,NOOP:es}=Z(),{EventTarget:{addEventListener:Ci,removeEventListener:Oi}}=Jr(),{format:Ai,parse:Ii}=lt(),{toBuffer:Ri}=Re(),ts=Symbol("kAborted"),$t=[8,13],te=["CONNECTING","OPEN","CLOSING","CLOSED"],Fi=/^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/,R=class t extends mi{static{a(this,"WebSocket")}constructor(e,r,n){super(),this._binaryType=Xr[0],this._closeCode=1006,this._closeFrameReceived=!1,this._closeFrameSent=!1,this._closeMessage=ct,this._closeTimer=null,this._errorEmitted=!1,this._extensions={},this._paused=!1,this._protocol="",this._readyState=t.CONNECTING,this._receiver=null,this._sender=null,this._socket=null,e!==null?(this._bufferedAmount=0,this._isServer=!1,this._redirects=0,r===void 0?!n||n.protocols===void 0?r=[]:Array.isArray(n.protocols)?r=n.protocols:r=[n.protocols]:Array.isArray(r)||(typeof r=="object"&&r!==null?(n=r,n.protocols===void 0?r=[]:Array.isArray(n.protocols)?r=n.protocols:r=[n.protocols]):r=[r]),rs(this,e,r,n)):(this._autoPong=n.autoPong,this._closeTimeout=n.closeTimeout,this._isServer=!0)}get binaryType(){return this._binaryType}set binaryType(e){Xr.includes(e)&&(this._binaryType=e,this._receiver&&(this._receiver._binaryType=e))}get bufferedAmount(){return this._socket?this._socket._writableState.length+this._sender._bufferedBytes:this._bufferedAmount}get extensions(){return Object.keys(this._extensions).join()}get isPaused(){return this._paused}get onclose(){return null}get onerror(){return null}get onopen(){return null}get onmessage(){return null}get protocol(){return this._protocol}get readyState(){return this._readyState}get url(){return this._url}setSocket(e,r,n){let s=new vi({allowSynchronousEvents:n.allowSynchronousEvents,binaryType:this.binaryType,extensions:this._extensions,isServer:this._isServer,maxBufferedChunks:n.maxBufferedChunks,maxFragments:n.maxFragments,maxPayload:n.maxPayload,skipUTF8Validation:n.skipUTF8Validation}),i=new xi(e,this._extensions,n.generateMask);this._receiver=s,this._sender=i,this._socket=e,s[M]=this,i[M]=this,e[M]=this,s.on("conclude",Li),s.on("drain",Mi),s.on("error",Ui),s.on("message",Di),s.on("ping",Wi),s.on("pong",$i),i.onerror=qi,e.setTimeout&&e.setTimeout(0),e.setNoDelay&&e.setNoDelay(),r.length>0&&e.unshift(r),e.on("close",is),e.on("data",ft),e.on("end",as),e.on("error",os),this._readyState=t.OPEN,this.emit("open")}emitClose(){if(!this._socket){this._readyState=t.CLOSED,this.emit("close",this._closeCode,this._closeMessage);return}this._extensions[ae.extensionName]&&this._extensions[ae.extensionName].cleanup(),this._receiver.removeAllListeners(),this._readyState=t.CLOSED,this.emit("close",this._closeCode,this._closeMessage)}close(e,r){if(this.readyState!==t.CLOSED){if(this.readyState===t.CONNECTING){q(this,this._req,"WebSocket was closed before the connection was established");return}if(this.readyState===t.CLOSING){this._closeFrameSent&&(this._closeFrameReceived||this._receiver._writableState.errorEmitted)&&this._socket.end();return}this._sender.close(e,r,!this._isServer,n=>{n||(this._closeFrameSent=!0,(this._closeFrameReceived||this._receiver._writableState.errorEmitted)&&this._socket.end())}),this._readyState=t.CLOSING,ns(this)}}pause(){this.readyState===t.CONNECTING||this.readyState===t.CLOSED||(this._paused=!0,this._socket.pause())}ping(e,r,n){if(this.readyState===t.CONNECTING)throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");if(typeof e=="function"?(n=e,e=r=void 0):typeof r=="function"&&(n=r,r=void 0),typeof e=="number"&&(e=e.toString()),this.readyState!==t.OPEN){qt(this,e,n);return}r===void 0&&(r=!this._isServer),this._sender.ping(e||ct,r,n)}pong(e,r,n){if(this.readyState===t.CONNECTING)throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");if(typeof e=="function"?(n=e,e=r=void 0):typeof r=="function"&&(n=r,r=void 0),typeof e=="number"&&(e=e.toString()),this.readyState!==t.OPEN){qt(this,e,n);return}r===void 0&&(r=!this._isServer),this._sender.pong(e||ct,r,n)}resume(){this.readyState===t.CONNECTING||this.readyState===t.CLOSED||(this._paused=!1,this._receiver._writableState.needDrain||this._socket.resume())}send(e,r,n){if(this.readyState===t.CONNECTING)throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");if(typeof r=="function"&&(n=r,r={}),typeof e=="number"&&(e=e.toString()),this.readyState!==t.OPEN){qt(this,e,n);return}let s={binary:typeof e!="string",mask:!this._isServer,compress:!0,fin:!0,...r};this._extensions[ae.extensionName]||(s.compress=!1),this._sender.send(e||ct,s,n)}terminate(){if(this.readyState!==t.CLOSED){if(this.readyState===t.CONNECTING){q(this,this._req,"WebSocket was closed before the connection was established");return}this._socket&&(this._readyState=t.CLOSING,this._socket.destroy())}}};Object.defineProperty(R,"CONNECTING",{enumerable:!0,value:te.indexOf("CONNECTING")});Object.defineProperty(R.prototype,"CONNECTING",{enumerable:!0,value:te.indexOf("CONNECTING")});Object.defineProperty(R,"OPEN",{enumerable:!0,value:te.indexOf("OPEN")});Object.defineProperty(R.prototype,"OPEN",{enumerable:!0,value:te.indexOf("OPEN")});Object.defineProperty(R,"CLOSING",{enumerable:!0,value:te.indexOf("CLOSING")});Object.defineProperty(R.prototype,"CLOSING",{enumerable:!0,value:te.indexOf("CLOSING")});Object.defineProperty(R,"CLOSED",{enumerable:!0,value:te.indexOf("CLOSED")});Object.defineProperty(R.prototype,"CLOSED",{enumerable:!0,value:te.indexOf("CLOSED")});["binaryType","bufferedAmount","extensions","isPaused","protocol","readyState","url"].forEach(t=>{Object.defineProperty(R.prototype,t,{enumerable:!0})});["open","error","close","message"].forEach(t=>{Object.defineProperty(R.prototype,`on${t}`,{enumerable:!0,get(){for(let e of this.listeners(t))if(e[Wt])return e[Ti];return null},set(e){for(let r of this.listeners(t))if(r[Wt]){this.removeListener(t,r);break}typeof e=="function"&&this.addEventListener(t,e,{[Wt]:!0})}})});R.prototype.addEventListener=Ci;R.prototype.removeEventListener=Oi;ls.exports=R;function rs(t,e,r,n){let s={allowSynchronousEvents:!0,autoPong:!0,closeTimeout:Ei,protocolVersion:$t[1],maxBufferedChunks:262144,maxFragments:16384,maxPayload:104857600,skipUTF8Validation:!1,perMessageDeflate:!0,followRedirects:!1,maxRedirects:10,...n,socketPath:void 0,hostname:void 0,protocol:void 0,protocols:void 0,timeout:void 0,method:"GET",host:void 0,path:void 0,port:void 0};if(t._autoPong=s.autoPong,t._closeTimeout=s.closeTimeout,!$t.includes(s.protocolVersion))throw new RangeError(`Unsupported protocol version: ${s.protocolVersion} (supported versions: ${$t.join(", ")})`);let i;if(e instanceof Dt)i=e;else try{i=new Dt(e)}catch{throw new SyntaxError(`Invalid URL: ${e}`)}i.protocol==="http:"?i.protocol="ws:":i.protocol==="https:"&&(i.protocol="wss:"),t._url=i.href;let o=i.protocol==="wss:",c=i.protocol==="ws+unix:",u;if(i.protocol!=="ws:"&&!o&&!c?u=`The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`:c&&!i.pathname?u="The URL's pathname is empty":i.hash&&(u="The URL contains a fragment identifier"),u){let b=new SyntaxError(u);if(t._redirects===0)throw b;dt(t,b);return}let d=o?443:80,m=wi(16).toString("base64"),p=o?gi.request:yi.request,v=new Set,T;if(s.createConnection=s.createConnection||(o?ji:Bi),s.defaultPort=s.defaultPort||d,s.port=i.port||d,s.host=i.hostname.startsWith("[")?i.hostname.slice(1,-1):i.hostname,s.headers={...s.headers,"Sec-WebSocket-Version":s.protocolVersion,"Sec-WebSocket-Key":m,Connection:"Upgrade",Upgrade:"websocket"},s.path=i.pathname+i.search,s.timeout=s.handshakeTimeout,s.perMessageDeflate&&(T=new ae({...s.perMessageDeflate,isServer:!1,maxPayload:s.maxPayload}),s.headers["Sec-WebSocket-Extensions"]=Ai({[ae.extensionName]:T.offer()})),r.length){for(let b of r){if(typeof b!="string"||!Fi.test(b)||v.has(b))throw new SyntaxError("An invalid or duplicated subprotocol was specified");v.add(b)}s.headers["Sec-WebSocket-Protocol"]=r.join(",")}if(s.origin&&(s.protocolVersion<13?s.headers["Sec-WebSocket-Origin"]=s.origin:s.headers.Origin=s.origin),(i.username||i.password)&&(s.auth=`${i.username}:${i.password}`),c){let b=s.path.split(":");s.socketPath=b[0],s.path=b[1]}let f;if(s.followRedirects){if(t._redirects===0){t._originalIpc=c,t._originalSecure=o,t._originalHostOrSocketPath=c?s.socketPath:i.host;let b=n&&n.headers;if(n={...n,headers:{}},b)for(let[N,I]of Object.entries(b))n.headers[N.toLowerCase()]=I}else if(t.listenerCount("redirect")===0){let b=c?t._originalIpc?s.socketPath===t._originalHostOrSocketPath:!1:t._originalIpc?!1:i.host===t._originalHostOrSocketPath;(!b||t._originalSecure&&!o)&&(delete s.headers.authorization,delete s.headers.cookie,b||delete s.headers.host,s.auth=void 0)}s.auth&&!n.headers.authorization&&(n.headers.authorization="Basic "+Buffer.from(s.auth).toString("base64")),f=t._req=p(s),t._redirects&&t.emit("redirect",t.url,f)}else f=t._req=p(s);s.timeout&&f.on("timeout",()=>{q(t,f,"Opening handshake has timed out")}),f.on("error",b=>{f===null||f[ts]||(f=t._req=null,dt(t,b))}),f.on("response",b=>{let N=b.headers.location,I=b.statusCode;if(N&&s.followRedirects&&I>=300&&I<400){if(++t._redirects>s.maxRedirects){q(t,f,"Maximum redirects exceeded");return}f.abort();let j;try{j=new Dt(N,e)}catch{let B=new SyntaxError(`Invalid URL: ${N}`);dt(t,B);return}rs(t,j,r,n)}else t.emit("unexpected-response",f,b)||q(t,f,`Unexpected server response: ${b.statusCode}`)}),f.on("upgrade",(b,N,I)=>{if(t.emit("upgrade",b),t.readyState!==R.CONNECTING)return;f=t._req=null;let j=b.headers.upgrade;if(j===void 0||j.toLowerCase()!=="websocket"){q(t,N,"Invalid Upgrade header");return}let P=ki("sha1").update(m+Ni).digest("base64");if(b.headers["sec-websocket-accept"]!==P){q(t,N,"Invalid Sec-WebSocket-Accept header");return}let B=b.headers["sec-websocket-protocol"],X;if(B!==void 0?v.size?v.has(B)||(X="Server sent an invalid subprotocol"):X="Server sent a subprotocol but none was requested":v.size&&(X="Server sent no subprotocol"),X){q(t,N,X);return}B&&(t._protocol=B);let me=b.headers["sec-websocket-extensions"];if(me!==void 0){if(!T){q(t,N,"Server sent a Sec-WebSocket-Extensions header but no extension was requested");return}let ge;try{ge=Ii(me)}catch{q(t,N,"Invalid Sec-WebSocket-Extensions header");return}let Ge=Object.keys(ge);if(Ge.length!==1||Ge[0]!==ae.extensionName){q(t,N,"Server indicated an extension that was not requested");return}try{T.accept(ge[ae.extensionName])}catch{q(t,N,"Invalid Sec-WebSocket-Extensions header");return}t._extensions[ae.extensionName]=T}t.setSocket(N,I,{allowSynchronousEvents:s.allowSynchronousEvents,generateMask:s.generateMask,maxBufferedChunks:s.maxBufferedChunks,maxFragments:s.maxFragments,maxPayload:s.maxPayload,skipUTF8Validation:s.skipUTF8Validation})}),s.finishRequest?s.finishRequest(f,t):f.end()}a(rs,"initAsClient");function dt(t,e){t._readyState=R.CLOSING,t._errorEmitted=!0,t.emit("error",e),t.emitClose()}a(dt,"emitErrorAndClose");function Bi(t){return t.path=t.socketPath,Qr.connect(t)}a(Bi,"netConnect");function ji(t){return t.path=void 0,!t.servername&&t.servername!==""&&(t.servername=Qr.isIP(t.host)?"":t.host),bi.connect(t)}a(ji,"tlsConnect");function q(t,e,r){t._readyState=R.CLOSING;let n=new Error(r);Error.captureStackTrace(n,q),e.setHeader?(e[ts]=!0,e.abort(),e.socket&&!e.socket.destroyed&&e.socket.destroy(),process.nextTick(dt,t,n)):(e.destroy(n),e.once("error",t.emit.bind(t,"error")),e.once("close",t.emitClose.bind(t)))}a(q,"abortHandshake");function qt(t,e,r){if(e){let n=Si(e)?e.size:Ri(e).length;t._socket?t._sender._bufferedBytes+=n:t._bufferedAmount+=n}if(r){let n=new Error(`WebSocket is not open: readyState ${t.readyState} (${te[t.readyState]})`);process.nextTick(r,n)}}a(qt,"sendAfterClose");function Li(t,e){let r=this[M];r._closeFrameReceived=!0,r._closeMessage=e,r._closeCode=t,r._socket[M]!==void 0&&(r._socket.removeListener("data",ft),process.nextTick(ss,r._socket),t===1005?r.close():r.close(t,e))}a(Li,"receiverOnConclude");function Mi(){let t=this[M];t.isPaused||t._socket.resume()}a(Mi,"receiverOnDrain");function Ui(t){let e=this[M];e._socket[M]!==void 0&&(e._socket.removeListener("data",ft),process.nextTick(ss,e._socket),e.close(t[Pi])),e._errorEmitted||(e._errorEmitted=!0,e.emit("error",t))}a(Ui,"receiverOnError");function Zr(){this[M].emitClose()}a(Zr,"receiverOnFinish");function Di(t,e){this[M].emit("message",t,e)}a(Di,"receiverOnMessage");function Wi(t){let e=this[M];e._autoPong&&e.pong(t,!this._isServer,es),e.emit("ping",t)}a(Wi,"receiverOnPing");function $i(t){this[M].emit("pong",t)}a($i,"receiverOnPong");function ss(t){t.resume()}a(ss,"resume");function qi(t){let e=this[M];e.readyState!==R.CLOSED&&(e.readyState===R.OPEN&&(e._readyState=R.CLOSING,ns(e)),this._socket.end(),e._errorEmitted||(e._errorEmitted=!0,e.emit("error",t)))}a(qi,"senderOnError");function ns(t){t._closeTimer=setTimeout(t._socket.destroy.bind(t._socket),t._closeTimeout)}a(ns,"setCloseTimer");function is(){let t=this[M];if(this.removeListener("close",is),this.removeListener("data",ft),this.removeListener("end",as),t._readyState=R.CLOSING,!this._readableState.endEmitted&&!t._closeFrameReceived&&!t._receiver._writableState.errorEmitted&&this._readableState.length!==0){let e=this.read(this._readableState.length);t._receiver.write(e)}t._receiver.end(),this[M]=void 0,clearTimeout(t._closeTimer),t._receiver._writableState.finished||t._receiver._writableState.errorEmitted?t.emitClose():(t._receiver.on("error",Zr),t._receiver.on("finish",Zr))}a(is,"socketOnClose");function ft(t){this[M]._receiver.write(t)||this.pause()}a(ft,"socketOnData");function as(){let t=this[M];t._readyState=R.CLOSING,t._receiver.end(),this.end()}a(as,"socketOnEnd");function os(){let t=this[M];this.removeListener("error",os),this.on("error",es),t&&(t._readyState=R.CLOSING,this.destroy())}a(os,"socketOnError")});var us=$((to,fs)=>{"use strict";var eo=ut(),{Duplex:zi}=require("stream");function cs(t){t.emit("close")}a(cs,"emitClose");function Gi(){!this.destroyed&&this._writableState.finished&&this.destroy()}a(Gi,"duplexOnEnd");function ds(t){this.removeListener("error",ds),this.destroy(),this.listenerCount("error")===0&&this.emit("error",t)}a(ds,"duplexOnError");function Vi(t,e){let r=!0,n=new zi({...e,autoDestroy:!1,emitClose:!1,objectMode:!1,writableObjectMode:!1});return t.on("message",a(function(i,o){let c=!o&&n._readableState.objectMode?i.toString():i;n.push(c)||t.pause()},"message")),t.once("error",a(function(i){n.destroyed||(r=!1,n.destroy(i))},"error")),t.once("close",a(function(){n.destroyed||n.push(null)},"close")),n._destroy=function(s,i){if(t.readyState===t.CLOSED){i(s),process.nextTick(cs,n);return}let o=!1;t.once("error",a(function(u){o=!0,i(u)},"error")),t.once("close",a(function(){o||i(s),process.nextTick(cs,n)},"close")),r&&t.terminate()},n._final=function(s){if(t.readyState===t.CONNECTING){t.once("open",a(function(){n._final(s)},"open"));return}t._socket!==null&&(t._socket._writableState.finished?(s(),n._readableState.endEmitted&&n.destroy()):(t._socket.once("finish",a(function(){s()},"finish")),t.close()))},n._read=function(){t.isPaused&&t.resume()},n._write=function(s,i,o){if(t.readyState===t.CONNECTING){t.once("open",a(function(){n._write(s,i,o)},"open"));return}t.send(s,o)},n.on("end",Gi),n.on("error",ds),n}a(Vi,"createWebSocketStream");fs.exports=Vi});var zt=$((so,hs)=>{"use strict";var{tokenChars:Ki}=ve();function Hi(t){let e=new Set,r=-1,n=-1,s=0;for(s;s<t.length;s++){let o=t.charCodeAt(s);if(n===-1&&Ki[o]===1)r===-1&&(r=s);else if(s!==0&&(o===32||o===9))n===-1&&r!==-1&&(n=s);else if(o===44){if(r===-1)throw new SyntaxError(`Unexpected character at index ${s}`);n===-1&&(n=s);let c=t.slice(r,n);if(e.has(c))throw new SyntaxError(`The "${c}" subprotocol is duplicated`);e.add(c),r=n=-1}else throw new SyntaxError(`Unexpected character at index ${s}`)}if(r===-1||n!==-1)throw new SyntaxError("Unexpected end of input");let i=t.slice(r,s);if(e.has(i))throw new SyntaxError(`The "${i}" subprotocol is duplicated`);return e.add(i),e}a(Hi,"parse");hs.exports={parse:Hi}});var ws=$((ao,bs)=>{"use strict";var Ji=require("events"),ht=require("http"),{Duplex:io}=require("stream"),{createHash:Yi}=require("crypto"),ps=lt(),fe=ke(),Xi=zt(),Zi=ut(),{CLOSE_TIMEOUT:Qi,GUID:ea,kWebSocket:ta}=Z(),ra=/^[+/0-9A-Za-z]{22}==$/,_s=0,ms=1,ys=2,Gt=class extends Ji{static{a(this,"WebSocketServer")}constructor(e,r){if(super(),e={allowSynchronousEvents:!0,autoPong:!0,maxBufferedChunks:256*1024,maxFragments:16*1024,maxPayload:100*1024*1024,skipUTF8Validation:!1,perMessageDeflate:!1,handleProtocols:null,clientTracking:!0,closeTimeout:Qi,verifyClient:null,noServer:!1,backlog:null,server:null,host:null,path:null,port:null,WebSocket:Zi,...e},e.port==null&&!e.server&&!e.noServer||e.port!=null&&(e.server||e.noServer)||e.server&&e.noServer)throw new TypeError('One and only one of the "port", "server", or "noServer" options must be specified');if(e.port!=null?(this._server=ht.createServer((n,s)=>{let i=ht.STATUS_CODES[426];s.writeHead(426,{"Content-Length":i.length,"Content-Type":"text/plain"}),s.end(i)}),this._server.listen(e.port,e.host,e.backlog,r)):e.server&&(this._server=e.server),this._server){let n=this.emit.bind(this,"connection");this._removeListeners=sa(this._server,{listening:this.emit.bind(this,"listening"),error:this.emit.bind(this,"error"),upgrade:a((s,i,o)=>{this.handleUpgrade(s,i,o,n)},"upgrade")})}e.perMessageDeflate===!0&&(e.perMessageDeflate={}),e.clientTracking&&(this.clients=new Set,this._shouldEmitClose=!1),this.options=e,this._state=_s}address(){if(this.options.noServer)throw new Error('The server is operating in "noServer" mode');return this._server?this._server.address():null}close(e){if(this._state===ys){e&&this.once("close",()=>{e(new Error("The server is not running"))}),process.nextTick(Me,this);return}if(e&&this.once("close",e),this._state!==ms)if(this._state=ms,this.options.noServer||this.options.server)this._server&&(this._removeListeners(),this._removeListeners=this._server=null),this.clients?this.clients.size?this._shouldEmitClose=!0:process.nextTick(Me,this):process.nextTick(Me,this);else{let r=this._server;this._removeListeners(),this._removeListeners=this._server=null,r.close(()=>{Me(this)})}}shouldHandle(e){if(this.options.path){let r=e.url.indexOf("?");if((r!==-1?e.url.slice(0,r):e.url)!==this.options.path)return!1}return!0}handleUpgrade(e,r,n,s){r.on("error",gs);let i=e.headers["sec-websocket-key"],o=e.headers.upgrade,c=+e.headers["sec-websocket-version"];if(e.method!=="GET"){ue(this,e,r,405,"Invalid HTTP method");return}if(o===void 0||o.toLowerCase()!=="websocket"){ue(this,e,r,400,"Invalid Upgrade header");return}if(i===void 0||!ra.test(i)){ue(this,e,r,400,"Missing or invalid Sec-WebSocket-Key header");return}if(c!==13&&c!==8){ue(this,e,r,400,"Missing or invalid Sec-WebSocket-Version header",{"Sec-WebSocket-Version":"13, 8"});return}if(!this.shouldHandle(e)){Ue(r,400);return}let u=e.headers["sec-websocket-protocol"],d=new Set;if(u!==void 0)try{d=Xi.parse(u)}catch{ue(this,e,r,400,"Invalid Sec-WebSocket-Protocol header");return}let m=e.headers["sec-websocket-extensions"],p={};if(this.options.perMessageDeflate&&m!==void 0){let v=new fe({...this.options.perMessageDeflate,isServer:!0,maxPayload:this.options.maxPayload});try{let T=ps.parse(m);T[fe.extensionName]&&(v.accept(T[fe.extensionName]),p[fe.extensionName]=v)}catch{ue(this,e,r,400,"Invalid or unacceptable Sec-WebSocket-Extensions header");return}}if(this.options.verifyClient){let v={origin:e.headers[`${c===8?"sec-websocket-origin":"origin"}`],secure:!!(e.socket.authorized||e.socket.encrypted),req:e};if(this.options.verifyClient.length===2){this.options.verifyClient(v,(T,f,b,N)=>{if(!T)return Ue(r,f||401,b,N);this.completeUpgrade(p,i,d,e,r,n,s)});return}if(!this.options.verifyClient(v))return Ue(r,401)}this.completeUpgrade(p,i,d,e,r,n,s)}completeUpgrade(e,r,n,s,i,o,c){if(!i.readable||!i.writable)return i.destroy();if(i[ta])throw new Error("server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration");if(this._state>_s)return Ue(i,503);let d=["HTTP/1.1 101 Switching Protocols","Upgrade: websocket","Connection: Upgrade",`Sec-WebSocket-Accept: ${Yi("sha1").update(r+ea).digest("base64")}`],m=new this.options.WebSocket(null,void 0,this.options);if(n.size){let p=this.options.handleProtocols?this.options.handleProtocols(n,s):n.values().next().value;p&&(d.push(`Sec-WebSocket-Protocol: ${p}`),m._protocol=p)}if(e[fe.extensionName]){let p=e[fe.extensionName].params,v=ps.format({[fe.extensionName]:[p]});d.push(`Sec-WebSocket-Extensions: ${v}`),m._extensions=e}this.emit("headers",d,s),i.write(d.concat(`\r
`).join(`\r
`)),i.removeListener("error",gs),m.setSocket(i,o,{allowSynchronousEvents:this.options.allowSynchronousEvents,maxBufferedChunks:this.options.maxBufferedChunks,maxFragments:this.options.maxFragments,maxPayload:this.options.maxPayload,skipUTF8Validation:this.options.skipUTF8Validation}),this.clients&&(this.clients.add(m),m.on("close",()=>{this.clients.delete(m),this._shouldEmitClose&&!this.clients.size&&process.nextTick(Me,this)})),c(m,s)}};bs.exports=Gt;function sa(t,e){for(let r of Object.keys(e))t.on(r,e[r]);return a(function(){for(let n of Object.keys(e))t.removeListener(n,e[n])},"removeListeners")}a(sa,"addListeners");function Me(t){t._state=ys,t.emit("close")}a(Me,"emitClose");function gs(){this.destroy()}a(gs,"socketOnError");function Ue(t,e,r,n){r=r||ht.STATUS_CODES[e],n={Connection:"close","Content-Type":"text/html","Content-Length":Buffer.byteLength(r),...n},t.once("finish",t.destroy),t.end(`HTTP/1.1 ${e} ${ht.STATUS_CODES[e]}\r
`+Object.keys(n).map(s=>`${s}: ${n[s]}`).join(`\r
`)+`\r
\r
`+r)}a(Ue,"abortHandshake");function ue(t,e,r,n,s,i){if(t.listenerCount("wsClientError")){let o=new Error(s);Error.captureStackTrace(o,ue),t.emit("wsClientError",o,r,e)}else Ue(r,n,s,i)}a(ue,"abortHandshakeOrEmitwsClientError")});var Ps={};Bn(Ps,{PerMessageDeflate:()=>xs.default,Receiver:()=>Ss.default,Sender:()=>Es.default,WebSocket:()=>Vt.default,WebSocketServer:()=>Ts.default,createWebSocketStream:()=>ks.default,default:()=>na,extension:()=>vs.default,subprotocol:()=>Ns.default});var ks,vs,xs,Ss,Es,Ns,Vt,Ts,na,Cs=Fn(()=>{ks=U(us(),1),vs=U(lt(),1),xs=U(ke(),1),Ss=U(Bt(),1),Es=U(Mt(),1),Ns=U(zt(),1),Vt=U(ut(),1),Ts=U(ws(),1),na=Vt.default});var dr="https://evn-notebook.invalid/pyodide/",Ze=class extends Error{static{a(this,"NetworkBlocked")}constructor(e){super(`NetworkBlocked: ${e} is blocked: the notebook makes no network requests`),this.name="NetworkBlocked"}toString(){return this.message}},Ln=["fetch","XMLHttpRequest","WebSocket","EventSource","WebTransport","importScripts","Worker","SharedWorker","FontFace","WebSocketStream"],fr=["caches","indexedDB","BroadcastChannel","webkitRequestFileSystem","webkitRequestFileSystemSync","webkitResolveLocalFileSystemURL","webkitResolveLocalFileSystemSyncURL"],ur=["storage","storageBuckets","locks","serviceWorker","webkitTemporaryStorage","webkitPersistentStorage","serial","usb","hid"],pr=a(t=>String(t&&typeof t=="object"&&"url"in t?t.url:t),"urlOf");function Xe(t,e){let r=a(function(n){throw new Ze(e&&n!==void 0?`${t}(${pr(n)})`:t)},"f");return Object.defineProperty(r,"name",{value:t}),r}a(Xe,"blocker");function _r(){let t={};for(let e of Ln)t[e]=Xe(e,e!=="XMLHttpRequest");return t}a(_r,"blockingStubs");var hr=a(t=>new Error(`Python does not start here: ${t.join(", ")} could not be closed to its programs. Update the browser, or use another`),"notClosed");function mr(t){let e={},r,n=_r(),s=a(f=>{let b=typeof f.body=="string"||f.body instanceof Uint8Array?f.body:new Uint8Array(f.body);return new Response(b,{status:200,headers:{"Content-Type":f.type}})},"respond"),i=a(function(b){let N=pr(b);if(N.startsWith(dr)){let I=N.slice(dr.length),j=e[I];if(j)return Promise.resolve(s(j));let P=r?.(I);if(P)return P.then(s)}throw new Ze(`fetch(${N})`)},"fetch"),o=[];for(let f=Object.getPrototypeOf(t);f&&f!==Object.prototype;f=Object.getPrototypeOf(f))o.push(f);let c=a((f,b,N)=>{try{Object.defineProperty(f,b,{value:N,writable:!1,configurable:!1,enumerable:!1})}catch{try{f[b]=N}catch{}}},"defineOn"),u=a((f,b)=>{c(t,f,b);for(let N of o)Object.prototype.hasOwnProperty.call(N,f)&&c(N,f,b)},"define"),d=a((f,b,N)=>{let I=Object.getOwnPropertyDescriptor(f,b);if(I)try{return I.get?I.get.call(N):I.value}catch{return}},"valueOn"),m=typeof t.importScripts=="function"?t.importScripts.bind(t):void 0;u("fetch",i);for(let f of["XMLHttpRequest","WebSocket","EventSource","WebTransport","Worker","SharedWorker","FontFace","WebSocketStream"])u(f,n[f]);if("fonts"in t){let f={add:Xe("fonts.add",!1),load:Xe("fonts.load",!1),check:a(()=>!1,"check")};u("fonts",f)}for(let f of fr)f in t&&u(f,void 0);let p=t.navigator,v=[];for(let f=p;f&&f!==Object.prototype;f=Object.getPrototypeOf(f))v.push(f);for(let f of ur)if(!(!p||!(f in p)))for(let b of v)(b===p||Object.prototype.hasOwnProperty.call(b,f))&&c(b,f,void 0);let T=[...fr.filter(f=>[t,...o].some(b=>d(b,f,t)!==void 0)),...ur.filter(f=>v.some(b=>d(b,f,p)!==void 0)).map(f=>`navigator.${f}`),...["fetch","XMLHttpRequest","WebSocket","Worker"].filter(f=>t[f]!==(f==="fetch"?i:n[f]))];if(T.length)throw hr(T);return{serve(f){Object.assign(e,f)},provide(f){r=f},closeImportScripts(){if(!m)return;u("importScripts",n.importScripts);let f=t.URL;if(f&&"createObjectURL"in f){let b=Xe("URL.createObjectURL",!1);if(c(f,"createObjectURL",b),f.createObjectURL!==b)throw hr(["URL.createObjectURL"])}},importScripts:m}}a(mr,"installNetworkGuard");function gr(t){let e=["setTimeout","clearTimeout","setInterval","clearInterval","queueMicrotask","Array","Object","Date","WeakRef","Math","JSON","console","eval","Promise","Error","TypeError","RangeError","Symbol","Number","String","Boolean","BigInt","Map","Set","WeakMap","Reflect","Proxy","ArrayBuffer","DataView","Int8Array","Uint8Array","Uint8ClampedArray","Int16Array","Uint16Array","Int32Array","Uint32Array","Float32Array","Float64Array","BigInt64Array","BigUint64Array","TextEncoder","TextDecoder","FinalizationRegistry","AbortController","AbortSignal","Headers","Request","Response","Blob","URL","performance","structuredClone","isNaN","isFinite","parseInt","parseFloat"],r={};for(let n of e)t[n]!==void 0&&(r[n]=typeof t[n]=="function"&&/^[a-z]/.test(n)&&n!=="eval"?t[n].bind(t):t[n]);return Object.assign(r,_r()),r}a(gr,"jsGlobals");var Qe=mr(globalThis);var yn=require("worker_threads");var ia=Object.defineProperty,k=a((t,e)=>ia(t,"name",{value:e,configurable:!0}),"o"),As=(t=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(t,{get:a((e,r)=>(typeof require<"u"?require:e)[r],"get")}):t)(function(t){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+t+'" is not supported')}),aa=(()=>{for(var t=new Uint8Array(128),e=0;e<64;e++)t[e<26?e+65:e<52?e+71:e<62?e-4:e*4-205]=e;return r=>{for(var n=r.length,s=new Uint8Array((n-(r[n-1]=="=")-(r[n-2]=="="))*3/4|0),i=0,o=0;i<n;){var c=t[r.charCodeAt(i++)],u=t[r.charCodeAt(i++)],d=t[r.charCodeAt(i++)],m=t[r.charCodeAt(i++)];s[o++]=c<<2|u>>4,s[o++]=u<<4|d>>2,s[o++]=d<<6|m}return s}})();function Is(t){return!isNaN(parseFloat(t))&&isFinite(t)}a(Is,"se");k(Is,"_isNumber");function oe(t){return t.charAt(0).toUpperCase()+t.substring(1)}a(oe,"S");k(oe,"_capitalize");function _t(t){return function(){return this[t]}}a(_t,"L");k(_t,"_getter");var Te=["isConstructor","isEval","isNative","isToplevel"],Pe=["columnNumber","lineNumber"],Ce=["fileName","functionName","source"],oa=["args"],la=["evalOrigin"],pt=Te.concat(Pe,Ce,oa,la);function z(t){if(t)for(var e=0;e<pt.length;e++)t[pt[e]]!==void 0&&this["set"+oe(pt[e])](t[pt[e]])}a(z,"p");k(z,"StackFrame");z.prototype={getArgs:k(function(){return this.args},"getArgs"),setArgs:k(function(t){if(Object.prototype.toString.call(t)!=="[object Array]")throw new TypeError("Args must be an Array");this.args=t},"setArgs"),getEvalOrigin:k(function(){return this.evalOrigin},"getEvalOrigin"),setEvalOrigin:k(function(t){if(t instanceof z)this.evalOrigin=t;else if(t instanceof Object)this.evalOrigin=new z(t);else throw new TypeError("Eval Origin must be an Object or StackFrame")},"setEvalOrigin"),toString:k(function(){var t=this.getFileName()||"",e=this.getLineNumber()||"",r=this.getColumnNumber()||"",n=this.getFunctionName()||"";return this.getIsEval()?t?"[eval] ("+t+":"+e+":"+r+")":"[eval]:"+e+":"+r:n?n+" ("+t+":"+e+":"+r+")":t+":"+e+":"+r},"toString")};z.fromString=k(function(t){var e=t.indexOf("("),r=t.lastIndexOf(")"),n=t.substring(0,e),s=t.substring(e+1,r).split(","),i=t.substring(r+1);if(i.indexOf("@")===0)var o=/@(.+?)(?::(\d+))?(?::(\d+))?$/.exec(i,""),c=o[1],u=o[2],d=o[3];return new z({functionName:n,args:s||void 0,fileName:c,lineNumber:u||void 0,columnNumber:d||void 0})},"StackFrame$$fromString");for(he=0;he<Te.length;he++)z.prototype["get"+oe(Te[he])]=_t(Te[he]),z.prototype["set"+oe(Te[he])]=(function(t){return function(e){this[t]=!!e}})(Te[he]);var he;for(pe=0;pe<Pe.length;pe++)z.prototype["get"+oe(Pe[pe])]=_t(Pe[pe]),z.prototype["set"+oe(Pe[pe])]=(function(t){return function(e){if(!Is(e))throw new TypeError(t+" must be a Number");this[t]=Number(e)}})(Pe[pe]);var pe;for(_e=0;_e<Ce.length;_e++)z.prototype["get"+oe(Ce[_e])]=_t(Ce[_e]),z.prototype["set"+oe(Ce[_e])]=(function(t){return function(e){this[t]=String(e)}})(Ce[_e]);var _e,Kt=z;function Rs(){var t=/^\s*at .*(\S+:\d+|\(native\))/m,e=/^(eval@)?(\[native code])?$/;return{parse:k(function(r){if(r.stack&&r.stack.match(t))return this.parseV8OrIE(r);if(r.stack)return this.parseFFOrSafari(r);throw new Error("Cannot parse given Error object")},"ErrorStackParser$$parse"),extractLocation:k(function(r){if(r.indexOf(":")===-1)return[r];var n=/(.+?)(?::(\d+))?(?::(\d+))?$/,s=n.exec(r.replace(/[()]/g,""));return[s[1],s[2]||void 0,s[3]||void 0]},"ErrorStackParser$$extractLocation"),parseV8OrIE:k(function(r){var n=r.stack.split(`
`).filter(function(s){return!!s.match(t)},this);return n.map(function(s){s.indexOf("(eval ")>-1&&(s=s.replace(/eval code/g,"eval").replace(/(\(eval at [^()]*)|(,.*$)/g,""));var i=s.replace(/^\s+/,"").replace(/\(eval code/g,"(").replace(/^.*?\s+/,""),o=i.match(/ (\(.+\)$)/);i=o?i.replace(o[0],""):i;var c=this.extractLocation(o?o[1]:i),u=o&&i||void 0,d=["eval","<anonymous>"].indexOf(c[0])>-1?void 0:c[0];return new Kt({functionName:u,fileName:d,lineNumber:c[1],columnNumber:c[2],source:s})},this)},"ErrorStackParser$$parseV8OrIE"),parseFFOrSafari:k(function(r){var n=r.stack.split(`
`).filter(function(s){return!s.match(e)},this);return n.map(function(s){if(s.indexOf(" > eval")>-1&&(s=s.replace(/ line (\d+)(?: > eval line \d+)* > eval:\d+:\d+/g,":$1")),s.indexOf("@")===-1&&s.indexOf(":")===-1)return new Kt({functionName:s});var i=/((.*".+"[^@]*)?[^@]*)(?:@)/,o=s.match(i),c=o&&o[1]?o[1]:void 0,u=this.extractLocation(s.replace(i,""));return new Kt({functionName:c,fileName:u[0],lineNumber:u[1],columnNumber:u[2],source:s})},this)},"ErrorStackParser$$parseFFOrSafari")}}a(Rs,"le");k(Rs,"ErrorStackParser");var ca=new Rs,da=ca,Y=typeof process=="object"&&typeof process.versions=="object"&&typeof process.versions.node=="string"&&!process.browser,Fs=Y&&typeof module<"u"&&typeof module.exports<"u"&&typeof As<"u"&&typeof __dirname<"u",fa=Y&&!Fs,lo=typeof globalThis.Bun<"u",ua=typeof Deno<"u",Bs=!Y&&!ua,ha=Bs&&typeof window=="object"&&typeof document=="object"&&typeof document.createElement=="function"&&"sessionStorage"in window&&typeof importScripts!="function",pa=Bs&&typeof importScripts=="function"&&typeof self=="object",co=typeof navigator=="object"&&typeof navigator.userAgent=="string"&&navigator.userAgent.indexOf("Chrome")==-1&&navigator.userAgent.indexOf("Safari")>-1,mt=typeof read=="function"&&typeof load=="function",js,Jt,Ls,Os,Yt;async function Xt(){if(!Y||(js=(await import("node:url")).default,Os=await import("node:fs"),Yt=await import("node:fs/promises"),Ls=(await import("node:vm")).default,Jt=await import("node:path"),Zt=Jt.sep,typeof As<"u"))return;let t=Os,e=await import("node:crypto"),r=await Promise.resolve().then(()=>(Cs(),Ps)),n=await import("node:child_process"),s={fs:t,crypto:e,ws:r,child_process:n};globalThis.require=function(i){return s[i]}}a(Xt,"C");k(Xt,"initNodeModules");function Ms(t,e){return Jt.resolve(e||".",t)}a(Ms,"fe");k(Ms,"node_resolvePath");function Us(t,e){return e===void 0&&(e=location),new URL(t,e).toString()}a(Us,"me");k(Us,"browser_resolvePath");var $e;Y?$e=Ms:mt?$e=k(t=>t,"resolvePath"):$e=Us;var Zt;Y||(Zt="/");function Ds(t,e){return t.startsWith("file://")&&(t=t.slice(7)),t.includes("://")?{response:fetch(t)}:{binary:Yt.readFile(t).then(r=>new Uint8Array(r.buffer,r.byteOffset,r.byteLength))}}a(Ds,"pe");k(Ds,"node_getBinaryResponse");function Ws(t,e){if(t.startsWith("file://")&&(t=t.slice(7)),t.includes("://"))throw new Error("Shell cannot fetch urls");return{binary:Promise.resolve(new Uint8Array(readbuffer(t)))}}a(Ws,"ge");k(Ws,"shell_getBinaryResponse");function $s(t,e){let r=new URL(t,location);return{response:fetch(r,e?{integrity:e}:{})}}a($s,"ye");k($s,"browser_getBinaryResponse");var qe;Y?qe=Ds:mt?qe=Ws:qe=$s;async function qs(t,e){let{response:r,binary:n}=qe(t,e);if(n)return n;let s=await r;if(!s.ok)throw new Error(`Failed to load '${t}': request failed.`);return new Uint8Array(await s.arrayBuffer())}a(qs,"K");k(qs,"loadBinaryFile");var De;if(ha)De=k(async t=>await import(t),"loadScript");else if(pa)De=k(async t=>{try{globalThis.importScripts(t)}catch(e){if(e instanceof TypeError)await import(t);else throw e}},"loadScript");else if(Y)De=zs;else if(mt)De=load;else throw new Error("Cannot determine runtime environment");async function zs(t){t.startsWith("file://")&&(t=t.slice(7)),t.includes("://")?Ls.runInThisContext(await(await fetch(t)).text()):await import(js.pathToFileURL(t).href)}a(zs,"be");k(zs,"nodeLoadScript");async function Gs(t){if(Y){await Xt();let e=await Yt.readFile(t,{encoding:"utf8"});return JSON.parse(e)}else if(mt){let e=read(t);return JSON.parse(e)}else return await(await fetch(t)).json()}a(Gs,"G");k(Gs,"loadLockFile");async function Vs(){if(Fs)return __dirname;let t;try{throw new Error}catch(n){t=n}let e=da.parse(t)[0].fileName;if(Y&&!e.startsWith("file://")&&(e=`file://${e}`),fa){let n=await import("node:path");return(await import("node:url")).fileURLToPath(n.dirname(e))}let r=e.lastIndexOf(Zt);if(r===-1)throw new Error("Could not extract indexURL path from pyodide module location");return e.slice(0,r)}a(Vs,"X");k(Vs,"calculateDirname");function Ks(t){return t.substring(0,t.lastIndexOf("/")+1)||globalThis.location?.toString()||"."}a(Ks,"Q");k(Ks,"calculateInstallBaseUrl");function Hs(t){let e=t.FS,r=t.FS.filesystems.MEMFS,n=t.PATH,s={DIR_MODE:16895,FILE_MODE:33279,mount:k(function(i){if(!i.opts.fileSystemHandle)throw new Error("opts.fileSystemHandle is required");return r.mount.apply(null,arguments)},"mount"),syncfs:k(async(i,o,c)=>{try{let u=s.getLocalSet(i),d=await s.getRemoteSet(i),m=o?d:u,p=o?u:d;await s.reconcile(i,m,p),c(null)}catch(u){c(u)}},"syncfs"),getLocalSet:k(i=>{let o=Object.create(null);function c(m){return m!=="."&&m!==".."}a(c,"c"),k(c,"isRealDir");function u(m){return p=>n.join2(m,p)}a(u,"l"),k(u,"toAbsolute");let d=e.readdir(i.mountpoint).filter(c).map(u(i.mountpoint));for(;d.length;){let m=d.pop(),p=e.stat(m);e.isDir(p.mode)&&d.push.apply(d,e.readdir(m).filter(c).map(u(m))),o[m]={timestamp:p.mtime,mode:p.mode}}return{type:"local",entries:o}},"getLocalSet"),getRemoteSet:k(async i=>{let o=Object.create(null),c=await _a(i.opts.fileSystemHandle);for(let[u,d]of c)u!=="."&&(o[n.join2(i.mountpoint,u)]={timestamp:d.kind==="file"?new Date((await d.getFile()).lastModified):new Date,mode:d.kind==="file"?s.FILE_MODE:s.DIR_MODE});return{type:"remote",entries:o,handles:c}},"getRemoteSet"),loadLocalEntry:k(i=>{let o=e.lookupPath(i).node,c=e.stat(i);if(e.isDir(c.mode))return{timestamp:c.mtime,mode:c.mode};if(e.isFile(c.mode))return o.contents=r.getFileDataAsTypedArray(o),{timestamp:c.mtime,mode:c.mode,contents:o.contents};throw new Error("node type not supported")},"loadLocalEntry"),storeLocalEntry:k((i,o)=>{if(e.isDir(o.mode))e.mkdirTree(i,o.mode);else if(e.isFile(o.mode))e.writeFile(i,o.contents,{canOwn:!0});else throw new Error("node type not supported");e.chmod(i,o.mode),e.utime(i,o.timestamp,o.timestamp)},"storeLocalEntry"),removeLocalEntry:k(i=>{var o=e.stat(i);e.isDir(o.mode)?e.rmdir(i):e.isFile(o.mode)&&e.unlink(i)},"removeLocalEntry"),loadRemoteEntry:k(async i=>{if(i.kind==="file"){let o=await i.getFile();return{contents:new Uint8Array(await o.arrayBuffer()),mode:s.FILE_MODE,timestamp:new Date(o.lastModified)}}else{if(i.kind==="directory")return{mode:s.DIR_MODE,timestamp:new Date};throw new Error("unknown kind: "+i.kind)}},"loadRemoteEntry"),storeRemoteEntry:k(async(i,o,c)=>{let u=i.get(n.dirname(o)),d=e.isFile(c.mode)?await u.getFileHandle(n.basename(o),{create:!0}):await u.getDirectoryHandle(n.basename(o),{create:!0});if(d.kind==="file"){let m=await d.createWritable();await m.write(c.contents),await m.close()}i.set(o,d)},"storeRemoteEntry"),removeRemoteEntry:k(async(i,o)=>{await i.get(n.dirname(o)).removeEntry(n.basename(o)),i.delete(o)},"removeRemoteEntry"),reconcile:k(async(i,o,c)=>{let u=0,d=[];Object.keys(o.entries).forEach(function(v){let T=o.entries[v],f=c.entries[v];(!f||e.isFile(T.mode)&&T.timestamp.getTime()>f.timestamp.getTime())&&(d.push(v),u++)}),d.sort();let m=[];if(Object.keys(c.entries).forEach(function(v){o.entries[v]||(m.push(v),u++)}),m.sort().reverse(),!u)return;let p=o.type==="remote"?o.handles:c.handles;for(let v of d){let T=n.normalize(v.replace(i.mountpoint,"/")).substring(1);if(c.type==="local"){let f=p.get(T),b=await s.loadRemoteEntry(f);s.storeLocalEntry(v,b)}else{let f=s.loadLocalEntry(v);await s.storeRemoteEntry(p,T,f)}}for(let v of m)if(c.type==="local")s.removeLocalEntry(v);else{let T=n.normalize(v.replace(i.mountpoint,"/")).substring(1);await s.removeRemoteEntry(p,T)}},"reconcile")};t.FS.filesystems.NATIVEFS_ASYNC=s}a(Hs,"Z");k(Hs,"initializeNativeFS");var _a=k(async t=>{let e=[];async function r(s){for await(let i of s.values())e.push(i),i.kind==="directory"&&await r(i)}a(r,"r"),k(r,"collect"),await r(t);let n=new Map;n.set(".",t);for(let s of e){let i=(await t.resolve(s)).join("/");n.set(i,s)}return n},"getFsHandles"),ma=aa("AGFzbQEAAAABDANfAGAAAW9gAW8BfwMDAgECByECD2NyZWF0ZV9zZW50aW5lbAAAC2lzX3NlbnRpbmVsAAEKEwIHAPsBAPsbCwkAIAD7GvsUAAs="),ga=(async function(){if(!(globalThis.navigator&&(/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&typeof navigator.maxTouchPoints<"u"&&navigator.maxTouchPoints>1)))try{let t=await WebAssembly.compile(ma);return await WebAssembly.instantiate(t)}catch(t){if(t instanceof WebAssembly.CompileError)return;throw t}})();async function Js(){let t=await ga;if(t)return t.exports;let e=Symbol("error marker");return{create_sentinel:k(()=>e,"create_sentinel"),is_sentinel:k(r=>r===e,"is_sentinel")}}a(Js,"te");k(Js,"getSentinelImport");function Ys(t){let e={noImageDecoding:!0,noAudioDecoding:!0,noWasmDecoding:!1,preRun:rn(t),print:t.stdout,printErr:t.stderr,onExit(r){e.exitCode=r},thisProgram:t._sysExecutable,arguments:t.args,API:{config:t},locateFile:k(r=>t.indexURL+r,"locateFile"),instantiateWasm:sn(t.indexURL)};return e}a(Ys,"ne");k(Ys,"createSettings");function Xs(t){return function(e){let r="/";try{e.FS.mkdirTree(t)}catch(n){console.error(`Error occurred while making a home directory '${t}':`),console.error(n),console.error(`Using '${r}' for a home directory instead`),t=r}e.FS.chdir(t)}}a(Xs,"we");k(Xs,"createHomeDirectory");function Zs(t){return function(e){Object.assign(e.ENV,t)}}a(Zs,"Ee");k(Zs,"setEnvironment");function Qs(t){return t?[async e=>{e.addRunDependency("fsInitHook");try{await t(e.FS,{sitePackages:e.API.sitePackages})}finally{e.removeRunDependency("fsInitHook")}}]:[]}a(Qs,"Pe");k(Qs,"callFsInitHook");function en(t){let e=t.HEAPU32[t._Py_Version>>>2],r=e>>>24&255,n=e>>>16&255,s=e>>>8&255;return[r,n,s]}a(en,"ke");k(en,"computeVersionTuple");function tn(t){let e=qs(t);return async r=>{r.API.pyVersionTuple=en(r);let[n,s]=r.API.pyVersionTuple;r.FS.mkdirTree("/lib"),r.API.sitePackages=`/lib/python${n}.${s}/site-packages`,r.FS.mkdirTree(r.API.sitePackages),r.addRunDependency("install-stdlib");try{let i=await e;r.FS.writeFile(`/lib/python${n}${s}.zip`,i)}catch(i){console.error("Error occurred while installing the standard library:"),console.error(i)}finally{r.removeRunDependency("install-stdlib")}}}a(tn,"Ie");k(tn,"installStdlib");function rn(t){let e;return t.stdLibURL!=null?e=t.stdLibURL:e=t.indexURL+"python_stdlib.zip",[tn(e),Xs(t.env.HOME),Zs(t.env),Hs,...Qs(t.fsInit)]}a(rn,"Ne");k(rn,"getFileSystemInitializationFuncs");function sn(t){if(typeof WasmOffsetConverter<"u")return;let{binary:e,response:r}=qe(t+"pyodide.asm.wasm"),n=Js();return function(s,i){return(async function(){s.sentinel=await n;try{let o;r?o=await WebAssembly.instantiateStreaming(r,s):o=await WebAssembly.instantiate(await e,s);let{instance:c,module:u}=o;i(c,u)}catch(o){console.warn("wasm instantiation failed!"),console.warn(o)}})(),{}}}a(sn,"Fe");k(sn,"getInstantiateWasmFunc");var ya="0.28.3";function We(t){return t===void 0||t.endsWith("/")?t:t+"/"}a(We,"_");k(We,"withTrailingSlash");var Ht=ya;async function Qt(t={}){if(t.lockFileContents&&t.lockFileURL)throw new Error("Can't pass both lockFileContents and lockFileURL");await Xt();let e=t.indexURL||await Vs();e=We($e(e));let r=t;if(r.packageBaseUrl=We(r.packageBaseUrl),r.cdnUrl=We(r.packageBaseUrl??`https://cdn.jsdelivr.net/pyodide/v${Ht}/full/`),!t.lockFileContents){let p=t.lockFileURL??e+"pyodide-lock.json";r.lockFileContents=Gs(p),r.packageBaseUrl??=Ks(p)}r.indexURL=e,r.packageCacheDir&&(r.packageCacheDir=We($e(r.packageCacheDir)));let n={fullStdLib:!1,jsglobals:globalThis,stdin:globalThis.prompt?globalThis.prompt:void 0,args:[],env:{},packages:[],packageCacheDir:r.packageBaseUrl,enableRunUntilComplete:!0,checkAPIVersion:!0,BUILD_ID:"cc7a4bb4c6f36f12592fef0934292b5fddb0e313ca5dc4a5a9519bb7610c67e3"},s=Object.assign(n,r);s.env.HOME??="/home/pyodide",s.env.PYTHONINSPECT??="1";let i=Ys(s),o=i.API;if(o.lockFilePromise=Promise.resolve(r.lockFileContents),typeof _createPyodideModule!="function"){let p=`${s.indexURL}pyodide.asm.js`;await De(p)}let c;if(t._loadSnapshot){let p=await t._loadSnapshot;ArrayBuffer.isView(p)?c=p:c=new Uint8Array(p),i.noInitialRun=!0,i.INITIAL_MEMORY=c.length}let u=await _createPyodideModule(i);if(i.exitCode!==void 0)throw new u.ExitStatus(i.exitCode);if(t.pyproxyToStringRepr&&o.setPyProxyToStringMethod(!0),t.convertNullToNone&&o.setCompatNullToNone(!0),o.version!==Ht&&s.checkAPIVersion)throw new Error(`Pyodide version does not match: '${Ht}' <==> '${o.version}'. If you updated the Pyodide version, make sure you also updated the 'indexURL' parameter passed to loadPyodide.`);u.locateFile=p=>{throw p.endsWith(".so")?new Error(`Failed to find dynamic library "${p}"`):new Error(`Unexpected call to locateFile("${p}")`)};let d;c&&(d=o.restoreSnapshot(c));let m=o.finalizeBootstrap(d,t._snapshotDeserializer);return o.sys.path.insert(0,""),o._pyodide.set_excepthook(),await o.packageIndexReady,o.initializeStreams(s.stdin,s.stdout,s.stderr),m}a(Qt,"at");k(Qt,"loadPyodide");var nn=String.raw`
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
`;function er(t){return t.startsWith(".")||t==="Submissions"||t==="__pycache__"}a(er,"skippedFolder");function ba(t){return t.length>3&&t[0]===255&&t[1]===216&&t[2]===255}a(ba,"isJpeg");function an(t){if(!ba(t))return;let e=2;for(;e+3<t.length;){if(t[e]!==255)return;let r=t[e+1];if(r===255){e++;continue}if(r===1||r>=208&&r<=217){e+=2;continue}let n=t[e+2]<<8|t[e+3];if(r>=192&&r<=207&&r!==196&&r!==200&&r!==204){if(e+8>=t.length)return;let s=t[e+5]<<8|t[e+6],i=t[e+7]<<8|t[e+8];return i&&s?{w:i,h:s}:void 0}if(r===218||n<2)return;e+=2+n}}a(an,"jpegSize");function on(t){return/\.jpe?g$/i.test(t)}a(on,"jpegName");async function ze(t,e=globalThis){let r=new Uint8Array(await e.crypto.subtle.digest("SHA-256",t)),n="";for(let s of r)n+=s.toString(16).padStart(2,"0");return n}a(ze,"sha256Hex");var gt=class{constructor(e=67108864){this.cap=e;this.map=new Map;this.used=0}static{a(this,"JpegCache")}get bytes(){return this.used}get size(){return this.map.size}has(e){return this.map.has(e)}get(e){let r=this.map.get(e);return r&&(this.map.delete(e),this.map.set(e,r)),r}retain(e){for(let[r,n]of[...this.map])e.has(r)||(this.map.delete(r),this.used-=n.bgr.length)}sizeOf(e){return this.map.get(e)?.bgr.length??0}fits(e){return this.used+e<=this.cap}put(e,r){if(r.bgr.length>this.cap)return!1;let n=this.map.get(e);for(n&&(this.used-=n.bgr.length,this.map.delete(e));this.used+r.bgr.length>this.cap&&this.map.size;){let[s,i]=this.map.entries().next().value;this.map.delete(s),this.used-=i.bgr.length}return this.map.set(e,r),this.used+=r.bgr.length,!0}};var ln=a(()=>performance.timeOrigin+performance.now(),"hopNow");var wa="this level pads LINK to the frames your program fetches: use `grab()` (frame.jpg)";function dn(t){let e=new Map(t.cams.map(r=>[r.id,r.format]));return{port:t.port,token:t.token,requireToken:t.requireToken,run:t.run,formats:e,newest:new Map(t.frames.filter(r=>e.has(r.cam)).map(r=>[r.cam,r])),serial:{},stopped:!1,padActive:t.padActive}}a(dn,"snapshotState");function cn(t,e,r){return t.run>e||t.run===e&&t.k>r}a(cn,"newer");function ka(t,e){if(t.length!==e.length)return!1;let r=0;for(let n=0;n<t.length;n++)r|=t.charCodeAt(n)^e.charCodeAt(n);return r===0}a(ka,"sameSecret");var fn=new TextEncoder,K=a((t,e)=>({status:t,headers:{"Content-Type":"text/plain"},body:fn.encode(e+`
`)}),"refusal");function un(t,e){return{u:new URL(e.url,`http://127.0.0.1:${t.port}`),method:(e.method??"GET").toUpperCase()}}a(un,"parse");var va=a(()=>K(401,"token required (see ~/.evn/sim-endpoints.json)"),"refusal401");function hn(t,e,r,n){let s=e.headers?.authorization??e.headers?.Authorization??"",i=r.searchParams.get("token")||(s.startsWith("Bearer ")?s.slice(7).trim():""),o=ka(i,t.token);return t.requireToken&&!o?va():n!=="GET"&&n!=="HEAD"?K(405,"GET only"):{known:o}}a(hn,"gate");function pn(t,e,r,n,s){let{u:i,method:o}=un(t,e),c=hn(t,e,i,o);if("status"in c)return c;if(t.stopped)return K(503,"the simulator panel closed");if(r)return K(499,"the request was abandoned");if(i.pathname==="/meta")return{status:200,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:fn.encode(JSON.stringify({port:t.port,run:t.run,serial:t.serial,cameras:[...t.formats.keys()].map(P=>{let B=t.newest.get(P);return{id:P,frame:B?B.k:null,run:B?B.run:null}})}))};if(i.pathname.startsWith("/lidar/"))return K(404,"no such lidar or path");let u=/^\/cam\/(\d+)\/(stream\.mjpg|frame\.(jpg|png))$/.exec(i.pathname),d=u?Number(u[1]):0;if(!u||!t.formats.has(d))return K(404,"no such camera or path");if(u[2]==="stream.mjpg")return K(400,"stream.mjpg is a stream: open it with cv2.VideoCapture");let m=u[3]==="png"?"image/png":"image/jpeg",p=i.searchParams.get("after"),v=p===null?-1:Number(p),T=Number(i.searchParams.get("wait")??(p===null?0:2e3))||0,f=Math.max(0,Math.min(1e4,T)),b=i.searchParams.get("run"),N=b===null?t.run:Number(b),I=a(()=>{let P=t.newest.get(d);if(!P||p!==null&&!cn(P,N,v))return{status:204,headers:{"X-EVN-Run":String(t.run)},body:new Uint8Array(0)};if(P.mime!==m)return K(406,`camera ${d} is configured for ${P.mime}`);let B=p===null?0:P.run===N?Math.max(0,P.k-v-1):P.k;return o!=="HEAD"&&s(P),{status:200,headers:{"Content-Type":m,"Content-Length":String(P.bytes.length),"Cache-Control":"no-store","X-EVN-Run":String(P.run),"X-EVN-Frame":String(P.k),"X-EVN-Exposure-Us":String(P.tExpUs),"X-EVN-Exposure-Len-Us":String(P.eLenUs),"X-EVN-Available-Us":String(P.tAvailUs),"X-EVN-Dropped":String(B)},body:o==="HEAD"?new Uint8Array(0):P.bytes}},"send"),j=t.newest.get(d);return j&&cn(j,N,v)||f===0||n?I():{known:c.known,cam:d,after:v,clientRun:N,wait:f,send:I}}a(pn,"prepareFrame");function _n(t,e){let{u:r,method:n}=un(t,e),s=hn(t,e,r,n);if("status"in s)return s;if(t.stopped)return K(503,"the simulator panel closed");let i=/^\/cam\/(\d+)\/stream\.mjpg$/.exec(r.pathname),o=i?Number(i[1]):0;return!i||!t.formats.has(o)?K(404,"no such camera or path"):t.formats.get(o)==="png"?K(406,`camera ${o} is configured for image/png: use frame.png`):t.padActive?K(409,wa):{cam:o,known:s.known}}a(_n,"streamGate");var mn=["/evn","/work"],xa=1e3,Sa=64;function gn(t){let e=null,r=null,n={},s=-1,i=!1,o=Promise.resolve(),c=new Map,u=new Map,d=new Map,m=0,p=new Map,v=[],T=new Set,f=!1,b=a((l,h)=>new Promise(E=>{let S,O=a(F=>{S!==void 0&&clearTimeout(S),T.delete(A),E(F)},"end"),A=a(()=>{if(f){O(void 0);return}let F=h?.();F!==void 0&&O(F)},"check");if(f){setTimeout(()=>O(void 0),0);return}T.add(A),l>=0&&l<=2147483647&&(S=setTimeout(()=>O(void 0),l))}),"pause"),N=a(()=>{for(let l of[...T])l()},"wake"),I=new Map,j=new Map,P=new Map,B,X,me="",ge=a(()=>{if(!e||!me)return;let l=`${me}/.evn`,h=`${l}/sim-endpoints.json`;try{X===void 0?e.FS.analyzePath(h).exists&&e.FS.unlink(h):(e.FS.mkdirTree(l),e.FS.writeFile(h,X))}catch{}},"writeEndpoints"),Ge=a(()=>{for(let l of I.values())l(void 0);I.clear();for(let l of j.values())l(void 0);j.clear(),P.clear(),B=void 0,bn()},"camEnd"),W=new Map,re=new Map,Oe=new Map,Ve=new Set,bn=a(()=>{for(let l of[...Ve])l();for(let l of Oe.values())l(!1);re.clear(),Oe.clear(),W.clear()},"serEnd"),yt=a((l,h)=>new Promise(E=>{let S=a(A=>{Ve.delete(O),E(A)},"end"),O=a(()=>S(h),"f");if(Ve.add(O),f){O();return}l.then(S)}),"orStop"),bt,rr=[],wt=a(()=>new Promise(l=>{if(!bt){let h=new MessageChannel;h.port1.onmessage=()=>{rr.shift()?.()},bt=h.port2}rr.push(l),bt.postMessage(0)}),"turn"),wn=a((l,h,E,S)=>{if(!h.n||E<=0)return;let O=[],A=0,F=!1;for(;h.chunks.length&&A<E&&!F;){let g=h.chunks[0],x=Math.min(g.length,E-A);if(S){let _=g.subarray(0,x).indexOf(10);_>=0&&(x=_+1,F=!0)}O.push(g.subarray(0,x)),A+=x,x===g.length?h.chunks.shift():h.chunks[0]=g.subarray(x)}h.n-=A,t.post({t:"serTook",sid:l,n:A});let w=new Uint8Array(A),y=0;for(let g of O)w.set(g,y),y+=g.length;return w},"serTake"),kn=a(l=>({status:l.status,headers:JSON.stringify(l.headers),body:l.body}),"asAnswer"),sr=a((l,h,E,S)=>{s>=0&&t.post({t:"camServed",id:s,cam:l,run:h,k:E,stamp:S})},"lookServed"),nr=a(()=>Number(e?._module?.HEAP8?.length??0),"memory"),ir=a(l=>{let h=new TextDecoder;return{write(E){let S=h.decode(E,{stream:!0});return S&&s>=0&&t.post({t:l,id:s,text:S}),E.length}}},"streams"),kt=a(l=>`${l.size}:${+l.mtime}`,"keyOf"),se,vn=new Uint8Array(1),vt=a(()=>{se&&e&&e.setInterruptBuffer(se)},"unmask"),ar=a(()=>{se&&e&&e.setInterruptBuffer(vn)},"mask"),xn=a(()=>!se||!e?!1:Atomics.load(se,0)!==0?!0:(e.setInterruptBuffer(se),!1),"resume"),Sn={ok:!1,error:{name:"KeyboardInterrupt",message:"",stack:"KeyboardInterrupt"}},ye=[],D=new gt,Ae=new Map,Ie=new Set,Ke=new Set,He={decodes:0,prepared:0,failed:0};async function xt(l,h){if(!(!t.jpegDecode||Ie.has(h)))try{let E=await t.jpegDecode(l);return He.decodes++,E}catch{Ie.add(h),He.failed++;return}}a(xt,"jpegOne");let Je=new Set;async function En(l){if(Je=new Set,!(!l||!t.jpegDecode)){for(let h of l.newest.values())if(h.mime==="image/jpeg")try{let E=await ze(h.bytes);if(Je.add(E),D.has(E)||Ie.has(E))continue;let S=await xt(h.bytes,E);S&&D.put(E,S)}catch{}}}a(En,"lookPrepare");async function Nn(){if(!t.jpegDecode)return;let l=e.FS,h=[],E=a(_=>{let L;try{L=l.readdir(_)}catch{return}for(let C of L){if(C==="."||C==="..")continue;let ne=`${_}/${C}`,St;try{St=l.stat(ne)}catch{continue}if(l.isDir(St.mode)){er(C)||E(ne);continue}l.isFile(St.mode)&&on(C)&&h.push(ne)}},"walk");for(let _ of mn)E(_);let S="";try{S=String(l.cwd()).replace(/\/+$/,"")+"/"}catch{}let O=h.filter(_=>S&&_.startsWith(S)).sort(),A=h.filter(_=>!(S&&_.startsWith(S))).sort(),F=[];for(let _ of[...O,...A])try{let L=kt(l.stat(_)),C=Ae.get(_);(!C||C.key!==L)&&(C={key:L,sha:await ze(l.readFile(_))},Ae.set(_,C)),F.push({p:_,sha:C.sha})}catch{}let w=new Set(h);for(let _ of[...Ae.keys()])w.has(_)||Ae.delete(_);let y=D.cap;for(let _ of Je)y-=D.sizeOf(_);let g=new Set(Je),x=[];for(let _ of F){if(g.has(_.sha)||Ie.has(_.sha)||Ke.has(_.sha))continue;let L=D.sizeOf(_.sha);if(!L){try{let C=an(l.readFile(_.p));if(C&&(L=C.w*C.h*3,L>D.cap)){Ke.add(_.sha);continue}}catch{continue}x.push(_)}L>y||(g.add(_.sha),y-=L)}D.retain(g);for(let _ of x)if(g.has(_.sha))try{let L=l.readFile(_.p),C=await ze(L);if(C!==_.sha&&Ae.delete(_.p),D.has(C)||Ie.has(C)||Ke.has(C))continue;let ne=await xt(L,C);if(!ne)continue;if(ne.bgr.length>D.cap){Ke.add(C);continue}if(!D.fits(ne.bgr.length))continue;D.put(C,ne),He.prepared++}catch{}}a(Nn,"jpegPrepare");function or(l){let h=e.FS,E=[];for(let S of l??[])try{let O=S.path.slice(0,S.path.lastIndexOf("/"));O&&h.mkdirTree(O),h.writeFile(S.path,S.data),typeof S.mtime=="number"&&h.utime(S.path,S.mtime,S.mtime),c.set(S.path,kt(h.stat(S.path)))}catch{E.push(S.path)}return ye.push(...E),E}a(or,"writeMirror");function lr(){let l=e.FS,h=[],E=a(S=>{let O;try{O=l.readdir(S)}catch{return}for(let A of O){if(A==="."||A==="..")continue;let F=`${S}/${A}`,w;try{w=l.stat(F)}catch{continue}if(l.isDir(w.mode)){er(A)||E(F);continue}if(!l.isFile(w.mode))continue;let y=kt(w);c.get(F)!==y&&(h.push({path:F,data:l.readFile(F)}),c.set(F,y))}},"walk");for(let S of mn)E(S);return h}a(lr,"scanChanged");async function Tn(l){let h=Date.now();l.files&&(Qe?.serve({"pyodide.asm.wasm":{body:l.files.wasm,type:"application/wasm"},"python_stdlib.zip":{body:l.files.stdlib,type:"application/zip"}}),t.loadGlue?.(l.files.asm),Qe?.closeImportScripts());let E=new Set(Object.values(JSON.parse(l.lock).packages||{}).map(w=>String(w.file_name)));Qe?.provide(w=>E.has(w)?new Promise((y,g)=>{let x=++m;d.set(x,{resolve:y,reject:g}),t.post({t:"file",req:x,name:w})}):void 0),e=await Qt({indexURL:l.indexURL,packageBaseUrl:l.packageDir??l.indexURL,...l.packageDir?{packageCacheDir:l.packageDir}:{},lockFileContents:l.lock,jsglobals:gr(globalThis),stdout:a(()=>{},"stdout"),stderr:a(()=>{},"stderr")});let S=typeof WebAssembly.Suspending=="function"&&e._module?._PyEM_CountArgsPtr!==0;!S&&e._module&&(e._module.jspiSupported=!1);let O=e.loadPackage.bind(e);e.loadPackage=async(w,y={})=>{let g=[],x=await O(w,{...y,messageCallback:y.messageCallback??(()=>{}),errorCallback:a(_=>{g.push(_),y.errorCallback?.(_)},"errorCallback")});if(g.length)throw new Error(g.join(`
`));return x},e.setStdout(ir("stdout")),e.setStderr(ir("stderr")),l.interrupt&&(se=new Uint8Array(l.interrupt),e.setInterruptBuffer(se)),i=!!l.mirror,e.registerJsModule("_evn_nb_host",n={program:"",mask:ar,unmask:vt,resume:xn,jpeg_ready:!!t.jpegDecode,jpeg_prepare:a(()=>Nn().catch(()=>{}),"jpeg_prepare"),jpeg_get:a(w=>D.get(String(w)),"jpeg_get"),jpeg_decode:a(async w=>{let y=new Uint8Array(w),g=await ze(y),x=D.get(g);if(x)return x;let _=await xt(y,g);return _&&D.put(g,_),_},"jpeg_decode"),jpeg_stats:a(()=>JSON.stringify({...He,cached:D.size,bytes:D.bytes}),"jpeg_stats"),stopping:a(()=>{let w=f;return f=!1,w},"stopping"),ask_input:a(w=>new Promise(y=>{if(f||s<0){y(void 0);return}let g=++m;p.set(g,y),t.post({t:"ask",id:s,req:g,prompt:String(w)})}),"ask_input"),sleep:a(w=>b(Math.max(0,Number(w)||0)).then(()=>{}),"sleep"),wait_key:a(async w=>{let y=Number(w)||0;return await b(v.length||y<0?0:y>0?y:-1,()=>v.shift())??v.shift()??-1},"wait_key"),show:a((w,y)=>{if(s<0)return;if(y==null){t.post({t:"show",id:s,name:String(w),close:!0});return}let g=y.toJs?y.toJs():y;t.post({t:"show",id:s,name:String(w),png:new Uint8Array(g)})},"show"),cam_request:a((w,y,g)=>new Promise(x=>{if(f||s<0){x(void 0);return}let _=++m;I.set(_,x),t.post({t:"cam",id:s,req:_,method:String(w),url:String(y),headers:String(g)})}),"cam_request"),cam_now:a((w,y,g)=>{if(!B||s<0)return;let x=pn(B,{method:String(w),url:String(y),headers:JSON.parse(String(g)||"{}")},!1,!0,_=>sr(_.cam,_.run,_.k,!0));return kn("status"in x?x:x.send())},"cam_now"),cam_open:a((w,y)=>new Promise(g=>{if(f||s<0){g(void 0);return}let x=++m;j.set(x,g),t.post({t:"camOpen",id:s,req:x,url:String(w),headers:String(y)})}),"cam_open"),cam_next:a(async w=>{let y=P.get(Number(w));if(!y)return;let g=a(()=>y.held?y.held:y.ended?null:void 0,"take"),x=g()??await b(-1,g);if(x)return y.held=void 0,t.post({t:"camReady",sid:Number(w)}),x},"cam_next"),cam_close:a(w=>{P.delete(Number(w))&&t.post({t:"camClose",sid:Number(w)})},"cam_close"),cam_stream_now:a((w,y)=>{if(!B||s<0)return;let g=_n(B,{url:String(w),headers:JSON.parse(String(y)||"{}")});if("status"in g)return{status:g.status,body:g.body};let x=B.newest.get(g.cam);return!x||x.mime!=="image/jpeg"?{status:204,body:new Uint8Array(0)}:(sr(x.cam,x.run,x.k,!1),{status:200,body:x.bytes})},"cam_stream_now"),serial:!1,ser_open:a(async w=>{let y={sid:0,why:""};if(s<0)return y;let g=++m;t.post({t:"serOpen",id:s,req:g,port:Number(w)});let x=await yt(new Promise(_=>{re.set(g,_)}),void 0);return!x&&re.has(g)&&re.set(g,_=>{_.sid&&(W.delete(_.sid),t.post({t:"serClose",sid:_.sid}))}),x??y},"ser_open"),ser_read:a(async(w,y,g,x)=>{let _=W.get(Number(w));if(await wt(),!_||_.gone!==void 0||f)return;let L=a(()=>_.gone!==void 0?null:wn(Number(w),_,Number(y),!!x),"take"),C=L();return(C===void 0?await b(Number(g),L):C)??void 0},"ser_read"),ser_waiting:a(async w=>{let y=W.get(Number(w));return await wt(),y&&!y.n&&y.gone===void 0&&await b(0,()=>y.n||y.gone!==void 0?!0:void 0),y?.n??0},"ser_waiting"),ser_gone:a(w=>{let y=W.get(Number(w));return y?y.gone:"the port is closed"},"ser_gone"),ser_write:a(async(w,y)=>{let g=W.get(Number(w)),x=new Uint8Array(y.toJs?y.toJs():y);if(await wt(),!g||(await yt(g.writing,void 0),g.gone!==void 0||f))return!1;let _=++m,L=new Promise(C=>{Oe.set(_,C)});return g.writing=L,t.post({t:"serWrite",sid:Number(w),req:_,bytes:x}),yt(L,!1)},"ser_write"),ser_close:a(w=>{W.delete(Number(w))&&t.post({t:"serClose",sid:Number(w)})},"ser_close"),copy_in:a((w,y)=>new Promise(g=>{let x=++m;u.set(x,g),t.post({t:"copyIn",id:s,req:x,path:String(w),cwd:String(y)})}),"copy_in")}),me=String(e.runPython('__import__("os").path.expanduser("~")')),ge(),e.runPython(nn,{filename:"<evn-kernel>"});let A=e.globals.get("_EvnKernel"),F=e.toPy({workdir:l.workdir,roots:l.roots,unvendored:l.unvendored,packages:l.packages,missing:l.missing??[],missing_line:l.missingLine??null,has:l.has,modules:l.modules});r=A(F),F.destroy(),A.destroy(),t.post({t:"ready",ms:Date.now()-h,memory:nr(),jspi:S})}a(Tn,"init");async function Pn(l,h,E,S,O,A,F,w){s=l,n.serial=!!(A&&w),B=A&&F?dn(F):void 0,ye=[],f=!1,v.length=0;let y=A&&i?setInterval(()=>{if(s===l)try{let _=lr();_.length&&t.post({t:"files",id:l,changed:_,unwritten:ye.length?[...ye]:void 0})}catch{}},xa):void 0;for(let _ of O??[])c.delete(_);let g;try{or(S),await En(B),n.program=A||"",ar();try{g=JSON.parse(await r.run(h,E))}finally{vt()}}catch(_){g=_?.type==="KeyboardInterrupt"?Sn:{ok:!1,error:{name:String(_?.name??"Error"),message:String(_?.message??_),stack:String(_?.message??_)}}}finally{s=-1,y!==void 0&&clearInterval(y);for(let _ of p.values())_(void 0);p.clear(),Ge(),f=!1,N()}let x;if(i)try{x=lr()}catch(_){t.post({t:"stderr",id:l,text:`The notebook could not read back the cell's files: ${_?.message??_}
`})}t.post({t:"done",id:l,ok:!!g.ok,value:g.value??null,error:g.error,refused:g.refused,install:g.install??void 0,exit:g.exit||void 0,memory:nr(),changed:x,unwritten:ye.length?ye:void 0,figures:g.figures&&g.figures.length?g.figures:void 0})}a(Pn,"run");let cr=a(l=>JSON.stringify({ok:!1,error:{type:String(l?.type??l?.name??"Error"),message:String(l?.message??l)}}),"failReply");t.onMessage(l=>{if(l.t==="init")o=o.then(()=>Tn(l)).catch(h=>t.post({t:"failed",message:String(h?.message??h)}));else if(l.t==="run")o=o.then(()=>r?Pn(l.id,l.code,l.label,l.files,l.dirty,l.program,l.cam,l.serial):t.post({t:"done",id:l.id,ok:!1,error:{name:"KernelError",message:"the notebook's Python did not start",stack:""},memory:0}));else if(l.t==="copyInReply"){let h=u.get(l.req);u.delete(l.req);let E=l.error,S=or(l.files);S.length&&(E=`could not put ${S.join(", ")} into the notebook's copy (a folder there has that name?)`),h?.(JSON.stringify({copied:(l.copied??l.files.map(O=>O.path)).filter(O=>!S.includes(O)),error:E??null}))}else if(l.t==="answer"){let h=p.get(l.req);p.delete(l.req),h?.(l.text??void 0)}else if(l.t==="stop"){if(s>=0){f=!0;for(let h of[...Ve])h();for(let h of p.values())h(void 0);p.clear();for(let h of I.values())h(void 0);I.clear();for(let h of j.values())h(void 0);j.clear(),N()}}else if(l.t==="camAnswer"){let h=I.get(l.req);l.at!==void 0&&s>=0&&t.post({t:"camHop",id:s,ms:ln()-l.at}),I.delete(l.req),h?.(l.status===void 0?void 0:{status:l.status,headers:l.headers??"{}",body:l.body??new Uint8Array(0)})}else if(l.t==="camOpened"){let h=j.get(l.req);j.delete(l.req),h&&l.status===200&&!P.has(l.req)&&P.set(l.req,{ended:!1}),(!h||l.status!==200)&&P.delete(l.req),h?.(l.status===void 0?void 0:{status:l.status,sid:l.req,refusal:l.refusal??""})}else if(l.t==="camPart"){!P.has(l.sid)&&j.has(l.sid)&&P.set(l.sid,{ended:!1});let h=P.get(l.sid);h&&(l.bytes?h.held=l.bytes:h.ended=!0,N())}else if(l.t==="serOpened"){let h=re.get(l.req);re.delete(l.req),l.ok&&h&&W.set(l.req,{chunks:[],n:0,writing:Promise.resolve()}),h?.({sid:l.ok?l.req:0,why:l.why??""})}else if(l.t==="serBytes"){let h=W.get(l.sid);h&&(h.chunks.push(l.bytes),h.n+=l.bytes.length,N())}else if(l.t==="serWrote"){let h=Oe.get(l.req);Oe.delete(l.req),h?.(l.ok)}else if(l.t==="serGone"){let h=W.get(l.sid);h&&(h.gone=l.why,N())}else if(l.t==="camEndpoints")X=l.json,ge();else if(l.t==="key")s>=0&&(v.push(Number(l.code)),v.length>Sa&&v.shift(),N());else if(l.t==="fileReply"){let h=d.get(l.req);d.delete(l.req),h&&(l.data?h.resolve({body:l.data,type:"application/octet-stream"}):h.reject(new Error(l.error??"the package file could not be read")))}else l.t==="probe"?o=o.then(async()=>{let h;try{if(!r)throw new Error("the notebook's Python did not start");try{l.kind==="call"?h=r.probe_call(l.fn,l.args,l.kwargs):l.kind==="get"?h=r.probe_get(JSON.stringify(l.names)):l.kind==="rule"?h=r.probe_rule(l.code):h=r.probe_ser(JSON.stringify(l.names),l.limit)}finally{vt()}}catch(E){h=cr(E)}t.post({t:"probeDone",id:l.id,reply:h})}):l.t==="ref"&&(o=o.then(async()=>{let h;try{if(!r)throw new Error("the reference's Python did not start");h=await r.ref_run(l.code,l.inputs)}catch(E){h=cr(E)}t.post({t:"refDone",id:l.id,reply:h})}))})}a(gn,"serveKernel");var tr=yn.parentPort;tr&&gn({post:a(t=>tr.postMessage(t),"post"),onMessage:a(t=>tr.on("message",t),"onMessage")});
