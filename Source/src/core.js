/* Pure logic: content parsing, URL security heuristics, barcode validation */
export const SHORT=['bit.ly','tinyurl.com','t.co','goo.gl','ow.ly','is.gd','buff.ly','cutt.ly','rebrand.ly','shorturl.at','tiny.cc','rb.gy','t.ly','s.id','lnkd.in','youtu.be','amzn.to','wa.me'];
const TLD=['zip','mov','tk','ml','ga','cf','gq','top','click','country','work','support'];
const unesc=s=>s.replace(/\\([\\;,:"])/g,'$1');
export function parseContent(text,fmt){
  const s=(text||'').trim();const low=s.toLowerCase();
  if(/^https?:\/\//i.test(s))return{type:'url',url:s};
  if(/^wifi:/i.test(low)){const g=k=>{const m=s.match(new RegExp('(?:^WIFI:|;)'+k+':((?:\\\\.|[^;])*)','i'));return m?unesc(m[1]):''};return{type:'wifi',ssid:g('S'),pass:g('P'),enc:g('T')||'nopass',hidden:g('H')==='true'}}
  if(/^tel:/i.test(s))return{type:'tel',tel:s.slice(4)};
  if(/^smsto?:/i.test(s)){const m=s.replace(/^smsto?:/i,''),mm=m.match(/^([^:?]*)[:?](.*)$/);return{type:'sms',tel:mm?mm[1]:m,body:mm?mm[2].replace(/^body=/i,''):''}}
  if(/^mailto:/i.test(s)){const m=s.slice(7).split('?');const q=new URLSearchParams(m[1]||'');return{type:'mail',to:m[0],subject:q.get('subject')||'',body:q.get('body')||''}}
  if(/^geo:/i.test(s)){const p=s.slice(4).split('?')[0].split(',');return{type:'geo',lat:p[0],lon:p[1]||''}}
  if(/^BEGIN:VCARD/i.test(s)){const o={type:'contact'};s.split(/\r?\n/).forEach(l=>{const i=l.indexOf(':');if(i<0)return;const k=l.slice(0,i).split(';')[0].toUpperCase(),v=l.slice(i+1).replace(/\\([;,\\])/g,'$1');if(k==='FN')o.name=v;else if(k==='TEL'&&!o.tel)o.tel=v;else if(k==='EMAIL')o.email=v;else if(k==='ORG')o.org=v;else if(k==='TITLE')o.title=v;else if(k==='URL')o.url=v;else if(k==='ADR')o.adr=v.replace(/;+/g,' ').trim()});return o}
  if(/^BEGIN:VEVENT|^BEGIN:VCALENDAR/i.test(s)){const g=k=>{const m=s.match(new RegExp('^'+k+'[^:]*:(.*)$','im'));return m?m[1].trim():''};return{type:'event',title:g('SUMMARY'),start:g('DTSTART'),end:g('DTEND'),loc:g('LOCATION')}}
  if(fmt&&/EAN|UPC|ITF|CODE|CODABAR|MSI/i.test(fmt)&&!/QR/i.test(fmt))return{type:'product'};
  return{type:'text'};
}
export function analyzeUrl(u){
  let x;try{x=new URL(u)}catch(e){return{level:'unk',reasons:[],host:''}}
  const R=[];let sc=0;const add=(k,n)=>{R.push(k);sc+=n};
  const host=x.hostname.toLowerCase();
  if(x.protocol==='http:')add('w_http',2);else if(x.protocol!=='https:')add('w_scheme',3);
  if(/^\d{1,3}(\.\d{1,3}){3}$/.test(host)||/^\[.*\]$/.test(host)||/^0x[0-9a-f]+$/i.test(host)||/^\d{8,10}$/.test(host))add('w_ip',3);
  if(SHORT.includes(host.replace(/^www\./,'')))add('w_short',2);
  if(x.username||x.password||/@/.test(x.href.split('?')[0].replace(/^https?:\/\//,'').split('/')[0]))add('w_cred',3);
  if(/xn--/.test(host)||/[^\x00-\x7f]/.test(u.split('/')[2]||''))add('w_puny',3);
  if((host.match(/-/g)||[]).length>3||host.length>45||(host.split('.').length>5))add('w_odd',1);
  const tld=host.split('.').pop();if(TLD.includes(tld))add('w_tld',1);
  if(/^localhost$|\.local$|\.internal$|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^127\./.test(host))add('w_local',2);
  if(u.length>200||[...x.searchParams.keys()].length>6)add('w_long',1);
  for(const[,v]of x.searchParams)if(/^https?:\/\//i.test(v)||/^https?%3a/i.test(v)){add('w_redir',1);break}
  return{level:sc===0?'safe':sc<3?'susp':'high',reasons:R,host};
}
/* ---- barcodes ---- */
export const FORMATS={
  ean13:{bcid:'ean13',name:'EAN-13',len:[12,13],digits:true,chk:true},
  ean8:{bcid:'ean8',name:'EAN-8',len:[7,8],digits:true,chk:true},
  upca:{bcid:'upca',name:'UPC-A',len:[11,12],digits:true,chk:true},
  upce:{bcid:'upce',name:'UPC-E',len:[7,8],digits:true,chk:true},
  code128:{bcid:'code128',name:'Code 128'},
  code39:{bcid:'code39',name:'Code 39'},
  code93:{bcid:'code93',name:'Code 93'},
  codabar:{bcid:'rationalizedCodabar',name:'Codabar'},
  itf:{bcid:'interleaved2of5',name:'ITF',digits:true},
  msi:{bcid:'msi',name:'MSI',digits:true},
  datamatrix:{bcid:'datamatrix',name:'Data Matrix',twoD:true},
  pdf417:{bcid:'pdf417',name:'PDF417',twoD:true},
  aztec:{bcid:'azteccode',name:'Aztec',twoD:true}
};
export const gs1=body=>{let s=0;for(let i=body.length-1,w=3;i>=0;i--,w=4-w)s+=(+body[i])*w;return (10-s%10)%10};
export function upceToA(d){const a=d.slice(0,6),f=a[5];let m;
  if('012'.includes(f))m=a[0]+a[1]+f+'00'+'00'+a[2]+a[3]+a[4];else if(f==='3')m=a[0]+a[1]+a[2]+'00'+'000'+a[3]+a[4];else if(f==='4')m=a.slice(0,4)+'0'+'0000'+a[4];else m=a.slice(0,5)+'0000'+f;
  return '0'+m}
/* returns {ok,text,msgKey,arg,auto} */
export function validateBarcode(id,v){
  const F=FORMATS[id];v=(v||'').trim();if(!v)return{ok:false,msgKey:'empty'};
  if(F.digits){if(!/^\d+$/.test(v))return{ok:false,msgKey:'bad_digits'}}
  if(F.chk){
    if(!F.len.includes(v.length))return{ok:false,msgKey:'bad_len',arg:F.len.join(' / ')};
    const full=v.length===F.len[1];
    if(id==='upce'){const six=v.slice(0,7).slice(1,7);if(v[0]!=='0'&&v[0]!=='1')return{ok:false,msgKey:'bad_digits',arg:'0/1'};
      const c=gs1(upceToA(v.slice(1,7)).slice(0,11));
      if(!full)return{ok:true,text:v+c,auto:true};
      return +v[7]===c?{ok:true,text:v}:{ok:false,msgKey:'bad_check',arg:c}}
    const body=v.slice(0,F.len[0]),c=gs1(body);
    if(!full)return{ok:true,text:body+c,auto:true};
    return +v[v.length-1]===c?{ok:true,text:v}:{ok:false,msgKey:'bad_check',arg:c};
  }
  if(id==='itf'&&v.length%2)return{ok:false,msgKey:'bad_even'};
  if(id==='code39'&&!/^[0-9A-Z \-.$\/+%]+$/.test(v.toUpperCase()))return{ok:false,msgKey:'bad_chars'};
  if(id==='code39')v=v.toUpperCase();
  if(id==='code128'||id==='code93'){if(/[^\x00-\x7f]/.test(v))return{ok:false,msgKey:'bad_chars'}}
  if(id==='codabar'&&!/^[A-D][0-9\-$:\/.+]+[A-D]$/i.test(v))return{ok:false,msgKey:'bad_codabar'};
  return{ok:true,text:v};
}
/* ---- builders for QR payloads ---- */
const wesc=s=>(s||'').replace(/([\\;,:"])/g,'\\$1');
const vesc=s=>(s||'').replace(/([\\;,])/g,'\\$1').replace(/\n/g,'\\n');
export const BUILD={
  text:f=>f.text||'',url:f=>f.url||'',tel:f=>f.phone?'tel:'+f.phone:'',
  mail:f=>f.email?'mailto:'+f.email+(f.subject||f.body?'?'+[f.subject&&'subject='+encodeURIComponent(f.subject),f.body&&'body='+encodeURIComponent(f.body)].filter(Boolean).join('&'):''):'',
  sms:f=>f.phone?'SMSTO:'+f.phone+':'+(f.body||''):'',
  wifi:f=>f.ssid?'WIFI:T:'+(f.enc==='nopass'?'nopass':f.enc)+';S:'+wesc(f.ssid)+';'+(f.enc==='nopass'?'':'P:'+wesc(f.pass)+';')+(f.hidden?'H:true;':'')+';':'',
  contact:f=>f.name?['BEGIN:VCARD','VERSION:3.0','FN:'+vesc(f.name),'N:'+vesc(f.name)+';;;;',f.org&&'ORG:'+vesc(f.org),f.title&&'TITLE:'+vesc(f.title),f.phone&&'TEL:'+f.phone,f.email&&'EMAIL:'+f.email,f.url&&'URL:'+f.url,f.adr&&'ADR:;;'+vesc(f.adr)+';;;;','END:VCARD'].filter(Boolean).join('\r\n'):'',
  geo:f=>f.lat&&f.lon&&!isNaN(f.lat)&&!isNaN(f.lon)?'geo:'+f.lat+','+f.lon:'',
  event:f=>{const d=s=>(s||'').replace(/[-:]/g,'').replace(/^(\d{8})$/,'$1');return f.title&&f.start?['BEGIN:VEVENT','SUMMARY:'+vesc(f.title),'DTSTART:'+d(f.start),f.end&&'DTEND:'+d(f.end),f.loc&&'LOCATION:'+vesc(f.loc),'END:VEVENT'].filter(Boolean).join('\r\n'):''}
};
