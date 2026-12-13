import {T} from './i18n.js';
import {parseContent,analyzeUrl,FORMATS,validateBarcode,BUILD,gs1} from './core.js';
import bwipjs from 'bwip-js';
import {MultiFormatReader,BarcodeFormat,DecodeHintType,BinaryBitmap,HybridBinarizer,HTMLCanvasElementLuminanceSource} from '@zxing/library';
import {zipSync} from 'fflate';
import jsQR from 'jsqr';

window.__stage='app';
const VERSION='1.0.0';
const $=(s,r=document)=>r.querySelector(s);
const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const B=window.AndroidBridge;
/* ---------- storage ---------- */
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let S=Object.assign({lang:(navigator.language||'fa').slice(0,2)==='en'?'en':'fa',theme:'auto',vib:true,snd:false,hist:true,dedupe:true,accent:'#1565D8',fs:100},LS.get('qmb.s',{}));
let HIST=LS.get('qmb.h',[]);let GEN=LS.get('qmb.g',0);
const save=()=>{LS.set('qmb.s',S);LS.set('qmb.h',HIST);LS.set('qmb.g',GEN)};
const t=k=>T(k,S.lang);
/* ---------- state ---------- */
let tab='home',sub=null,toastT,sheet=null,backTap=0;
let C={kind:'text',f:{},fg:'#0B2E59',bg:'#FFFFFF',ec:'M',scale:6,logo:null};
let BC={fmt:'ean13',v:'',h:12,scale:3,txt:true,fg:'#000000',bg:'#FFFFFF'};
let SC={stream:null,timer:null,facing:'environment',mode:'single',cb:null,batch:[],busy:false,last:'',lastT:0,msg:''};
let HQ='',HF='all';
/* ---------- helpers ---------- */
function toast(m){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';document.body.appendChild(e)}e.textContent=m;e.className='on';clearTimeout(toastT);toastT=setTimeout(()=>e.className='',1800)}
function copy(x){if(B&&B.copy)B.copy(x);else if(navigator.clipboard)navigator.clipboard.writeText(x).catch(()=>{});toast(t('copied'))}
function shareText(x){if(B&&B.share)B.share(x);else if(navigator.share)navigator.share({text:x}).catch(()=>{});else copy(x)}
function fileOut(name,mime,b64){if(B&&B.saveFile){B.saveFile(name,mime,b64);return}const a=document.createElement('a');a.href='data:'+mime+';base64,'+b64;a.download=name;document.body.appendChild(a);a.click();a.remove();toast(t('saved'))}
const u8b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const cvPng=cv=>cv.toDataURL('image/png').split(',')[1];
function buzz(){if(S.vib&&navigator.vibrate)navigator.vibrate(60);if(S.snd)try{const a=new(window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator();o.frequency.value=880;o.connect(a.destination);o.start();setTimeout(()=>{o.stop();a.close()},90)}catch(e){}}
const fmtDate=ts=>new Date(ts).toLocaleString(S.lang==='fa'?'fa-IR':'en-GB',{dateStyle:'short',timeStyle:'short'});
function typeLabel(ty){return t({url:'t_url',wifi:'t_wifi',tel:'t_tel',sms:'t_sms',mail:'t_mail',geo:'t_geo',contact:'t_contact',event:'t_event',product:'t_product',text:'t_text'}[ty]||'t_text')}
function applyTheme(){const d=document.documentElement;d.lang=S.lang;d.dir=S.lang==='fa'?'rtl':'ltr';const dark=S.theme==='dark'||(S.theme==='auto'&&matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);d.dataset.theme=dark?'dark':'light';d.style.setProperty('--p',S.accent);d.style.fontSize=S.fs+'%'}
/* ---------- history ---------- */
function addHistory(text,fmt,src){const info=parseContent(text,fmt);let risk='';if(info.type==='url')risk=analyzeUrl(text).level;
  if(!S.hist)return{id:0,text,fmt,type:info.type,risk};
  let it=S.dedupe&&HIST.find(x=>x.text===text);
  if(it){it.ts=Date.now();it.n=(it.n||1)+1}else{it={id:Date.now()+Math.random(),text,fmt,type:info.type,ts:Date.now(),src,fav:false,note:'',risk,n:1};HIST.unshift(it)}
  if(HIST.length>2000)HIST.length=2000;save();return it}
/* ---------- decoding ---------- */
const reader=new MultiFormatReader();
const hints=new Map();hints.set(DecodeHintType.POSSIBLE_FORMATS,[BarcodeFormat.QR_CODE,BarcodeFormat.DATA_MATRIX,BarcodeFormat.AZTEC,BarcodeFormat.PDF_417,BarcodeFormat.EAN_13,BarcodeFormat.EAN_8,BarcodeFormat.UPC_A,BarcodeFormat.UPC_E,BarcodeFormat.CODE_39,BarcodeFormat.CODE_93,BarcodeFormat.CODE_128,BarcodeFormat.CODABAR,BarcodeFormat.ITF]);hints.set(DecodeHintType.TRY_HARDER,true);reader.setHints(hints);
function decodeCanvas(cv){
  const src=new HTMLCanvasElementLuminanceSource(cv);
  for(const s of [src,src.invert()]){try{const r=reader.decode(new BinaryBitmap(new HybridBinarizer(s)));return{text:r.getText(),fmt:BarcodeFormat[r.getBarcodeFormat()]}}catch(e){}}
  try{const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height);const q=jsQR(d.data,d.width,d.height,{inversionAttempts:'attemptBoth'});if(q&&q.data)return{text:q.data,fmt:'QR_CODE'}}catch(e){}
  return null}
function imgToCanvas(img,max){const sc=Math.min(1,max/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round((img.naturalWidth||img.width)*sc));c.height=Math.max(1,Math.round((img.naturalHeight||img.height)*sc));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);return c}
function decodeFile(file){return new Promise(res=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{let r=null;for(const m of [1600,1000,640,400]){r=decodeCanvas(imgToCanvas(img,m));if(r)break}URL.revokeObjectURL(url);res({r,w:img.naturalWidth,h:img.naturalHeight,img})};img.onerror=()=>{URL.revokeObjectURL(url);res({r:null})};img.src=url})}
function pickImage(cb){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>{if(i.files[0])cb(i.files[0])};i.click()}
/* ---------- scanner ---------- */
async function startScan(opts){stopScan();SC.cb=opts&&opts.cb||null;SC.mode=opts&&opts.mode||'single';if(SC.mode==='batch')SC.batch=[];sub='scan';SC.msg='';render();
  const v=$('#cam');if(!v)return;
  try{SC.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:SC.facing},width:{ideal:1280},height:{ideal:720}},audio:false});v.srcObject=SC.stream;await v.play();SC.busy=false;loop()}
  catch(e){SC.msg=/denied|permission|NotAllowed/i.test(e.name+e.message)?t('camDenied'):t('camErr');const m=$('#scmsg');if(m)m.textContent=SC.msg}}
function stopScan(){clearTimeout(SC.timer);if(SC.stream){SC.stream.getTracks().forEach(x=>x.stop());SC.stream=null}const v=$('#cam');if(v)v.srcObject=null}
const cv=document.createElement('canvas');
function loop(){clearTimeout(SC.timer);const v=$('#cam');if(!SC.stream||!v)return;
  if(!SC.busy&&v.videoWidth){const sc=Math.min(1,720/v.videoWidth);cv.width=Math.round(v.videoWidth*sc);cv.height=Math.round(v.videoHeight*sc);cv.getContext('2d').drawImage(v,0,0,cv.width,cv.height);const r=decodeCanvas(cv);if(r)onFound(r,'camera')}
  SC.timer=setTimeout(loop,140)}
function onFound(r,src){const now=Date.now();if(r.text===SC.last&&now-SC.lastT<2500){SC.lastT=now;return}SC.last=r.text;SC.lastT=now;buzz();
  if(SC.cb){const cb=SC.cb;SC.cb=null;stopScan();sub=null;render();cb(r);return}
  if(SC.mode==='batch'){const ex=SC.batch.find(x=>x.text===r.text);if(ex){ex.n++;toast(t('dupSkipped'))}else{SC.batch.push({text:r.text,fmt:r.fmt,n:1});addHistory(r.text,r.fmt,src)}renderBatch();return}
  SC.busy=true;const it=addHistory(r.text,r.fmt,src);openResult(it)}
function renderBatch(){const e=$('#blist');if(!e)return;e.innerHTML='<b>'+t('batchList')+' ('+SC.batch.length+')</b>'+SC.batch.map(x=>'<div class="row"><span class="ell">'+h(x.text)+'</span><i>×'+x.n+'</i></div>').join('')+(SC.batch.length?'<button class="btn sm" data-a="bcsv">'+t('exportCsv')+'</button>':'')}
/* ---------- result sheet ---------- */
function badge(l){const m={safe:['r_safe','ok'],susp:['r_susp','wn'],high:['r_high','er'],unk:['r_unk','un']}[l]||['r_unk','un'];return '<span class="bd '+m[1]+'">'+t(m[0])+'</span>'}
function openResult(it){sheet={it};render()}
function resultHTML(it){const info=parseContent(it.text,it.fmt);let x='<h3>'+t('result')+'</h3><div class="chips"><span class="chip">'+typeLabel(info.type)+'</span><span class="chip">'+h(it.fmt||'')+'</span></div>';
  if(info.type==='url'){const a=analyzeUrl(it.text);x+='<div class="card"><b>'+t('sg')+'</b> '+badge(a.level)+'<div class="mut">'+t('host')+': <bdi>'+h(a.host)+'</bdi></div><ul>'+a.reasons.map(k=>'<li>'+t(k)+'</li>').join('')+'</ul><small class="mut">'+t('sgNote')+'</small></div>'}
  if(info.type==='wifi')x+='<div class="card">'+kv('ssid',info.ssid)+kv('pass',info.pass||'—')+kv('enc',info.enc)+'<small class="mut">'+t('wifiNote')+'</small></div>';
  if(info.type==='contact')x+='<div class="card">'+['name','org','title','tel','email','url','adr'].map(k=>info[k]?kv(({tel:'phone',adr:'addr',url:'web'}[k])||k,info[k]):'').join('')+'</div>';
  if(info.type==='event')x+='<div class="card">'+kv('evTitle',info.title)+kv('evStart',info.start)+kv('evEnd',info.end)+kv('evLoc',info.loc)+'</div>';
  if(info.type==='sms')x+='<div class="card">'+kv('phone',info.tel)+kv('msg',info.body)+'</div>';
  if(info.type==='mail')x+='<div class="card">'+kv('email',info.to)+kv('title',info.subject)+kv('msg',info.body)+'</div>';
  if(info.type==='geo')x+='<div class="card">'+kv('lat',info.lat)+kv('lon',info.lon)+'</div>';
  x+='<div class="card"><b>'+t('content')+'</b><pre dir="auto">'+h(it.text)+'</pre></div>';
  const can=['url','tel','sms','mail','geo'].includes(info.type);
  x+='<div class="acts"><button class="btn" data-a="copy">'+t('copy')+'</button><button class="btn" data-a="share">'+t('share')+'</button>'+(can?'<button class="btn pri" data-a="open">'+t('open')+'</button>':'')+'<button class="btn" data-a="fav">'+(it.fav?'★ ':'☆ ')+t('star')+'</button><button class="btn" data-a="sclose">'+t('close')+'</button></div>';return x}
const kv=(k,v)=>v?'<div class="row"><span class="mut">'+t(k)+'</span><b dir="auto">'+h(v)+'</b></div>':'';
function openTarget(text){const info=parseContent(text);let uri=text;if(info.type==='sms')uri='sms:'+info.tel+(info.body?'?body='+encodeURIComponent(info.body):'');
  if(!/^(https?:|tel:|sms:|mailto:|geo:)/i.test(uri))return;
  const lvl=info.type==='url'?analyzeUrl(text).level:'';
  sheet.confirm={uri,lvl};render()}
function doOpen(uri){if(B&&B.open)B.open(uri);else window.open(uri,'_blank')}
/* ---------- generator ---------- */
const KINDS=['text','url','tel','mail','sms','wifi','contact','geo','event','barcode'];
const FIELDS={text:[['text','t_text','area']],url:[['url','t_url','url','https://']],tel:[['phone','phone','tel']],mail:[['email','email','email'],['subject','title'],['body','msg','area']],sms:[['phone','phone','tel'],['body','msg','area']],
wifi:[['ssid','ssid'],['pass','pass'],['enc','enc','sel']],contact:[['name','name'],['org','org'],['title','title'],['phone','phone','tel'],['email','email','email'],['url','web','url'],['adr','addr']],geo:[['lat','lat','num'],['lon','lon','num']],event:[['title','evTitle'],['start','evStart','dt'],['end','evEnd','dt'],['loc','evLoc']]};
function lumin(hex){const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]}
const contrast=(a,b)=>{const x=lumin(a),y=lumin(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function drawQR(canvas,text,o){const ec=o.logo?'H':o.ec;bwipjs.toCanvas(canvas,{bcid:'qrcode',text,eclevel:ec,scale:o.scale,barcolor:o.fg.slice(1),backgroundcolor:o.bg.slice(1),paddingwidth:4*o.scale/2,paddingheight:4*o.scale/2});
  if(o.logo){const x=canvas.getContext('2d'),s=Math.round(canvas.width*.2),px=(canvas.width-s)/2;x.fillStyle=o.bg;x.fillRect(px-4,px-4,s+8,s+8);x.drawImage(o.logo,px,px,s,s)}}
function qualityReport(canvas,text,o){const w=[];let sc=100;const ct=contrast(o.fg,o.bg);
  if(ct<4){w.push('q_contrast');sc-=35}if(lumin(o.fg)>lumin(o.bg)){w.push('q_invert');sc-=15}if(o.logo){w.push('q_logo');sc-=5}if(text.length>400){w.push('q_long');sc-=15}
  const r=decodeCanvas(canvas);let st='q_ok';if(!r){st='q_fail';sc-=50}else if(r.text!==text){st='q_mismatch';sc-=40}
  return{st,w,sc:Math.max(0,sc)}}
function renderPreview(){const cvs=$('#pv');if(!cvs)return;const q=$('#qr');
  if(C.kind==='barcode'){const val=validateBarcode(BC.fmt,BC.v);const F=FORMATS[BC.fmt];let msg='';
    if(!val.ok){msg=t(val.msgKey)+(val.arg!==undefined?' '+val.arg:'');q.innerHTML='<div class="bad">'+h(msg)+'</div>';cvs.style.display='none';return}
    try{const o={bcid:F.bcid,text:val.text,scale:BC.scale,barcolor:BC.fg.slice(1),backgroundcolor:BC.bg.slice(1),paddingwidth:8,paddingheight:8};if(!F.twoD){o.height=BC.h;o.includetext=BC.txt;o.textxalign='center'}
      bwipjs.toCanvas(cvs,o);cvs.style.display='block';
      const r=decodeCanvas(cvs);q.innerHTML='<div class="good">'+t('valid')+(val.auto?' · '+t('autoCheck')+': '+h(val.text):'')+'</div><div class="'+(r?'good':'wnbox')+'">'+t(r?'q_ok':'noVerify')+'</div>'}
    catch(e){cvs.style.display='none';q.innerHTML='<div class="bad">'+h(String(e.message||e).replace(/^bwipp\.\w+#?\d*:?\s*/,''))+'</div>'}return}
  const text=(BUILD[C.kind]||BUILD.text)(C.f);if(!text){cvs.style.display='none';q.innerHTML='';return}
  try{drawQR(cvs,text,C);cvs.style.display='block';const r=qualityReport(cvs,text,C);
    q.innerHTML='<div class="card"><b>'+t('qcheck')+'</b> <span class="bd '+(r.sc>=80?'ok':r.sc>=50?'wn':'er')+'">'+t('score')+' '+r.sc+'/100</span><div class="'+(r.st==='q_ok'?'good':'bad')+'">'+t(r.st)+'</div><ul>'+r.w.map(k=>'<li>'+t(k)+'</li>').join('')+'</ul></div>'}
  catch(e){cvs.style.display='none';q.innerHTML='<div class="bad">'+h(String(e.message||e))+'</div>'}}
function field(id,labelK,kind,ph,val,pre){const l=t(labelK);
  if(kind==='area')return'<label>'+l+'<textarea data-f="'+id+'" dir="auto" rows="3">'+h(val)+'</textarea></label>';
  if(kind==='sel')return'<label>'+l+'<select data-f="'+id+'">'+['WPA','WEP','nopass'].map(o=>'<option value="'+o+'"'+((val||'WPA')===o?' selected':'')+'>'+(o==='nopass'?t('open_'):o)+'</option>').join('')+'</select></label>';
  const ty={tel:'tel',email:'email',num:'text',dt:'text',url:'text'}[kind]||'text';
  return'<label>'+l+'<input data-f="'+id+'" type="'+ty+'" dir="auto" '+(kind==='num'?'inputmode="decimal"':'')+(kind==='dt'?'placeholder="20260131T180000"':ph?'placeholder="'+ph+'"':'')+' value="'+h(val)+'"></label>'}
function createHTML(){let x='<div class="chips scroll">'+KINDS.map(k=>'<button class="chip '+(C.kind===k?'on':'')+'" data-a="kind" data-v="'+k+'">'+(k==='barcode'?t('t_barcode'):typeLabel(k==='mail'?'mail':k))+'</button>').join('')+'</div>';
  if(C.kind==='barcode'){const F=FORMATS[BC.fmt];
    x+='<div class="card"><label>'+t('fmt')+'<select data-b="fmt">'+Object.keys(FORMATS).map(k=>'<option value="'+k+'"'+(BC.fmt===k?' selected':'')+'>'+FORMATS[k].name+'</option>').join('')+'</select></label><label>'+t('val')+'<input data-b="v" dir="auto" value="'+h(BC.v)+'"></label>'+
    '<div class="two"><label>'+t('fg')+'<input type="color" data-b="fg" value="'+BC.fg+'"></label><label>'+t('bg')+'<input type="color" data-b="bg" value="'+BC.bg+'"></label></div>'+
    '<div class="two"><label>'+t('size')+'<input type="range" min="1" max="6" data-b="scale" value="'+BC.scale+'"></label>'+(F.twoD?'':'<label>'+t('height')+'<input type="range" min="6" max="30" data-b="h" value="'+BC.h+'"></label>')+'</div>'+(F.twoD?'':'<label class="chk"><input type="checkbox" data-b="txt" '+(BC.txt?'checked':'')+'> '+t('showText')+'</label>')+'</div>'}
  else{x+='<div class="card">'+FIELDS[C.kind].map(f=>field(f[0],f[1],f[2],f[3],C.f[f[0]]||'')).join('')+(C.kind==='wifi'?'<label class="chk"><input type="checkbox" data-f="hidden" '+(C.f.hidden?'checked':'')+'> '+t('hidden')+'</label>':'')+'</div>'+
    '<div class="card"><b>'+t('design')+'</b><div class="two"><label>'+t('fg')+'<input type="color" data-c="fg" value="'+C.fg+'"></label><label>'+t('bg')+'<input type="color" data-c="bg" value="'+C.bg+'"></label></div>'+
    '<div class="two"><label>'+t('ec')+'<select data-c="ec">'+['L','M','Q','H'].map(e=>'<option value="'+e+'"'+(C.ec===e?' selected':'')+'>'+t('ec'+e)+'</option>').join('')+'</select></label><label>'+t('size')+'<input type="range" min="3" max="12" data-c="scale" value="'+C.scale+'"></label></div>'+
    '<div class="acts"><button class="btn sm" data-a="logo">'+t('logo')+'</button>'+(C.logo?'<button class="btn sm" data-a="rmlogo">'+t('rmLogo')+'</button>':'')+'</div></div>'}
  x+='<div class="pvbox"><canvas id="pv"></canvas></div><div id="qr"></div><div class="acts"><button class="btn pri" data-a="savepng">'+t('savePng')+'</button>'+(C.kind==='barcode'?'':'<button class="btn" data-a="copytxt">'+t('copy')+'</button>')+'</div>';return x}
/* ---------- tools ---------- */
const TOOLS=[['bulk','bulk','▦'],['chk','checkDigit','#'],['url','urlAn','🛡'],['cmp','cmp','⇄'],['lab','lab','🔬'],['bak','backup','⇵'],['dup','dupFinder','⧉'],['batch','batch','☰'],['gal','gallery','🖼'],['settings','settings','⚙']];
function toolHTML(){if(!sub)return'<div class="grid">'+TOOLS.map(x=>'<button class="tile" data-a="tool" data-v="'+x[0]+'"><span class="ic">'+x[2]+'</span>'+t(x[1])+'</button>').join('')+'</div>';
  const back='<button class="btn sm" data-a="toolback">‹ '+t('tools')+'</button>';
  if(sub==='bulk')return back+'<h3>'+t('bulk')+'</h3><p class="mut">'+t('bulkHint')+'</p><textarea id="bk" rows="8" dir="auto" placeholder="https://example.com&#10;ID-0001&#10;ID-0002"></textarea><div class="acts"><button class="btn" data-a="bkcsv">'+t('csv')+'</button><button class="btn pri" data-a="bkgo">'+t('genZip')+'</button></div><div id="bkout"></div>';
  if(sub==='chk')return back+'<h3>'+t('checkDigit')+'</h3><div class="card"><label>EAN-13 / EAN-8 / UPC-A<input id="cdv" inputmode="numeric" dir="ltr" placeholder="400638133393"></label><button class="btn pri" data-a="cdgo">'+t('calc')+'</button><div id="cdout"></div></div>';
  if(sub==='url')return back+'<h3>'+t('urlAn')+'</h3><div class="card"><label>URL<input id="uav" dir="ltr" placeholder="https://"></label><button class="btn pri" data-a="uago">'+t('analyze')+'</button><div id="uaout"></div></div>';
  if(sub==='cmp')return back+'<h3>'+t('cmp')+'</h3><div class="card"><label>A<textarea id="ca" dir="auto" rows="3"></textarea></label><div class="acts"><button class="btn sm" data-a="cscan" data-v="ca">'+t('scanA')+'</button></div><label>B<textarea id="cb" dir="auto" rows="3"></textarea></label><div class="acts"><button class="btn sm" data-a="cscan" data-v="cb">'+t('scanB')+'</button></div><button class="btn pri" data-a="cgo">'+t('cmp')+'</button><div id="cout"></div></div>';
  if(sub==='lab')return back+'<h3>'+t('lab')+'</h3><div class="card"><button class="btn pri" data-a="labpick">'+t('pickImg')+'</button><div id="labout"></div></div>';
  if(sub==='bak')return back+'<h3>'+t('backup')+'</h3><div class="card"><button class="btn pri" data-a="bkexp">'+t('exportJson')+'</button> <button class="btn" data-a="bkimp">'+t('importJson')+'</button><div id="bakout"></div></div>';
  if(sub==='dup'){const m={};HIST.forEach(x=>(m[x.text]=m[x.text]||[]).push(x));const d=Object.values(m).filter(a=>a.length>1);return back+'<h3>'+t('dupFinder')+'</h3>'+(d.length?d.map(a=>'<div class="card"><span class="ell">'+h(a[0].text)+'</span> ×'+a.length+'</div>').join('')+'<button class="btn pri" data-a="dupclean">'+t('del')+' ('+d.length+')</button>':'<p class="mut">'+t('none')+'</p>')}
  return''}
async function toolAct(a,el){
  if(a==='cdgo'){const v=$('#cdv').value.trim(),o=$('#cdout');if(!/^\d+$/.test(v)||![7,11,12].includes(v.length)){o.innerHTML='<div class="bad">'+t('bad_len')+' 7 / 11 / 12</div>';return}o.innerHTML='<div class="good">'+h(v+gs1(v))+'</div>'}
  if(a==='uago'){const v=$('#uav').value.trim(),r=analyzeUrl(v);$('#uaout').innerHTML=r.level==='unk'?badge('unk'):badge(r.level)+'<ul>'+r.reasons.map(k=>'<li>'+t(k)+'</li>').join('')+'</ul><small class="mut">'+t('sgNote')+'</small>'}
  if(a==='cscan')startScan({cb:r=>{window.__cmp=window.__cmp||{};window.__cmp[el.dataset.v]=r.text;sub='cmp';tab='tools';render();const e=$('#'+el.dataset.v);if(e)e.value=r.text;const o=window.__cmp;if(o.ca&&$('#ca'))$('#ca').value=o.ca;if(o.cb&&$('#cb'))$('#cb').value=o.cb}});
  if(a==='cgo'){const A=$('#ca').value,Bv=$('#cb').value;$('#cout').innerHTML=A===Bv?'<div class="good">'+t('same')+'</div>':'<div class="bad">'+t('diff')+'</div><div class="cmpbox">'+diffHTML(A,Bv)+'</div>'}
  if(a==='labpick')pickImage(async f=>{const r=await decodeFile(f);const o=$('#labout');if(!r.r){o.innerHTML='<div class="bad">'+t('noCode')+'</div><p class="mut">'+r.w+'×'+r.h+' px</p>';return}
    const c=imgToCanvas(r.img,300),x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let mn=255,mx=0;for(let i=0;i<x.length;i+=16){const l=.3*x[i]+.59*x[i+1]+.11*x[i+2];if(l<mn)mn=l;if(l>mx)mx=l}
    const cr=mx-mn;const sc=Math.max(0,Math.min(100,Math.round((cr/255)*70+(Math.min(r.w,r.h)>=200?30:Math.min(r.w,r.h)/200*30))));
    o.innerHTML='<div class="good">'+t('q_ok')+'</div>'+kv('content',r.r.text)+kv('format',r.r.fmt)+kv('size',r.w+'×'+r.h)+'<div>'+t('score')+': <b>'+sc+'/100</b></div>'+(cr<100?'<div class="bad">'+t('q_contrast')+'</div>':'')+(Math.min(r.w,r.h)<200?'<div class="bad">'+r.w+'×'+r.h+' px – low resolution</div>':'')});
  if(a==='bkexp')fileOut('qr-master-blue-backup.json','application/json',btoa(unescape(encodeURIComponent(JSON.stringify({v:1,settings:S,history:HIST,gen:GEN})))));
  if(a==='bkimp')pickImport();
  if(a==='dupclean'){const seen={};HIST=HIST.filter(x=>seen[x.text]?false:(seen[x.text]=1));save();render()}
  if(a==='bkcsv'){const i=document.createElement('input');i.type='file';i.accept='.csv,.txt,text/*';i.onchange=()=>{const r=new FileReader();r.onload=()=>{$('#bk').value=String(r.result).split(/\r?\n/).map(l=>l.split(',')[0].replace(/^"|"$/g,'')).join('\n')};r.readAsText(i.files[0])};i.click()}
  if(a==='bkgo')await bulk()}
function pickImport(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=()=>{const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.history))throw 0;const have=new Set(HIST.map(x=>x.text));let n=0;d.history.forEach(x=>{if(x&&x.text&&!have.has(x.text)){HIST.push(x);n++}});HIST.sort((a,b)=>b.ts-a.ts);save();$('#bakout').innerHTML='<div class="good">'+t('restored')+' '+n+'</div>'}catch(e){$('#bakout').innerHTML='<div class="bad">'+t('badFile')+'</div>'}};r.readAsText(i.files[0])};i.click()}
function diffHTML(a,b){let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;let j=0;while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j])j++;
  const f=(s)=>h(s.slice(0,i))+'<mark>'+h(s.slice(i,s.length-j))+'</mark>'+h(s.slice(s.length-j));return'<div>A: '+f(a)+'</div><div>B: '+f(b)+'</div>'}
async function bulk(){const raw=$('#bk').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);const uniq=[...new Set(raw)];const files={};let ok=0,fail=0;const out=$('#bkout');out.textContent='…';
  for(let i=0;i<uniq.length;i++){try{const c=document.createElement('canvas');drawQR(c,uniq[i],{fg:C.fg,bg:C.bg,ec:'M',scale:6,logo:null});const d=await new Promise(r=>c.toBlob(b=>{const f=new FileReader();f.onload=()=>r(new Uint8Array(f.result));f.readAsArrayBuffer(b)},'image/png'));
      files[String(i+1).padStart(3,'0')+'_'+uniq[i].replace(/[^\w\u0600-\u06FF-]+/g,'_').slice(0,30)+'.png']=d;ok++;GEN++}catch(e){fail++}
    if(i%5===4)await new Promise(r=>setTimeout(r,0))}
  save();out.innerHTML='<div>'+t('dupes')+' '+(raw.length-uniq.length)+' · '+t('okFail')+' '+ok+' / '+fail+'</div>';if(ok)fileOut('qr-bulk.zip','application/zip',u8b64(zipSync(files)))}
/* ---------- pages ---------- */
function navHTML(){return'<nav>'+[['home','⌂'],['scan','◎'],['create','＋'],['history','◷'],['more','⋯']].map(x=>'<button data-a="nav" data-v="'+x[0]+'" class="'+((tab===x[0]||(x[0]==='more'&&(tab==='tools'||tab==='settings')))?'on':'')+'"><span>'+x[1]+'</span>'+t(x[0]==='more'?'tools':x[0]==='scan'?'scan':x[0]==='create'?'create':x[0]==='home'?'home':'history')+'</button>').join('')+'</nav>'}
function histItem(x){return'<div class="item" data-a="hopen" data-v="'+x.id+'"><div class="ib">'+h(typeLabel(x.type).slice(0,2))+'</div><div class="im"><div class="ell" dir="auto">'+h(x.note||x.text)+'</div><small class="mut">'+typeLabel(x.type)+' · '+h(x.fmt||'')+' · '+fmtDate(x.ts)+'</small></div>'+(x.risk&&x.risk!=='safe'?'<span class="bd '+(x.risk==='high'?'er':x.risk==='susp'?'wn':'un')+'">!</span>':'')+'<button class="star" data-a="hfav" data-v="'+x.id+'">'+(x.fav?'★':'☆')+'</button></div>'}
function page(){
  if(sub==='scan')return'<div class="cam"><video id="cam" playsinline muted></video><div class="frame"></div><div id="scmsg" class="scmsg">'+h(SC.msg||t('pointCam'))+'</div><div class="ctl"><button class="rb" data-a="torch">⚡</button><button class="rb" data-a="flip">⟲</button><input type="range" id="zoom" min="1" max="1" step="0.1" value="1" aria-label="zoom"></div></div>'+(SC.mode==='batch'?'<div id="blist" class="card"></div>':'')+'<div class="acts"><button class="btn" data-a="gal">'+t('gallery')+'</button><button class="btn" data-a="sstop">'+t('stop')+'</button></div>';
  if(tab==='home'){const r=HIST.slice(0,4),f=HIST.filter(x=>x.fav).slice(0,3);
    return'<div class="hero"><div class="logo">QR</div><h1>'+t('app')+'</h1><p>'+t('slogan')+'</p></div><div class="acts big"><button class="btn pri" data-a="scanq">◎ '+t('scanQR')+'</button><button class="btn" data-a="gal">🖼 '+t('gallery')+'</button><button class="btn" data-a="mk" data-v="text">＋ '+t('makeQR')+'</button><button class="btn" data-a="mk" data-v="barcode">▮▯ '+t('makeBar')+'</button></div>'+
    '<div class="stats"><div><b>'+HIST.length+'</b>'+t('stats')+'</div><div><b>'+HIST.filter(x=>x.fav).length+'</b>'+t('stFav')+'</div><div><b>'+GEN+'</b>'+t('stGen')+'</div></div><div class="mut st">'+(navigator.onLine?'':t('offline'))+'</div>'+
    '<h3>'+t('recent')+'</h3>'+(r.length?r.map(histItem).join(''):'<p class="mut">'+t('none')+'</p>')+(f.length?'<h3>'+t('favs')+'</h3>'+f.map(histItem).join(''):'')}
  if(tab==='create')return createHTML();
  if(tab==='history'){const q=HQ.toLowerCase();let l=HIST.filter(x=>(HF==='all'||(HF==='fav'?x.fav:x.type===HF))&&(!q||(x.text+' '+(x.note||'')).toLowerCase().includes(q)));
    return'<input id="hq" class="search" placeholder="'+t('search')+'" dir="auto" value="'+h(HQ)+'"><div class="chips scroll">'+['all','fav','url','wifi','contact','text','product'].map(k=>'<button class="chip '+(HF===k?'on':'')+'" data-a="hf" data-v="'+k+'">'+(k==='all'?t('all'):k==='fav'?'★':typeLabel(k))+'</button>').join('')+'</div>'+(l.length?l.map(histItem).join(''):'<p class="mut">'+t('none')+'</p>')+'<div class="acts"><button class="btn sm" data-a="hcsv">'+t('exportCsv')+'</button><button class="btn sm danger" data-a="hclear">'+t('clear')+'</button></div>'}
  if(tab==='tools')return toolHTML();
  if(tab==='settings'||sub==='about'||sub==='privacy')return settingsHTML();
  return''}
function seg(key,opts){return'<div class="chips">'+opts.map(o=>'<button class="chip '+(S[key]===o[0]?'on':'')+'" data-a="set" data-k="'+key+'" data-v="'+o[0]+'">'+o[1]+'</button>').join('')+'</div>'}
const tg=(k,l)=>'<label class="chk sw"><input type="checkbox" data-s="'+k+'" '+(S[k]?'checked':'')+'> '+t(l)+'</label>';
function settingsHTML(){
  if(sub==='privacy')return'<button class="btn sm" data-a="toolback">‹</button><h3>'+t('privacy')+'</h3><div class="card">'+t('privacyTxt')+'</div>';
  if(sub==='about')return'<button class="btn sm" data-a="toolback">‹</button><div class="hero"><div class="logo">QR</div><h1>'+t('app')+'</h1><p>'+t('aboutTxt')+'</p></div><div class="card">'+kv('version',VERSION)+kv('maker','Hamid Yarali (حمید یارعلی) & Hamed Yarali (حامد یارعلی)')+'<small class="mut">'+t('future')+'</small></div>';
  return'<h3>'+t('settings')+'</h3><div class="card"><b>'+t('lang')+'</b>'+seg('lang',[['fa','فارسی'],['en','English']])+'<b>'+t('theme')+'</b>'+seg('theme',[['auto',t('auto')],['light',t('light')],['dark',t('dark')]])+'<b>'+t('accent')+'</b><div class="chips">'+['#1565D8','#0B57D0','#2979FF','#0277BD','#3F51B5'].map(c=>'<button class="chip sw2'+(S.accent===c?' on':'')+'" style="background:'+c+'" data-a="set" data-k="accent" data-v="'+c+'" aria-label="'+c+'"></button>').join('')+'</div><b>'+t('fsize')+'</b>'+seg('fs',[[90,'A-'],[100,'A'],[115,'A+']])+'</div>'+
  '<div class="card">'+tg('vib','vib')+tg('snd','snd')+tg('hist','hist')+tg('dedupe','dedupe')+'</div><div class="acts"><button class="btn" data-a="sub" data-v="privacy">'+t('privacy')+'</button><button class="btn" data-a="sub" data-v="about">'+t('about')+'</button><button class="btn" data-a="tool2">'+t('tools')+'</button></div>'}
function render(){applyTheme();const a=$('#app');const keep=document.activeElement&&document.activeElement.id==='hq';
  a.innerHTML='<main>'+page()+'</main>'+(sub==='scan'?'':navHTML())+(sheet?'<div class="ov"><div class="sh">'+(sheet.confirm?confirmHTML():resultHTML(sheet.it))+'</div></div>':'');
  if(tab==='create'&&!sub)renderPreview();if(sub==='scan'&&SC.stream){const v=$('#cam');if(v){v.srcObject=SC.stream;v.play()}}if(SC.mode==='batch'&&sub==='scan')renderBatch();
  if(keep){const q=$('#hq');q.focus();q.setSelectionRange(q.value.length,q.value.length)}}
function confirmHTML(){const c=sheet.confirm;return'<h3>'+t('confirmOpen')+'</h3>'+(c.lvl?'<div>'+badge(c.lvl)+'</div>':'')+'<div class="card"><pre dir="ltr">'+h(c.uri)+'</pre></div><div class="acts"><button class="btn pri" data-a="goopen">'+t('continue')+'</button><button class="btn" data-a="cancelopen">'+t('cancel')+'</button></div>'}
/* ---------- events ---------- */
function setTab(x){stopScan();sub=null;sheet=null;tab=x==='more'?'tools':x;render()}
document.addEventListener('click',async e=>{const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a,v=el.dataset.v;
  if(a==='nav'){if(v==='scan'){tab='home';return startScan()}return setTab(v)}
  if(a==='scanq')return startScan();
  if(a==='sstop'){stopScan();sub=null;SC.cb=null;return render()}
  if(a==='gal'||a==='labpick'||a==='bkimp'||a==='cscan'||a==='bkexp'||a==='bkcsv'||a==='bkgo'||a==='cdgo'||a==='uago'||a==='cgo'||a==='dupclean')return a==='gal'?galScan():toolAct(a,el);
  if(a==='mk'){stopScan();C.kind=v;tab='create';sub=null;return render()}
  if(a==='kind'){C.kind=v;return render()}
  if(a==='tool'){if(v==='settings'){tab='settings';sub=null;return render()}sub=v==='batch'?null:v;if(v==='batch')return startScan({mode:'batch'});if(v==='gal')return galScan();return render()}
  if(a==='toolback'){sub=null;return render()}if(a==='tool2'){tab='tools';sub=null;return render()}
  if(a==='sub'){sub=v;return render()}
  if(a==='set'){S[el.dataset.k]=el.dataset.k==='fs'?+v:v;save();return render()}
  if(a==='hf'){HF=v;return render()}
  if(a==='hopen'){if(e.target.closest('[data-a=hfav]'))return;const it=HIST.find(x=>String(x.id)===v);if(it)openResult(it);return}
  if(a==='hfav'){const it=HIST.find(x=>String(x.id)===v);if(it){it.fav=!it.fav;save();render()}return}
  if(a==='hclear'){if(!el.dataset.sure){el.dataset.sure=1;el.textContent=t('sure');return}HIST=[];save();return render()}
  if(a==='hcsv'||a==='bcsv'){const rows=a==='bcsv'?SC.batch.map(x=>[x.text,x.fmt,'',x.n]):HIST.map(x=>[x.text,x.fmt,new Date(x.ts).toISOString(),x.n||1]);const q=s=>'"'+String(s).replace(/"/g,'""').replace(/^([=+\-@])/,"'$1")+'"';fileOut('qr-export.csv','text/csv','\uFEFF'&&btoa(unescape(encodeURIComponent('\uFEFF'+['text,format,time,count'].concat(rows.map(r=>r.map(q).join(','))).join('\r\n')))));return}
  if(a==='torch'){const tr=SC.stream&&SC.stream.getVideoTracks()[0];try{SC.torch=!SC.torch;await tr.applyConstraints({advanced:[{torch:SC.torch}]})}catch(x){toast('Torch ✗')}return}
  if(a==='flip'){SC.facing=SC.facing==='environment'?'user':'environment';return startScan({mode:SC.mode,cb:SC.cb})}
  if(a==='savepng'){const c=$('#pv');if(!c||c.style.display==='none')return;const text=C.kind==='barcode'?BC.v:(BUILD[C.kind]||BUILD.text)(C.f);GEN++;save();fileOut((C.kind==='barcode'?FORMATS[BC.fmt].name.replace(/\W/g,''):'qr')+'-'+Date.now()+'.png','image/png',cvPng(c));return}
  if(a==='copytxt'){const x=(BUILD[C.kind]||BUILD.text)(C.f);if(x)copy(x);return}
  if(a==='logo')return pickImage(f=>{const i=new Image();i.onload=()=>{C.logo=i;render()};i.src=URL.createObjectURL(f)});
  if(a==='rmlogo'){C.logo=null;return render()}
  if(sheet){const it=sheet.it;
    if(a==='copy')return copy(it.text);if(a==='share')return shareText(it.text);if(a==='open')return openTarget(it.text);
    if(a==='fav'){it.fav=!it.fav;save();return render()}
    if(a==='sclose'||a==='cancelopen'){const wasConfirm=a==='cancelopen';if(wasConfirm){delete sheet.confirm;return render()}sheet=null;SC.busy=false;if(sub==='scan'&&SC.stream)loop();return render()}
    if(a==='goopen'){const u=sheet.confirm.uri;delete sheet.confirm;doOpen(u);return render()}}});
async function galScan(){pickImage(async f=>{toast('…');const r=await decodeFile(f);if(!r.r)return toast(t('noCode'));clearTimeout(toastT);const te=$('#toast');if(te)te.className='';const cb=SC.cb;if(cb){SC.cb=null;stopScan();sub=null;render();return cb(r.r)}buzz();sub=null;tab='home';openResult(addHistory(r.r.text,r.r.fmt,'gallery'))})}
document.addEventListener('input',e=>{const el=e.target;
  if(el.id==='hq'){HQ=el.value;render();return}
  if(el.dataset.f!==undefined){C.f[el.dataset.f]=el.type==='checkbox'?el.checked:el.value;renderPreview();return}
  if(el.dataset.c){C[el.dataset.c]=el.type==='range'?+el.value:el.value;renderPreview();return}
  if(el.dataset.b){const k=el.dataset.b;BC[k]=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value;if(k==='fmt')render();else renderPreview();return}
  if(el.dataset.s){S[el.dataset.s]=el.checked;save();return}
  if(el.id==='zoom'&&SC.stream){const tr=SC.stream.getVideoTracks()[0];try{tr.applyConstraints({advanced:[{zoom:+el.value}]})}catch(x){}}});
document.addEventListener('change',e=>{const el=e.target;if(el.tagName==='SELECT'&&el.dataset.f){C.f[el.dataset.f]=el.value;renderPreview()}});
/* ---------- lifecycle / Android back ---------- */
window.__ic={back(){
  if(sheet){if(sheet.confirm)delete sheet.confirm;else{sheet=null;SC.busy=false}render();return'menu'}
  if(sub==='scan'){stopScan();sub=null;SC.cb=null;render();return'menu'}
  if(sub){sub=null;render();return'menu'}
  if(tab!=='home'){setTab('home');return'menu'}
  if(Date.now()-backTap<2000)return'exit';backTap=Date.now();toast(t('exit'));return'menu'}};
const bg=()=>{stopScan();save()};
window.__ic.pause=bg;window.__ic.resume=()=>{if(sub==='scan'&&!SC.stream&&!sheet)startScan({mode:SC.mode,cb:SC.cb})};
addEventListener('pagehide',bg);document.addEventListener('visibilitychange',()=>{if(document.hidden)bg();else if(sub==='scan')startScan({mode:SC.mode,cb:SC.cb})});
addEventListener('online',()=>render());addEventListener('offline',()=>render());
render();window.__ready=true;const b=$('#boot');if(b)b.remove();
