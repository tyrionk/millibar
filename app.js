const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('mb.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('mb.'+k,JSON.stringify(v))}catch{}}};
const ok=v=>v!=null&&Number.isFinite(v);
const H=3600,D=86400;

/* ---------- models: id, name, service, grid, region, map domain ---------- */
const MODELS=[
['mix','Best match','the strongest model for each part of the forecast','2–25 km','g'],
['meteoblue','meteoblue','meteoblue mLM, Switzerland','many models, learned','g'],
['best_match','Open-Meteo blend','automatic mix','1–25 km','g'],
['ecmwf_ifs','ECMWF IFS','ECMWF, Europe','9 km','g','ecmwf_ifs'],
['ecmwf_ifs025','ECMWF IFS 0.25°','ECMWF, Europe','25 km','g'],
['ncep_gfs_global','GFS','NOAA, USA','13–25 km','g','ncep_gfs013'],
['dwd_icon_global','ICON Global','DWD, Germany','11–13 km','g'],
['ukmo_global_deterministic_10km','UKMO Global','Met Office, UK','10 km','g','ukmo_global_deterministic_10km'],
['meteofrance_arpege_world','ARPEGE World','Météo-France','25 km','g','meteofrance_arpege_world025'],
['cmc_gem_gdps','GEM Global','ECCC, Canada','15 km','g','cmc_gem_gdps_15km'],
['jma_gsm','GSM','JMA, Japan','55 km','g','jma_gsm'],
['cma_grapes_global','GRAPES','CMA, China','15 km','g','cma_grapes_global'],
['ecmwf_aifs025_single','ECMWF AIFS','ECMWF, AI model','25 km','ai','ecmwf_aifs025_single'],
['ncep_aigfs025','AIGFS','NOAA, AI model','25 km','ai','ncep_aigfs025'],
['ncep_hgefs025_ensemble_mean','HGEFS mean','NOAA, AI + physics','25 km','ai'],
['dwd_aicon_global_native','AICON','DWD, AI model','13 km','ai'],
['knmi_harmonie_arome_netherlands','HARMONIE NL','KNMI, Netherlands','2 km','eu','knmi_harmonie_arome_netherlands'],
['knmi_harmonie_arome_europe','HARMONIE Europe','KNMI, Netherlands','5.5 km','eu','knmi_harmonie_arome_europe'],
['dmi_harmonie_arome_europe','HARMONIE DINI','DMI, Denmark','2 km','eu','dmi_harmonie_arome_europe'],
['dwd_icon_d2','ICON-D2','DWD, Germany','2 km','eu'],
['dwd_icon_d2_ruc_native','ICON-D2 RUC','DWD, rapid update','2 km','eu'],
['dwd_icon_eu','ICON-EU','DWD, Germany','7 km','eu'],
['meteofrance_arome_france_hd','AROME HD','Météo-France','1.5 km','eu','meteofrance_arome_france_hd'],
['meteofrance_arome_france','AROME','Météo-France','2.5 km','eu','meteofrance_arome_france0025'],
['meteofrance_arpege_europe','ARPEGE Europe','Météo-France','11 km','eu','meteofrance_arpege_europe'],
['ukmo_uk_deterministic_2km','UKV','Met Office, UK','2 km','eu','ukmo_uk_deterministic_2km'],
['metno_nordic','MET Nordic','MET Norway','1 km','eu','metno_nordic_pp'],
['meteoswiss_icon_ch1','ICON-CH1','MeteoSwiss','1 km','eu','meteoswiss_icon_ch1'],
['meteoswiss_icon_ch2','ICON-CH2','MeteoSwiss','2 km','eu','meteoswiss_icon_ch2'],
['italia_meteo_arpae_icon_2i','ICON-2I','ItaliaMeteo','2 km','eu','italia_meteo_arpae_icon_2i'],
['geosphere_claef_austria','C-LAEF','GeoSphere Austria','1–2.5 km','eu','geosphere_claef_austria'],
['chmi_aladin_central_europe_2km','ALADIN CE','CHMI, Czechia','2 km','eu','chmi_aladin_central_europe_2km'],
['chmi_aladin_cz_1km','ALADIN CZ','CHMI, Czechia','1 km','eu','chmi_aladin_cz_1km'],
['ncep_hrrr_conus','HRRR','NOAA, USA','3 km','na','ncep_hrrr_conus'],
['ncep_rrfs_conus','RRFS CONUS','NOAA, USA','3 km','na','ncep_rrfs_conus'],
['ncep_rrfs_north_america','RRFS N. America','NOAA, USA','13 km','na','ncep_rrfs_north_america'],
['ncep_nbm_conus','NBM','NOAA blend','2.5 km','na','ncep_nbm_conus'],
['cmc_gem_rdps','GEM Regional','ECCC, Canada','10 km','na','cmc_gem_rdps_10km'],
['cmc_gem_hrdps','HRDPS','ECCC, Canada','2.5 km','na','cmc_gem_hrdps'],
['cmc_gem_hrdps_west','HRDPS West','ECCC, Canada','1 km','na','cmc_gem_hrdps_west'],
['jma_msm','MSM','JMA, Japan','5 km','as','jma_msm'],
].map(([id,name,org,res,reg,map])=>({id,name,org,res,reg,map}));
const M=Object.fromEntries(MODELS.map(m=>[m.id,m])),BLEND=['mix','best_match'],NMOD=MODELS.length-BLEND.length;
const REG={g:'Global',ai:'AI models',eu:'Europe, high resolution',na:'North America',as:'East Asia'};
const inReg=(r,a,o)=>r=='g'||r=='ai'||(r=='eu'&&a>29&&a<73&&o>-26&&o<46)||(r=='na'&&a>4&&a<84&&o>-170&&o<-40)||(r=='as'&&a>21&&a<49&&o>119&&o<151);
const ENS=[['ecmwf_ifs025_ensemble','ECMWF IFS'],['ecmwf_aifs025_ensemble','ECMWF AIFS (AI)'],['ncep_gefs_seamless','GEFS'],['dwd_icon_seamless_eps','ICON-EPS'],['google_weathernext2_ensemble','WeatherNext 2 (AI)'],['ncep_aigefs025','AIGEFS (AI)'],['gem_global_ensemble','GEM'],['ukmo_global_ensemble_20km','MOGREPS-G'],['dwd_icon_d2_eps','ICON-D2 EPS',[43,59,-4,21]],['ukmo_uk_ensemble_2km','MOGREPS-UK',[48,60,-12,6]],['meteoswiss_icon_ch2_ensemble','ICON-CH2 EPS',[42,50,0,18]]];
const POOL=ENS.slice(0,8).map(e=>e[0]);

/* ---------- state ---------- */
const S={spot:store.get('spot',{name:'Utrecht',sub:'The Netherlands',lat:52.0908,lon:5.1222}),favs:store.get('favs',[]),model:'mix',step:1,prof:store.get('prof','main'),mr:store.get('mr',3),tab:'home',cm:'rain',cv:'d',ens:store.get('ens','ecmwf_ifs025_ensemble'),u:{t:'c',w:'kmh',p:'mm',...store.get('u',{})},demo:false};
if(!M[S.model])S.model='mix';
let off=-new Date().getTimezoneOffset()*60,F=null,AIR=null,SEA=null,CMP=null,ENSD=null,SND=null,SINGLE=null,gen=0;

/* ---------- units and time ---------- */
const nowS=()=>Date.now()/1000;
const L=t=>new Date((t+off)*1000);
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const p2=n=>String(n).padStart(2,'0');
const hm=t=>{const d=L(t);return p2(d.getUTCHours())+':'+p2(d.getUTCMinutes())};
const dayNo=t=>Math.floor((t+off)/D),wd=t=>WD[L(t).getUTCDay()];
const dlab=t=>{const n=dayNo(t)-dayNo(nowS());return n==0?'Today':n==1?'Tomorrow':wd(t)};
const dfull=t=>`${wd(t)} ${L(t).getUTCDate()} ${MO[L(t).getUTCMonth()]}`;
const uT=v=>S.u.t=='f'?v*1.8+32:v;
const bft=v=>{let b=0;for(const x of[.3,1.6,3.4,5.5,8,10.8,13.9,17.2,20.8,24.5,28.5,32.7])if(v>=x)b++;return b};
const uW=v=>({kmh:v*3.6,ms:v,kn:v*1.94384,mph:v*2.23694,bft:bft(v)})[S.u.w];
const uP=v=>S.u.p=='in'?v/25.4:v;
const T0=v=>Math.round(uT(v))+'°',W0=v=>String(Math.round(uW(v)));
const P1=v=>{const x=uP(v);return S.u.p=='in'?(x<.005?'0':x.toFixed(2)):x<.05?'0':x>=9.95?String(Math.round(x)):x.toFixed(1)};
const WN={kmh:'km/h',ms:'m/s',kn:'kn',mph:'mph',bft:'Bft'},wu=()=>WN[S.u.w],pu=()=>S.u.p,tu=()=>S.u.t=='f'?'°F':'°C';

/* ---------- colour ---------- */
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const ramp=st=>{const a=st.map(([v,c])=>[v,hx(c)]);return v=>{if(!ok(v)||v<a[0][0])return null;for(let i=1;i<a.length;i++)if(v<a[i][0]){const f=(v-a[i-1][0])/(a[i][0]-a[i-1][0]);return a[i-1][1].map((x,j)=>Math.round(x+(a[i][1][j]-x)*f))}return a.at(-1)[1]}};
const RAIN=[[.05,'#d6ebff'],[.3,'#9fcdf8'],[1,'#4c9be8'],[2,'#1fa58a'],[4,'#7ccb45'],[7,'#f4d63a'],[12,'#f28f2b'],[20,'#dc3a34'],[40,'#8c2c93']];
const C={rain:ramp(RAIN),
wind:ramp([[0,'#f0f8fb'],[2,'#c6e9f3'],[4,'#86d9cb'],[6,'#74d072'],[8,'#badf50'],[10,'#f6de40'],[13,'#f5a43c'],[17,'#ec5e41'],[21,'#ca3777'],[28,'#7c3ba9']]),
temp:ramp([[-60,'#5a3a9e'],[-15,'#7a52c4'],[-5,'#4f82e2'],[0,'#7bbcf2'],[5,'#abdde9'],[10,'#bde5a9'],[15,'#f1e27e'],[20,'#f7bf58'],[25,'#f18e42'],[30,'#e2523c'],[38,'#a8265b']]),
prob:ramp([[5,'#e3f0fd'],[50,'#8dbff5'],[100,'#2c74d6']]),cloud:ramp([[0,'#f7fafb'],[50,'#cfdae0'],[100,'#94a7b3']]),
sun:ramp([[2,'#fff6cf'],[30,'#ffe57e'],[60,'#ffcb2e']]),snow:ramp([[.05,'#e9e6fb'],[3,'#b3a9ef'],[15,'#6f5fd0']]),
uv:ramp([[.5,'#d9efc2'],[3,'#f4e04d'],[6,'#f39a3a'],[8,'#e0463c'],[11,'#8f3aa6']]),cape:ramp([[50,'#fff0c2'],[500,'#f9c74f'],[1500,'#f3722c'],[3000,'#b5179e']]),
aqi:ramp([[0,'#c9efe6'],[20,'#8fd9b6'],[40,'#f3e06b'],[60,'#f19a4b'],[80,'#d9485c'],[100,'#7d2f86']]),pol:ramp([[1,'#e6f2b8'],[30,'#f3c64f'],[100,'#e2643d']]),wave:ramp([[0,'#e6f6fb'],[1,'#9bd8ea'],[2.500,'#4aa3d8'],[5,'#5a55b8']])};
const cell=c=>c?`background:rgb(${c});color:${c[0]*.3+c[1]*.59+c[2]*.11>135?'#10242f':'#fff'}`:'';

/* ---------- icons ---------- */
const CODE={0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Freezing fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',56:'Freezing drizzle',57:'Freezing drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Heavy freezing rain',71:'Light snow',73:'Snow',75:'Heavy snow',77:'Snow grains',80:'Light showers',81:'Showers',82:'Violent showers',85:'Snow showers',86:'Heavy snow showers',95:'Thunderstorm',96:'Thunderstorm, hail',99:'Severe thunderstorm'};
function icon(c,day=1){
 if(c==null)return'';
 const sun=(x,y,r)=>day?`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffc21f"/><g stroke="#ffc21f" stroke-width="1.800" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a=>{const q=a*Math.PI/180;return`<path d="M${x+Math.cos(q)*(r+2)} ${y+Math.sin(q)*(r+2)}L${x+Math.cos(q)*(r+3.800)} ${y+Math.sin(q)*(r+3.800)}"/>`}).join('')}</g>`:`<path d="M${x+r*.9} ${y+r*.5}A${r} ${r} 0 1 1 ${x-r*.2} ${y-r}a${r*.8} ${r*.8} 0 0 0 ${r*1.100} ${r*1.500}z" fill="#8fa8e8"/>`;
 const cl=(f,y=0)=>`<path transform="translate(0 ${y})" d="M9.500 22a5 5 0 0 1-.4-10 6.800 6.800 0 0 1 13-1.300A5.700 5.700 0 0 1 22.500 22z" fill="${f}"/>`;
 const dr=n=>[[11,25],[16,26],[21,25]].slice(0,n).map(([x,y])=>`<path d="M${x} ${y}l-1.600 4" stroke="#2f8fef" stroke-width="2.200" stroke-linecap="round"/>`).join('');
 const sn=n=>[[10.500,27],[16,28.500],[21.500,27]].slice(0,n).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.700" fill="#8b7fe0"/>`).join('');
 const g='#a9bac5',dk='#7c909d';let b;
 if(c==0)b=sun(16,16,6.500);else if(c==1)b=sun(15,14,6)+`<g transform="translate(10 14) scale(.6)">${cl(g)}</g>`;
 else if(c==2)b=sun(21,day?11:8,day?5:6)+cl(g,2);else if(c==3)b=`<g transform="translate(6 -2) scale(.85)">${cl(dk)}</g>`+cl(g,2);
 else if(c<50)b=cl(g,-3)+'<path d="M7 23h18M9 27h14" stroke="#a9bac5" stroke-width="2.200" stroke-linecap="round"/>';
 else if(c==56||c==57||c==66||c==67)b=cl(dk)+dr(2)+'<circle cx="21" cy="27" r="1.700" fill="#8b7fe0"/>';
 else if(c<70)b=cl(c%10>1?dk:g)+dr(c%10==5?3:c%10==3?2:1);
 else if(c<80)b=cl(g)+sn(c==75?3:2);
 else if(c<83)b=sun(21,9,4)+cl(c>80?dk:g)+dr(c==80?2:3);
 else if(c<90)b=sun(21,9,4)+cl(g)+sn(3);
 else b=cl(dk)+'<path d="M17 19l-4 6h3l-1.500 5 5-7h-3l2-4z" fill="#ffb400"/>'+dr(1);
 return`<svg viewBox="0 0 32 32" role="img" aria-label="${CODE[c]||'Weather'}">${b}</svg>`}
const arrow=d=>`<svg viewBox="0 0 20 20" role="img" aria-label="from ${card(d)}"><path transform="rotate(${Math.round(d+180)} 10 10)" d="M10 1.500 15.500 18 10 14 4.500 18z" fill="currentColor"/></svg>`;
const card=d=>['N','NE','E','SE','S','SW','W','NW'][Math.round(d/45)%8];

/* ---------- data ---------- */
const API={fc:'https://api.open-meteo.com/v1/forecast',ens:'https://ensemble-api.open-meteo.com/v1/ensemble',air:'https://air-quality-api.open-meteo.com/v1/air-quality',sea:'https://marine-api.open-meteo.com/v1/marine',run:'https://single-runs-api.open-meteo.com/v1/forecast',geo:'https://geocoding-api.open-meteo.com/v1/search'};
const mem=new Map();
async function get(host,q,ttl=600){
 const u=API[host]+'?'+new URLSearchParams(q).toString().replace(/%2C/g,',');
 if(S.demo)return demo(host,q);
 const c=mem.get(u);if(c&&nowS()-c.t<ttl)return c.p;
 const p=(async()=>{let r;try{r=await fetch(u)}catch{throw Object.assign(new Error('Could not reach the weather servers.'),{net:1})}
  let j;try{j=await r.json()}catch{throw new Error(`The weather server answered with an error (${r.status}).`)}
  if(j.error)throw new Error(j.reason||'The weather server refused the request.');return j})();
 mem.set(u,{t:nowS(),p});p.catch(()=>mem.delete(u));return p}
const loc=()=>({latitude:S.spot.lat.toFixed(4),longitude:S.spot.lon.toFixed(4)});
const HV='temperature_2m,apparent_temperature,dew_point_2m,relative_humidity_2m,wet_bulb_temperature_2m,precipitation,precipitation_probability,rain,showers,snowfall,snow_depth,weather_code,is_day,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,wind_speed_120m,wind_speed_850hPa,uv_index,sunshine_duration,shortwave_radiation,et0_fao_evapotranspiration,soil_temperature_0cm,cape,lifted_index,convective_inhibition,freezing_level_height,boundary_layer_height,temperature_850hPa,temperature_500hPa,geopotential_height_500hPa';
const base=()=>({...loc(),timezone:'auto',timeformat:'unixtime',wind_speed_unit:'ms'});
/* pick one model's column out of a multi-model answer */
const col=(h,v,m,n)=>h[v+'_'+m]??(n==1?h[v]:undefined);

function msg(html){const e=$('#msg');e.hidden=!html;e.innerHTML=html?`<div class="wrap">${html}</div>`:''}
function fail(e){
 if(e.net){const old=store.get('last');if(old&&!F&&old.k==S.spot.lat+','+S.spot.lon){off=old.f.utc_offset_seconds;F=old.f;msg(`<p>You are offline. This is the forecast saved ${Math.max(1,Math.round((nowS()-old.t)/H))} h ago.</p><button class="btn" id="retry">Try again</button>`);renderFc()}
  else msg('<p><b>No connection to the weather servers.</b> If you opened this as a preview inside another app, open the file in Chrome or Safari for live data.</p><button class="btn" id="retry">Try again</button><button class="btn q" id="godemo">Look around with made-up data</button>')}
 else msg(`<p>${esc(e.message)}</p><button class="btn" id="retry">Try again</button>`)}

async function load(quiet){
 const g=++gen;if(!quiet){NC=M15=F=AIR=SEA=NOWC=null;$('#cast').innerHTML='';$('#now').innerHTML='<div class="d" style="grid-column:1/-1;padding:20px 0">Fetching the forecast…</div>'}loadNow(g);CMP=ENSD=SND=SINGLE=null;head();
 get('fc',{...base(),current:'temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,pressure_msl',minutely_15:'precipitation',forecast_minutely_15:24,forecast_days:1}).then(j=>{if(g==gen){off=j.utc_offset_seconds;renderNow(j)}}).catch(e=>{if(g==gen&&!quiet)$('#now').innerHTML=''});
 const fc=loadFc(g);
 get('air',{...loc(),timezone:'auto',timeformat:'unixtime',forecast_days:5,hourly:'european_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen'}).then(j=>{if(g==gen){AIR=j.hourly;home();if(F)table();else{off=j.utc_offset_seconds;renderCast()}}}).catch(()=>{});
 get('sea',{...loc(),timezone:'auto',timeformat:'unixtime',forecast_days:7,hourly:'wave_height,wave_period,wave_direction,sea_surface_temperature'}).then(j=>{if(g==gen&&j.hourly.wave_height?.some(ok)){SEA=j.hourly;if(F){profs();table()}}}).catch(()=>{});
 if(!['fc','home'].includes(S.tab))openTab(S.tab);if(map)spotOnMap();await fc}
async function loadFc(g=gen){
 const m=S.model;$('#minfo').textContent='';chips();
 try{const j=await oneModel(m);
  if(g!=gen||m!=S.model)return;
  if(!j.hourly?.temperature_2m?.some(ok)&&!j.hourly?.precipitation?.some(ok))throw new Error('No data is available for this location');
  off=j.utc_offset_seconds;F=j;msg(S.demo?'<p><b>Made-up data.</b> Nothing on screen is a real forecast.</p><button class="btn" id="retry">Go live</button>':'');
  if(!S.demo)store.set('last',{k:S.spot.lat+','+S.spot.lon,t:nowS(),f:j});renderFc()
 }catch(e){if(g!=gen||m!=S.model)return;
  if(m=='meteoblue'){S.model='mix';await loadFc(g);if(e.key)keyDialog();else msg(`<p>${esc(e.message)}</p><button class="btn q" id="mbset">meteoblue key</button>`);return}
  if(/No data/i.test(e.message)&&m!='mix'){S.model='mix';await loadFc(g);msg(`<p>${esc(M[m].name)} does not cover ${esc(S.spot.name)}, so you are seeing the best match.</p>`)}else fail(e)}}

/* ---------- the default forecast: best model per part, and meteoblue ---------- */
const DV='sunrise,sunset,moonrise,moonset,moon_phase',AIFS='ecmwf_aifs025_single',KNMI='knmi_harmonie_arome_netherlands';
const inNL=()=>S.spot.lat>49.2&&S.spot.lat<55.8&&S.spot.lon>.2&&S.spot.lon<11.1;
const covers=id=>id==KNMI?inNL():inReg(M[id].reg,S.spot.lat,S.spot.lon);
const FAM_A=['temperature_2m','apparent_temperature','dew_point_2m','relative_humidity_2m','wet_bulb_temperature_2m','cloud_cover','cloud_cover_low','cloud_cover_mid','cloud_cover_high'],SOFT=[...FAM_A,'wind_speed_10m','wind_gusts_10m','wind_speed_120m','pressure_msl'];
/* Rain, temperature and cloud: short-range model first, then ECMWF AIFS. The rest: short-range model, then the blend.
   Smooth quantities cross over during the last 6 hours of the short-range model, so there is no jump. */
function blend(time,at,short,vars){
 const K=short?at('precipitation',short):null,T=short?at('temperature_2m',short):null;let end=0;if(K&&T){const stop=nowS()+60*H;for(let i=0;i<time.length;i++)if(time[i]<=stop&&ok(T[i])&&(ok(K[i])||i==0))end=i+1;else if(end)break}
 const ap=at('precipitation',AIFS),bp=at('precipitation','best_match'),src=time.map((_,i)=>i<end?0:ok(ap?.[i])?1:ok(bp?.[i])?2:3),out={};
 for(const v of vars){const k=short?at(v,short):null,a=at(v,AIFS),b=at(v,'best_match'),long=FAM_A.includes(v)?i=>ok(a?.[i])?a[i]:b?.[i]??null:i=>b?.[i]??null;
  if(v=='precipitation'||v=='rain'||v=='showers'||v=='snowfall'||v=='weather_code')out[v]=time.map((_,i)=>[k,a,b][src[i]]?.[i]??null);
  else out[v]=time.map((_,i)=>{const y=long(i);if(i>=end||!ok(k?.[i]))return y;const w=Math.min(1,(end-i)/7);return SOFT.includes(v)&&w<1&&ok(y)?k[i]*w+y*(1-w):k[i]})}
 if(out.weather_code)out.weather_code=out.weather_code.map((c,i)=>{if(ok(c))return c;const p=out.precipitation?.[i],q=out.cloud_cover?.[i],t=out.temperature_2m?.[i];return p>=.1?(t<.5?(p>1.5?75:p>.5?73:71):p>2.5?65:p>.8?63:61):ok(q)?(q>85?3:q>45?2:q>15?1:0):null});
 return{hourly:{time,...out},end:end>1?time[end-1]:0}}
async function oneModel(m){
 if(m=='meteoblue'&&!S.demo){const[h,j]=await Promise.all([mbGet(),get('fc',{...base(),forecast_days:14,daily:DV,models:'best_match'})]);return{utc_offset_seconds:j.utc_offset_seconds,daily:j.daily,hourly:h}}
 if(m!='mix')return get('fc',{...base(),forecast_days:14,models:m,hourly:HV,daily:DV});
 const short=inNL()?KNMI:null,ms=[...(short?[short]:[]),AIFS,'best_match'],j=await get('fc',{...base(),forecast_days:14,models:ms.join(),hourly:HV,daily:DV});off=j.utc_offset_seconds;
 const b=blend(j.hourly.time,(v,x)=>col(j.hourly,v,x,ms.length),short,HV.split(',')),d={time:j.daily.time};for(const v of DV.split(','))d[v]=j.daily[v+'_best_match']??j.daily[v]??j.daily[v+'_'+AIFS];
 return{utc_offset_seconds:j.utc_offset_seconds,hourly:b.hourly,daily:d,note:b.end?`Best match: ${M[short].name} until ${wd(b.end)} ${hm(b.end)}, then ECMWF AIFS for rain, temperature and cloud and the Open-Meteo blend for the rest.`:`Best match: ECMWF AIFS for rain, temperature and cloud, the Open-Meteo blend for the rest.`}}
/* meteoblue: needs the person's own free key, kept only in this browser. A call costs 8,000 of 10 million credits, so answers are reused for 8 hours. */
const mbKey=()=>store.get('mbkey',''),PICTO=[0,0,0,0,1,1,1,2,2,2,2,2,2,1,1,1,45,45,45,3,3,3,3,63,73,65,75,95,95,95,95,80,85,61,71,73];
const mbLink=()=>`https://www.meteoblue.com/en/weather/week/${Math.abs(S.spot.lat).toFixed(3)}${S.spot.lat<0?'S':'N'}${Math.abs(S.spot.lon).toFixed(3)}${S.spot.lon<0?'W':'E'}`;
async function mbGet(){
 const key=mbKey();if(!key)throw Object.assign(new Error('meteoblue needs your own key.'),{key:1});
 const k=S.spot.lat.toFixed(2)+','+S.spot.lon.toFixed(2),all=store.get('mbc',{}),c=all[k];if(c&&nowS()-c.t<8*H)return c.h;
 try{let r;try{r=await fetch('https://my.meteoblue.com/packages/basic-1h?'+new URLSearchParams({lat:S.spot.lat,lon:S.spot.lon,format:'json',timeformat:'timestamp_utc',temperature:'C',windspeed:'ms-1',precipitationamount:'mm',winddirection:'degree',apikey:key}))}catch{throw new Error('meteoblue could not be reached.')}
  const j=await r.json().catch(()=>({}));if(!r.ok||j.error||!j.data_1h)throw new Error('meteoblue: '+(j.error_message||`no forecast (${r.status})`));
  const d=j.data_1h,o=(j.metadata?.utc_timeoffset||0)*H,time=d.time.map(t=>typeof t=='number'?(t>1e11?t/1000:t):Date.parse(t.replace(' ','T')+'Z')/1000-o);
  const h={time,temperature_2m:d.temperature,apparent_temperature:d.felttemperature,relative_humidity_2m:d.relativehumidity,precipitation:d.precipitation,precipitation_probability:d.precipitation_probability,snowfall:d.precipitation?.map((p,i)=>ok(p)?p*(d.snowfraction?.[i]||0)*.7:null),weather_code:d.pictocode?.map(p=>PICTO[p]??null),is_day:d.isdaylight,pressure_msl:d.sealevelpressure,wind_speed_10m:d.windspeed,wind_direction_10m:d.winddirection,uv_index:d.uvindex,dew_point_2m:d.temperature?.map((t,i)=>ok(t)&&ok(d.relativehumidity?.[i])?dewOf(t,d.relativehumidity[i]):null)};
  all[k]={t:nowS(),h};for(const x of Object.keys(all))if(nowS()-all[x].t>2*D)delete all[x];store.set('mbc',all);return h
 }catch(e){if(c)return c.h;throw e}}
const onTime=(h,time)=>{const ix=new Map(h.time.map((t,i)=>[t,i])),o={time};for(const v in h)if(v!='time'&&h[v])o[v]=time.map(t=>h[v][ix.get(t)]??null);return o};
function keyDialog(){$('#mbk').value=mbKey();$('#dkey').showModal()}

/* ---------- header ---------- */
function head(){$('#sname').textContent=S.spot.name;const f=S.favs.some(x=>x.lat==S.spot.lat&&x.lon==S.spot.lon);$('#star').classList.toggle('on',f);$('#star svg').setAttribute('fill',f?'currentColor':'none');$('#star').setAttribute('aria-label',f?'Remove from saved spots':'Save this spot')}
function rainText(t,p){
 const wet=p.map(v=>ok(v)&&v>=.05),i0=wet.indexOf(true),end=hm(t.at(-1)+900);
 if(i0<0)return`Dry until at least ${end}`;
 if(i0==0){const e=wet.indexOf(false);return e<0?`Rain on and off past ${end}`:`Rain now, a dry spell from about ${hm(t[e]-900)}`}
 return`Rain from about ${hm(t[i0]-900)}`}
function renderNow(j){
 const c=j.current;NOWC=c;home();M15=j.minutely_15?.time?.length?j.minutely_15:null;
 $('#now').innerHTML=`<div class="t">${ok(c.temperature_2m)?T0(c.temperature_2m):'–'}${icon(c.weather_code,c.is_day)}</div><div class="d"><b>${CODE[c.weather_code]||''}</b><br>${ok(c.apparent_temperature)?'Feels like '+T0(c.apparent_temperature):''}<br>${card(c.wind_direction_10m)} ${W0(c.wind_speed_10m)}, gusts ${W0(c.wind_gusts_10m)} ${wu()}</div>`;renderCast()}

/* ---------- rain in the next minutes: radar extrapolation ---------- */
/* motion in px per minute at a pixel, and where that pixel's rain was "min" minutes earlier */
function ncVel(F,N,x,y){const G=F.G,a=Math.max(0,Math.min(G-1.001,x/N*G-.5)),b=Math.max(0,Math.min(G-1.001,y/N*G-.5)),i=a|0,j=b|0,p=a-i,q=b-j,k=j*G+i,f=z=>(z[k]*(1-p)+z[k+1]*p)*(1-q)+(z[k+G]*(1-p)+z[k+G+1]*p)*q;return[f(F.u),f(F.v)]}
function ncBack(F,N,x,y,min){let[a,b]=ncVel(F,N,x,y);[a,b]=ncVel(F,N,x-a*min/2,y-b*min/2);return[x-a*min,y-b*min]}
/* Rain nowcast: follow the echoes over the last scans, then carry the newest scan along.
   fr: Uint8Array[] of dBZ, N x N, oldest first; tm: scan times in minutes. */
function nowcastCore(fr,tm,N){
 const Q=4,n=N/Q,L=fr.length-1;
 const pool=f=>{const o=new Float32Array(n*n);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const v=f[y*N+x];if(v>8)o[(y>>2)*n+(x>>2)]+=Math.min(1,(v-8)/25)/16}return o};
 const med=(f,x,y,r,skip)=>{const a=[];for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<N&&Y<N&&!(skip&&skip[Y*N+X]))a.push(f[Y*N+X])}a.sort((p,q)=>p-q);return a.length?a[a.length>>1]:0};
 function motion(P,T){
  const l=P.length-1,G=8,W=20,S=7,st=.5,m=Math.round(S/st),K=2*m+1,score=[],mass=[];
  const lags=[];for(let k=Math.max(0,l-3);k<l;k++)lags.push([P[k],(T[l]-T[k])/10]);
  for(let g=0;g<G*G;g++){
   const cx=(g%G+.5)*n/G,cy=((g/G|0)+.5)*n/G,pts=[];let aa=0;
   for(let y=Math.max(0,cy-W|0);y<Math.min(n,cy+W);y+=2)for(let x=Math.max(0,cx-W|0);x<Math.min(n,cx+W);x+=2){const v=P[l][y*n+x];pts.push(x,y,v);aa+=v*v}
   const sc=new Float32Array(K*K);mass.push(aa);score.push(sc);if(aa<.3)continue;
   for(let b=0;b<K;b++)for(let a=0;a<K;a++){const u=(a-m)*st,v=(b-m)*st;let tot=0,wt=0;
    for(const[p,k]of lags){const dx=Math.round(u*k),dy=Math.round(v*k);let ab=0,bb=0;for(let i=0;i<pts.length;i+=3){const X=pts[i]-dx,Y=pts[i+1]-dy;if(X<0||Y<0||X>=n||Y>=n)continue;const q=p[Y*n+X];ab+=q*pts[i+2];bb+=q*q}const w=1/k;tot+=w*(bb>.05?ab/Math.sqrt(aa*bb):0);wt+=w}
    sc[b*K+a]=tot/wt}}
  const peak=(sc,ca,cb,r)=>{let bi=-1,bv=-1;for(let b=Math.max(0,cb-r);b<=Math.min(K-1,cb+r);b++)for(let a=Math.max(0,ca-r);a<=Math.min(K-1,ca+r);a++){const v=sc[b*K+a];if(v>bv){bv=v;bi=b*K+a}}const a=bi%K,b=bi/K|0,f=(p,c,q)=>{const d=p-2*c+q;return d<0?Math.max(-.5,Math.min(.5,.5*(p-q)/d)):0};return[a,b,a>0&&a<K-1?a+f(sc[bi-1],bv,sc[bi+1]):a,b>0&&b<K-1?b+f(sc[bi-K],bv,sc[bi+K]):b,bv]};
  const all=new Float32Array(K*K),tm=mass.reduce((a,b)=>a+Math.sqrt(b),0);if(tm<1)return null;
  score.forEach((s,g)=>{const w=Math.sqrt(mass[g]);for(let i=0;i<all.length;i++)all[i]+=w*s[i]});
  const[ga,gb,gx,gy]=peak(all,m,m,m),U=[],V=[],A=[];
  score.forEach((s,g)=>{if(mass[g]<.3){U.push(0);V.push(0);A.push(0);return}const p=peak(s,ga,gb,5);U.push((p[2]-m)*st);V.push((p[3]-m)*st);A.push(Math.sqrt(mass[g])*Math.max(0,p[4])**2)});
  const gu=(gx-m)*st,gv=(gy-m)*st,u=new Float32Array(G*G),v=new Float32Array(G*G);
  for(let g=0;g<G*G;g++){let w=.6,su=w*gu,sv=w*gv;for(let h=0;h<G*G;h++){const d=(g%G-h%G)**2+((g/G|0)-(h/G|0))**2,k=A[h]*Math.exp(-d/4.5);w+=k;su+=k*U[h];sv+=k*V[h]}u[g]=su/w*Q/10;v[g]=sv/w*Q/10}
  return{G,u,v,gu:gu*Q/10,gv:gv*Q/10}}
 const P=fr.map(pool),F=motion(P,tm);
 /* clutter: strong echoes that stand still while everything else moves */
 const clean=f=>{const mark=new Uint8Array(N*N);if(F&&Math.hypot(F.gu,F.gv)>.35&&fr.length>3)for(let i=0;i<N*N;i++){let c=0;for(const g of fr)if(g[i]>=35)c++;if(c>=Math.max(3,fr.length*.6))for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const k=i+y*N+x;if(k>=0&&k<N*N)mark[k]=1}}
  const o=f.slice();for(let i=0;i<N*N;i++){if(mark[i])o[i]=med(f,i%N,i/N|0,7,mark);else if(f[i]>=35){const m=med(f,i%N,i/N|0,2);if(m<28)o[i]=m}}return o};
 const last=clean(fr[L]);
 const back=(F,x,y,min)=>ncBack(F,N,x,y,min);
 /* honest check: predict the newest scan from the older ones only */
 let check=null;
 if(fr.length>3){const F2=motion(P.slice(0,-1),tm.slice(0,-1)),src=fr[L-1],dt=tm[L]-tm[L-1];if(F2){let h=0,mi=0,fa=0;for(let y=2;y<N-2;y+=3)for(let x=2;x<N-2;x+=3){const[X,Y]=back(F2,x,y,dt),i=Math.round(X),j=Math.round(Y);if(i<0||j<0||i>=N||j>=N)continue;const near=(f,x,y)=>{for(let q=-2;q<=2;q+=2)for(let p=-2;p<=2;p+=2){const a=x+p,b=y+q;if(a>=0&&b>=0&&a<N&&b<N&&f[b*N+a]>=15)return 1}return 0};const p=src[j*N+i]>=15,o=fr[L][y*N+x]>=15;if(p&&near(fr[L],x,y))h++;else if(p)fa++;if(o&&!near(src,i,j))mi++}check=h+mi+fa>60?h/(h+mi+fa):null}}
 return{F,last,check}}
const NN=512,NZ=6,dbz=v=>v<8?0:(10**(v/10)/200)**.625,WET=15;
/* RainViewer "Universal Blue" anchors: dBZ to colour, straight lines in between */
const RVR=[[15,'#88ddee'],[20,'#00a3e0'],[25,'#0077aa'],[30,'#005588'],[34,'#004768'],[35,'#ffee00'],[40,'#ffaa00'],[44,'#ff8100'],[45,'#ff4400'],[50,'#c10000'],[54,'#5d0000'],[55,'#ffaaff'],[64,'#ff4eff'],[65,'#ffffff'],[75,'#ffffff']],RVS=[[10,'#bfffff'],[15,'#9fdfff'],[20,'#7fbfff'],[25,'#5f9fff'],[30,'#4f8fff'],[40,'#2f6fff'],[50,'#0f4fff'],[55,'#003fff'],[75,'#0000ff']];
const rr=ramp(RVR),rs=ramp(RVS),TAB=[];for(let d=15;d<75;d++)TAB.push([...rr(d),d,0]);for(let d=10;d<75;d++)TAB.push([...rs(d),d,1]);
const seenCol=new Map();
/* one scan image to dBZ, plus 128 where it is snow */
async function scan(url){
 const r=await fetch(url);if(!r.ok)throw new Error('radar '+r.status);const b=await createImageBitmap(await r.blob()),c=document.createElement('canvas');c.width=c.height=NN;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0,NN,NN);
 const p=x.getImageData(0,0,NN,NN).data,o=new Uint8Array(NN*NN);
 for(let i=0,k=0;i<p.length;i+=4,k++){const a=p[i+3];if(a<110)continue;if(a<250){o[k]=a<=192?Math.round(6+(a-110)/10):128+9;continue}
  const key=p[i]<<16|p[i+1]<<8|p[i+2];let v=seenCol.get(key);if(v===undefined){let bd=1e9;for(const t of TAB){const d=(t[0]-p[i])**2+(t[1]-p[i+1])**2+(t[2]-p[i+2])**2;if(d<bd){bd=d;v=t[3]+128*t[4]}}seenCol.set(key,v)}o[k]=v}
 return o}
const mercY=la=>(1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2,unY=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;
let NC=null,NCP=Promise.resolve(null),castView='h',M15=null,NOWC=null;
function track(fr,tm){
 const src=`${ncVel};${ncBack};${nowcastCore};onmessage=e=>{const r=nowcastCore(e.data.fr,e.data.tm,e.data.N);postMessage(r)}`;
 return new Promise(ok=>{const here=()=>setTimeout(()=>ok(nowcastCore(fr,tm,NN)),20);try{const w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));w.onmessage=e=>{w.terminate();ok(e.data)};w.onerror=()=>{w.terminate();here()};w.postMessage({fr,tm,N:NN})}catch{here()}})}
function loadNow(g=gen){return NCP=(async()=>{
 try{
  const la=S.spot.lat,lo=S.spot.lon;let rad,codes,big,covered=true;
  if(S.demo){const t=Math.floor(nowS()/600)*600-300;rad={radar:{past:[5,4,3,2,1,0].map(i=>({time:t-i*600}))}};const mk=(k,z)=>{const o=new Uint8Array(NN*NN);for(let y=0;y<NN;y++)for(let x=0;x<NN;x++){const X=(x-256)*z+256-k*13,Y=(y-256)*z+256-k*6,v=46*Math.exp(-((X-90+(Y-200)*.3)**2)/1100)+38*Math.exp(-((X-20)**2+(Y-120)**2)/2500)-6*Math.abs(Math.sin(X/9)*Math.cos(Y/11));o[y*NN+x]=v>9?v:0}return o};codes=[0,1,2,3,4,5].map(k=>mk(k,1));big=mk(5,2)}
  else{
   rad=await fetch('https://api.rainviewer.com/public/weather-maps.json').then(r=>r.json());const p=rad.radar.past.slice(-6),u=(f,z)=>`${rad.host}${f.path}/512/${z}/${la.toFixed(4)}/${lo.toFixed(4)}/2/0_1.png`;
   if(NC&&NC.key==la+','+lo&&NC.t==p.at(-1).time)return NC;
   const cov=fetch(`${rad.host}/v2/coverage/0/256/${NZ}/${la.toFixed(4)}/${lo.toFixed(4)}/0/0_0.png`).then(r=>r.ok?r.blob():null).then(b=>b&&createImageBitmap(b)).then(b=>{if(!b)return true;const c=document.createElement('canvas');c.width=c.height=9;const x=c.getContext('2d');x.drawImage(b,b.width/2-4.500,b.height/2-4.500,9,9,0,0,9,9);const q=x.getImageData(0,0,9,9).data;let n=0;for(let i=3;i<q.length;i+=4)if(q[i]>128)n++;return n<41}).catch(()=>true);
   const all=await Promise.all([...p.map(f=>scan(u(f,NZ))),scan(u(p.at(-1),NZ-1)).catch(()=>null)]);big=all.pop();codes=all;rad.radar.past.length&&(rad.used=p);covered=await cov}
  if(g!=gen)return null;
  const used=rad.used||rad.radar.past,sn=codes.at(-1),fr=codes.map(c=>c.map(v=>v&127)),tm=used.map(f=>f.time/60),r=await track(fr,tm);if(g!=gen)return null;
  let s=0,w=0;for(let y=200;y<312;y++)for(let x=200;x<312;x++){const v=sn[y*NN+x];if((v&127)>=WET){w++;if(v>127)s++}}
  NC={key:la+','+lo,rad,t:used.at(-1).time,F:r.F||{G:8,u:new Float32Array(64),v:new Float32Array(64),gu:0,gv:0},last:r.last,big,check:r.check,snow:w>20&&s/w>.5,snowAt:sn,covered,la,lo,km:40075*Math.cos(la*Math.PI/180)/(NN*2**NZ)};
 }catch(e){console.warn('nowcast',e);if(g!=gen)return null;NC=null}
 renderCast();home();return NC})()}
/* rain at a radar pixel at time t: average rate close by, and the share of a widening circle that is wet */
function castAt(x,y,t){
 const m=Math.max(0,(t-NC.t)/60),[X,Y]=ncBack(NC.F,NN,x,y,m),R=2+m*.12;let n=0,w=0,s=0,k=0,tr=0;
 for(let j=-Math.ceil(R);j<=R;j++)for(let i=-Math.ceil(R);i<=R;i++){const d=i*i+j*j;if(d>R*R)continue;const a=Math.round(X+i),b=Math.round(Y+j);if(a<0||b<0||a>=NN||b>=NN)continue;const v=NC.last[b*NN+a];n++;if(v>=WET)w++;if(v>=10)tr++;if(d<=5){s+=dbz(v);k++}}
 if(!n)return{p:null,r:null};const p=w/n;return{p,r:p>=.5?Math.max(.2,s/(k||1)):0,wet:p>=.5,trace:tr/n}}
function toPx(lat,lon){const W=NN*2**NZ;return[(lon-NC.lo)/360*W+NN/2,(mercY(lat)-mercY(NC.la))*W+NN/2]}
const word=r=>r<1?'light':r<4?'moderate':'heavy';
function castSeries(){const t0=Math.floor(nowS()/60)*60;return Array.from({length:61},(_,m)=>({t:t0+m*60,...castAt(NN/2,NN/2,t0+m*60)}))}
function verdict(s){
 const N=NC.snow?'Snow':'Rain',near=(t,m)=>{const q=m>15?300:60;return hm(Math.round(t/q)*q)},five=s.slice(1,6),wet=five.filter(x=>x.wet).length;let a,b;
 const run=(from,want)=>{for(let i=from;i<s.length;i++)if(!!s[i].wet==want&&(i+3>=s.length||s.slice(i,i+4).filter(x=>!!x.wet==want).length>=3))return i;return-1};
 if(wet){const e=run(1,false);a=s[0].wet?(wet<5&&!s[5].wet?`${N} stops within 5 minutes`:`${NC.snow?'Snowing':'Raining'} for the next 5 minutes`):`${N} within 5 minutes`;const pk=Math.max(...s.slice(1,e>0?Math.max(e,2):61).map(x=>x.r||0));const k=e>0?run(e,true):-1;b=`Up to ${word(pk)} ${N.toLowerCase()}, `+(e<0?'with no break in the next hour':`dry from about ${near(s[e].t,e)}`+(k>0?` until ${near(s[k].t,k)}`:''))}
 else{const i=run(1,true),mx=Math.max(...five.map(x=>x.p||0)),tr=Math.max(...five.map(x=>x.trace||0));a=mx>.2?'Probably dry for 5 minutes':tr>.6?'Dry, or a few drops, for 5 minutes':'Dry for the next 5 minutes';b=i>0?`${N} from about ${near(s[i].t,i)}, ${word(Math.max(...s.slice(i,i+15).map(x=>x.r||0)))}`:mx>.2?`${N} is close by, so it could go either way`:`No ${N.toLowerCase()} on the radar for the next hour`}
 return[a,b]}
function renderCast(){
 const el=$('#cast'),hasR=NC&&NC.covered&&NC.key==S.spot.lat+','+S.spot.lon,m=M15;$('#mcast').textContent='';
 if(!hasR&&!m){el.innerHTML='';return}
 let top='',foot='',bars='',ticks='';const view=hasR?castView:'l';
 if(hasR){
  const s=castSeries(),[a,b]=verdict(s),[u,v]=ncVel(NC.F,NN,NN/2,NN/2),sp=Math.hypot(u,v)*60*NC.km,dir=card((Math.atan2(u,-v)*180/Math.PI+360)%360),age=Math.round((nowS()-NC.t)/60);
  $('#mcast').textContent=a+'. '+b+'.';
  top=`<div class="five"><div><h2>${a}</h2><p>${b}</p></div><div class="cells">${s.slice(1,6).map(x=>`<div style="${x.wet?cell(C.rain(x.r)):''}"><b>${x.p==null?'–':x.wet?P1(x.r):x.p>.2?'maybe':'dry'}</b>${hm(x.t)}</div>`).join('')}</div></div>`;
  if(view=='h'){const h=s.slice(1),mx=Math.max(2,...h.map(x=>x.r||0));bars=h.map(x=>`<i style="height:${x.wet?Math.max(10,Math.sqrt(x.r/mx)*100):x.p>.2?5:0}%;${x.wet?`background:rgb(${C.rain(Math.max(.5,x.r))})`:'opacity:.5'}"></i>`).join('');ticks=[0,15,30,45,59].map(i=>`<span>${hm(h[i].t)}</span>`).join('')}
  foot=`From the ${hm(NC.t)} radar scan${age>25?`, which is ${age} min old`:''}, moving ${sp<4?'very little':`${dir} at ${Math.round(S.u.w=='mph'?sp/1.609:sp)} ${S.u.w=='mph'?'mph':'km/h'}`}.${NC.check!=null?` Same method, tested on that scan: ${Math.round(NC.check*100)}% of the rain in the right place.`:''} Numbers are ${pu()} per hour.`}
 if(view!='h'&&m){const i0=Math.max(0,m.time.findIndex(t=>t>nowS()-300)),t=m.time.slice(i0,i0+20),p=m.precipitation.slice(i0,i0+20),mx=Math.max(.6,...p.filter(ok));if(!hasR)top=`<div class="five"><div><h2>${rainText(t,p)}</h2><p>${NC&&!NC.covered?'No rain radar covers this spot, so this is the weather model.':'Radar is not available, so this is the weather model.'}</p></div></div>`;else foot=`Weather model per quarter hour: ${rainText(t,p).toLowerCase()}.`;bars=p.map(v=>`<i style="height:${ok(v)&&v>0?Math.max(6,v/mx*100):0}%"></i>`).join('');ticks=[0,.25,.5,.75,1].map(f=>`<span>${hm(t[Math.round(f*(t.length-1))])}</span>`).join('')}
 el.innerHTML=top+(bars||ticks?`<div class="cbar"><div class="bars" role="img" aria-label="Rain over time">${bars}</div><div class="ticks">${ticks}</div></div>`:'')+(hasR?`<div class="crow"><div class="seg" id="cv"><button data-v="h" aria-pressed="${view=='h'}">Next hour</button><button data-v="l" aria-pressed="${view!='h'}">Next 5 hours</button></div><button class="lnk" id="tomap">See it on the map</button></div>`:'')+(foot?`<p class="cf">${foot}</p>`:'')}
/* paint the map overlay for time t */
const CN=768,ncv=document.createElement('canvas');ncv.width=ncv.height=CN;let pal=null;
function paintNow(t,min=0){
 pal??=(()=>{const a=new Uint32Array(256),z=(c,al)=>(al<<24|c[2]<<16|c[1]<<8|c[0])>>>0;for(let d=8;d<75;d++){a[d]=d<15?z([206,192,135],Math.round(130+(d-8)*8)):z(rr(d),255);a[128+d]=d<10?z([191,255,255],200):z(rs(d),255)}return a})();
 const x=ncv.getContext('2d'),im=x.createImageData(CN,CN),o=new Uint32Array(im.data.buffer),m=Math.max(0,(t-NC.t)/60),B=32,g=CN/B+1,q=NN*2/CN,U=new Float32Array(g*g),V=new Float32Array(g*g);
 for(let j=0;j<g;j++)for(let i=0;i<g;i++){const a=(i*B-CN/2)*q+NN/2,b=(j*B-CN/2)*q+NN/2,[X,Y]=ncBack(NC.F,NN,a,b,m);U[j*g+i]=X-a;V[j*g+i]=Y-b}
 const sn=NC.snow?128:0;
 for(let j=0;j<CN;j++){const gj=j/B|0,fj=j/B-gj,b=(j-CN/2)*q+NN/2;for(let i=0;i<CN;i++){const gi=i/B|0,fi=i/B-gi,k=gj*g+gi,mix=Z=>(Z[k]*(1-fi)+Z[k+1]*fi)*(1-fj)+(Z[k+g]*(1-fi)+Z[k+g+1]*fi)*fj,X=Math.round((i-CN/2)*q+NN/2+mix(U)),Y=Math.round(b+mix(V));let v=0;
  if(X>=0&&Y>=0&&X<NN&&Y<NN)v=NC.last[Y*NN+X]+sn*(NC.last[Y*NN+X]>0);else if(NC.big){const bx=Math.round((X-NN/2)/2+NN/2),by=Math.round((Y-NN/2)/2+NN/2);if(bx>=0&&by>=0&&bx<NN&&by<NN)v=NC.big[by*NN+bx]}
  o[j*CN+i]=(v&127)<min?0:pal[v]}}
 x.putImageData(im,0,0)}
function ncCorners(){const W=NN*2**NZ,h=NN/W,x=NC.lo,y=mercY(NC.la),L=x-h*360,R=x+h*360,T=unY(y-h),B=unY(y+h);return[[L,T],[R,T],[R,B],[L,B]]}
let castMin=0;setInterval(()=>{if(document.hidden)return;const m=Math.floor(nowS()/60);if(m!=castMin){castMin=m;if(NC){renderCast();home()}if(!S.demo&&NC&&nowS()-NC.t>660&&m%2==0){const o=NC.t;loadNow().then(n=>{if(n&&n.t!=o&&S.tab=='map'&&map&&mapReady&&!playing)loadFrames()})}}},5000);

/* ---------- forecast tab ---------- */
const pressed=(el,items,cur)=>{el.innerHTML=items.map(([v,n])=>`<button data-v="${v}" aria-pressed="${v==cur}">${esc(n)}</button>`).join('');const a=el.querySelector('[aria-pressed=true]'),x=el.parentElement;if(a&&x.classList.contains('x'))x.scrollLeft=Math.max(0,a.offsetLeft-60)};
const mark=(el,v)=>[...el.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));
const ORDER0=['mix',KNMI,AIFS,'meteoblue','ecmwf_ifs','dwd_icon_d2','dmi_harmonie_arome_europe','meteofrance_arome_france','dwd_icon_eu','ncep_gfs_global','dwd_icon_global','ukmo_global_deterministic_10km','ncep_hrrr_conus','cmc_gem_hrdps','ncep_nbm_conus','jma_msm'];
let order=store.get('order',ORDER0).filter(i=>M[i]);
function chips(){
 const l=order.filter(covers);if(!l.includes(S.model))l.unshift(S.model);
 pressed($('#mchips'),[...l.map(i=>[i,M[i].name]),['+',`All ${NMOD} models`],['~','Change order']],S.model)}
/* drag to reorder: the row follows the finger, its neighbours move when it passes them */
function orderList(){
 const row=(id,on)=>`<li data-id="${id}"><button class="grip" ${on?'':'hidden'} aria-label="Move ${esc(M[id].name)}, use arrow keys or drag"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 8h14M5 12h14M5 16h14"/></svg></button><span>${esc(M[id].name)}<small>${esc(M[id].org)}, ${M[id].res}${covers(id)?'':'. Not here'}</small></span><button class="pm" data-${on?'del':'add'}="${id}" aria-label="${on?'Hide':'Show'} ${esc(M[id].name)}">${on?'Hide':'Show'}</button></li>`;
 $('#olist').innerHTML=order.map(i=>row(i,1)).join('');$('#orest').innerHTML=MODELS.filter(m=>!order.includes(m.id)).map(m=>row(m.id,0)).join('')}
const saveOrder=()=>{order=[...$('#olist').children].map(l=>l.dataset.id);store.set('order',order);chips()};
$('#olist').addEventListener('pointerdown',e=>{const g=e.target.closest('.grip');if(!g)return;e.preventDefault();const li=g.closest('li'),ul=$('#olist'),box=$('#dorder');let y0=e.clientY,y=y0,raf;li.classList.add('drag');g.setPointerCapture(e.pointerId);
 const put=()=>{li.style.transform=`translateY(${y-y0}px)`;for(const sib of[li.previousElementSibling,li.nextElementSibling]){if(!sib)continue;const b=sib.getBoundingClientRect(),mid=b.top+b.height/2,up=sib==li.previousElementSibling,m=li.getBoundingClientRect(),c=m.top+m.height/2;if(up?c<mid:c>mid){ul.insertBefore(up?li:sib,up?sib:li);y0+=up?-b.height:b.height;li.style.transform=`translateY(${y-y0}px)`;break}}};
 const roll=()=>{const b=box.getBoundingClientRect(),s=y<b.top+70?-7:y>b.bottom-70?7:0;if(s){const q=box.scrollTop;box.scrollTop+=s;y0-=box.scrollTop-q;put()}raf=requestAnimationFrame(roll)};roll();
 const mv=v=>{y=v.clientY;put()},up=()=>{cancelAnimationFrame(raf);g.removeEventListener('pointermove',mv);li.classList.remove('drag');li.style.transform='';saveOrder()};g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up,{once:true});g.addEventListener('pointercancel',up,{once:true})});
$('#olist').addEventListener('keydown',e=>{const li=e.target.closest('.grip')?.closest('li');if(!li)return;const up=e.key=='ArrowUp',dn=e.key=='ArrowDown';if(!up&&!dn)return;e.preventDefault();const o=up?li.previousElementSibling:li.nextElementSibling;if(o){up?li.after(o):li.before(o);saveOrder();e.target.focus()}});
$('#dorder').addEventListener('click',e=>{const d=e.target.dataset;if(d.del&&order.length>1)order=order.filter(i=>i!=d.del);else if(d.add)order=[...order,d.add];else if('reset'in d)order=[...ORDER0];else return;store.set('order',order);orderList();chips()});
const at=(v,i)=>v?.[i];
const agg={inst:(v,i,n)=>at(v,i+Math.floor(n/2)),max:(v,i,n)=>{const a=v?.slice(i+1,i+n+1).filter(ok);return a?.length?Math.max(...a):null},peak:(v,i,n)=>{const a=v?.slice(i,i+n).filter(ok);return a?.length?Math.max(...a):null},sum:(v,i,n)=>{const a=v?.slice(i+1,i+n+1);return a?.length&&a.every(ok)?a.reduce((x,y)=>x+y,0):null},mean:(v,i,n)=>{const a=v?.slice(i+1,i+n+1).filter(ok);return a?.length?a.reduce((x,y)=>x+y,0)/a.length:null}};
const N0=v=>String(Math.round(v)),K1=v=>(v/1000).toFixed(1);
const ROW={
icon:['Weather','','weather_code','peak',null,null],
temp:['Temperature',tu,'temperature_2m','inst',T0,C.temp],feels:['Feels like',tu,'apparent_temperature','inst',T0,C.temp],dew:['Dew point',tu,'dew_point_2m','inst',T0,C.temp],wet:['Wet bulb',tu,'wet_bulb_temperature_2m','inst',T0,C.temp],hum:['Humidity','%','relative_humidity_2m','inst',N0,C.prob],
rain:['Rain & snow',pu,'precipitation','sum',P1,C.rain],prob:['Rain chance','%','precipitation_probability','max',N0,C.prob],rn:['Frontal rain',pu,'rain','sum',P1,C.rain],sh:['Showers',pu,'showers','sum',P1,C.rain],snow:['New snow','cm','snowfall','sum',v=>v<.05?'0':v.toFixed(1),C.snow],depth:['Snow depth','cm','snow_depth','inst',v=>N0(v*100),v=>C.snow(v*50)],
wind:['Wind',wu,'wind_speed_10m','inst',W0,C.wind],gust:['Gusts',wu,'wind_gusts_10m','max',W0,C.wind],dir:['Direction','from','wind_direction_10m','inst',arrow,null],bft:['Beaufort','','wind_speed_10m','inst',v=>String(bft(v)),C.wind],w120:['Wind 120 m',wu,'wind_speed_120m','inst',W0,C.wind],w850:['Wind 1.5 km',wu,'wind_speed_850hPa','inst',W0,C.wind],press:['Pressure','hPa','pressure_msl','inst',N0,null],
cloud:['Cloud','%','cloud_cover','inst',N0,C.cloud],low:['Low cloud','%','cloud_cover_low','inst',N0,C.cloud],mid:['Mid cloud','%','cloud_cover_mid','inst',N0,C.cloud],high:['High cloud','%','cloud_cover_high','inst',N0,C.cloud],vis:['Visibility','km','visibility','inst',v=>v>=10000?N0(v/1000):K1(v),v=>v<1000?[217,72,92]:v<4000?[243,224,107]:null],sun:['Sunshine','min','sunshine_duration','sum',v=>N0(v/60),v=>C.sun(v/60/S.step)],uv:['UV index','','uv_index','max',v=>v<.5?'0':N0(v),C.uv],rad:['Solar power','W/m²','shortwave_radiation','mean',N0,v=>C.sun(v/13)],et0:['Evaporation',pu,'et0_fao_evapotranspiration','sum',P1,null],soil:['Ground temp.',tu,'soil_temperature_0cm','inst',T0,C.temp],
cape:['CAPE','J/kg','cape','peak',N0,C.cape],li:['Lifted index','','lifted_index','inst',N0,v=>v<0?C.cape(-v*400):null],cin:['CIN','J/kg','convective_inhibition','inst',N0,null],frz:['0° level','km','freezing_level_height','inst',K1,null],pbl:['Mixing layer','km','boundary_layer_height','inst',K1,null],t850:['Temp. 850 hPa',tu,'temperature_850hPa','inst',T0,C.temp],t500:['Temp. 500 hPa',tu,'temperature_500hPa','inst',T0,C.temp],z500:['500 hPa hgt','dam','geopotential_height_500hPa','inst',v=>N0(v/10),null],
aqi:['Air quality','EU index','@european_aqi','inst',N0,C.aqi],pm25:['PM2.5','µg/m³','@pm2_5','inst',N0,v=>C.aqi(v*1.600)],pm10:['PM10','µg/m³','@pm10','inst',N0,v=>C.aqi(v)],no2:['NO₂','µg/m³','@nitrogen_dioxide','inst',N0,v=>C.aqi(v)],o3:['Ozone','µg/m³','@ozone','inst',N0,v=>C.aqi(v/2.500)],alder:['Alder','pollen/m³','@alder_pollen','inst',N0,C.pol],birch:['Birch','pollen/m³','@birch_pollen','inst',N0,C.pol],grass:['Grass','pollen/m³','@grass_pollen','inst',N0,C.pol],mug:['Mugwort','pollen/m³','@mugwort_pollen','inst',N0,C.pol],olive:['Olive','pollen/m³','@olive_pollen','inst',N0,C.pol],rag:['Ragweed','pollen/m³','@ragweed_pollen','inst',N0,C.pol],
wave:['Wave height','m','~wave_height','inst',v=>v.toFixed(1),C.wave],wper:['Wave period','s','~wave_period','inst',N0,null],wdir:['Waves from','','~wave_direction','inst',arrow,null],sst:['Water temp.',tu,'~sea_surface_temperature','inst',T0,C.temp]};
const PROF={main:['Overview','icon temp feels rain prob snow wind gust dir cloud sun uv'],rain:['Rain','icon rain prob rn sh snow depth frz hum cape'],wind:['Wind','wind gust dir bft w120 w850 press'],sky:['Sky','icon cloud low mid high vis sun rad uv et0'],temp:['Temperature','icon temp feels dew wet hum soil t850'],storm:['Storm & upper air','icon cape li cin frz pbl t850 t500 z500 w850'],air:['Air & pollen','aqi pm25 pm10 no2 o3 alder birch grass mug olive rag'],sea:['Sea','wave wper wdir sst wind gust dir'],all:['Everything','']};
PROF.all[1]=[...new Set(Object.values(PROF).flatMap(p=>p[1].split(' ')).filter(Boolean))].join(' ');
function profs(){if(S.prof=='sea'&&!SEA)S.prof='main';pressed($('#profs'),Object.entries(PROF).filter(([k])=>k!='sea'||SEA).map(([k,v])=>[k,v[0]]),S.prof)}
const shift=(src,v)=>{const a=src?.[v];if(!a)return;const k=Math.round((F.hourly.time[0]-src.time[0])/H);return F.hourly.time.map((_,i)=>a[i+k]??null)};
const ser=v=>v[0]=='@'?shift(AIR,v.slice(1)):v[0]=='~'?shift(SEA,v.slice(1)):F.hourly[v];
function range(){const t=F.hourly.time,h=F.hourly;let n=t.length;while(n>1&&!ok(h.temperature_2m?.[n-1])&&!ok(h.precipitation?.[n-1]))n--;const c=t.findIndex(x=>x>nowS()-H);const hh=L(t[Math.max(0,c)]).getUTCHours();return{i0:Math.max(0,Math.max(0,c)-hh%S.step),n}}
function table(){
 const{i0,n}=range(),t=F.hourly.time,st=S.step,cols=[];for(let i=i0;i<n;i+=st)cols.push(i);
 const day=F.hourly.is_day,rows=PROF[S.prof][1].split(' ').map(k=>[k,ROW[k],ser(ROW[k][2])]),has=rows.filter(r=>r[2]?.slice(i0).some(ok)),miss=rows.filter(r=>!has.includes(r));
 let dh='',hh='',c=0;while(c<cols.length){const d=dayNo(t[cols[c]]);let e=c;while(e<cols.length&&dayNo(t[cols[e]])==d)e++;dh+=`<th colspan="${e-c}" data-d="${d}"><span>${e-c>2?dfull(t[cols[c]]):wd(t[cols[c]])}</span></th>`;c=e}
 const cls=i=>[L(t[i]).getUTCHours()<st&&i!=i0?'d':'',day?.[i+Math.floor(st/2)]===0?'n':''].join(' ').trim();
 const K=cols.map(cls);
 cols.forEach((i,j)=>hh+=`<th class="${K[j]}">${p2(L(t[i]).getUTCHours())}</th>`);
 const body=has.map(([k,r,v])=>`<tr class="${k=='icon'?'im':k=='dir'||k=='wdir'?'ar':''}">${cols.map((i,j)=>{const x=agg[r[3]](v,i,st);if(k=='icon')return`<td class="${K[j]}">${icon(x,day?day[i+Math.floor(st/2)]:1)}</td>`;if(!ok(x))return`<td class="${K[j]}"></td>`;const s=r[5]?cell(r[5](x)):'';return`<td class="${K[j]}"${s?` style="${s}"`:''}>${r[4](x)}</td>`}).join('')}</tr>`).join('');
 const keep=$('#tsc').scrollLeft;
 $('#lab').innerHTML='<div class="h0"></div><div class="h1"></div>'+has.map(([k,r])=>{const u=typeof r[1]=='function'?r[1]():r[1];return`<div class="${k=='icon'?'hi':''}">${r[0]}${u?`<small>${u}</small>`:''}</div>`}).join('');
 $('#tsc').innerHTML=`<table><thead><tr class="dh">${dh}</tr><tr class="hh">${hh}</tr></thead><tbody>${body}</tbody></table>`;$('#tsc').scrollLeft=keep;
 const m=M[S.model];$('#minfo').textContent=(F.note||`${m.name}: ${m.org}, ${m.res}.`)+` Reaches ${dfull(t[n-1])}.`+(miss.length?` Not in this ${['air','sea'].includes(S.prof)?'area':'model'}: ${miss.map(r=>r[1][0].toLowerCase()).join(', ')}.`:'')}
function dayStats(h,d){const ix=h.time.map((t,i)=>i).filter(i=>dayNo(h.time[i])==d),g=(v,f)=>{const a=ix.map(i=>h[v]?.[i]).filter(ok);return a.length>=ix.length*.85&&a.length?f(a):null};
 const px=h.time.map((t,i)=>i).filter(i=>dayNo(h.time[i]-1)==d),pa=px.map(i=>h.precipitation?.[i]).filter(ok);
 return{max:g('temperature_2m',a=>Math.max(...a)),min:g('temperature_2m',a=>Math.min(...a)),gust:g('wind_gusts_10m',a=>Math.max(...a)),cloud:g('cloud_cover',a=>a.reduce((x,y)=>x+y)/a.length),rain:pa.length>=20?pa.reduce((x,y)=>x+y,0):null}}
const dayCode=d=>{const h=F.hourly,a=h.time.map((t,i)=>i).filter(i=>dayNo(h.time[i])==d&&L(h.time[i]).getUTCHours()>=8&&L(h.time[i]).getUTCHours()<=20).map(i=>h.weather_code?.[i]).filter(ok);if(!a.length)return null;const w=a.filter(c=>c>=50);return w.length>=3?Math.max(...w):a.sort((x,y)=>x-y)[a.length>>1]};
function days(){
 const h=F.hourly,ds=[...new Set(h.time.map(dayNo))],code=dayCode;
 $('#days').innerHTML=ds.map(d=>{const s=dayStats(h,d),t=d*D-off;if(s.max==null&&s.rain==null)return'';return`<button data-d="${d}">${dlab(t)=='Tomorrow'?wd(t):dlab(t)} ${L(t).getUTCDate()}${icon(code(d),1)}<b>${s.max==null?'–':T0(s.max)}</b> ${s.min==null?'':T0(s.min)}<span class="mm" style="${s.rain>=.05?cell(C.rain(s.rain/3)):''}">${s.rain==null?'–':P1(s.rain)+' '+pu()}</span></button>`}).join('')}
function alertList(){
 const h=F.hourly,i0=Math.max(0,h.time.findIndex(t=>t>nowS()-H)),out=[];
 const find=(v,bad,pick)=>{let b=-1;h[v]?.forEach((x,i)=>{if(i>=i0&&ok(x)&&bad(x,i)&&(b<0||pick(x,h[v][b])))b=i});return b};
 const add=(n,i,f)=>{if(i>=0)out.push([h.time[i],n,f(i)])},when=i=>`${dlab(h.time[i])} ${hm(h.time[i])}`,gt=(a,b)=>a>b;
 add('Thunder',h.weather_code?.findIndex((c,i)=>i>=i0&&c>=95)??-1,i=>`Possible from ${when(i)}`);
 add('Strong gusts',find('wind_gusts_10m',x=>x>=17.200,gt),i=>`Up to ${W0(h.wind_gusts_10m[i])} ${wu()}, ${when(i)}`);
 add('Heavy rain',find('precipitation',x=>x>=5,gt),i=>`${P1(h.precipitation[i])} ${pu()} in an hour, ${when(i)}`);
 let w=[0,-1];for(let i=i0+24;i<h.time.length;i++){const a=h.precipitation?.slice(i-23,i+1);if(a?.every(ok)){const s=a.reduce((x,y)=>x+y,0);if(s>w[0])w=[s,i]}}if(w[0]>=20)add('Wet 24 hours',w[1],i=>`${P1(w[0])} ${pu()} in the day up to ${when(i)}`);
 add('Snow',h.snowfall?.findIndex((x,i)=>i>=i0&&x>=.1)??-1,i=>`From ${when(i)}`);
 add('Ice on roads',h.precipitation?.findIndex((x,i)=>i>=i0&&([56,57,66,67].includes(h.weather_code?.[i])||(x>=.1&&(h.soil_temperature_0cm?.[i]??9)<=0)))??-1,i=>`Rain on frozen ground, ${when(i)}`);
 add('Frost',find('temperature_2m',x=>x<=0,(a,b)=>a<b),i=>`Down to ${T0(h.temperature_2m[i])}, ${when(i)}`);
 add('Heat',find('temperature_2m',x=>x>=30,gt),i=>`Up to ${T0(h.temperature_2m[i])}, ${when(i)}`);
 add('Dense fog',h.visibility?.findIndex((x,i)=>i>=i0&&ok(x)&&x<500)??-1,i=>`Under 500 m, ${when(i)}`);
 add('High UV',find('uv_index',x=>x>=6,gt),i=>`Index ${N0(h.uv_index[i])}, ${when(i)}`);
 return out.sort((a,b)=>a[0]-b[0])}
function alerts(){$('#alerts').innerHTML=alertList().map(a=>`<li><b>${a[1]}</b><span>${esc(a[2])}</span></li>`).join('')||'<li><span>Nothing out of the ordinary in this forecast.</span></li>'}
function sun(){
 const d=F.daily||{},g=(v,i=0)=>d[v]?.[i],ph=g('moon_phase');const len=(g('sunset')-g('sunrise'))||0,l1=(g('sunset',1)-g('sunrise',1))||0,df=Math.round((l1-len)/60);
 const nm=ph==null?'':['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'][Math.round(ph*8)%8];
 const it=[['Sunrise',g('sunrise')&&hm(g('sunrise'))],['Sunset',g('sunset')&&hm(g('sunset'))],['Daylight',len?`${Math.floor(len/H)} h ${Math.round(len%H/60)} min`:null],['Tomorrow',len&&l1?(df==0?'Same length':`${Math.abs(df)} min ${df>0?'longer':'shorter'}`):null],['Moonrise',g('moonrise')&&hm(g('moonrise'))],['Moonset',g('moonset')&&hm(g('moonset'))],['Moon',nm&&`${nm}, ${Math.round((1-Math.cos(ph*2*Math.PI))*50)}% lit`]];
 $('#sun').innerHTML=it.filter(x=>x[1]).map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')}
function renderFc(){home();chips();profs();mark($('#step'),S.step);mark($('#mrange'),S.mr);days();table();alerts();sun();meteogram()}

/* ---------- charts ---------- */
const css=n=>`var(--${n})`;
const nice=(a,b,n)=>{const s=(b-a)/n||1,p=10**Math.floor(Math.log10(s)),f=s/p,q=(f<1.500?1:f<3?2:f<7?5:10)*p,o=[];for(let v=Math.ceil(a/q-1e-9)*q;v<=b+1e-9;v+=q)o.push(+v.toFixed(6));return o};
const path=(xs,ys)=>{let d='',pen=0;for(let i=0;i<xs.length;i++){if(ys[i]==null||Number.isNaN(ys[i])){pen=0;continue}d+=(pen?'L':'M')+xs[i].toFixed(1)+' '+ys[i].toFixed(1);pen=1}return d};
const band=(xs,lo,hi)=>{const ix=xs.map((_,i)=>i).filter(i=>lo[i]!=null&&hi[i]!=null);return ix.length?'M'+ix.map(i=>xs[i].toFixed(1)+' '+hi[i].toFixed(1)).join('L')+'L'+ix.reverse().map(i=>xs[i].toFixed(1)+' '+lo[i].toFixed(1)).join('L')+'Z':''};
/* a stack of panels on one time axis; panels: {h,title,min,max,fmt,draw(X,Y)} */
function stack(el,t,panels,onAt){
 const W=el.clientWidth;if(!W)return;const l=38,r=6,iw=W-l-r,X=x=>l+(x-t[0])/(t.at(-1)-t[0])*iw;let y=0,s='',days=[];
 for(let x=(dayNo(t[0])+1)*D-off;x<t.at(-1);x+=D)days.push(x);
 const tot=panels.reduce((a,p)=>a+p.h+26,0)+22;
 const st=(t.at(-1)-t[0])/D;
 for(const p of panels){y+=22;const Y=v=>y+p.h-(v-p.min)/(p.max-p.min||1)*p.h;s+=`<text class="tt" x="0" y="${y-8}">${p.title}</text>`;
  if(!p.noaxis)for(const v of nice(p.min,p.max,p.n||3))s+=`<path d="M${l} ${Y(v)}H${W-r}" stroke="${css('line')}"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end">${p.fmt?p.fmt(v):v}</text>`;
  s+=days.map(d=>`<path d="M${X(d)} ${y}V${y+p.h}" stroke="${css('line')}" stroke-width="1.500"/>`).join('')+p.draw(X,Y,y,iw);y+=p.h+4}
 [t[0],...days].forEach((d,i,a)=>{const e=a[i+1]??t.at(-1),w=X(e)-X(d);if(w>30)s+=`<text x="${(X(d)+X(e))/2}" y="${y+15}" text-anchor="middle">${wd(d+60)}${w>58?' '+L(d+60).getUTCDate():''}</text>`});
 el.innerHTML=`<svg width="${W}" height="${tot}" role="img">${s}<path class="cur" d="" stroke="${css('ink')}" stroke-dasharray="3 3"/></svg>`;
 const mv=e=>{const x=e.clientX-el.getBoundingClientRect().left,tt=t[0]+(x-l)/iw*(t.at(-1)-t[0]);let i=t.findIndex(v=>v>=tt);if(i<0)i=t.length-1;if(i>0&&tt-t[i-1]<t[i]-tt)i--;el.querySelector('.cur').setAttribute('d',`M${X(t[i])} 20V${tot-20}`);onAt(i)};
 el.onpointermove=mv;el.onpointerdown=mv}
const ext=(arrs,pad=0,f=x=>x)=>{let a=1e9,b=-1e9;for(const r of arrs)for(const v of r||[])if(ok(v)){const x=f(v);if(x<a)a=x;if(x>b)b=x}return a>b?[0,1]:[a-pad,b+pad]};
function meteogram(){
 if(!F||S.tab!='fc')return;const h=F.hourly,i0=Math.max(0,h.time.findIndex(t=>t>nowS()-H)),{n}=range(),i1=Math.min(n,i0+S.mr*24+1),q=v=>(h[v]||[]).slice(i0,i1),t=q('time');if(t.length<3)return;
 const temp=q('temperature_2m'),dew=q('dew_point_2m'),fl=q('apparent_temperature'),pr=q('precipitation'),pb=q('precipitation_probability'),sn=q('snowfall'),w=q('wind_speed_10m'),g=q('wind_gusts_10m'),ps=q('pressure_msl');
 const xs=X=>t.map(X),ln=(X,Y,a,f,c,wd=2,ex='')=>`<path d="${path(xs(X),a.map(v=>ok(v)?Y(f(v)):null))}" fill="none" stroke="${c}" stroke-width="${wd}" stroke-linejoin="round" ${ex}/>`;
 const[ta,tb]=ext([temp,dew,fl],1,uT),pm=Math.max(uP(2),ext([pr],0,uP)[1]*1.100),[pa,pbx]=ext([ps],2),wm=ext([w,g],1,uW)[1];
 const P=[{h:118,title:`Temperature ${tu()}`,min:ta,max:tb,n:4,draw:(X,Y)=>(ta<uT(0)&&tb>uT(0)?`<path d="M38 ${Y(uT(0))}H${X(t.at(-1))}" stroke="${css('blue')}"/>`:'')+ln(X,Y,fl,uT,css('mute'),1.500,'stroke-dasharray="4 3"')+ln(X,Y,dew,uT,'#1fa58a')+ln(X,Y,temp,uT,'#e0523c',2.500)},
 {h:84,title:`Rain & snow, ${pu()} per hour`,min:0,max:pm,n:2,fmt:v=>S.u.p=='in'?v.toFixed(2):v,draw:(X,Y,y,iw)=>{const bw=Math.max(1.500,iw/t.length-.8);return(pb.some(ok)?`<path d="${path(xs(X),pb.map(v=>ok(v)?y+84-v/100*84:null))}" fill="none" stroke="${css('mute')}" stroke-width="1.500"/>`:'')+pr.map((v,i)=>i&&v>0?`<rect x="${X(t[i-1])+.4}" width="${bw}" y="${Y(uP(v))}" height="${y+84-Y(uP(v))}" fill="${sn[i]>0?'#8b7fe0':'#2f8fef'}"/>`:'').join('')}},
 {h:84,title:`Wind and gusts, ${wu()}`,min:0,max:wm,n:3,draw:(X,Y)=>`<path d="${band(xs(X),w.map(v=>ok(v)?Y(uW(v)):null),g.map(v=>ok(v)?Y(uW(v)):null))}" fill="#19b58f" opacity=".25"/>`+ln(X,Y,g,uW,'#19b58f',1.500)+ln(X,Y,w,uW,css('ink'))},
 {h:50,title:'Cloud: high, middle, low',min:0,max:1,noaxis:1,draw:(X,Y,y,iw)=>['high','mid','low'].map((k,j)=>q('cloud_cover_'+k).map((v,i)=>v>3?`<rect x="${X(t[i])}" y="${y+j*17}" width="${Math.max(0,Math.min(iw/t.length+.6,X(t.at(-1))-X(t[i])))}" height="15" fill="${css('mute')}" opacity="${(v/100*.8).toFixed(2)}"/>`:'').join('')).join('')},
 {h:66,title:'Pressure, hPa',min:pa,max:pbx,n:2,draw:(X,Y)=>ln(X,Y,ps,x=>x,css('blue'))}].filter((p,i)=>i!=4||ps.some(ok));
 const rd=i=>$('#mread').innerHTML=`<b>${dlab(t[i])} ${hm(t[i])}</b> &nbsp;<i class="key" style="background:#e0523c"></i>${ok(temp[i])?T0(temp[i]):'–'} <i class="key" style="background:#1fa58a;margin-left:8px"></i>dew ${ok(dew[i])?T0(dew[i]):'–'}, feels ${ok(fl[i])?T0(fl[i]):'–'}<br><i class="key" style="background:#2f8fef"></i>${ok(pr[i])?P1(pr[i]):'–'} ${pu()}${ok(pb[i])?`, chance ${N0(pb[i])}%`:''} <i class="key" style="background:#19b58f;margin-left:8px"></i>${ok(w[i])?W0(w[i]):'–'}, gusts ${ok(g[i])?W0(g[i]):'–'} ${wu()}`;
 stack($('#meteo'),t,P,rd);rd(0)}

/* ---------- compare tab ---------- */
const CV='temperature_2m,precipitation,wind_gusts_10m,wind_speed_10m,cloud_cover',CMET={rain:['Rain','precipitation',P1,v=>C.rain(v/3),pu],max:['High','temperature_2m',T0,C.temp,tu],min:['Low','temperature_2m',T0,C.temp,tu],gust:['Gusts','wind_gusts_10m',W0,C.wind,wu],cloud:['Cloud','cloud_cover',N0,C.cloud,()=>'%']};
async function loadCmp(){
 const g=gen,a=S.spot.lat,o=S.spot.lon;$('#cheat').innerHTML='<p class="load">Asking every model…</p>';$('#cchart').innerHTML='';$('#cread').innerHTML='';$('#cmps').textContent='';
 const sets=Object.keys(REG).filter(r=>inReg(r,a,o)).map(r=>MODELS.filter(m=>m.reg==r&&m.id!='mix'&&m.id!='meteoblue').map(m=>m.id));
 const by={};let time=null,err;
 await Promise.all(sets.map(async ids=>{const q=ids.includes('best_match')?ids:['best_match',...ids];try{const j=await get('fc',{...base(),forecast_days:10,hourly:CV,models:q.join()});if(g!=gen)return;time??=j.hourly.time;off=j.utc_offset_seconds;for(const m of q){const r={time:j.hourly.time};let any=0;for(const v of CV.split(',')){const c=col(j.hourly,v,m,q.length);if(c?.some(ok)){r[v]=c;any=1}}if(any&&!by[m])by[m]=r}}catch(e){err=e}}));
 if(g!=gen)return;if(!time){$('#cheat').innerHTML='';return fail(err)}
 if(mbKey()&&!S.demo)try{by.meteoblue=onTime(await mbGet(),time)}catch(e){console.warn(e)}
 if(g!=gen)return;by.mix={time,...blend(time,(v,x)=>by[x]?.[v],inNL()&&by[KNMI]?KNMI:null,CV.split(',')).hourly};
 CMP={time,by,ids:MODELS.map(m=>m.id).filter(i=>by[i])};renderCmp();if(err)$('#cmps').textContent+=' Some models did not answer; reload to try again.';loadRuns()}
const quant=(a,q)=>{const s=a.filter(ok).sort((x,y)=>x-y);if(!s.length)return null;const p=(s.length-1)*q,i=Math.floor(p);return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(p-i)};
function renderCmp(){
 if(!CMP)return;const{time,by,ids}=CMP,[nm,v,fmt,colr,un]=CMET[S.cm],real=ids.filter(i=>!BLEND.includes(i));pressed($('#cmet'),Object.entries(CMET).map(([k,x])=>[k,x[0]]),S.cm);mark($('#cview'),S.cv);
 const i0=Math.max(0,time.findIndex(t=>t>nowS()-H)),t=time.slice(i0),rainy=S.cm=='rain';
 const conv={rain:uP,max:uT,min:uT,gust:uW,cloud:x=>x}[S.cm];
 const line=Object.fromEntries(ids.map(id=>{const a=by[id][v]?.slice(i0);if(!a)return[id,null];if(!rainy)return[id,a];let s=0,dead=0;return[id,a.map((x,i)=>{if(i==0)return 0;if(dead||!ok(x)){dead=1;return null}return s+=x})]}).filter(x=>x[1]));
 const q=[.1,.5,.9].map(p=>t.map((_,i)=>{const a=real.map(id=>line[id]?.[i]).filter(ok);return a.length>=3?quant(a,p):null}));
 const hi=line[S.model]?S.model:null,[mn,mx]=ext(Object.values(line),0,conv);
 const xs=X=>t.map(X),yy=(Y,a)=>a.map(x=>ok(x)?Y(conv(x)):null);
 stack($('#cchart'),t,[{h:200,title:rainy?`Total rain from now, ${pu()}`:`${S.cm=='max'||S.cm=='min'?'Temperature':nm}, ${un()}`,min:rainy?0:mn,max:Math.max(mx,rainy?uP(2):mn+1),n:4,fmt:x=>S.u.p=='in'&&rainy?x.toFixed(1):x,draw:(X,Y)=>`<path d="${band(xs(X),yy(Y,q[0]),yy(Y,q[2]))}" fill="${css('blue')}" opacity=".16"/>`+real.map(id=>line[id]?`<path d="${path(xs(X),yy(Y,line[id]))}" fill="none" stroke="${css('mute')}" opacity=".45"/>`:'').join('')+`<path d="${path(xs(X),yy(Y,q[1]))}" fill="none" stroke="${css('blue')}" stroke-width="2.500"/>`+(hi?`<path d="${path(xs(X),yy(Y,line[hi]))}" fill="none" stroke="#e0523c" stroke-width="2.500"/>`:'')}],rd);
 function rd(i){const f=x=>ok(x)?fmt(x):'–',n=real.filter(id=>ok(line[id]?.[i])).length;$('#cread').innerHTML=`<b>${dlab(t[i])} ${hm(t[i])}</b>, ${n} models<br><i class="key" style="background:${css('blue')}"></i>middle ${f(q[1][i])}, most between ${f(q[0][i])} and ${f(q[2][i])}${hi?` <i class="key" style="background:#e0523c;margin-left:8px"></i>${esc(M[hi].name)} ${f(line[hi][i])}`:''}`}
 rd(Math.min(24,t.length-1));
 /* heat table */
 const ds=[...new Set(time.map(dayNo))],per=S.cv=='d',cols=per?ds:t.slice(0,48).map((_,i)=>i+i0);
 const val=(id,c)=>per?dayStats(by[id],c)[S.cm]:by[id][v]?.[c+(rainy||S.cm=='gust'?1:0)];
 const vals=Object.fromEntries(ids.map(id=>[id,cols.map(c=>val(id,c))]));
 const td=x=>ok(x)?`<td style="${cell(rainy?(x>=.05?(per?colr(x):C.rain(x)):null):colr(x))}">${fmt(x)}</td>`:'<td class="o">–</td>';
 const thr=.95,rowsum=rainy?`<tr class="sum"><th class="name">${per?`Models ≥ ${P1(1)} ${pu()}`:'Models with rain'}</th>${cols.map((_,j)=>{const a=real.map(id=>vals[id][j]).filter(ok),k=a.filter(x=>x>=(per?thr:.1)).length;return a.length?`<td style="${cell(C.prob(k/a.length*100))}">${k}/${a.length}</td>`:'<td class="o">–</td>'}).join('')}</tr>`:'';
 let body='';for(const r in REG){const l=ids.filter(i=>M[i].reg==r&&by[i][v]);if(l.length)body+=`<tr class="grp"><th class="name">${REG[r]}</th></tr>`+l.map(id=>`<tr class="${id==S.model?'sel':''}"><th class="name"><button data-m="${id}">${esc(M[id].name)}<small>${M[id].res}</small></button></th>${vals[id].map(td).join('')}</tr>`).join('')}
 const keep=$('#cheat').scrollLeft;
 $('#cheat').innerHTML=`<table class="heat ${per?'':'h'}"><thead><tr><th class="name">${nm}, ${un()}</th>${cols.map(c=>per?`<th>${dlab(c*D-off)=='Tomorrow'?wd(c*D-off):dlab(c*D-off)}<br>${L(c*D-off).getUTCDate()}</th>`:`<th>${L(time[c]).getUTCHours()%6==0||c==i0?wd(time[c])+'<br>':'<br>'}${p2(L(time[c]).getUTCHours())}</th>`).join('')}</tr></thead><tbody>${rowsum}<tr class="sum"><th class="name">Middle value</th>${cols.map((_,j)=>td(quant(real.map(id=>vals[id][j]),.5))).join('')}</tr>${body}</tbody></table>`;$('#cheat').scrollLeft=keep;
 /* headline: first day where models split */
 $('#cmps').textContent=`${real.length} of ${NMOD} models cover ${S.spot.name}. The rest are out of range${mbKey()?'':', or need a key (meteoblue)'}.`;
 const sp=ds.slice(0,8).map(d=>{const a=real.map(id=>dayStats(by[id],d).rain).filter(ok);return{d,n:a.length,k:a.filter(x=>x>=thr).length}}).filter(x=>x.n>4),bad=sp.find(x=>x.k/x.n>.25&&x.k/x.n<.75);
 $('#cmph').textContent=!sp.length?'Every model, side by side':bad?`Models split on rain ${dlab(bad.d*D-off)=='Today'?'today':dlab(bad.d*D-off)=='Tomorrow'?'tomorrow':'on '+dfull(bad.d*D-off)}: ${bad.k} of ${bad.n} say yes`:`Models agree on wet and dry days up to ${dfull(sp.at(-1).d*D-off)}`}
async function loadRuns(){
 const g=gen,pickRun=()=>BLEND.includes(S.model)||S.model=='meteoblue'?'ecmwf_ifs':S.model,m=pickRun(),el=$('#runs');el.innerHTML='<p class="load">Fetching earlier runs…</p>';$('#runs-s').textContent=`Rain per day in the last runs of ${M[m].name}, newest first. Numbers that keep changing down a column mean low confidence.`;
 const t0=Math.floor(nowS()/(12*H))*12*H,runs=[0,1,2,3,4,5,6].map(i=>t0-i*12*H),iso=t=>new Date(t*1000).toISOString().slice(0,16);
 const res=(await Promise.all(runs.map(r=>get('run',{...loc(),timeformat:'unixtime',hourly:'temperature_2m,precipitation',models:m,run:iso(r),forecast_days:10}).then(j=>({r,h:j.hourly})).catch(()=>null)))).filter(x=>x?.h?.precipitation?.some(ok));
 if(g!=gen||m!=pickRun())return;
 if(res.length<2){el.innerHTML=`<p class="mute">Earlier runs of ${esc(M[m].name)} are not archived for this spot. Pick ECMWF IFS or GFS to see them.</p>`;return}
 const d0=dayNo(nowS()),ds=[0,1,2,3,4,5,6,7].map(i=>d0+i);
 el.innerHTML=`<table class="heat"><thead><tr><th class="name">Run</th>${ds.map(d=>`<th>${d==d0?'Today':wd(d*D-off)}<br>${L(d*D-off).getUTCDate()}</th>`).join('')}</tr></thead><tbody>${res.map(x=>`<tr><th class="name">${wd(x.r)} ${hm(x.r)}</th>${ds.map(d=>{const v=dayStats(x.h,d).rain;return ok(v)?`<td style="${v>=.05?cell(C.rain(v/3)):''}">${P1(v)}</td>`:'<td class="o">–</td>'}).join('')}</tr>`).join('')}</tbody></table>`}

/* ---------- ensemble tab ---------- */
async function loadEns(){
 const g=gen,a=S.spot.lat,o=S.spot.lon,av=ENS.filter(e=>!e[2]||(a>e[2][0]&&a<e[2][1]&&o>e[2][2]&&o<e[2][3]));if(S.ens!='pool'&&!av.some(e=>e[0]==S.ens))S.ens=ENS[0][0];
 pressed($('#echips'),[...av,['pool','All combined']],S.ens);ENSD=null;const el=$('#ebody'),want=S.ens;el.innerHTML='<p class="load">Loading every member…</p>';$('#ens-s').textContent='';
 try{const ids=want=='pool'?POOL:[want],js=await Promise.allSettled(ids.map(m=>get('ens',{...base(),forecast_days:15,hourly:'temperature_2m,precipitation,wind_speed_10m',models:m})));
  if(g!=gen||want!=S.ens)return;const good=js.filter(x=>x.status=='fulfilled').map(x=>x.value);if(!good.length)throw js[0].reason;
  off=good[0].utc_offset_seconds;const time=good[0].hourly.time,mem=v=>good.flatMap(j=>Object.keys(j.hourly).filter(k=>k==v||k.startsWith(v+'_member')).map(k=>j.hourly[k])).filter(x=>x.some(ok));
  ENSD={time,t:mem('temperature_2m'),p:mem('precipitation'),w:mem('wind_speed_10m'),n:good.length};if(!ENSD.t.length&&!ENSD.p.length)throw new Error('This ensemble does not cover the spot.');renderEns()
 }catch(e){if(g==gen&&want==S.ens){el.innerHTML=`<p class="load">${esc(e.message)}</p>`;if(e.net)fail(e)}}}
function renderEns(){
 const E=ENSD;if(!E)return;const i0=Math.max(0,E.time.findIndex(t=>t>nowS()-H));let n=E.time.length;while(n>i0+6&&!E.t.concat(E.p).some(m=>ok(m[n-1])))n--;
 const st=n-i0>100?3:1,ix=[];for(let i=i0;i<n;i+=st)ix.push(i);const t=ix.map(i=>E.time[i]);
 const Q=(mm)=>[.1,.25,.5,.75,.9].map(q=>ix.map(i=>{const a=mm.map(m=>m[i]).filter(ok);return a.length>4||(a.length>1&&mm.length<5)?quant(a,q):null}));
 const acc=E.p.map(m=>{let s=0,dead=0;return m.map((x,i)=>{if(i<=i0)return 0;if(dead||!ok(x)){dead=1;return null}return s+=x})});
 const qt=Q(E.t),qa=Q(acc);
 const bl=6,bl0=[];for(let i=i0;i+bl<n;i+=bl)bl0.push(i);
 const chance=bl0.map(i=>{const a=E.p.map(m=>{const s=m.slice(i+1,i+bl+1);return s.every(ok)?s.reduce((x,y)=>x+y,0):null}).filter(ok);return a.length?a.filter(x=>x>=.5).length/a.length*100:null});
 const mc=Math.max(E.t.length,E.p.length);
 const ds=[...new Set(E.time.map(dayNo))].filter(d=>d>=dayNo(nowS())),tot=(m,d)=>{const a=E.time.map((x,i)=>i).filter(i=>dayNo(E.time[i]-1)==d).map(i=>m[i]).filter(ok);return a.length>=20?a.reduce((x,y)=>x+y,0):null},hi=(m,d)=>{const a=E.time.map((x,i)=>i).filter(i=>dayNo(E.time[i])==d).map(i=>m[i]).filter(ok);return a.length>=20?Math.max(...a):null};
 const T=ds.map(d=>({d,r:E.p.map(m=>tot(m,d)).filter(ok),h:E.t.map(m=>hi(m,d)).filter(ok),w:E.w.map(m=>hi(m,d)).filter(ok)})).filter(x=>x.r.length||x.h.length);
 const pct=(a,x)=>a.length?a.filter(v=>v>=x).length/a.length*100:null;
 $('#ens-s').textContent=`${mc} versions of the forecast${S.ens=='pool'?` from ${E.n} ensembles`:''}, each started slightly differently. The wider the spread, the less certain the day.`;
 const row=(nm,f,c,fm)=>`<tr><th class="name">${nm}</th>${T.map(x=>{const v=f(x);return ok(v)?`<td style="${cell(c(v))}">${fm(v)}</td>`:'<td class="o">–</td>'}).join('')}</tr>`,pc=v=>Math.round(v)+'%';
 $('#ebody').innerHTML=`<div class="read" id="eread"></div><div class="meteo" id="echart"></div><div class="x" style="margin-top:16px"><table class="heat"><thead><tr><th class="name">Chance per day</th>${T.map(x=>`<th>${x.d==dayNo(nowS())?'Today':wd(x.d*D-off)}<br>${L(x.d*D-off).getUTCDate()}</th>`).join('')}</tr></thead><tbody>${[1,5,10,20].map(m=>row(`Rain ≥ ${S.u.p=='in'?P1(m):m} ${pu()}`,x=>pct(x.r,m-.05),C.prob,pc)).join('')}${row('Rain, middle',x=>quant(x.r,.5),v=>v>=.05?C.rain(v/3):null,P1)}${row('Rain, 1 in 10',x=>quant(x.r,.9),v=>v>=.05?C.rain(v/3):null,P1)}${row('High, cold side',x=>quant(x.h,.1),C.temp,T0)}${row('High, middle',x=>quant(x.h,.5),C.temp,T0)}${row('High, warm side',x=>quant(x.h,.9),C.temp,T0)}${row('Below freezing',x=>{const a=E.t.map(m=>{const b=E.time.map((_,i)=>i).filter(i=>dayNo(E.time[i])==x.d).map(i=>m[i]).filter(ok);return b.length>=20?Math.min(...b):null}).filter(ok);return a.length?a.filter(v=>v<=0).length/a.length*100:null},C.prob,pc)}${row(`Wind, middle`,x=>quant(x.w,.5),C.wind,W0)}${row('Wind, 1 in 10',x=>quant(x.w,.9),C.wind,W0)}</tbody></table></div>`;
 const fan=(q,f,c,mm)=>(X,Y)=>{const xs=t.map(X),yy=a=>a.map(v=>ok(v)?Y(f(v)):null);return(mm.length<70?mm.map(m=>`<path d="${path(xs,yy(ix.map(i=>m[i])))}" fill="none" stroke="${c}" opacity=".18"/>`).join(''):'')+`<path d="${band(xs,yy(q[0]),yy(q[4]))}" fill="${c}" opacity=".18"/><path d="${band(xs,yy(q[1]),yy(q[3]))}" fill="${c}" opacity=".3"/><path d="${path(xs,yy(q[2]))}" fill="none" stroke="${c}" stroke-width="2.500"/>`};
 const[a,b]=ext(E.t.length<70?E.t.map(m=>m.slice(i0,n)):[qt[0],qt[4]],1,uT),am=Math.max(uP(4),ext([qa[4]],0,uP)[1]*1.150);
 const rd=i=>{const c=chance[Math.min(chance.length-1,Math.floor((ix[i]-i0)/bl))];$('#eread').innerHTML=`<b>${dlab(t[i])} ${hm(t[i])}</b> &nbsp;<i class="key" style="background:#e0523c"></i>${ok(qt[2][i])?`${T0(qt[2][i])}, likely ${T0(qt[0][i])} to ${T0(qt[4][i])}`:'–'}<br><i class="key" style="background:#2f8fef"></i>rain chance ${ok(c)?Math.round(c)+'%':'–'}, total so far ${ok(qa[2][i])?`${P1(qa[0][i])} to ${P1(qa[4][i])} ${pu()}`:'–'}`};
 stack($('#echart'),t,[{h:150,title:`Temperature ${tu()}`,min:a,max:b,n:4,draw:fan(qt,uT,'#e0523c',E.t)},{h:90,title:`Chance of ${S.u.p=='in'?'0.02 in':'0.5 mm'} or more per 6 hours`,min:0,max:100,n:2,fmt:v=>v+'%',draw:(X,Y,y)=>bl0.map((i,j)=>{const c=chance[j],x0=X(E.time[i]),x1=X(Math.min(E.time[i+bl],t.at(-1)));return ok(c)&&x1>x0?`<rect x="${x0+.5}" width="${Math.max(1,x1-x0-1)}" y="${Y(c)}" height="${y+90-Y(c)}" fill="#2f8fef"/>`:''}).join('')},{h:120,title:`Total rain from now, ${pu()}`,min:0,max:am,n:3,fmt:v=>S.u.p=='in'?v.toFixed(1):v,draw:(X,Y)=>fan(qa,uP,'#1fa58a',[])(X,Y)}],rd);rd(Math.min(8,t.length-1))}

/* ---------- sounding ---------- */
const LV=[1000,975,950,925,900,850,800,700,600,500,400,300,250,200,150,100];
const es=T=>6.112*Math.exp(17.67*T/(T+243.500)),mixr=(p,e)=>.622*e/(p-e),dewOf=(T,rh)=>{const l=Math.log(Math.max(rh,1)/100*es(T)/6.112);return 243.500*l/(17.67-l)};
async function loadSnd(){
 const g=gen,sel=S.model,m=BLEND.includes(sel)||sel=='meteoblue'?'best_match':sel;$('#skew').innerHTML='<p class="load">Loading the upper air…</p>';$('#idx').innerHTML='';SND=null;
 const q=id=>get('fc',{...base(),forecast_days:3,models:id,hourly:LV.flatMap(p=>['temperature','relative_humidity','wind_speed','wind_direction'].map(v=>`${v}_${p}hPa`)).join()+',temperature_2m,dew_point_2m,surface_pressure,cape,lifted_index,convective_inhibition,freezing_level_height'});
 try{let j=await q(m).catch(e=>{if(e.net)throw e;return null}),used=m;const good=j=>j&&LV.filter(p=>j.hourly[`temperature_${p}hPa`]?.some(ok)&&j.hourly[`relative_humidity_${p}hPa`]?.some(ok)).length>5;if(!good(j)){used='best_match';j=await q(used);if(!good(j)){used='ncep_gfs_global';j=await q(used)}}
  if(g!=gen||sel!=S.model)return;if(!good(j))throw new Error('No upper-air data here.');off=j.utc_offset_seconds;SND=j.hourly;$('#snd-s').textContent=(used!=m?`${M[m].name} publishes no full profile, so this is ${M[used].name}. `:`${M[used].name}. `)+'Red is temperature, green is dew point, dashed is a parcel lifted from the ground. Arrows show wind by height in '+wu()+'.';
  $('#sndr').max=SND.time.length-1;$('#sndr').value=Math.max(0,SND.time.findIndex(t=>t>nowS()-H));renderSnd()}catch(e){if(g==gen){$('#skew').innerHTML=`<p class="load">${esc(e.message)}</p>`;if(e.net)fail(e)}}}
function renderSnd(){
 const h=SND;if(!h)return;const i=+$('#sndr').value,el=$('#skew'),W=el.clientWidth;if(!W)return;$('#sndt').textContent=`${dlab(h.time[i])=='Tomorrow'?wd(h.time[i]):dlab(h.time[i])} ${hm(h.time[i])}`;
 const Hh=Math.min(560,W*1.150),l=38,r=46,b=26,iw=W-l-r,ih=Hh-b-8,p0=1050,p1=100,Yp=p=>8+Math.log(p/p1)/Math.log(p0/p1)*ih,Xt=(T,p)=>l+(T+35)/80*iw+(8+ih-Yp(p))*.62;
 const g=(v,p)=>h[`${v}_${p}hPa`]?.[i],ps=h.surface_pressure?.[i]??1013,pts=LV.filter(p=>p<=ps&&ok(g('temperature',p))).map(p=>({p,T:g('temperature',p),d:ok(g('relative_humidity',p))?dewOf(g('temperature',p),g('relative_humidity',p)):null,w:g('wind_speed',p),a:g('wind_direction',p)}));
 const T2=h.temperature_2m?.[i],d2=h.dew_point_2m?.[i];if(ok(T2)&&ok(d2)&&pts[0]?.p<ps-3)pts.unshift({p:ps,T:T2,d:Math.min(d2,T2)});
 if(pts.length<4){el.innerHTML='<p class="load">No profile for this hour.</p>';return}
 let s=`<defs><clipPath id="cp"><rect x="${l}" y="8" width="${iw}" height="${ih}"/></clipPath></defs><g clip-path="url(#cp)">`;
 for(let T=-100;T<=40;T+=10)s+=`<path d="M${Xt(T,p0)} ${Yp(p0)}L${Xt(T,p1)} ${Yp(p1)}" stroke="${T==0?css('blue'):css('line')}" stroke-width="${T==0?1.500:1}"/>`;
 for(let th=250;th<=420;th+=20){let d='';for(let p=p0;p>=p1;p-=25){const T=th*(p/1000)**.2857-273.150;d+=(d?'L':'M')+Xt(T,p).toFixed(1)+' '+Yp(p).toFixed(1)}s+=`<path d="${d}" fill="none" stroke="#e0a03c" opacity=".35"/>`}
 s+='</g>';for(const p of[1000,850,700,500,400,300,200,100])s+=`<path d="M${l} ${Yp(p)}H${l+iw}" stroke="${css('line')}"/><text x="${l-5}" y="${Yp(p)+4}" text-anchor="end">${p}</text>`;
 for(let T=-30;T<=40;T+=10){const x=Xt(T,p0);if(x>=l&&x<=l+iw)s+=`<text x="${x}" y="${8+ih+17}" text-anchor="middle">${Math.round(uT(T))}°</text>`}
 /* surface parcel: dry to the LCL, then pseudo-adiabatic */
 const s0=pts[0],Tk=s0.T+273.150,Dk=(s0.d??s0.T)+273.150,TL=1/(1/(Dk-56)+Math.log(Tk/Dk)/800)+56,pL=s0.p*(TL/Tk)**3.500;let T=s0.T,par=[[s0.p,T]];
 for(let p=s0.p;p>p1+5;p-=5){const q=p-5;if(q>=pL)T=Tk*(q/s0.p)**.2857-273.150;else{const K=T+273.150,rs=mixr(p,es(T)),dT=(287*K+2.501e6*rs)/(1004+(2.501e6**2*rs*.622)/(287*K*K))/p;T-=dT*5}par.push([q,T])}
 const seg=(a,c,w,x='')=>`<path d="M${a.map(([p,T])=>Xt(T,p).toFixed(1)+' '+Yp(p).toFixed(1)).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`;
 s+='<g clip-path="url(#cp)" stroke-linejoin="round">'+seg(par,css('ink'),1.500,'stroke-dasharray="5 4"')+seg(pts.filter(x=>x.d!=null).map(x=>[x.p,x.d]),'#1fa58a',3)+seg(pts.map(x=>[x.p,x.T]),'#e0523c',3)+'</g>';
 let ly=1e9;for(const x of pts)if(ok(x.w)&&ok(x.a)&&Yp(x.p)<ly-13){ly=Yp(x.p);s+=`<g transform="translate(${l+iw+13} ${ly}) rotate(${x.a+180})"><path d="M0-7 4 6 0 3-4 6z" fill="${css('ink')}"/></g><text x="${l+iw+23}" y="${ly+4}">${W0(x.w)}</text>`}
 el.innerHTML=`<svg width="${W}" height="${Hh}" role="img" aria-label="Skew-T diagram">${s}</svg>`;
 let fz=null;const z=p=>44330*(1-(p/1013.250)**.1903),z0=z(s0.p);
 const it=[['CAPE',ok(h.cape?.[i])?N0(h.cape[i])+' J/kg':null],['Lifted index',ok(h.lifted_index?.[i])?h.lifted_index[i].toFixed(1):null],['CIN',ok(h.convective_inhibition?.[i])?N0(h.convective_inhibition[i])+' J/kg':null],['Cloud base (lifted)',`${Math.round(Math.max(0,z(pL)-z0)/50)*50} m`],['0° level',ok(h.freezing_level_height?.[i])?Math.round(h.freezing_level_height[i]/10)*10+' m':null],];
 const c=h.cape?.[i];it.push(['Storm potential',!ok(c)?null:c<100?'Very low':c<500?'Low':c<1500?'Moderate':'High']);
 $('#idx').innerHTML=it.filter(x=>x[1]).map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')}

/* ---------- guide: how to read the data, and every model explained ---------- */
/* id: [covers, looks ahead, new run, native step, what it is, what to watch for]. Facts from Open-Meteo's and the services' own pages, Dec 2026. */
const GUIDE={
mix:['Everywhere','14 days here','With each model','1 hour','The app\'s own choice and its default. In the Netherlands it uses HARMONIE NL for the first 60 hours. After that, rain, temperature, humidity and cloud come from ECMWF AIFS, and wind and the rest from the Open-Meteo blend. Elsewhere it starts with AIFS straight away.','The hand-over after about 2.5 days can bring a small jump in rain.'],
meteoblue:['Everywhere','7 days','Fetched at most every 8 hours here','1 hour','A Swiss service that weighs 10 to 20 models against weather station measurements. Its learning step covers temperature, dew point and wind.','Needs your own key. Rain is not part of the learning step they describe.'],
best_match:['Everywhere','14 days here','With each model','1 hour','Open-Meteo\'s automatic pick: a detailed local model near you first, then global ones.','You can\'t see which model a number came from.'],
ecmwf_ifs:['World','15 days','Every 6 hours','1 hour, 3 after 90 h, 6 after 6 days','Europe\'s main model. It calculates the weather from the laws of physics and is widely seen as the best of its kind.','At 9 km it can\'t place single showers.'],
ecmwf_ifs025:['World','15 days','Every 6 hours','3 hours, 6 after 6 days','The same ECMWF model on a coarser grid. It is here for its upper-air data.','Prefer ECMWF IFS for weather at the ground.'],
ncep_gfs_global:['World','16 days','Every 6 hours','1 hour, 3 after 5 days','The main American model, and the one behind many free weather apps.','In Europe it usually scores a little below ECMWF. Good as a second opinion.'],
dwd_icon_global:['World','7.5 days','Every 6 hours','1 hour, 3 after 78 h','Germany\'s global model. A strong, independent check on ECMWF.','Single showers are too small for it.'],
ukmo_global_deterministic_10km:['World','7 days','Every 6 hours','1 hour, 3 after 54 h, 6 after 6 days','The British global model, among the best worldwide.','The free data arrives about 4 hours late.'],
meteofrance_arpege_world:['World','4 days','Every 6 hours','1 hour, 3 after 2 days','The French global model.','Coarse. In Europe use ARPEGE Europe.'],
cmc_gem_gdps:['World','10 days','Every 12 hours','3 hours','Canada\'s global model.','Only two runs a day, so it can lag behind the others.'],
jma_gsm:['World','11 days','Every 6 hours','6 hours','Japan\'s global model.','At 55 km it is the coarsest here. Use it for the broad pattern only.'],
cma_grapes_global:['World','10 days','Every 6 hours','3 hours','China\'s global model.','Mostly useful as one more vote.'],
ecmwf_aifs025_single:['World','15 days','Every 6 hours','6 hours','ECMWF\'s AI model. It learned from decades of past weather instead of calculating the physics. Its ensemble version beats the physics one on average for rain and temperature some days ahead.','It gives rain per 6 hours, so the exact hour isn\'t real. It is weaker on wind, and extremes are still an open question.'],
ncep_aigfs025:['World','16 days','Every 6 hours','6 hours','The American AI model.','Rain per 6 hours only. Cloud is estimated, and it never shows fog or thunder.'],
ncep_hgefs025_ensemble_mean:['World','10 days','Every 6 hours','6 hours','The average of many American runs, AI and physics together.','An average smooths out peaks: it shows light rain too often and heavy rain too rarely.'],
dwd_aicon_global_native:['World','7.5 days, 5 for some runs','Every 6 hours','3 hours','Germany\'s AI model, on the same grid as ICON Global.','It gives only the basics: temperature, humidity, pressure, rain and wind.'],
knmi_harmonie_arome_netherlands:['Netherlands and Belgium','2.5 days','Every hour','1 hour','The Dutch weather service\'s own detailed model. The first choice here for rain and temperature today and tomorrow.','It draws realistic showers, but can put them in the wrong town.'],
knmi_harmonie_arome_europe:['Central and northern Europe','2.5 days','Every hour','1 hour','The same family as HARMONIE NL over a much larger area.','Coarser at 5.5 km. In the Netherlands use HARMONIE NL.'],
dmi_harmonie_arome_europe:['Central and northern Europe','2.5 days','Every 3 hours','1 hour','A detailed model run together by several northern weather services and published by Denmark.','Closely related to KNMI\'s, so the two agreeing is not strong proof.'],
dwd_icon_d2:['Germany and its neighbours','2 days','Every 3 hours','1 hour','Germany\'s detailed model. A good independent check on HARMONIE.','Stops after 2 days. Past that, use ICON-EU.'],
dwd_icon_d2_ruc_native:['Germany and its neighbours','27 hours','Every hour','1 hour','ICON-D2 restarted every hour with the newest measurements. Made for showers in the coming hours.','No use beyond tomorrow.'],
dwd_icon_eu:['Europe','5 days','Every 3 hours','1 hour, 3 after 78 h','Germany\'s model for Europe. Nice middle ground between detail and reach.','Not fine enough for single showers.'],
meteofrance_arome_france_hd:['France and surroundings','2 days','Every 3 hours','1 hour','The most detailed French model.','Fewer kinds of data than AROME.'],
meteofrance_arome_france:['France and surroundings','2 days','Every 3 hours','1 hour','France\'s detailed model for showers and storms.','The Netherlands is near the northern edge of its area, where a model is weaker.'],
meteofrance_arpege_europe:['Europe','4 days','Every 6 hours','1 hour','The French model for Europe.','A useful extra vote for the next few days.'],
ukmo_uk_deterministic_2km:['UK and Ireland','2 days','Every hour','1 hour','Britain\'s detailed model.','The free data arrives about 4 hours late.'],
metno_nordic:['Nordic countries','2.5 days','Every hour','1 hour','Norway\'s forecast, corrected with recent measurements.','Only for the north.'],
meteoswiss_icon_ch1:['Alps','33 hours','Every 3 hours','1 hour','The Swiss 1 km model, made for mountains and valleys.','Short reach.'],
meteoswiss_icon_ch2:['Alps','5 days','Every 6 hours','1 hour','The Swiss 2 km model. Rare to see this much detail five days out.','Fine detail after day 2 is more guess than fact.'],
italia_meteo_arpae_icon_2i:['Italy and southern Europe','3 days','Every 12 hours','1 hour','Italy\'s detailed model. The one to pick in Sicily.','Only two runs a day.'],
geosphere_claef_austria:['Alps','2.5 days','Every 3 hours','1 hour','Austria\'s detailed model.','Only for the wider Alpine region.'],
chmi_aladin_central_europe_2km:['Central Europe','3 days','Every 6 hours','1 hour','The Czech model for Central Europe.','Best near the middle of its area.'],
chmi_aladin_cz_1km:['Czechia','3 days','Every 6 hours','1 hour','The Czech model at 1 km.','Only for Czechia.'],
ncep_hrrr_conus:['United States','18 hours, 48 for some runs','Every hour','1 hour','America\'s rapid model for storms.','Due to be replaced by RRFS.'],
ncep_rrfs_conus:['United States','3.5 days','Every 6 hours','1 hour','The newer American detailed model, meant to follow HRRR.','New, so less track record.'],
ncep_rrfs_north_america:['North America','3.5 days','Every 6 hours','1 hour','RRFS over the whole continent on a coarser grid.','Use the CONUS version inside the United States.'],
ncep_nbm_conus:['United States','11 days','Every hour','1 hour, 3 after 36 h, 6 after 8 days','Not a model but a statistical blend of many.','Smooths out extremes.'],
cmc_gem_rdps:['North America','3.5 days','Every 6 hours','1 hour','Canada\'s regional model.','For broad patterns, not single showers.'],
cmc_gem_hrdps:['Canada and the northern US','2 days','Every 6 hours','1 hour','Canada\'s detailed model.','Short reach.'],
cmc_gem_hrdps_west:['Western Canada','2 days','Every 12 hours','1 hour','A 1 km version for the mountains.','Experimental.'],
jma_msm:['Japan and Korea','4 days','Every 3 hours','1 hour','Japan\'s detailed model. The one to pick in Japan or South Korea.','Only for that area.']};
let gAll=false;
const HOWTO=[
['Which page for which question',`<dl class="gd"><dt>Will it rain in the next hour?</dt><dd><b>Home</b>. It uses the radar, which beats every model for about the first hour.</dd><dt>Today and tomorrow?</dt><dd><b>Forecast</b>, on Best match.</dd><dt>Can I trust it?</dt><dd><b>Models</b>. If most agree, yes. If they are split, it is still open.</dd><dt>Later than 4 days?</dt><dd><b>Certainty</b>. Look at chances, not at one number.</dd></dl>`],
['Reading the Models page',`<ol><li><b>Headline:</b> the first day on which the models disagree about rain.</li><li><b>Top row of the table:</b> how many models give 1 mm or more. Near all or near none is clear. Around half is a coin toss.</li><li><b>Middle value:</b> usually a better guess than any single model.</li><li><b>Shaded band in the chart:</b> where most models land. Narrow is sure, wide is unsure. The red line is the model you picked.</li><li><b>Earlier runs:</b> read down a column. A number that keeps changing is not to be trusted yet.</li></ol><p>Many models are related, so 20 out of 25 is less than 20 separate opinions.</p>`],
['Reading the Certainty page',`<p>One model is run many times, each from a slightly different start. That gives a range in place of one answer.</p><ul><li><b>Middle:</b> half of the runs are above it, half below.</li><li><b>1 in 10:</b> a bad case that still happens now and then.</li><li><b>Dark band:</b> half of the runs. <b>Light band:</b> 8 out of 10.</li><li><b>Chance of 5 mm or more:</b> the share of runs that give that much.</li></ul>`],
['How much rain is that?',`<table class="gt"><tr><th>mm per hour</th><th>What it feels like</th></tr><tr><td>under 0.2</td><td>Drizzle. Damp, no puddles</td></tr><tr><td>0.2 to 1</td><td>Light rain. You want a coat</td></tr><tr><td>1 to 5</td><td>Moderate. Wet without an umbrella</td></tr><tr><td>5 or more</td><td>Heavy. Wait inside if you can</td></tr></table><p>1 mm is one litre of water on each square metre. A 60% chance means it rains on 6 out of 10 days with a forecast like this. It says nothing about how long or how hard.</p>`],
['The less obvious rows',`<dl class="gd"><dt>Dew point</dt><dd>How moist the air is. Close to the temperature means fog or low cloud. Above 16° feels muggy.</dd><dt>Pressure</dt><dd>Falling fast means wind and rain are coming. High and steady means calm weather.</dd><dt>CAPE</dt><dd>Fuel for thunderstorms. Under 300 is little, above 1000 is a lot.</dd><dt>CIN</dt><dd>The lid on that fuel. A strong lid can stop storms altogether.</dd><dt>Lifted index</dt><dd>Below 0 the air is unstable. Below about -4 strong storms are possible.</dd><dt>0° level</dt><dd>The height where it freezes. Near the ground, rain can turn to snow.</dd><dt>Gusts</dt><dd>Short peaks of wind. These do the damage, not the average.</dd></dl>`],
['ECMWF IFS or AIFS?',`<p>Both come from the European weather centre.</p><table class="gt"><tr><th></th><th>IFS</th><th>AIFS</th></tr><tr><td>Works by</td><td>Calculating physics</td><td>AI, learned from past weather</td></tr><tr><td>Grid</td><td>9 km</td><td>25 km</td></tr><tr><td>Rain given per</td><td>Hour at first, then 3 and 6 hours</td><td>6 hours</td></tr><tr><td>Better for</td><td>Wind, local detail, timing</td><td>Rain and temperature some days ahead, on average</td></tr></table><p>If the two agree on a day, that is a good sign, because they work so differently. AIFS does start from the same ECMWF measurements, so they can still be wrong together.</p>`],
['Why models differ',`<ul><li><b>Grid:</b> the distance between points. A 2 km model can draw a shower, a 25 km model only a wet area.</li><li><b>Reach:</b> detailed models stop after 2 to 5 days. Beyond that only the global ones are left.</li><li><b>New run:</b> how often it starts again with fresh measurements.</li><li><b>Step:</b> how often it gives a value. With 6-hour steps the hours in between are filled in.</li></ul>`]];
function guide(open){
 const cov=i=>BLEND.includes(i)||i=='meteoblue'||(CMP?!!CMP.by[i]:covers(i)),card=m=>{const g=GUIDE[m.id];return g?`<details class="gm"><summary><span>${esc(m.name)}<small>${esc(m.org)}</small></span></summary><p>${g[4]}</p><dl class="gf"><dt>Covers</dt><dd>${g[0]}</dd><dt>Grid</dt><dd>${esc(m.res)}</dd><dt>Looks ahead</dt><dd>${g[1]}</dd><dt>New run</dt><dd>${g[2]}</dd><dt>Step</dt><dd>${g[3]}</dd></dl><p><b>Watch out:</b> ${g[5]}</p>${cov(m.id)?`<button class="btn q" data-use="${m.id}">Show in Forecast</button>`:`<p class="mute">Does not cover ${esc(S.spot.name)}.</p>`}</details>`:''};
 $('#guhow').innerHTML=HOWTO.map(([t,b],i)=>`<details class="gm"${open&&i==1?' open':''}><summary><span>${t}</span></summary>${b}</details>`).join('');
 mark($('#guall'),gAll?'all':'here');$('#gumod').innerHTML=Object.keys(REG).map(r=>{const l=MODELS.filter(m=>m.reg==r&&(gAll||cov(m.id)));return l.length?`<h3>${REG[r]}</h3>${l.map(card).join('')}`:''}).join('');
 $('#gunote').textContent=gAll?`All ${NMOD} models, and the 2 blends.`:CMP?`The ones that cover ${S.spot.name}.`:`The ones for this part of the world. Open the Models page once to narrow it down to ${S.spot.name}.`}
const openGuide=o=>{guide(o);$('#dset').close();$('#dguide').showModal();$('#dguide').scrollTop=0};

/* ---------- turbulence: an extra tab, off until it is switched on in the settings ---------- */
/* Ellrod index (TI2) = vertical wind shear x (deformation + convergence), from GFS winds at the point and 0.5 degrees around it. Published limits: 4, 8 and 12 (x 1e-7 per s2). */
const TL=[850,700,600,500,400,350,300,250,200,150],RAD=Math.PI/180,tbOn=()=>store.get('tb',false),zkm=p=>44.33*(1-(p/1013.250)**.1903);
let tbMode='flight',FL={from:null,to:null,...store.get('flt',{})},tbTok=0,TBD=null;
const TW=['Smooth','Light','Moderate','Strong'],TC=['light-dark(#d5eadb,#1f4031)','#f4d35e','#f0883e','#d43d3d'],tcls=v=>!ok(v)?-1:v<4?0:v<8?1:v<12?2:3;
const gcd=(a,b)=>12742*Math.asin(Math.sqrt(Math.min(1,Math.sin((b.lat-a.lat)*RAD/2)**2+Math.cos(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.sin((b.lon-a.lon)*RAD/2)**2)));
function gcp(a,b,f){const d=gcd(a,b)/6371;if(d<1e-6)return{lat:a.lat,lon:a.lon};const A=Math.sin((1-f)*d)/Math.sin(d),B=Math.sin(f*d)/Math.sin(d),v=p=>[Math.cos(p.lat*RAD)*Math.cos(p.lon*RAD),Math.cos(p.lat*RAD)*Math.sin(p.lon*RAD),Math.sin(p.lat*RAD)],m=v(a),n=v(b),[x,y,z]=[0,1,2].map(i=>A*m[i]+B*n[i]);return{lat:Math.atan2(z,Math.hypot(x,y))/RAD,lon:Math.atan2(y,x)/RAD}}
async function tbAir(pts,t0,t1){
 const L5=pts.flatMap(p=>{const la=Math.max(-85,Math.min(85,p.lat)),dx=.5/Math.cos(la*RAD),w=o=>((o+540)%360)-180;return[[la,p.lon],[la,w(p.lon+dx)],[la,w(p.lon-dx)],[la+.5,p.lon],[la-.5,p.lon]]}),iso=t=>new Date(t*1000).toISOString().slice(0,13)+':00';
 const q=m=>get('fc',{latitude:L5.map(x=>x[0].toFixed(2)).join(),longitude:L5.map(x=>x[1].toFixed(2)).join(),models:m,wind_speed_unit:'ms',timeformat:'unixtime',timezone:'GMT',start_hour:iso(t0),end_hour:iso(t1),hourly:TL.flatMap(p=>['wind_speed','wind_direction','temperature'].map(v=>`${v}_${p}hPa`)).join()+',surface_pressure,cape,precipitation,wind_gusts_10m'});
 const good=j=>Array.isArray(j)&&j.length==L5.length&&j[0].hourly?.wind_speed_300hPa?.some(ok);let j=await q('ncep_gfs_global').catch(e=>{if(e.net)throw e;return null});if(!good(j))j=await q('ecmwf_ifs025');if(!good(j))throw new Error('No upper-air forecast for this time. It reaches about 2 weeks ahead.');return j}
/* the index in each layer between two pressure levels, at one point and hour */
function tbCol(J,k,t){
 const S5=J.slice(k*5,k*5+5).map(x=>x.hourly),i=S5[0].time.reduce((b,x,n)=>Math.abs(x-t)<Math.abs(S5[0].time[b]-t)?n:b,0),ps=S5[0].surface_pressure?.[i]??1013,dx=2*.5*111200,out=[];
 const lv=TL.filter(p=>p<ps-10&&S5.every(h=>ok(h[`wind_speed_${p}hPa`]?.[i])&&ok(h[`wind_direction_${p}hPa`]?.[i]))&&ok(S5[0][`temperature_${p}hPa`]?.[i])),uv=(h,p)=>{const s=h[`wind_speed_${p}hPa`][i],d=h[`wind_direction_${p}hPa`][i]*RAD;return[-s*Math.sin(d),-s*Math.cos(d)]};
 for(let n=1;n<lv.length;n++){const a=lv[n-1],b=lv[n],W=S5.map(h=>{const x=uv(h,a),y=uv(h,b);return[(x[0]+y[0])/2,(x[1]+y[1])/2]}),lo=uv(S5[0],a),hi=uv(S5[0],b),Tm=(S5[0][`temperature_${a}hPa`][i]+S5[0][`temperature_${b}hPa`][i])/2+273.150,dz=29.270*Tm*Math.log(a/b);
  const ux=(W[1][0]-W[2][0])/dx,vx=(W[1][1]-W[2][1])/dx,uy=(W[3][0]-W[4][0])/dx,vy=(W[3][1]-W[4][1])/dx,sh=Math.hypot(hi[0]-lo[0],hi[1]-lo[1])/dz;out.push({a,b,v:Math.max(0,sh*(Math.hypot(vx+uy,ux-vy)-(ux+vy)))*1e7})}
 const h=S5[0];return{t,L:out,storm:(h.cape?.[i]??0)>=800&&(h.precipitation?.[i]??0)>=.3,gust:h.wind_gusts_10m?.[i]}}
const tbAt=(c,p)=>c.L.find(l=>p<=l.a&&p>=l.b)?.v??null;
const lhm=t=>new Date(t*1000).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),lday=t=>new Date(t*1000).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
function tbForm(){
 const v=FL.t&&FL.t>nowS()-3600?FL.t:(FL.t=Math.ceil(nowS()/3600)*3600+2*3600),z=new Date(v*1000),loc=new Date(z-z.getTimezoneOffset()*6e4).toISOString().slice(0,16);
 mark($('#tbm'),tbMode);$('#tbf').hidden=tbMode!='flight';for(const k of['from','to'])$('#tb-'+k).innerHTML=`<small>${k=='from'?'From':'To'}</small>${FL[k]?esc(FL[k].name):'Choose a city'}`;$('#tb-t').value=loc}
async function loadTb(){
 tbForm();const k=++tbTok,el=$('#tbo');TBD=null;
 if(tbMode=='flight'&&!(FL.from&&FL.to)){el.innerHTML='<p class="load">Choose where you fly from and to.</p>';return}
 if(tbMode=='flight'&&gcd(FL.from,FL.to)<80){el.innerHTML='<p class="load">These two places are too close together for a flight.</p>';return}
 el.innerHTML='<p class="load">Reading the winds up high…</p>';
 try{let xs,t0,t1,D=null;
  if(tbMode=='flight'){const km=gcd(FL.from,FL.to),hrs=km/820+.4,n=Math.max(6,Math.min(16,Math.ceil(km/150)));t0=FL.t;t1=t0+hrs*3600;const ps=Array.from({length:n+1},(_,i)=>gcp(FL.from,FL.to,i/n)),J=await tbAir(ps,t0-1800,t1+3600);xs=ps.map((_,i)=>tbCol(J,i,t0+(t1-t0)*i/n));
   /* climb and descent take 25 minutes, less on a short hop; cruise at 11 km, 9 km below 600 km */
   const up=Math.min(1500,(t1-t0)*.35),top=km<600?9:11;D={km,hrs,top,alt:t=>Math.max(.2,Math.min(top,(t-t0)/up*top,(t1-t)/up*top)),up}}
  else{t0=nowS();t1=t0+48*3600;const J=await tbAir([S.spot],t0-1800,t1);xs=Array.from({length:25},(_,i)=>tbCol(J,0,t0+i*7200))}
  if(k!=tbTok)return;if(!xs.some(x=>x.L.length))throw new Error('No upper-air forecast for this time.');TBD={xs,t0,t1,D};renderTb()
 }catch(e){if(k==tbTok)el.innerHTML=`<p class="load">${esc(e.message)}</p>`}}
function renderTb(){
 if(!TBD)return;const{xs,t0,t1,D}=TBD,el=$('#tbo'),pz=z=>1013.250*(1-z/44.330)**(1/.1903),badge=c=>c<0?'<span class="tbd">No data</span>':`<span class="tbd" style="background:${TC[c]};color:${c==3?'#fff':c?'#2a1a00':'light-dark(#174a2c,#c9efd7)'}">${TW[c]}</span>`;let head,sub,rows='';
 if(D){const n=xs.length-1,path=Array.from({length:61},(_,i)=>{const t=t0+(t1-t0)*i/60,z=D.alt(t);return{t,z,v:tbAt(xs[Math.round(i/60*n)],pz(z))}}),c=path.map(x=>tcls(x.v)),mx=Math.max(...c),bad=path.filter((x,i)=>c[i]>=1),seg=[];
  path.forEach((x,i)=>{if(c[i]==mx&&mx>0){const s=seg.at(-1);if(s&&i-s.i<=3){s.e=x.t;s.i=i}else seg.push({s:x.t,e:x.t,i})}});const storm=xs.filter(x=>x.storm);
  head=mx<=0?'A smooth flight':`${TW[mx]} turbulence possible`;const part=s=>s.e-s.s<300?'around '+lhm(s.s):`from ${lhm(s.s)} to ${lhm(s.e)}`,ls=seg.slice(0,3).map(part),txt=ls.length>1?ls.slice(0,-1).join(', ')+' and '+ls.at(-1):ls[0]||'';
  sub=mx<=0?'No rough clear air in the forecast along your route.':`${txt[0].toUpperCase()+txt.slice(1)}. In all, ${Math.max(1,Math.round(bad.length/61*100))}% of the flight is not smooth.`;if(storm.length)sub+=` Storm clouds possible around ${lhm(storm[0].t)}.`;
  const ph=(a,b)=>Math.max(-1,...path.filter(x=>x.t>=a&&x.t<=b).map(x=>tcls(x.v))),gc=g=>!ok(g)?-1:g<11?0:g<16?1:g<22?2:3,gw=(g)=>ok(g)?`gusts ${W0(g)} ${wu()} at the ground`:'';
  rows=[[`Take-off, ${esc(FL.from.name)}`,`${lhm(t0)}, ${gw(xs[0].gust)}`,gc(xs[0].gust)],['Climb',`to ${lhm(t0+D.up)}`,ph(t0,t0+D.up)],['Cruise',`at about ${D.top} km`,ph(t0+D.up,t1-D.up)],['Descent',`from ${lhm(t1-D.up)}`,ph(t1-D.up,t1)],[`Landing, ${esc(FL.to.name)}`,`about ${lhm(t1)}, ${gw(xs.at(-1).gust)}`,gc(xs.at(-1).gust)]].map(([a,b,c])=>`<li><span>${a}<small>${b}</small></span>${badge(c)}</li>`).join('')}
 else{let b=null;for(const x of xs)for(const l of x.L)if(l.b<=500&&(!b||l.v>b.v))b={...l,t:x.t};const c=tcls(b?.v);head=c<=0?'Calm air up high':`${TW[c]} turbulence possible`;sub=c<=0?`Nothing rough above ${esc(S.spot.name)} in the next 48 hours.`:`Roughest on ${lday(b.t)} around ${lhm(b.t)}, ${Math.round(zkm(b.a))} to ${Math.round(zkm(b.b))} km up.`}
 const W=el.clientWidth||360,Hh=250,l=34,b0=24,iw=W-l-6,ih=Hh-b0-8,Z=13.700,Y=z=>8+ih*(1-Math.min(z,Z)/Z),bw=iw/(xs.length-(D?1:0)),X=t=>l+(t-t0)/(t1-t0)*iw;let g='';
 xs.forEach((x,i)=>{const cx=X(D?x.t:t0+i*7200),a=Math.max(l,cx-(D?bw/2:0)),e=Math.min(l+iw,cx+(D?bw/2:bw));if(e<=a)return;for(const q of x.L)g+=`<rect x="${a.toFixed(1)}" width="${(e-a+.4).toFixed(1)}" y="${Y(zkm(q.b)).toFixed(1)}" height="${(Y(zkm(q.a))-Y(zkm(q.b))+.4).toFixed(1)}" style="fill:${TC[tcls(q.v)]}"/>`;if(x.storm)g+=`<path d="M${(a+e)/2+2} ${Hh-b0-30}l-7 12h5l-2 9 8-13h-5z" style="fill:var(--ink)"/>`});
 for(const z of[0,3,6,9,12])g+=`<path d="M${l} ${Y(z)}H${l+iw}" stroke="${css('ink')}" opacity=".14"/><text x="${l-6}" y="${Y(z)+4}" text-anchor="end">${z}</text>`;
 if(D){const P=Array.from({length:61},(_,i)=>{const t=t0+(t1-t0)*i/60;return`${X(t).toFixed(1)} ${Y(D.alt(t)).toFixed(1)}`}).join('L');g+=`<path d="M${P}" fill="none" stroke="${css('bg')}" stroke-width="6" stroke-linejoin="round"/><path d="M${P}" fill="none" stroke="${css('ink')}" stroke-width="2.500" stroke-linejoin="round"/>`}
 const nt=W<500?3:5;for(let i=0;i<=nt;i++){const t=t0+(t1-t0)*i/nt;g+=`<text x="${X(t)}" y="${Hh-6}" text-anchor="${i==0?'start':i==nt?'end':'middle'}">${D?lhm(t):new Date(t*1000).toLocaleDateString('en-GB',{weekday:'short'})+' '+lhm(t)}</text>`}
 const far=(t0-nowS())/86400;
 el.innerHTML=`<h2 class="tbh">${head}</h2><p>${sub}</p>${far>2?`<p class="mute" style="margin-top:6px">Your flight is ${Math.round(far)} days away. This can still change a lot, so look again the day before.</p>`:''}
 <div class="meteo"><svg width="${W}" height="${Hh}" role="img" aria-label="Turbulence by height and time. ${head}. ">${g}</svg></div>
 <p class="tbl2">${TW.map((w,i)=>`<span><i style="background:${TC[i]}"></i>${w}</span>`).join('')}</p><p class="mute">${D?`Height in km against time. The line is your flight: ${N0(D.km)} km, about ${Math.floor(D.hrs)} h ${String(Math.round(D.hrs%1*60)).padStart(2,'0')}.`:'Height in km against time, above your spot.'}</p>${rows?`<ul class="list tbr">${rows}</ul>`:''}
 <p class="mute" style="margin-top:14px">Worked out from GFS winds with the Ellrod index, which finds rough clear air. It can miss bumps over mountains and in clouds, and it doesn't know your real route or height. For curiosity, not for flight planning.</p>`}

/* ---------- rain map ---------- */
const S3='https://openmeteo.s3.amazonaws.com/data_spatial',CDN='https://cdn.jsdelivr.net/npm/';
const ML=store.get('cdnml',CDN+'maplibre-gl@6.20.0/dist/'),OML=store.get('cdnom',CDN+'@openmeteo/weather-map-layer@0.3.3/dist/');
let map=null,ml,om,frames=[],fi=0,playing=false,tok=0,marker,mapGen=0,mapM=store.get('mapM2','mix'),mapSet,firstSym,mapReady=false;
const PLAY='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.500v15l13-7.500z"/></svg>',PAUSE='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
$('#play').innerHTML=PLAY;
const ftxt=(b,s='')=>$('#ft').innerHTML=`<b>${esc(b)}</b>${esc(s)}`;
const mapModels=()=>MODELS.filter(m=>m.id=='mix'||(m.map&&covers(m.id)));
const local=()=>{const a=S.spot.lat,o=S.spot.lon;return a>49&&a<56&&o>0&&o<11.300?'knmi_harmonie_arome_netherlands':a>38&&a<53.500&&o>-8&&o<12?'meteofrance_arome_france':inReg('na',a,o)&&a>24&&a<50?'ncep_hrrr_conus':'ecmwf_ifs'};
async function openMap(){
 if(S.demo){ftxt('The map needs live data','Tap Go live above');return}
 if(!mapModels().some(m=>m.id==mapM))mapM='mix';
 mapChips();if(map){map.resize();return}
 try{const l=document.createElement('link');l.rel='stylesheet';l.href=ML+'maplibre-gl.css';document.head.append(l);
  [ml,om]=await Promise.all([import(ML+'maplibre-gl.mjs'),import(OML+'index.mjs')]);
 }catch(e){ftxt('The map could not load','Check your connection, then reopen this tab');return}
 if(map)return;
 const sc={type:'breakpoint',unit:'mm/h',breakpoints:[0],colors:[[214,235,255,0]]},cr=ramp(RAIN);
 for(const b of[.055,.1,.2,.3,.5,.75,1,1.500,2,3,4,5.500,7,9,12,16,20,30,40]){sc.breakpoints.push(b);sc.colors.push([...cr(b),b<.3?.55:b<1?.75:.88])}
 mapSet={...om.defaultOmProtocolSettings,colorScales:{...om.defaultOmProtocolSettings.colorScales,precipitation:sc}};
 ml.addProtocol('om',(p,a)=>om.omProtocol(p,a,mapSet));
 const dark=isDark();
 try{map=new ml.Map({container:'gl',style:store.get('style','https://tiles.openfreemap.org/styles/'+(dark?'dark':'positron')),center:[S.spot.lon,S.spot.lat],zoom:6.200,maxZoom:11,attributionControl:{compact:true},dragRotate:false,pitchWithRotate:false});}catch(e){console.warn(e);map=null;ftxt('This browser cannot draw the map','It needs WebGL, which is switched off or missing here');return}
 map.touchZoomRotate.disableRotation();map.addControl(new ml.NavigationControl({showCompass:false}),'bottom-right');
 map.on('error',e=>console.warn('map',e.error?.message||e));
 map.on('load',()=>{mapReady=true;firstSym=map.getStyle().layers.find(l=>l.type=='symbol')?.id;loadFrames()});
 map.on('click',tapMap);spotOnMap()}
function spotOnMap(){marker?.remove();marker=new ml.Marker({color:'#0c66d0'}).setLngLat([S.spot.lon,S.spot.lat]).addTo(map);map.jumpTo({center:[S.spot.lon,S.spot.lat]});if(!mapModels().some(m=>m.id==mapM)||mapM=='mix'){if(mapM!='mix')mapM='mix';if(mapReady)loadFrames()}mapChips()}
const mapChips=()=>pressed($('#mapchips'),mapModels().sort((a,b)=>(b.id=='mix')-(a.id=='mix')||(b.id==local())-(a.id==local())||(b.reg=='eu'||b.reg=='na'||b.reg=='as')-(a.reg=='eu'||a.reg=='na'||a.reg=='as')).map(m=>[m.id,m.name]),mapM);
async function loadFrames(){
 const g=++mapGen,m=M[mapM];stop();ftxt('Loading',m.name);
 for(const f of frames)if(f.k!='n')drop(f);frames=[];if(map.getLayer('nc'))map.setPaintProperty('nc','raster-opacity',0);
 const legs=mapM=='mix'?[local(),AIFS]:[mapM],[nc,...metas]=await Promise.all([NCP,...legs.map(x=>fetch(`${S3}/${M[x].map}/latest.json`).then(r=>r.ok?r.json():null).catch(()=>null))]);
 if(g!=mapGen)return;
 const rad=nc?.rad||await fetch('https://api.rainviewer.com/public/weather-maps.json').then(r=>r.json()).catch(()=>null);if(g!=mapGen)return;
 const rf=(rad?.radar?.past||[]).map(f=>({k:'r',t:f.time,id:'r'+f.time,url:`${rad.host}${f.path}/512/{z}/{x}/{y}/2/1_1.png`}));let mf=[],why='';
 legs.forEach((id,n)=>{const meta=metas[n];if(!meta?.variables?.includes('precipitation'))return;const run=meta.reference_time,d=new Date(run),dir=`${d.getUTCFullYear()}/${p2(d.getUTCMonth()+1)}/${p2(d.getUTCDate())}/${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}Z`,vt=meta.valid_times,from=Math.max(nowS(),mf.at(-1)?.t||0),to=nowS()+(legs.length>1&&!n?60*H:7*D);
  mf.push(...vt.map((v,i)=>({v,i,t:Date.parse(v)/1000})).filter(x=>x.i>0&&x.t>from&&x.t<to).map(x=>{const h=(x.t-Date.parse(vt[x.i-1])/1000)/H;return{k:'m',mid:id,t:x.t,h,id:'m'+x.t,run:Date.parse(run)/1000,url:`om://${S3}/${M[id].map}/${dir}/${x.v.slice(0,13)}${x.v.slice(14,16)}.om?variable=precipitation&delta_time_hours=${h}`}}))});
 if(!mf.length)why=`${m.name} has no rain map right now`;
 const nf=[];if(nc&&nc===NC){if(map.getSource('nc'))map.getSource('nc').setCoordinates(ncCorners());for(let t=Math.floor(nc.t/60)*60+60;t<=nowS()+3600;t+=60)nf.push({k:'n',t,id:'nc'})}
 frames=[...rf,...nf,...mf];if(!frames.length){ftxt('No rain map right now',why||'Try another model');$('#fr').max=0;return}
 const live=nf.findIndex(f=>f.t>=nowS()-60);segs=[['r',rf.length?0:-1],['n',nf.length?rf.length+Math.max(0,live):-1],['m',mf.length?rf.length+nf.length:-1]];renderSegs();fi=live>=0?rf.length+live:Math.max(0,rf.length-1);$('#fr').max=frames.length-1;await show(fi);if(why&&g==mapGen)ftxt('Radar only',why)}
const drop=f=>{if(map.getLayer(f.id))map.removeLayer(f.id);if(map.getSource(f.id))map.removeSource(f.id)};
let segs=[];const renderSegs=()=>$('#msegs').innerHTML=segs.filter(x=>x[1]>=0).map(([k,i])=>`<button data-v="${i}" data-k="${k}" aria-pressed="${frames[fi]?.k==k}">${{r:'Last 2 hours',n:'By the minute',m:'Forecast'}[k]}</button>`).join('');
function legend(k){$('#leg').innerHTML=k=='m'?[.1,.5,1,2,4,7,12,20,40].map((v,i)=>`<span style="${cell(ramp(RAIN)(v))}">${P1(v)}${i==8?'+':''}</span>`).join(''):['Trace','Light','','','','Heavy'].map((x,i)=>`<span style="background:${['#cec087','#88ddee','#0099cc','#005588','#ffaa00','#dd3322'][i]};color:${[2,3,5].includes(i)?'#fff':'#10242f'}">${x}</span>`).join('')}
async function show(i){
 const f=frames[i];if(!f)return;fi=i;const k=++tok;$('#fr').value=i;
 const n=Math.round((f.t-nowS())/60);$$('#msegs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==f.k));
 if(f.k=='n'){const c=castAt(NN/2,NN/2,f.t);ftxt(`${hm(f.t)}, ${n<=0?'now':`in ${n} min`}`,`${S.spot.name}: ${c.wet?`${word(c.r)} ${NC.snow?'snow':'rain'}, ${P1(c.r)} ${pu()}/h`:c.p>.2?'maybe rain':'dry'}`)}
 else f.k=='r'?ftxt(`Radar ${hm(f.t)}`,n>-13?'Latest scan':`${-n} min ago`):ftxt(`${dlab(f.t)} ${hm(f.t)}`,`${M[f.mid].name}, run ${wd(f.run)} ${hm(f.run)}. ${pu()} per hour${f.h>1?`, averaged over ${f.h} h`:''}`);
 legend(f.k);
 if(f.k=='n'){paintNow(f.t);if(!map.getSource('nc')){map.addSource('nc',{type:'canvas',canvas:ncv,animate:true,coordinates:ncCorners()});map.addLayer({id:'nc',type:'raster',source:'nc',paint:{'raster-opacity':.8,'raster-fade-duration':0}},firstSym)}
  for(const x of frames)if(x.k!='n'&&map.getLayer(x.id))map.setPaintProperty(x.id,'raster-opacity',.01);map.setPaintProperty('nc','raster-opacity',.8);map.triggerRepaint();f.used=k;return}
 if(!map.getSource(f.id)){map.addSource(f.id,f.k=='r'?{type:'raster',tiles:[f.url],tileSize:512,maxzoom:7}:{type:'raster',url:f.url,maxzoom:12});map.addLayer({id:f.id,type:'raster',source:f.id,paint:{'raster-opacity':.01,'raster-fade-duration':0}},firstSym)}
 f.used=k;
 await new Promise(r=>{const done=()=>{map.off('sourcedata',h);clearTimeout(to);r()},h=()=>{if(!map.getSource(f.id)||map.isSourceLoaded(f.id))done()},to=setTimeout(done,9000);map.on('sourcedata',h);setTimeout(h,30)});
 if(k!=tok||!map.getLayer(f.id))return;
 if(map.getLayer('nc'))map.setPaintProperty('nc','raster-opacity',0);
 for(const x of frames)if(x!=f&&x.k!='n'&&map.getLayer(x.id))map.setPaintProperty(x.id,'raster-opacity',.01);
 map.setPaintProperty(f.id,'raster-opacity',f.k=='r'?.8:1);
 frames.filter(x=>x!=f&&x.k!='n'&&map.getLayer(x.id)).sort((a,b)=>b.used-a.used).slice(8).forEach(drop)}
async function play(){playing=true;$('#play').innerHTML=PAUSE;$('#play').setAttribute('aria-label','Pause');const g=mapGen;while(playing&&g==mapGen&&S.tab=='map'){await show((fi+1)%frames.length);await new Promise(r=>setTimeout(r,frames[fi]?.k=='n'?110:450))}if(g==mapGen)stop()}
function stop(){playing=false;$('#play').innerHTML=PLAY;$('#play').setAttribute('aria-label','Play')}
async function tapMap(e){
 const{lat,lng}=e.lngLat,f=frames[fi],el=document.createElement('div');el.className='pop';el.innerHTML='<b>…</b>';
 const p=new ml.Popup({closeButton:false}).setLngLat(e.lngLat).setDOMContent(el).addTo(map);let v='';
 if(f?.k=='m')try{const ask=()=>om.getValueFromLatLong(lat,lng,f.url);/* the library forgets older frames, so load the frame again and retry */const r=await ask().catch(async()=>{const z=5,n=2**z,x=Math.floor((lng+180)/360*n),y=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n);await om.omProtocol({url:`${f.url}/${z}/${x}/${y}`,type:'image'},new AbortController(),mapSet);return ask()});v=ok(r.value)?`<b>${P1(r.value)} ${pu()}/h</b>`:'<b>Outside this model</b>'}catch(e){console.warn('map value',e)}
 if(f?.k=='n'&&NC){const[x,y]=toPx(lat,lng),c=castAt(x,y,f.t);v=c.p==null?'<b>Too far from your spot</b>':`<b>${c.wet?P1(c.r)+' '+pu()+'/h':c.p>.2?'Maybe rain':'Dry'}</b><div>at ${hm(f.t)}</div>`}
 el.innerHTML=`${v}<button>Forecast for this point</button>`;el.querySelector('button').onclick=()=>{p.remove();setSpot({name:`${lat.toFixed(2)}, ${lng.toFixed(2)}`,sub:'Point on the map',lat:+lat.toFixed(4),lon:+(((lng+540)%360)-180).toFixed(4)});openTab('fc')}}

/* ---------- light and dark: follows the phone, or the choice in the settings ---------- */
const night=matchMedia('(prefers-color-scheme:dark)'),theme=()=>store.get('theme','auto'),isDark=()=>theme()=='dark'||theme()!='light'&&night.matches;
function setTheme(){const t=theme(),e=document.documentElement;if(t=='auto')delete e.dataset.theme;else e.dataset.theme=t;skyStop();if(map){stop();mapGen++;map.remove();map=null;mapReady=false;frames=[]}
 if(S.tab=='map')openMap();else openTabSoft();if(S.tab!='home')barColor()}
night.addEventListener('change',()=>{if(theme()=='auto')setTheme()});
const barColor=()=>document.querySelector('meta[name=theme-color]').content=isDark()?'#0e1a21':'#223d4d';

/* ---------- home: one calm page per place ---------- */
const same=(a,b)=>a.lat==b.lat&&a.lon==b.lon;
const mixc=(a,b,f)=>'#'+hx(a).map((x,i)=>Math.round(x+(hx(b)[i]-x)*f).toString(16).padStart(2,'0')).join('');
/* sky colours from the weather and the light: 0 night, 1 day, with a warm band around sunrise and sunset */
function skyOf(code,day,rise,set){
 const t=nowS(),near=Math.min(Math.abs(t-(rise||0)),Math.abs(t-(set||0)))/60,glow=near<45?1-near/45:0,k=code>=95?'storm':code>=70&&code<80||code==85||code==86?'snow':code>=51?'rain':code>=45?'fog':code==3?'dull':code==2?'part':'clear';
 const dk=isDark(),L4={clear:['#a4cdfa','#e2f0ff'],part:['#b2cfea','#e6eff8'],dull:['#c2ced8','#e8edf1'],fog:['#cfd6da','#eef1f3'],rain:['#abbccc','#dde6ed'],snow:['#c9d8e6','#f2f6fa'],storm:['#a7adc3','#dcdfeb']};
 let[a,b]=(dk?day?{clear:['#0d3464','#2a5d96'],part:['#17395c','#3a5d80'],dull:['#25323e','#475865'],fog:['#323c43','#566067'],rain:['#1b2733','#3b4b59'],snow:['#314151','#576878'],storm:['#161a27','#353b50']}:{clear:['#07112b','#27386a'],part:['#101a33','#33435f'],dull:['#18222e','#364554'],fog:['#262f37','#48535c'],rain:['#121a25','#2e3c4b'],snow:['#232f3d','#4a5a6b'],storm:['#11131f','#2d3145']}:day?L4:{...L4,clear:['#b4bdea','#e9e6f8'],part:['#b9c2e2','#e7e8f4'],dull:['#b9c3d3','#e4e8ef']})[k];
 if(glow&&['clear','part','dull'].includes(k)){a=mixc(a,dk?'#2f3a70':'#b9b4e4',glow*.6);b=mixc(b,dk?k=='dull'?'#7d5f62':'#a9664c':k=='dull'?'#f3dcd2':'#ffd6b5',glow*.8)}
 return[a,b,k]}
let skyRaf=0,skyKind='';
const skyStop=()=>{cancelAnimationFrame(skyRaf);skyRaf=0;skyKind=''};
function skyRun(kind,day,heavy){
 const dk=isDark(),key=kind+day+heavy+innerWidth+dk;if(key==skyKind)return;skyStop();skyKind=key;
 const c=$('#skyc'),x=c.getContext('2d'),W=c.width=innerWidth,Hh=c.height=innerHeight,still=matchMedia('(prefers-reduced-motion:reduce)').matches,R=Math.random,p=[];
 const drops=kind=='rain'||kind=='storm'?(heavy?130:70):kind=='snow'?80:0,stars=dk&&!day&&(kind=='clear'||kind=='part')?(kind=='clear'?90:40):0,puffs=kind=='clear'?0:kind=='part'?4:7;
 for(let i=0;i<drops;i++)p.push({x:R()*W,y:R()*Hh,v:kind=='snow'?30+R()*40:620+R()*380,s:R()});
 const st=Array.from({length:stars},()=>[R()*W,R()*Hh*.7,.5+R()*1.100,R()*6]),cl=Array.from({length:puffs},(_,i)=>({x:R()*W*1.300-W*.15,y:Hh*(.02+R()*.3),r:W*(.22+R()*.22),v:3+R()*5}));
 let l=performance.now();
 const draw=n=>{const dt=Math.min(.05,(n-l)/1000);l=n;x.clearRect(0,0,W,Hh);
  for(const[a,b,r,f]of st){x.globalAlpha=.35+.45*Math.abs(Math.sin(n/1600+f));x.fillStyle='#fff';x.beginPath();x.arc(a,b,r,0,7);x.fill()}
  x.globalAlpha=1;for(const q of cl){q.x+=q.v*dt;if(q.x-q.r>W)q.x=-q.r;const g=x.createRadialGradient(q.x,q.y,0,q.x,q.y,q.r);const a=dk?day?.12:.08:.5;g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(q.x-q.r,q.y-q.r,q.r*2,q.r*2)}
  if(kind=='snow'){x.fillStyle=dk?'#fff':'#7f9dbd';for(const q of p){q.y+=q.v*dt;q.x+=Math.sin(n/900+q.s*9)*.4;if(q.y>Hh){q.y=-4;q.x=R()*W}x.globalAlpha=.35+q.s*.5;x.beginPath();x.arc(q.x,q.y,1+q.s*1.800,0,7);x.fill()}}
  else if(drops){x.strokeStyle=dk?'#cfe4f7':'#2f5f8f';x.lineWidth=1.200;for(const q of p){q.y+=q.v*dt;q.x-=q.v*dt*.12;if(q.y>Hh){q.y=-20;q.x=R()*W*1.150}x.globalAlpha=.12+q.s*.28;const h=10+q.s*14;x.beginPath();x.moveTo(q.x,q.y);x.lineTo(q.x-h*.12,q.y+h);x.stroke()}}
  if(!still)skyRaf=requestAnimationFrame(draw)};
 draw(l+16)}
const word3=(v,l)=>l.find(x=>v<x[0])?.[1]??l.at(-1)[1];
const pages=()=>S.favs.some(f=>same(f,S.spot))?S.favs:[S.spot,...S.favs];
let homeRaf=0;const home=()=>{if(S.tab!='home')return;cancelAnimationFrame(homeRaf);homeRaf=requestAnimationFrame(drawHome)};
function drawHome(){
 if(S.tab!='home')return;const el=$('#hm'),h=F?.hourly,c=NOWC,ti=h?h.time.findIndex(t=>t>nowS())-1:-1,i=Math.max(0,ti),pg=pages();
 const dots=pg.length>1?`<div class="dots">${pg.map((p,k)=>`<button data-pg="${k}" aria-label="${esc(p.name)}" ${same(p,S.spot)?'aria-current="true"':''}></button>`).join('')}</div>`:'';
 if(!h){el.innerHTML=`<div class="hero"><h1>${esc(S.spot.name)}</h1><p class="ht">–</p><p>${$('#msg').hidden?'Fetching the forecast…':''}</p>${dots}</div>`;const[a,b]=skyOf(2,1);paintSky(a,b,'part',1,0);return}
 const at=v=>h[v]?.[i],frac=(nowS()-h.time[i])/H,lerp=v=>ok(h[v]?.[i+1])&&ok(at(v))?at(v)+(h[v][i+1]-at(v))*frac:at(v);
 const cs=NC&&NC.covered&&NC.key==S.spot.lat+','+S.spot.lon?castSeries():null,wetNow=cs?cs[0].wet:null;
 let code=c?.weather_code??at('weather_code')??2;if(wetNow&&code<51)code=NC.snow?71:61;if(wetNow===false&&code>=51&&code<95)code=3;
 const temp=S.model=='mix'||S.model=='best_match'?c?.temperature_2m??lerp('temperature_2m'):lerp('temperature_2m'),d0=dayNo(nowS()),dd=(()=>{const D0=F.daily||{},k=Math.max(0,(D0.time||[]).findIndex(t=>dayNo(t)==d0)),o={};for(const v in D0)o[v]=D0[v].slice(k);return o})(),rise=dd.sunrise?.[0],set=dd.sunset?.[0],day=rise&&set?+(nowS()>rise&&nowS()<set):at('is_day')??1;
 const st=dayStats(h,d0),[sa,sb,kind]=skyOf(code,day,rise,set);paintSky(sa,sb,kind,day,code==65||code==82||code>=95);
 /* one plain sentence about the coming day */
 const P=h.precipitation||[],say=(()=>{const n=P.slice(i+1,i+25);const w=n.findIndex(x=>x>=.2),g=Math.max(...(h.wind_gusts_10m||[]).slice(i,i+25).filter(ok),0),al=alertList().find(a=>a[0]<nowS()+D&&!['Strong gusts','Wet 24 hours'].includes(a[1]));let t;
  if(wetNow||(wetNow==null&&at('precipitation')>=.2)){const e=n.findIndex((x,k)=>k&&x<.1&&(n[k+1]??0)<.1);t=e<0?'Rain on and off for the next 24 hours.':`Rain easing around ${hm(h.time[i+e])}.`}
  else t=w<0?'No rain expected in the next 24 hours.':`${h.snowfall?.[i+1+w]>0?'Snow':'Rain'} expected around ${hm(h.time[i+w])}.`;
  if(al)t+=` ${al[1]}: ${al[2][0].toLowerCase()+al[2].slice(1)}.`;if(g>=11)t+=` Gusts up to ${W0(g)} ${wu()}.`;return t})();
 /* hours */
 const ev=[rise,dd.sunrise?.[1]].filter(Boolean).map(t=>[t,'Sunrise']).concat([set,dd.sunset?.[1]].filter(Boolean).map(t=>[t,'Sunset']));
 let hrs='';for(let k=0;k<26&&ok(h.temperature_2m?.[i+k]);k++){const t=h.time[i+k],p=P[i+k+1],q=h.precipitation_probability?.[i+k+1];
  hrs+=`<div><span>${k?p2(L(t).getUTCHours()):'Now'}</span>${icon(k?h.weather_code?.[i+k]:code,k?h.is_day?.[i+k]??1:day)}<em>${p>=.1?P1(p)+' '+pu():q>=20?Math.round(q)+'%':''}</em><b>${T0(k?h.temperature_2m[i+k]:temp)}</b></div>`;
  for(const[e,n]of ev)if(e>t&&e<=t+H)hrs+=`<div><span>${hm(e)}</span><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 23h22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M9 23a7 7 0 0 1 14 0z" fill="#ffb52e"/><path d="M16 ${n=='Sunrise'?'5v7m-3-4 3-3 3 3':'5v7m-3-3 3 3 3-3'}" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><em></em><b class="sm">${n}</b></div>`}
 /* days */
 const ds=[...new Set(h.time.map(dayNo))].filter(d=>d>=d0).map(d=>({d,...dayStats(h,d)})).filter(x=>x.max!=null).slice(0,10),lo=Math.min(...ds.map(x=>x.min)),hi=Math.max(...ds.map(x=>x.max)),pos=v=>(v-lo)/(hi-lo||1)*100,rgb=v=>`rgb(${C.temp(v)})`;
 const rows=ds.map(x=>`<button data-day="${x.d}"><span>${x.d==d0?'Today':wd(x.d*D-off)}</span><i>${icon(dayCode(x.d),1)}${x.rain>=.1?`<em>${P1(x.rain)} ${pu()}</em>`:''}</i><s>${T0(x.min)}</s><u><u style="left:${pos(x.min)}%;right:${100-pos(x.max)}%;background:linear-gradient(90deg,${rgb(x.min)},${rgb(x.max)})"></u>${x.d==d0&&ok(temp)?`<b style="left:${Math.max(0,Math.min(100,pos(temp)))}%"></b>`:''}</u><strong>${T0(x.max)}</strong></button>`).join('');
 /* tiles */
 const tile=(t,big,sub,x='',cls='')=>`<div class="tile ${cls}"><h3>${t}</h3>${big?`<p class="big">${big}</p>`:''}${x}<p class="sub">${sub}</p></div>`,T=[],bar=(v,cols)=>`<div class="gb" style="background:linear-gradient(90deg,${cols})"><i style="left:${Math.max(2,Math.min(98,v))}%"></i></div>`;
 const w=c?.wind_speed_10m??at('wind_speed_10m'),wdr=c?.wind_direction_10m??at('wind_direction_10m'),gs=c?.wind_gusts_10m??at('wind_gusts_10m'),fl=S.model=='mix'||S.model=='best_match'?c?.apparent_temperature??lerp('apparent_temperature'):lerp('apparent_temperature');
 if(ok(fl)&&ok(temp))T.push(tile('Feels like',T0(fl),fl<temp-2?'Wind makes it feel colder.':fl>temp+2?'Humidity makes it feel warmer.':'Close to the real temperature.'));
 if(ok(w)&&ok(wdr))T.push(tile('Wind','',`${ok(gs)?`Gusts ${W0(gs)} ${wu()}`:''}`,`<svg class="cmp" viewBox="0 0 120 120">${Array.from({length:60},(_,k)=>`<path d="M60 6v${k%15?5:9}" transform="rotate(${k*6} 60 60)" stroke="currentColor" stroke-opacity="${k%15?.4:.9}" stroke-width="1.500"/>`).join('')}${[['N',60,28],['E',98,64],['S',60,101],['W',22,64]].map(q=>`<text x="${q[1]}" y="${q[2]}">${q[0]}</text>`).join('')}<g transform="rotate(${wdr+180} 60 60)"><path d="M60 9l6 11h-12z" fill="currentColor"/><path d="M60 18V34M60 86V108" stroke="currentColor" stroke-width="2.500"/></g><circle cx="60" cy="60" r="21" fill="var(--trk)"/><text class="v" x="60" y="62">${W0(w)}</text><text x="60" y="75">${wu()}</text></svg>`));
 const r24=P.slice(i+1,i+25),sum=r24.every(ok)&&r24.length>20?r24.reduce((a,b)=>a+b,0):null,past=P.slice(Math.max(0,i-23),i+1).filter(ok).reduce((a,b)=>a+b,0),nx=ds.slice(1).find(x=>x.rain>=1);
 if(sum!=null)T.push(tile('Rain, next 24 h',`${P1(sum)}<small> ${pu()}</small>`,sum>=1||!nx?`${nx?`Next wet day ${wd(nx.d*D-off)}, ${P1(nx.rain)} ${pu()}.`:'No wet day in sight.'}`:`${P1(nx.rain)} ${pu()} on ${wd(nx.d*D-off)}.`));
 const uv=at('uv_index'),um=Math.max(...h.time.map((t,k)=>dayNo(t)==d0?h.uv_index?.[k]??0:0));if(ok(uv))T.push(tile('UV index',N0(uv),um<.5?'Hardly any today.':`Up to ${N0(um)} today, ${word3(um,[[3,'low'],[6,'moderate'],[8,'high'],[11,'very high'],[99,'extreme']])}.`,bar(uv/11*100,'#58c26b,#f4d63a,#f08a2c,#dc3a34,#8f3aa6')));
 const ai=AIR?AIR.time.findIndex(t=>t>nowS())-1:-1,aq=ai>=0?AIR.european_aqi?.[ai]:null;if(ok(aq))T.push(tile('Air quality',N0(aq),`${word3(aq,[[20,'Good'],[40,'Fair'],[60,'Moderate'],[80,'Poor'],[100,'Very poor'],[1e9,'Extremely poor']])}. PM2.5 ${N0(AIR.pm2_5[ai])} µg/m³.`,bar(aq,'#4fd0b5,#7bcf6a,#f3e06b,#f19a4b,#d9485c,#7d2f86')));
 if(rise&&set){const tn=nowS(),up=tn<rise?[rise,'Sunrise','Sunset '+hm(set)]:tn<set?[set,'Sunset','Sunrise '+hm(dd.sunrise[1]||rise)]:[dd.sunrise[1],'Sunrise','Sunset '+hm(dd.sunset[1]||set)],f=(L(tn).getUTCHours()+L(tn).getUTCMinutes()/60)/24,ns=((rise+set)/2+off)%D/D,Y=q=>38-28*Math.cos((q-ns)*2*Math.PI),yr=Y(((rise+off)%D)/D);if(up[0])T.push(tile(up[1],hm(up[0]),up[2],`<svg class="arc" viewBox="0 0 140 76"><path d="M${Array.from({length:49},(_,k)=>`${(k/48*140).toFixed(1)} ${Y(k/48).toFixed(1)}`).join('L')}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="3"/><path d="M0 ${yr}H140" stroke="currentColor" stroke-opacity=".5"/><circle cx="${f*140}" cy="${Y(f)}" r="6" fill="${day?'#f5b700':'var(--moon)'}"/></svg>`))}
 const hu=c?.relative_humidity_2m??at('relative_humidity_2m'),dw=at('dew_point_2m');if(ok(hu))T.push(tile('Humidity',N0(hu)+'<small>%</small>',ok(dw)?`Dew point ${T0(dw)}.`:''));
 const vi=at('visibility');if(ok(vi))T.push(tile('Visibility',(vi>=1e4?N0(vi/1000):K1(vi))+'<small> km</small>',word3(vi,[[1000,'Fog.'],[4000,'Misty.'],[1e4,'A bit hazy.'],[1e9,'Clear view.']])));
 const pr=c?.pressure_msl??at('pressure_msl'),p3=h.pressure_msl?.[i+3],dp=ok(p3)&&ok(at('pressure_msl'))?p3-at('pressure_msl'):0;if(ok(pr))T.push(tile('Pressure',N0(pr)+'<small> hPa</small>',Math.abs(dp)<.7?'Steady.':`${dp>0?'Rising':'Falling'}, ${Math.abs(dp).toFixed(1)} hPa in 3 h.`));
 const ph=dd.moon_phase?.[0];if(ok(ph)){const lit=(1-Math.cos(ph*2*Math.PI))/2,q=Math.cos(ph*2*Math.PI)*26,wax=ph<.5;T.push(tile(['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'][Math.round(ph*8)%8],'',`${Math.round(lit*100)}% lit`,`<svg class="moon" viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="var(--m0)"/><path d="M30 4A26 26 0 0 ${wax?1:0} 30 56A${Math.abs(q).toFixed(1)} 26 0 0 ${(q>0)==wax?0:1} 30 4z" fill="var(--m1)"/></svg>`))}
 const vd=cs?verdict(cs):null,mx=cs?Math.max(2,...cs.map(x=>x.r||0)):1;
 el.innerHTML=`<div class="hero"><h1>${esc(S.spot.name)}</h1><p class="ht">${ok(temp)?T0(temp):'–'}</p><p class="hc">${CODE[code]||''}</p><p>${st.max!=null?`H ${T0(st.max)}&ensp;L ${T0(st.min)}`:''}</p>${dots}</div>
 <div class="hg">
 ${vd?`<button class="card rain" data-go="map"><h2>${vd[0]}</h2><p>${vd[1]}</p><div class="bars">${cs.slice(1).map(x=>`<i style="height:${x.wet?Math.max(10,Math.sqrt(x.r/mx)*100):x.p>.2?5:0}%"></i>`).join('')}</div><div class="ticks">${[1,16,31,46,60].map(k=>`<span>${hm(cs[k].t)}</span>`).join('')}</div></button>`:''}
 <div class="card hours"><p class="say">${esc(say)}</p><div class="x"><div class="hrow">${hrs}</div></div></div>
 <div class="card ten"><h3>${ds.length}-day forecast</h3>${rows}</div>
 <div class="tiles">${NC&&NC.covered&&cs?`<button class="tile wide" data-go="map"><h3>Rain around you</h3><canvas id="mini" width="680" height="360" role="img" aria-label="Radar picture of rain within 150 kilometres"></canvas></button>`:''}${T.join('')}</div></div>
 <p class="src">${S.model=='mix'?esc(F.note||''):`Forecast by ${esc(M[S.model].name)}.`}${S.model=='meteoblue'?` <a href="${mbLink()}">See it on meteoblue</a>`:''}</p>`;
 if($('#mini'))miniRadar()}
function paintSky(a,b,kind,day,heavy){$('#sky').style.background=`linear-gradient(${a},${b})`;document.querySelector('meta[name=theme-color]').content=a;skyRun(kind,day,heavy)}
/* the radar around the spot at this minute, with distance rings instead of a map */
function miniRadar(){
 const c=$('#mini'),x=c.getContext('2d'),W=c.width,Hh=c.height;paintNow(nowS(),WET);const km=NC.km*2*NN/CN,sw=300/km,sh=sw*Hh/W;
 const dk=isDark(),ink=dk?'#fff':'#10243a';x.fillStyle=dk?'#0b1a2a66':'#ffffffb0';x.fillRect(0,0,W,Hh);x.imageSmoothingEnabled=true;x.drawImage(ncv,CN/2-sw/2,CN/2-sh/2,sw,sh,0,0,W,Hh);const k=W/300;
 x.strokeStyle=dk?'#ffffff66':'#10243a55';x.lineWidth=2;x.fillStyle=ink;x.font='500 24px Rubik,sans-serif';x.shadowColor=dk?'#000a':'#fff';x.shadowBlur=6;for(const r of[25,75,125]){x.beginPath();x.arc(W/2,Hh/2,r*k,0,7);x.stroke();if(r<130)x.fillText(r+' km',W/2+r*k*(r<30?1:.9)+6,Hh/2+(r<30?8:-r*k*.36))}
 x.beginPath();x.arc(W/2,Hh/2,9,0,7);x.fillStyle='#fff';x.fill();x.beginPath();x.arc(W/2,Hh/2,6,0,7);x.fillStyle='#0c66d0';x.fill();x.shadowBlur=0}
$('#hm').addEventListener('click',e=>{const b=e.target.closest('[data-go],[data-day],[data-pg]');if(!b)return;if(b.dataset.go)openTab(b.dataset.go);else if(b.dataset.pg){const p=pages()[+b.dataset.pg];if(!same(p,S.spot))setSpot(p)}else{openTab('fc');const th=$(`#tsc th[data-d="${b.dataset.day}"]`);if(th)$('#tsc').scrollLeft=th.offsetLeft;$('.tbl').scrollIntoView({block:'center'})}});
{let x0,y0,on=false;const el=$('#hm');el.addEventListener('touchstart',e=>{on=!e.target.closest('.x');x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
 el.addEventListener('touchend',e=>{if(!on)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(Math.abs(dx)<70||Math.abs(dy)>50)return;const p=pages(),i=p.findIndex(f=>same(f,S.spot)),n=p[i+(dx<0?1:-1)];if(n)setSpot(n)},{passive:true})}
document.addEventListener('visibilitychange',()=>{if(document.hidden)skyStop();else home()});
/* ---------- navigation and dialogs ---------- */
const TABS=[['home','Home','<path d="M7 17.500a4 4 0 0 1 .3-8 5.500 5.500 0 0 1 10.500 1.300 3.400 3.400 0 0 1-.6 6.700z"/>'],['fc','Forecast','<path d="M4 6h16M4 12h16M4 18h16M9 6v12M15 6v12"/>'],['map','Map','<path d="M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z"/>'],['cmp','Models','<path d="M3 17c4 0 4-9 9-9s5 5 9 5M3 12c5 0 5 6 9 6s5-12 9-12"/>'],['ens','Certainty','<path d="M3 13c6-1 10-3 18-9M3 13c6 0 11 0 18 0M3 13c6 1 10 3 18 8"/>'],['snd','Sounding','<path d="M5 3v18h15M9 18l4-6-2-4 5-5"/>'],['tb','Turbulence','<path d="M3 8c3-4 5 4 8 0s5 4 10-1M3 15c3-4 5 4 8 0s5 4 10-1"/>']];
const tabBar=()=>{$('#tabs').innerHTML=TABS.filter(([k])=>k!='tb'||tbOn()).map(([k,n,p])=>`<button data-t="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>${n}</button>`).join('');};tabBar();
function openTab(k){
 S.tab=k;document.body.dataset.tab=k;for(const[t]of TABS)$('#'+t).hidden=t!=k;$('#credit').hidden=k=='map';$$('#tabs button').forEach(b=>b.dataset.t==k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 if(k!='map')stop();scrollTo(0,0);
 if(k=='home')home();else{skyStop();barColor()}if(k=='fc'&&F)meteogram();if(k=='map'){openMap();if(mapReady&&frames[fi]?.k=='n')show(fi)}if(k=='cmp')CMP?renderCmp():loadCmp();if(k=='ens')ENSD?renderEns():loadEns();if(k=='snd')SND?renderSnd():loadSnd();if(k=='tb')loadTb()}
let pickFor=null;
function setSpot(s){if(pickFor){FL[pickFor]=s;pickFor=null;store.set('flt',FL);return loadTb()}S.spot=s;store.set('spot',s);load();if(S.tab=='tb')loadTb()}
function setModel(m){if(m==S.model)return;S.model=m;SND=null;loadFc()}
function places(l,t){$('#res').innerHTML=(l===S.favs?'<li><button class="go" data-gps>Use my location</button></li>':'')+l.map((p,i)=>`<li><button class="go" data-i="${i}">${esc(p.name)}<small>${esc(p.sub)}</small></button></li>`).join('')+(t?`<li><p class="mute" style="padding:12px 0">${t}</p></li>`:'');$('#res').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('gps'in b.dataset)return gps(b);$('#dsearch').close();setSpot(l[+b.dataset.i])}}
function gps(b){b.textContent='Finding you…';if(!navigator.geolocation)return b.textContent='Your browser does not share its location';navigator.geolocation.getCurrentPosition(p=>{$('#dsearch').close();setSpot({name:'My location',sub:'',lat:+p.coords.latitude.toFixed(4),lon:+p.coords.longitude.toFixed(4)})},()=>b.textContent='Location is blocked here. Search for your town instead.',{timeout:9000})}
let qt;$('#q').oninput=e=>{clearTimeout(qt);const q=e.target.value.trim();if(q.length<2)return places(S.favs,S.favs.length?'':'Spots you star appear here.');qt=setTimeout(async()=>{try{const j=await get('geo',{name:q,count:10,language:'en'});if($('#q').value.trim()!=q)return;const r=(j.results||[]).map(x=>({name:x.name,sub:[x.admin1,x.country].filter(Boolean).join(', '),lat:x.latitude,lon:x.longitude}));places(r,r.length?'':'No place found with that name.')}catch(e){places([],esc(e.message))}},250)};
const askSpot=f=>{pickFor=f;$('#q').value='';places(S.favs,S.favs.length?'':'Spots you star appear here.');$('#dsearch').showModal();$('#q').focus()};
$('#spot').onclick=()=>askSpot(null);$('#dsearch').addEventListener('close',()=>setTimeout(()=>pickFor=null));
$('#tb-from').onclick=()=>askSpot('from');$('#tb-to').onclick=()=>askSpot('to');$('#tbx').onclick=()=>{[FL.from,FL.to]=[FL.to,FL.from];store.set('flt',FL);loadTb()};
$('#tb-t').onchange=e=>{const t=new Date(e.target.value).getTime()/1000;if(ok(t)){FL.t=t;store.set('flt',FL);loadTb()}};
$('#tbon').onchange=e=>{store.set('tb',e.target.checked);tabBar();openTab(e.target.checked?S.tab:S.tab=='tb'?'home':S.tab)};
$('#star').onclick=()=>{S.favs=S.favs.some(f=>same(f,S.spot))?S.favs.filter(f=>!same(f,S.spot)):[...S.favs,S.spot];store.set('favs',S.favs);head()};
$('#gear').onclick=()=>{const U={t:['Temperature',{c:'°C',f:'°F'}],w:['Wind',{kmh:'km/h',ms:'m/s',kn:'knots',mph:'mph',bft:'Beaufort'}],p:['Rain',{mm:'mm',in:'inch'}]};$('#units').innerHTML=`<label for="u-theme">Appearance<select id="u-theme">${Object.entries({auto:'Same as phone',light:'Light',dark:'Dark'}).map(([v,x])=>`<option value="${v}"${theme()==v?' selected':''}>${x}</option>`).join('')}</select></label>`+Object.entries(U).map(([k,[n,o]])=>`<label for="u-${k}">${n}<select id="u-${k}">${Object.entries(o).map(([v,x])=>`<option value="${v}"${S.u[k]==v?' selected':''}>${x}</option>`).join('')}</select></label>`).join('');$('#tbon').checked=tbOn();$('#dset').showModal()};
$('#gbtn').onclick=()=>openGuide();$('#gcmp').onclick=()=>openGuide(1);$('#gback').onclick=()=>{$('#dguide').close();$('#gear').click()};$('#guall').onclick=e=>{const b=e.target.closest('[data-v]');if(b){gAll=b.dataset.v=='all';guide()}};$('#gumod').onclick=e=>{const b=e.target.closest('[data-use]');if(b){$('#dguide').close();openTab('fc');setModel(b.dataset.use)}};
$('#mbk2').onclick=()=>{$('#dset').close();keyDialog()};
$('#mbform').onsubmit=e=>{e.preventDefault();store.set('mbkey',$('#mbk').value.trim());store.set('mbc',{});$('#dkey').close();CMP=null;if(mbKey()){S.model='';setModel('meteoblue')}else if(S.model=='meteoblue')setModel('mix')};
$('#units').onchange=e=>{if(e.target.id=='u-theme'){store.set('theme',e.target.value);return setTheme()}S.u[e.target.id.slice(2)]=e.target.value;store.set('u',S.u);load()};
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());$$('dialog').forEach(d=>d.onclick=e=>{if(e.target==d)d.close()});
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)openTab(b.dataset.t)};
const pick=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)f(b.dataset.v)});
pick('#mchips',v=>{if(v=='~'){orderList();$('#dorder').showModal();return}if(v!='+')return setModel(v);const cov=i=>i=='mix'||i=='meteoblue'||(CMP?!!CMP.by[i]:covers(i));$('#mlist').innerHTML=Object.keys(REG).map(r=>{const l=MODELS.filter(m=>m.reg==r&&cov(m.id));return l.length?`<li><b style="padding:14px 0 6px;font-weight:600">${REG[r]}</b></li>`+l.map(m=>`<li><button class="go" data-m="${m.id}">${esc(m.name)}<small>${esc(m.org)}, ${m.res}</small></button></li>`).join(''):''}).join('');$('#dmodels').showModal()});
$('#mlist').onclick=e=>{const b=e.target.closest('[data-m]');if(b){$('#dmodels').close();setModel(b.dataset.m)}};
pick('#profs',v=>{S.prof=v;store.set('prof',v);profs();if(F)table()});
pick('#step',v=>{const x=$('#tsc').scrollLeft,o=S.step;S.step=+v;mark($('#step'),v);if(F){table();$('#tsc').scrollLeft=x*o/S.step}});
pick('#mrange',v=>{S.mr=+v;store.set('mr',S.mr);mark($('#mrange'),v);meteogram()});
$('#days').onclick=e=>{const b=e.target.closest('[data-d]'),th=b&&$(`#tsc th[data-d="${b.dataset.d}"]`);if(th)$('#tsc').scrollTo({left:th.offsetLeft,behavior:'smooth'})};
pick('#cmet',v=>{S.cm=v;renderCmp()});pick('#cview',v=>{S.cv=v;$('#cheat').scrollLeft=0;renderCmp()});
$('#cheat').onclick=e=>{const b=e.target.closest('[data-m]');if(b&&b.dataset.m!=S.model){setModel(b.dataset.m);renderCmp();loadRuns()}};
pick('#tbm',v=>{tbMode=v;loadTb()});pick('#echips',v=>{S.ens=v;store.set('ens',v);loadEns()});
$('#sndr').oninput=renderSnd;
$('#cast').onclick=e=>{const b=e.target.closest('[data-v]');if(b){castView=b.dataset.v;renderCast()}if(e.target.id=='tomap')openTab('map')};
pick('#msegs',v=>{stop();show(+v)});
pick('#mapchips',v=>{mapM=v;store.set('mapM2',v);mapChips();if(map&&mapReady)loadFrames()});
$('#fr').oninput=e=>{stop();show(+e.target.value)};$('#play').onclick=()=>playing?stop():frames.length&&play();
$('#msg').onclick=e=>{if(e.target.id=='retry'){S.demo=false;mem.clear();msg('');load()}if(e.target.id=='mbset')keyDialog();if(e.target.id=='godemo'){S.demo=true;load()}};
let rw=innerWidth,rt;addEventListener('resize',()=>{if(innerWidth==rw)return;rw=innerWidth;clearTimeout(rt);rt=setTimeout(()=>openTabSoft(),150)});
function openTabSoft(){if(S.tab=='home')home();if(S.tab=='fc')meteogram();if(S.tab=='cmp')renderCmp();if(S.tab=='ens')renderEns();if(S.tab=='snd')renderSnd();if(S.tab=='tb')renderTb()}
/* fetch everything again after 30 minutes, on return or while the app stays open; the spot, tab and scroll position are kept */
let seen=nowS();const refresh=()=>{if(document.hidden||S.demo||playing||nowS()-seen<1800||$('dialog[open]'))return;seen=nowS();mem.clear();const x=$('#tsc').scrollLeft,y=scrollY;load(true).then(()=>{$('#tsc').scrollLeft=x;scrollTo(0,y);if(map&&mapReady)loadFrames()})};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else refresh()});setInterval(refresh,60000);

/* ---------- made-up data, only after the person asks for it ---------- */
function demo(host,q){
 if(host=='fc'&&String(q.latitude).includes(',')){const lo=q.longitude.split(',');return q.latitude.split(',').map((la,i)=>{const j=demo(host,{...q,latitude:'0',longitude:'0'}),a=+la,o=+lo[i];for(const v in j.hourly){const m=v.match(/^wind_(speed|direction)_(\d+)hPa/);if(m)j.hourly[v]=j.hourly[v].map((x,n)=>m[1]=='speed'?Math.max(1,x+9*Math.sin(a*.9+o*.7+m[2]/70+n/9)):x+14*Math.sin(o*1.300-a+m[2]/90))}return j})}
 const rnd=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(),16777619);return((h^h>>>15)>>>0)/4294967296};
 const o=3600*Math.round(S.spot.lon/15),t0=Math.floor((nowS()+o)/D)*D-o,days=+(q.forecast_days||7),N=days*24,time=Array.from({length:N},(_,i)=>t0+i*H);
 if(host=='geo')return{results:[{name:'Sample town',admin1:'Demo',country:'Nowhere',latitude:52.1,longitude:5.1}]};
 const val=(v,i,k,sp)=>{const hr=i%24,d=i/24,a=(rnd(k)-.5)*2*sp*(1+d*.6),wv=x=>Math.sin(d*2.100+x+a*.35)+.6*Math.sin(d*5.300+x*2+a*.5),wet=Math.max(0,wv(1)-.45+a*.12),cl=Math.max(0,Math.min(100,55+45*wv(.6))),temp=7+3*Math.sin((hr-9)/24*6.283)+2.500*wv(3)+a*.8-d*.3,w=6+3.500*wv(1.800)+a*.6;const lv=v.match(/_(\d+)hPa/)?.[1];
  if(lv){const z=44330*(1-(lv/1013)**.19),T=Math.max(-58,temp-z*.0063);return v[0]=='t'?T:v.startsWith('rel')?Math.max(8,85-z/180+15*wv(z/900)):v.includes('direction')?(230+z/200)%360:v[0]=='g'?z:Math.abs(w)+z/420}
  switch(v){case'temperature_2m':return temp;case'apparent_temperature':return temp-Math.abs(w)*.4;case'dew_point_2m':return temp-1.500-2*(1-cl/100);case'wet_bulb_temperature_2m':return temp-1;case'relative_humidity_2m':return 88-10*(1-cl/100);case'precipitation':case'rain':return+(wet*2.400).toFixed(1);case'precipitation_probability':return Math.min(97,Math.round(wet*70+cl*.25));case'showers':return+(wet*.5).toFixed(1);case'snowfall':case'snow_depth':return 0;case'weather_code':return wet>.9?65:wet>.35?63:wet>.03?61:cl>80?3:cl>45?2:cl>15?1:0;case'is_day':return hr>8&&hr<17?1:0;case'cloud_cover':return cl;case'cloud_cover_low':return cl*.8;case'cloud_cover_mid':return Math.max(0,60*wv(.9));case'cloud_cover_high':return Math.max(0,70*wv(2));case'visibility':return wet>.1?6000:22000;case'pressure_msl':case'surface_pressure':return 1010-9*wv(1);case'wind_speed_10m':return Math.abs(w);case'wind_gusts_10m':return Math.abs(w)*1.700+1;case'wind_direction_10m':case'wave_direction':return(220+60*wv(2)+360)%360;case'wind_speed_120m':return Math.abs(w)*1.500;case'uv_index':return Math.max(0,Math.sin((hr-8)/9*3.140))*(hr>8&&hr<17?.9:0);case'sunshine_duration':return hr>9&&hr<17?Math.max(0,3600*(1-cl/75)):0;case'shortwave_radiation':return hr>8&&hr<17?180*(1-cl/160):0;case'et0_fao_evapotranspiration':return .03;case'soil_temperature_0cm':return temp-1;case'cape':return Math.max(0,300*wv(1.200));case'lifted_index':return 6-3*wv(1.200);case'convective_inhibition':return 10;case'freezing_level_height':return Math.max(0,temp*160);case'boundary_layer_height':return 500+300*wv(2);case'european_aqi':return 32+8*wv(1);case'pm2_5':return 8+3*wv(1);case'pm10':return 15+5*wv(1);case'nitrogen_dioxide':return 18+6*wv(3);case'ozone':return 45+9*wv(2);default:return v.endsWith('pollen')?0:null}};
 const hourly={time},ms=(q.models||'').split(',').filter(Boolean),vs=(q.hourly||'').split(',').filter(Boolean),many=ms.length>1;
 const lim=m=>m&&M[m]?.reg=='eu'?(m.includes('eu')?120:60):M[m]?.reg=='na'?0:1e9;
 if(host=='run'){const r=Date.parse(q.run+'Z')/1000;for(const v of vs)hourly[v]=time.map((t,i)=>t<=r?null:val(v,i,q.run,.8))}
 else if(host=='ens')for(const v of vs)for(let e=0;e<31;e++)hourly[v+(e?'_member'+p2(e):'')]=time.map((_,i)=>val(v,i,ms[0]+e,1.200));
 else for(const m of ms.length?ms:[''])for(const v of vs)hourly[many?v+'_'+m:v]=host=='sea'?time.map(()=>null):time.map((_,i)=>i<lim(m)?val(v,i,m,.8):null);
 const dd=Array.from({length:days},(_,i)=>t0+i*D),i=Math.floor((nowS()-t0)/H),cur={};for(const v of(q.current||'').split(','))if(v)cur[v]=val(v,i,'',.8);
 return{utc_offset_seconds:o,hourly,current:cur,minutely_15:{time:Array.from({length:24},(_,k)=>Math.floor(nowS()/900)*900+k*900),precipitation:Array.from({length:24},(_,k)=>k>5&&k<15?+(.9*Math.sin((k-5)/10*3.140)).toFixed(2):0)},daily:{time:dd,sunrise:dd.map(t=>t+8.750*H),sunset:dd.map((t,k)=>t+16.500*H+k*50),moonrise:dd.map(t=>t+15*H),moonset:dd.map(t=>t+8*H),moon_phase:dd.map((_,k)=>(.52+k/29.5)%1)}}}

/* Chrome offers this only when the site can be installed and isn't yet; installed, it opens without the browser bar */
let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('#install').hidden=false});addEventListener('appinstalled',()=>$('#install').hidden=true);
$('#install').onclick=async()=>{if(!ask)return;ask.prompt();await ask.userChoice;ask=null;$('#install').hidden=true};

/* the widget opens the app at its own place: #at=lat,lon,name. A saved spot close by wins, and the last spot is kept for the next normal start */
function atHash(){const m=location.hash.match(/^#at=(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?),([^,]{1,60})$/);if(!m)return false;let name;try{name=decodeURIComponent(m[3])}catch{name='Your spot'}const lat=+m[1],lon=+m[2];history.replaceState(null,'',location.pathname+location.search);if(Math.abs(lat)>90||Math.abs(lon)>180)return false;
 S.spot=[S.spot,...S.favs].find(p=>Math.abs(p.lat-lat)<.04&&Math.abs(p.lon-lon)<.06)||{name,sub:'',lat,lon};return true}
addEventListener('hashchange',()=>{const old=S.spot;if(atHash()){$$('dialog[open]').forEach(d=>d.close());openTab('home');scrollTo(0,0);if(!same(old,S.spot))load()}});
atHash();openTab('home');load();
