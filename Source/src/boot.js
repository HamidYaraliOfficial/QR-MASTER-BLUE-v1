/* ES5 boot: polyfills + load diagnostics */
(function(w){
var P=Array.prototype;
if(!P.flat)Object.defineProperty(P,'flat',{value:function(d){d=d===undefined?1:d;return d>0?this.reduce(function(a,v){return a.concat(Array.isArray(v)?v.flat(d-1):v)},[]):this.slice()}});
if(!P.flatMap)Object.defineProperty(P,'flatMap',{value:function(f,t){return this.map(f,t).flat()}});
if(!P.at)Object.defineProperty(P,'at',{value:function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this[i]}});
if(!Object.fromEntries)Object.fromEntries=function(it){var o={};Array.from(it).forEach(function(e){o[e[0]]=e[1]});return o};
if(!String.prototype.replaceAll)String.prototype.replaceAll=function(a,b){return typeof a==='string'?this.split(a).join(b):this.replace(a,b)};
if(!w.globalThis)w.globalThis=w;
if(!Promise.allSettled)Promise.allSettled=function(ps){return Promise.all(ps.map(function(p){return Promise.resolve(p).then(function(v){return{status:'fulfilled',value:v}},function(r){return{status:'rejected',reason:r}})}))};
if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(){while(this.firstChild)this.removeChild(this.firstChild);for(var i=0;i<arguments.length;i++)this.append(arguments[i])};
w.__stage='boot';
var m=(navigator.userAgent.match(/Chrome\/(\d+)/)||[])[1]||'?';
function show(t){var b=document.getElementById('boot');if(!b)return;b.className='err';document.getElementById('bootmsg').textContent=t}
function info(){return 'stage='+w.__stage+' Chrome/WebView='+m+' size='+innerWidth+'x'+innerHeight}
w.addEventListener('error',function(e){if(w.__ready)return;show('ERROR: '+(e.message||e)+' | '+info())});
w.addEventListener('unhandledrejection',function(e){if(w.__ready)return;show('ERROR: '+(e.reason&&e.reason.message||e.reason)+' | '+info())});
setTimeout(function(){if(!w.__ready)show('Still loading (>12s) | '+info())},12000);
})(window);
