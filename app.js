'use strict'
const $=s=>document.querySelector(s), main=$('article'), nav=$('nav'),note=$('#notice')
const endpoint='https://ofozpgxuovxothtgqcfu.supabase.co/functions/v1/line-shoe-menu/mobile'
const key='coach-pocket-v1', esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const install='<details><summary>加入手機主畫面</summary><p class="text">從 LINE 請先改用外部瀏覽器開啟。\niPhone 在 Safari 點分享 → 加入主畫面。\nAndroid 在 Chrome 點選單 → 加入主畫面或安裝。\n從主畫面開啟後再登入，避免切換瀏覽器需要重新驗證。</p></details>'
const icons=['M3 12h4l3-8 4 16 3-8h4','M4 4h16v17H4z M4 9h16M8 2v4m8-4v4M8 14h8','M3 20h18M5 16v-4m7 4V8m7 8V3','M3 8l4 2 4-5 5 7 5 2v4H3zM3 15h17M13 9l-2 2']
let data,tab=5,sel=0,period=28,filter=0,epoch=0
icons.push('M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 18h7 M17.5 14.5v7')
icons.push('M3 11L12 3L21 11V21H15V14H9V21H3Z')
const navOrder=[5,0,1,3,4],navText=['分析','歷史','趨勢','裝備','我的','今天']
let studioTab='health', videoURL=''
const button=(label,attr,active)=>'<button '+attr+' class="'+(active?'active':'')+'">'+label+'</button>'
const line=s=>'<a rel="noreferrer" href="https://line.me/R/oaMessage/'+encodeURIComponent(data.bot)+'/?'+encodeURIComponent(s)+'">在 LINE 開啟「'+s+'」 ↗</a>'
function gate(){
 if(data){musicMessage='';pendingMusic=null}
 clearStudio()
 data=null;sel=filter=0;tab=5;chosenMode='';alternate=0;nav.hidden=$('#refresh').hidden=$('#exit').hidden=true
 main.innerHTML='<div class="hero"><h3>RUN JOURNAL　/　02</h3><h1>每次運動，都有紀錄。</h1><p>從運動數據找出下次練習的重點，追蹤跑量與每雙跑鞋。</p></div><section><h2>本人登入</h2><p>在教練 LINE 私聊點「完整報告」，複製最新的 16 碼驗證碼。五分鐘內有效。</p><form><input type="password" aria-label="一次性驗證碼" autocomplete="one-time-code" placeholder="貼上驗證碼" required maxlength="32"><button class="cta">開啟我的報告 →</button></form>' + '<p class="muted">僅限私人裝置。登入維持 30 天，重新驗證會取代上一台裝置。</p></section>'+install
 main.innerHTML+='<section><h2>家用訓練室</h2><p>在家用電腦上直接查看健康、跑姿和音樂，不必取代手機的 LINE 登入。</p><button class="cta" id="openHome">連接家用電腦</button></section>'
 if(pendingMusic||musicMessage){
  main.innerHTML=previewMusic()+(musicMessage.startsWith('已儲存')?listPanel():'')+'<button class="row" id="cancelMusicGate">返回登入頁</button>'
  return
 }
 $('form').onsubmit=e=>{e.preventDefault();const code=$('input').value.trim().toLowerCase();if(/^[a-f0-9]{16}$/.test(code))load(code);else note.textContent='請確認 16 碼驗證碼。'}
}
async function api(token,q=''){
 const r=await fetch(endpoint+q,{method:'POST',headers:{'x-pocket':token},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)})
 if(!r.ok)throw Error(String(r.status))
 return r.status===204?null:r.json()
}
async function load(code,more=false){
 const seq=++epoch
 note.textContent='正在核對私人報告…'
 try{
 if(code){const r=await api(code);if(seq!==epoch)return;if(!/^[a-f0-9]{64}$/.test(r.session))throw Error();localStorage.setItem(key,r.session)}
 const token=localStorage.getItem(key)
 if(!token){gate();note.textContent='';return}
 const d=await api(token,more?'?offset='+data.reports.length:'')
 if(seq!==epoch)return
 if(more){data.reports.push(...d.reports);data.more=d.more}
 else{const prev=data?.reports[sel]?.time;data=d;sel=Math.max(0,d.reports.findIndex(r=>r.time===prev))}
 note.textContent='';draw(!more)
 }catch(e){
 if(seq!==epoch)return
 if(e.message==='401'){localStorage.removeItem(key);gate();note.textContent='驗證碼或登入已失效，請在 LINE 再點「完整報告」。'}
 else{if(!data)gate();note.innerHTML='暫時無法更新，請檢查網路。 <button id="retry">重試</button>';$('#retry').onclick=()=>load()}
 }
}
$('#exit').onclick=async()=>{++epoch;const token=localStorage.getItem(key);localStorage.removeItem(key);gate();note.textContent='已清除此裝置的登入。';try{await api(token,'?logout')}catch{note.textContent='已清除本機登入，伺服器登出未確認。請重新驗證使舊登入失效。'}}
$('#refresh').onclick=()=>load()
const km=m=>m>0?(m/1000).toFixed(2):'—'
const clock=s=>s>0?Math.floor(Math.round(s)/60)+':'+String(Math.round(s)%60).padStart(2,'0'):'—'
const running=a=>/^(running|.*_running|treadmill_running|ultra_run)$/i.test(a.type)
const date=a=>esc(a.time.slice(0,16).replace('T',' '))
const lessonMarker='\n\n【Gemini 通用教案 v1】\n'
function lessonOf(a){
 const parts=a.details?.split(lessonMarker)
 if(parts?.length!==2)return null
 const lines=parts[1].split('\n')
 return lines.length===2&&lines.every(l=>l.trim()&&l.length<=300)?lines:null
}
const tag=a=>a.ai?(a.ai.startsWith('Gemini｜')?'Gemini 教練':'歷史教練報告'):lessonOf(a)?'數據＋教案':a.msg||a.details?'數據報告':'活動紀錄'
const block=s=>'<p class="text">'+esc(s)+'</p>'
function coachStatus(h,progress){
 const reasons={ready:'可用',quota:'額度保護，等待重設',login:'需重新登入',billing:'需核對扣款設定',check:'暫時無法驗證',model:'找不到訂閱模型',review:'需複核訂閱設定'}
 const stages={waiting:'等待家用端分析',running:'正在分析',complete:'網站補分析已完成',partial:'已保存部分分析',stopped:'補分析暫停，需檢查',retry:'暫時未取得分析，稍後重試',combined:'已合併教練分析',fallback:'家用分析未及合併，已保留雲端報告'}
 const age=h?Math.floor(Date.now()/1000-h.time):Infinity
 const fresh=age>=0&&age<=1200
 const state={paused:'暫停分析',idle:'等待新活動',running:'正在分析新活動',ready:'分析已產生',failed:'分析未完成',cooldown:'暫停重試，保留數據分析',expired:'本次等待結束'}
 const updated=h&&Number.isFinite(age)?new Date(h.time*1000).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false}):'尚未取得'
 const info=['Gemini'].map(n=>'<div class="row"><b>'+n+'</b><span class="pill">'+(fresh?reasons[h[n]]||'待確認':'狀態待更新')+'</span></div>').join('')
 return '<section><h2>家用 Gemini 狀態</h2>'+info+'<small>家用端 · '+(fresh?state[h.phase]||'檢查中':'未收到近期回報')+'<br>最後檢查　'+esc(updated)+'</small>'+(stages[progress]?'<p><b>本次活動</b>　'+(progress==='running'&&!fresh?'等待更新':stages[progress])+'</p>':'')+'</section>'
}

function report(a){
 if(!a)return '<section>目前沒有已封存的活動。</section>'
 const byDistance=a.meters>0
 const mainValue=byDistance?km(a.meters):clock(a.seconds)
 const stats=byDistance?[['時間 · 分秒',clock(a.seconds)],['配速 / km',clock(a.seconds*1000/a.meters)]]:[]
 stats.push(['平均心率',a.hr?Math.round(a.hr):'—'])
 let html='<div class="hero"><h3>'+date(a)+'</h3><h2>'+esc(a.title||a.type)+'</h2><span class="huge">'+mainValue+'</span> '+(byDistance?'km':'分秒')+'<div class="stats">'+stats.map(([l,v])=>'<div><small>'+l+'</small><b>'+v+'</b></div>').join('')+'</div></div>'
 const lesson=lessonOf(a)
 if(lesson){
  const [evidence,idea]=lesson
  html+='<section><h2>這次可以怎麼練</h2><h3>數據判讀</h3>'+block(evidence)+'<div class="ai"><h3>Gemini 通用教案</h3>'+block(idea)+'</div><small>依本次紀錄自動選用預先編寫的教案。配對不需上傳資料給 Gemini。</small></section>'
 }
 html+='<section><h2>訓練摘要　<span class="pill">'+tag(a)+'</span></h2>'+block(a.msg?.split('\n\n🏃 Gemini 教練\n')[0]||'這次活動沒有保存摘要。')+'</section>'
 if(a.details)html+='<details><summary>查看完整數據分析</summary>'+block(lesson?a.details.split(lessonMarker)[0]:a.details)+'</details>'
 const home=coachStatus(data.status,a.progress)
 html+=lesson?'<details><summary>查看家用分析狀態</summary>'+home+'</details>':home
 if(a.ai)html+='<h2>'+tag(a)+'</h2>'
 if(a.ai?.startsWith('Gemini｜')){
 const [topic,...parts]=a.ai.split('\n')
 html+='<section><h3>本次重點 · '+esc(topic.slice(7))+'</h3>'+parts.map(row=>{
 const i=row.indexOf('｜')
 return i<1?block(row):'<div class="ai"><b>'+esc(row.slice(0,i))+'</b>'+block(row.slice(i+1))+'</div>'
 }).join('')+'</section>'
 }else if(a.ai){
 const [intro,...groups]=a.ai.split(/\n\n+/)
 html+='<section>'+block(intro)+'</section>'+groups.map(g=>{const [h,...rows]=g.split('\n');return '<section><h3>'+esc(h)+'</h3>'+rows.map(r=>'<div class="ai">'+esc(r)+'</div>').join('')+'</section>'}).join('')
 }else if(!lesson)html+='<section>這筆活動尚無 Gemini 報告。家用端離線或額度不足時，仍可查看數據分析。</section>'
 if(running(a))html+='<section><h2>這次跑步</h2><div class="tabs"><button data-studio="form">加入跑姿影片</button><button data-studio="music">跑步歌單</button></div></section>'
 return html+'<button data-tab="1" class="cta">瀏覽歷史紀錄 →</button>'+install
}
function historyPage(){
 return '<h1>歷史報告</h1><div class="tabs">'+['全部','有教練建議','跑步'].map((l,i)=>button(l,'data-filter="'+i+'"',filter===i)).join('')+'</div>'+ (data.reports.map((a,i)=>filter===1&&!a.ai&&!lessonOf(a)||filter===2&&!running(a)?'':'<button class="row" data-id="'+i+'"><span><small>'+date(a)+' · '+tag(a)+'</small>'+esc(a.title||a.type)+'</span><b>'+(a.meters>0?km(a.meters)+' km':clock(a.seconds))+' ›</b></button>').join('')||'<section>目前載入的活動沒有符合的報告。</section>')+(data.more?'<button class="cta" id="more">載入更早的活動</button>':'')
}
function trends(){
 const list=[...new Map([...data.runs,...data.reports].filter(running).map(a=>[a.time,a])).values()].sort((a,b)=>b.time.localeCompare(a.time))
 if(!list.length)return '<section>尚無跑步資料。</section>'
 const end=Date.parse(list[0].time.slice(0,10)),weeks=Array.from({length:period/7},(_,i)=>({m:0,n:0,day:new Date(end-(period-i*7-1)*86400000).toISOString().slice(5,10)}))
 for(const a of list){const w=weeks.at(-1-Math.floor((end-Date.parse(a.time.slice(0,10)))/604800000));if(w&&a.meters>0){w.m+=a.meters;w.n++}}
 const max=Math.max(1,...weeks.map(w=>w.m)),step=320/weeks.length
 return '<h1>訓練趨勢</h1><div class="tabs">'+[28,56,84].map(n=>button(n+' 天','data-period="'+n+'"',period===n)).join('')+'</div><div class="hero"><h3>截至 '+esc(list[0].time.slice(0,10))+' · 已記錄跑量</h3><span class="huge">'+km(weeks.reduce((s,w)=>s+w.m,0))+'</span> km<p>'+weeks.reduce((s,w)=>s+w.n,0)+' 次跑步</p></div><section><h2>每七天跑量</h2><svg class="chart" viewBox="0 0 320 148" aria-label="由左至右每七天公里數">'+weeks.map((w,i)=>{const h=100*w.m/max,x=(i+.5)*step;return '<rect x="'+(x-step*.31)+'" y="'+(120-h)+'" rx="5" width="'+step*.62+'" height="'+h+'" fill="'+(i===weeks.length-1?'#82c849':'#206e60')+'"/><text x="'+x+'" y="'+(113-h)+'" font-size="10" text-anchor="middle">'+(w.m?Math.round(w.m/1000):'–')+'</text>'}).join('')+'</svg><p class="muted">以最近一次跑步為終點。僅計有距離的跑步，空白區間可能缺少紀錄。</p>'+weeks.reverse().map(w=>'<div class="row">'+w.day+' 起 · '+w.n+' 筆 <b>'+km(w.m)+' km</b></div>').join('')+'</section>'
}
function shoePrefs(){
 const shoes=data.shoes||[]
 if(!shoes.length)return ''
 return '<details><summary>各類跑步的常用鞋</summary><p>選好後會顯示在今天首頁，僅保存在這台裝置。</p>'+workouts.map((w,i)=>'<label>'+w+'<select id="shoe'+i+'"><option value="">未指定</option>'+shoes.map(s=>'<option '+(s===safeGet('pocket-shoe-'+i)?'selected ':'')+'value="'+esc(s)+'">'+esc(s)+'</option>').join('')+'</select></label>').join('')+'<small id="shoeNote" role="status"></small></details>'
}
function gear(){
 const state={open:'待選鞋',selected:'待確認',queued:'已確認',working:'寫回中',done:'已完成',review:'請核對'}
 return '<h1>跑鞋管理</h1>'+shoePrefs()+'<section><h2>活動選鞋</h2><p>到 LINE 送出預填文字，核對活動和鞋款。按「確認寫回」後才會更新 Garmin。</p>'+line('活動選鞋')+line('寫回進度')+'</section><h2>最近選鞋進度</h2>'+(data.activity.map(a=>'<section><small>'+esc(a.stamp)+'</small><h3>'+esc(state[a.state]||'待核對')+'</h3>'+esc(a.old||'未指定')+(a.shoe?' → '+esc(a.shoe):'')+'</section>').join('')||'尚無資料')+'<section><h2>最近同步的跑鞋 · '+data.shoes.length+'</h2>'+data.shoes.map(s=>'<p>◈　'+esc(s)+'</p>').join('')+line('我的跑鞋')+'</section>'
}
function stopVideo(){
 if(videoURL) URL.revokeObjectURL(videoURL)
 videoURL=''
}
function clearStudio(){
 stopVideo()
 studioTab='health'
 const pane=$('#localStudio')
 if(pane){pane.hidden=true;pane.innerHTML=''}
}
function homeFrame(){
 const pane=$('#localStudio')
 if(!pane)return
 if(!pane.innerHTML)pane.innerHTML='<div class="localBar"><b>本機連線</b><button id="disconnect">關閉</button></div>'+
 '<iframe title="家用健康、跑姿與音樂" src="http://127.0.0.1:8501/?embed=true&amp;pocket=studio" referrerpolicy="no-referrer" allow="local-network-access; loopback-network" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups allow-popups-to-escape-sandbox"></iframe>'+
 '<details><summary>沒有顯示配對畫面？</summary><p>請在家用 Windows 電腦啟動 first-start.cmd，確認瀏覽器允許此網站連線本機，再關閉此區重試。若瀏覽器限制內嵌，可直接使用本機日誌。</p><a href="http://127.0.0.1:8501/" target="_blank" rel="noreferrer">開啟本機日誌 ↗</a></details>'
 pane.hidden=false
}
function healthPanel(){
 const rows=data.reports.filter(a=>a.time).slice().sort((a,b)=>b.time.localeCompare(a.time))
 if(!rows.length)return '<section>目前沒有已載入的活動。可在家用電腦查看健康資料。</section>'
 const latest=rows[0].time.slice(0,10),end=Date.parse(latest)
 const week=rows.filter(a=>{const dt=end-Date.parse(a.time.slice(0,10));return dt>=0&&dt<7*86400000})
 const hours=week.filter(a=>Number.isFinite(a.seconds)&&a.seconds>0)
 const days=new Set(week.map(a=>a.time.slice(0,10))).size
 return '<section><h2>近七天活動</h2><small>截至 '+esc(latest)+' · 僅統計已載入的報告</small>'+
 '<div class="studioStats"><div><b>'+days+'</b> 活動日</div><div><b>'+(hours.length?Math.round(hours.reduce((n,a)=>n+a.seconds,0)/60):'—')+'</b> 分鐘</div></div>'+
 '<p class="muted">未記錄的日期不等於休息日。缺少時間的活動不計入分鐘。</p></section>'+
 '<section><h2>身體與恢復</h2><p>體重、體脂、身體能量、壓力、睡眠、HRV 和靜息心率的 28 天趨勢只在家用電腦顯示。</p></section>'
}
function formPanel(){
 const run=data.reports[sel]&&running(data.reports[sel])?data.reports[sel]:null
 return '<section><h2>影片步頻</h2><p>選擇原速跑步影片，逐次暫停在左右腳交替落地的畫面。第一次落地按一次，至少標記四次。</p>'+
 (run?'<p class="ai">'+date(run)+' · 全程平均步頻 '+(Number.isFinite(run.cadence)&&run.cadence>0?Math.round(run.cadence)+' 步／分':'未提供')+'</p>':'')+
 '<input type="file" accept="video/*" id="film" aria-label="選擇跑步影片"><video id="clip" controls playsinline hidden></video>'+
 '<div class="tabs"><button id="mark" disabled>標記落地</button><button id="undoMark" disabled>撤銷一次</button></div>'+
 '<p id="cadence" role="status">影片只在此分頁播放，不上傳、不保存。</p>'+
 '<small>片段和全程的步頻不可直接比較。離開本頁會清除標記。完整骨架與角度分析請使用家用功能。</small></section>'
}
function measureSteps(points){
 if(points.length<4)return null
 return Math.round(60*(points.length-1)/(points.at(-1)-points[0]))
}
function bindVideo(){
 const film=$('#film'),clip=$('#clip'),mark=$('#mark'),undo=$('#undoMark'),out=$('#cadence')
 const points=[]
 function update(){
  const rate=measureSteps(points)
  undo.disabled=!points.length
  out.textContent='已標記 '+points.length+' 次'+(rate?' · 片段約 '+rate+' 步／分':' · 至少需要四次落地')
 }
 film.onchange=()=>{
  stopVideo();points.length=0;update();mark.disabled=true;clip.hidden=true
  clip.removeAttribute('src')
  const f=film.files[0]
  if(!f||!f.type.startsWith('video/')){out.textContent='請選擇瀏覽器支援的影片。';return}
  videoURL=URL.createObjectURL(f);clip.src=videoURL;clip.hidden=false
 }
 clip.onloadedmetadata=()=>{mark.disabled=false}
 clip.onerror=()=>{mark.disabled=true;out.textContent='無法播放，請改用支援的影片格式。'}
 mark.onclick=()=>{
  clip.pause()
  const t=clip.currentTime,gap=t-points.at(-1)
  if(!Number.isFinite(t)||points.length&&(gap<.15||gap>1.2)){
   out.textContent='請往後移到下一次落地，確認沒有漏步或重複標記。';return
  }
  points.push(t);update()
 }
 undo.onclick=()=>{points.pop();update()}
}
const workouts=['輕鬆跑','長距離','節奏跑','間歇跑','恢復跑','比賽']
const MAIN_MUSIC='pocket-music-main-v1'
const musicKey=i=>i===0?MAIN_MUSIC:'pocket-music-v1-'+(i-1)
const safeGet=k=>{try{return localStorage.getItem(k)||''}catch{return ''}}
function taipeiDay(){
 const pieces=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',year:'numeric'}).formatToParts(new Date())
 return ['year','month','day'].map(k=>pieces.find(x=>x.type===k).value).join('-')
}
function todayPlan(rows,day){
 const last=rows.filter(a=>running(a)&&a.time&&a.time.slice(0,10)<=day)
  .sort((a,b)=>b.time.localeCompare(a.time))[0]
 if(!last)return null
 const age=(Date.parse(day)-Date.parse(last.time.slice(0,10)))/86400000
 if(!(age>=1&&age<=14))return null
 const line=String(last.details||'').split(lessonMarker)[0].split('\n').find(l=>l.startsWith('📅 '))||
  String(last.msg||'').split('\n').find(l=>l.startsWith('📅 '))
 const m=/^📅 (\d\d\/\d\d) 原排 ([^。\n]{1,65})。/.exec(line||'')
 if(!m||m[1]!==day.slice(5).replace('-','/'))return null
 const rest=/保留休息|休息日|\brest\b/i.test(line)
 const rules=[/基礎|慢跑|輕鬆|有氧|\b(easy|base|zone 2)\b/i,/長距離|長跑|long run|\blsd\b/i,/節奏|乳酸閾值|tempo|threshold/i,/間歇|衝刺|interval|sprint|vo2 ?max/i,/恢復跑|recovery run/i]
 rules.push(/比賽|賽事日|\brace day\b/i)
 const hits=workouts.filter((w,i)=>rules[i].test(m[2]))
 return {name:m[2],rest,mode:!rest&&hits.length===1&&!/騎|自行車|游泳|重訓|單車|cycling|swim|bike|strength/i.test(m[2])?hits[0]:'',source:last.time.slice(5,10).replace('-','/')}
}
const mixPrefix='https://dqeitaly-cell.github.io/coach-pocket/#mix=1.'
const playlistRoot='https://open.spotify.com/playlist/'
const slotTitle=i=>i?'pocket-list-title-'+i:'pocket-main-title'
const moodName=v=>({'-1':'聽膩了',1:'很帶勁',2:'普通',0:''})[v]
function decodeMix(link){
 if(!link.startsWith(mixPrefix))return null
 const body=link.slice(mixPrefix.length)
 if(!/^[A-Za-z0-9_-]{1,3000}$/.test(body))return null
 try{
  const bytes=Uint8Array.from(atob(body.replaceAll('-','+').replaceAll('_','/')),ch=>ch.charCodeAt(0))
  const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  if(!Array.isArray(rows)||!rows.length||rows.length>7)return null
  const slots=new Set(),scores=new Map()
  for(const r of rows){
   if(!Array.isArray(r)||r.length!==4)return null
   const [i,pid,name,mood]=r
   if(!Number.isInteger(i)||i<0||i>6||slots.has(i)||typeof pid!=='string'||!/^[a-zA-Z0-9]{22}$/.test(pid)||
    typeof name!=='string'||!name.trim()||[...name].length>45||/[\p{C}\p{Zl}\p{Zp}]/u.test(name)||
    ![-1,0,1,2].includes(mood)||(scores.has(pid)&&scores.get(pid)!==mood))return null
   slots.add(i);scores.set(pid,mood)
  }
  return {rows}
 }catch{return null}
}
const hasTraining=()=>workouts.some((_,j)=>musicUrl(safeGet(musicKey(j+1))))
function exportMix(){
 const rows=[]
 for(let i=hasTraining()?1:0;i<=workouts.length;i++){
  const url=musicUrl(safeGet(musicKey(i)))
  if(!url.startsWith(playlistRoot))continue
  const mood=Number(safeGet('pocket-mood-'+url))
  rows.push([i,url.slice(playlistRoot.length),musicName(url,i),[-1,1,2].includes(mood)?mood:0])
 }
 return encodeMix(rows)
}
function encodeMix(rows){
 if(!rows.length)return ''
 const bytes=new TextEncoder().encode(JSON.stringify(rows))
 const link=mixPrefix+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 return decodeMix(link)?link:''
}
function moodCode(rows){
 let value=0,keys=''
 for(const [i,pid,,m] of [...rows].sort((a,b)=>a[0]-b[0])){
  if(!i||!m)continue
  value|=(m&3)<<(2*(i-1))
  keys+=String(i)+pid
 }
 if(!value)return ''
 const digits=String(value).padStart(4,'0')
 let check=0
 for(const c of digits+keys)check=(check*131+c.charCodeAt(0))%9973
 return digits+' '+String(check).padStart(4,'0')
}
function moodPanel(){
 const rows=decodeMix(exportMix())?.rows.filter(r=>r[0]&&r[3])||[]
 const code=moodCode(rows)
 if(!code)return '<p>到「今天」選一種跑法，展開「這張聽起來如何？」評分後再回來。</p>'
 return '<p>在家用版 Spotify 的「手機掃碼匯入 · 傳回聽感」輸入下方數字。</p><strong class="moodCode">'+code+'</strong>'+
 rows.map(([i,,,m])=>'<div class="between"><span>'+workouts[i-1]+'</span><b>'+moodName(m)+'</b></div>').join('')+
 '<p>只傳已評分的歌單。聽感改變後請用新碼。</p>'
}
function previewSet(rows){
 if(rows.some(r=>r[0]))rows=rows.filter(r=>r[0])
 const changed=rows.filter(([i,pid])=>safeGet(musicKey(i))&&safeGet(musicKey(i))!==playlistRoot+pid)
 const rated=rows.some(([,pid,,mood])=>mood&&Number(safeGet('pocket-mood-'+playlistRoot+pid))!==mood)
 const empty=rows.filter(([i])=>!safeGet(musicKey(i))).length
 const apply=changed.length?(rated?'更新捷徑並帶入聽感':'更新跑法，保留手機聽感'):rated?'儲存捷徑與聽感':'一次儲存全部捷徑'
 return '<section class="incoming"><small>SPOTIFY　／　設定預覽</small><h2>帶入 '+rows.filter(r=>r[0]).length+' 種跑法'+(rows.some(r=>!r[0])?'與主歌單':'')+'</h2>'+
 rows.map(([i,pid,name,mood])=>'<a class="mixRow" href="'+playlistRoot+pid+'" rel="noreferrer" target="_blank"><span>'+esc(workouts[i-1]||'主歌單')+'</span><b>'+esc(i?workouts[i-1]+'歌單':name)+'</b><small>'+(moodName(mood)||'↗')+'</small></a>').join('')+
 '<p class="muted">只儲存在這個瀏覽器。匯入會帶入已評分的聽感，原有 Spotify 曲目和收藏不變。</p>'+
 (changed.length?'<p>將更換 '+changed.map(([i])=>workouts[i-1]||'舊捷徑').join('、')+' 的歌單。</p>':'')+
 '<button class="cta" id="acceptMusic">'+apply+'</button>'+
 (rated&&changed.length?'<button class="quiet" id="keepMood">更新跑法，保留手機聽感</button>':'')+
 (empty&&(changed.length||rated)?'<button id="fillMusic" class="quiet">只補空位，保留原設定</button>':'')+
 '<button class="quiet" id="copyForApp">複製到主畫面版</button><p id="appCopyHint" role="status"></p><textarea readonly hidden id="appCopy" aria-label="複製整組設定"></textarea>'+
 '<button class="quiet" id="cancelMusic">取消</button><p role="status">'+esc(musicMessage)+'</p></section>'
}
function saveMix(item,onlyEmpty,keepMood=false){
 const prior=new Map()
 try{
  const writes=new Map()
  for(const [i,pid,name,mood] of item.rows){
   if(!i&&item.rows.some(r=>r[0]))continue
   if(onlyEmpty&&localStorage.getItem(musicKey(i)))continue
   const url=playlistRoot+pid
   writes.set(musicKey(i),url)
   writes.set(slotTitle(i),i?workouts[i-1]+'歌單':name)
   if(!keepMood&&mood&&(!onlyEmpty||!localStorage.getItem('pocket-mood-'+url)))writes.set('pocket-mood-'+url,String(mood))
  }
  for(const [key,value] of writes){
   prior.set(key,localStorage.getItem(key))
   localStorage.setItem(key,value)
  }
  return true
 }catch{
  for(const [key,value] of [...prior].reverse()){
   try{if(value===null||value===undefined)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch{}
  }
  return false
 }
}
function mixActions(){
 return '<details class="transfer"><summary>帶到另一台裝置</summary><p>只包含歌單捷徑、名稱與聽感。貼到另一台的「我的 → Spotify」，或貼回家用版「傳回聽感」。</p>'+
 '<button id="copyMix" class="cta">複製整組設定</button><p id="mixStatus" role="status"></p><textarea readonly hidden id="mixCopy" aria-label="整組設定連結"></textarea></details>'
}
function listPanel(){
 const rows=[]
 for(let i=1;i<=workouts.length;i++){
  const url=musicUrl(safeGet(musicKey(i)))
  if(url)rows.push('<a class="mixRow" target="_blank" rel="noreferrer" href="'+esc(url)+'"><span>'+workouts[i-1]+'</span><b>'+esc(musicName(url,i))+'</b><small>↗</small></a>')
 }
 return rows.length?'<section class="mixPanel"><small>固定歌單　'+rows.length+' / 6</small><h2>選一張直接聽</h2>'+rows.join('')+'</section>':''
}
function importInfo(hash){
 if(hash.startsWith('#mix='))return decodeMix(mixPrefix.split('#')[0]+hash)
 const m=/^#music=([a-zA-Z0-9]{22})(?:&name=([^&]{1,420}))?$/.exec(hash)
 if(!m)return null
 try{
  const name=decodeURIComponent(m[2]||'我的主歌單').trim()
  if(!name||name.length>45||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(name))return null
  return {url:'https://open.spotify.com/playlist/'+m[1],name}
 }catch{return null}
}
let activeMusicMode='',pendingMusic=null, musicMessage='', selectedDay='', chosenMode='', alternate=0
function readImport(){
 if(!/^#(music|mix)=/.test(window.location?.hash||''))return
 pendingMusic=importInfo(window.location.hash)
 window.history.replaceState(null,'',window.location.pathname+window.location.search)
 musicMessage=pendingMusic?'':'歌單連結格式有誤，沒有儲存。'
 tab=5
}
function previewMusic(){
 if(!pendingMusic)return musicMessage?'<p class="ai" role="status">'+esc(musicMessage)+'</p>'+(!data&&!hasTraining()&&musicMessage.startsWith('已儲存')&&musicUrl(safeGet(MAIN_MUSIC))?'<a class="cta" href="'+esc(musicUrl(safeGet(MAIN_MUSIC)))+'" rel="noreferrer">開啟 Spotify ↗</a>':''):''
 if(pendingMusic.rows)return previewSet(pendingMusic.rows)
 const existing=musicUrl(safeGet(MAIN_MUSIC))
 const conflict=existing&&existing!==pendingMusic.url
 return '<section class="incoming"><small>手機歌單捷徑</small><h2>'+esc(pendingMusic.name)+'</h2>'+
 '<p>只在目前的瀏覽器儲存捷徑。若平常從 iPhone 主畫面開啟教練，請在該視窗使用「匯入歌單」。</p>'+
 '<a href="'+esc(pendingMusic.url)+'" target="_blank" rel="noreferrer">先在 Spotify 查看 ↗</a>'+
 '<button class="cta" id="acceptMusic">'+(conflict?'取代原本的主歌單捷徑':'設為我的主歌單')+'</button>'+
 '<button class="quiet" id="cancelMusic">取消</button><p role="status">'+esc(musicMessage)+'</p></section>'
}
function musicName(url,i){
 if(i===0&&url===musicUrl(safeGet(MAIN_MUSIC)))return safeGet('pocket-main-title').slice(0,45)||'我的主歌單'
 return workouts[i-1]+'歌單'
}
function saveMain(item){
 if(!item||musicUrl(item.url)!==item.url||!item.url.startsWith('https://open.spotify.com/playlist/'))return false
 try{
  localStorage.removeItem('pocket-main-title')
  localStorage.setItem(MAIN_MUSIC,item.url)
  localStorage.setItem('pocket-main-title',item.name)
  return true
 }catch{return false}
}
function musicChoices(mode){
 const seen=new Set(),list=[]
 const first=workouts.indexOf(mode)+1
 for(const i of (hasTraining()?[first,...workouts.map((_,j)=>j+1)]:[0])){
  if(!i&&hasTraining())continue
  const url=musicUrl(safeGet(musicKey(i)))
  if(!url||seen.has(url))continue
  seen.add(url)
  list.push({url,i,title:musicName(url,i),score:Number(safeGet('pocket-mood-'+url))||0})
 }
 return list.sort((a,b)=>Number(b.i===first)-Number(a.i===first)||(a.score===-1)-(b.score===-1)||Number(b.score===1)-Number(a.score===1))
}
function musicCard(mode){
 if(!mode&&hasTraining())return '<section class="listen"><h2>依訓練模式聽歌</h2><p>選擇上方跑法，就能開啟對應歌單。</p><button data-studio="music">查看訓練歌單</button></section>'
 const list=musicChoices(mode),current=list[alternate%list.length]
 if(!current||(hasTraining()&&list[0].i!==workouts.indexOf(mode)+1))return '<section class="listen"><small>SPOTIFY</small><h2>把歌單帶到手機</h2><p>複製教練給你的設定連結或 Spotify 歌單連結，第一次匯入後就能在這裡播放。</p><button class="cta" data-studio="music">匯入歌單</button></section>'
 const {url,title,score}=current
 const rating=(v,label)=>'<button data-mood="'+v+'" aria-pressed="'+(score===v)+'">'+label+'</button>'
 return '<section class="listen"><div class="between"><small>SPOTIFY　／　'+(current.i?workouts[current.i-1]:'我的主歌單')+'</small><button class="quiet" data-studio="music">管理</button></div>'+
 '<h2>'+esc(title)+'</h2><div class="playrow"><a class="cta" href="'+esc(url)+'" rel="noreferrer" target="_blank">▶　開啟 Spotify</a>'+
 (list.length>1?'<button id="nextMusic">換一張</button>':'')+'</div>'+
 '<details><summary>這張聽起來如何？</summary><div class="tabs">'+rating(1,'很帶勁')+rating(2,'普通')+rating(-1,'聽膩了')+'</div><small>只影響此裝置的排序，再按一次取消。優先保留當天跑法，聽膩的備選歌單排到最後。</small></details></section>'
}
function todayPage(){
 const day=taipeiDay(),plan=todayPlan(data.reports,day)
 if(day!==selectedDay){selectedDay=day;chosenMode='';alternate=0}
 const mode=chosenMode||plan?.mode||'';activeMusicMode=mode
 const latest=data.reports[0],today=latest?.time?.slice(0,10)===day
 const head=chosenMode|| (plan?.rest?'休息日':plan?.name)||'今天想怎麼跑？'
 const note=chosenMode?'今天手動選擇，沒有變更 Garmin。':plan?plan.source+' 報告中的原排課表，請以手錶最新安排為準。':'沒有可確認的今日課表，可自行選擇。'
 const modes=[...workouts,'休息日']
 const hero='<div class="hero agenda"><h3>'+day.replaceAll('-',' / ')+'　·　今天</h3><h1>'+esc(head)+'</h1><p>'+note+'</p>'+
 '<div class="modes">'+modes.map((w,i)=>'<button data-mode="'+i+'" aria-pressed="'+(w===(chosenMode||(plan?.rest?'休息日':mode)))+'">'+w+'</button>').join('')+'</div>'+
 (chosenMode?'<button class="quiet" id="restorePlan">取消手動選擇</button>':'')+'</div>'
 const last=latest?'<section><div class="between"><small>'+(today?'今天的活動':'上次活動')+'　·　'+date(latest)+'</small><button class="quiet" data-tab="1">歷史 ›</button></div>'+
 '<button class="row latest" data-id="0"><span>'+esc(latest.title||latest.type||'運動')+'</span><b>'+(latest.meters>0?km(latest.meters)+' km':clock(latest.seconds))+' ›</b></button>'+
 (running(latest)?'<div class="tabs"><button data-runform="0">加入跑姿影片</button><button data-tab="2">跑量趨勢</button></div>':'')+'</section>':'<section>尚無活動紀錄。手錶同步後按右上角「更新」。</section>'
 const shoe=mode&&workouts.includes(mode)?safeGet('pocket-shoe-'+workouts.indexOf(mode)):''
 const equipment='<button class="row" data-tab="3"><span>'+(shoe&&data.shoes?.includes(shoe)?'我的常用鞋 · '+esc(shoe):'跑鞋與裝備')+'</span><b>›</b></button>'
 const rest=chosenMode?chosenMode==='休息日':plan?.rest
 return previewMusic()+hero+(rest?'<section><h2>今天留給恢復</h2><button class="row" data-studio="music">瀏覽我的歌單 ›</button></section>':musicCard(mode))+last+equipment+
 '<button class="row" data-studio="home">家用健康總覽與日誌 <b>›</b></button>'
}
function musicPanel(){
 return '<div id="fixedList"></div><section><details><summary>傳回聽感</summary><div id="moodPanel"></div></details></section><section><h2>訓練歌單設定</h2><label>訓練模式<select id="workout"><option hidden disabled>選擇跑法</option>'+workouts.map(w=>'<option>'+w+'</option>').join('')+'</select></label>'+
 '<div id="playlistOut"></div><p role="status" id="musicStatus"></p>'+
 '<details id="musicEdit"><summary>匯入或更換歌單</summary><p>可一次貼上整組設定。單張歌單請先選用途，再貼上 Spotify 網址。</p>'+
 '<label>設定連結、歌單或電台<input type="url" id="playlist" placeholder="貼上連結" autocomplete="off" maxlength="3100"></label>'+
 '<div class="tabs"><button id="saveMusic" class="active">儲存捷徑</button><button id="forgetMusic">移除捷徑</button></div></details>'+
 mixActions()+'<button data-tab="5" class="cta">回到今天</button><small>設定一次後，同一張歌單換歌不用再匯入。捷徑只存在這個瀏覽器，不會更改 Spotify 音樂庫。</small></section>'
}
function musicUrl(s){
 const found=/^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?((?:playlist|station\/(?:track|artist|album))\/[a-zA-Z0-9]{22})\/?(?:\?[^\s]*)?$/i.exec(String(s||'').trim())
 return found&&!/[?&]pt=/i.test(s)?'https://open.spotify.com/'+found[1]:''
}
function incomingUrl(s){
 const prefix='https://dqeitaly-cell.github.io/coach-pocket/'
 return s.trim().startsWith(prefix+'#music=')?importInfo(s.trim().slice(prefix.length)):null
}
function bindMusic(){
 const mode=$('#workout'),field=$('#playlist'),out=$('#playlistOut'),msg=$('#musicStatus')
 mode.selectedIndex=Math.max(1,workouts.indexOf(activeMusicMode)+1)
 const id=()=>musicKey(mode.selectedIndex)
 function show(){
  msg.textContent=''
  $('#fixedList').innerHTML=listPanel()
  $('#moodPanel').innerHTML=moodPanel()
  const url=musicUrl(safeGet(id()))
  $('#musicEdit').open=!url
  field.value=url
  $('#forgetMusic').hidden=!url
  const kind=workouts[mode.selectedIndex-1]||'跑步'
  out.innerHTML=url?'<h3>'+esc(musicName(url,mode.selectedIndex))+'</h3><a class="cta" target="_blank" rel="noreferrer" href="'+esc(url)+'">在 Spotify 開啟我的歌單 ↗</a>':
   '<p class="muted">還沒有'+kind+'私人歌單捷徑。已有歌單就從下方匯入，新歌單可在教練對話中建立。</p>'
 }
 mode.onchange=show
 $('#copyMix').onclick=async()=>{
  const link=exportMix(),hint=$('#mixStatus'),box=$('#mixCopy')
  box.hidden=true;box.value=''
  if(!link){hint.textContent='目前沒有可傳送的 Spotify 歌單。';return}
  try{await navigator.clipboard.writeText(link);hint.textContent='已複製，請貼到自己的另一台裝置。'}
  catch{box.hidden=false;box.value=link;box.select();hint.textContent='請長按下方連結並複製。'}
 }
 $('#saveMusic').onclick=()=>{
  const value=field.value.trim()
  if(value.startsWith(mixPrefix.split('#')[0]+'#mix=')){
   const batch=decodeMix(value)
   if(!batch){msg.textContent='設定連結不完整，請重新複製。';return}
   pendingMusic=batch;musicMessage='';tab=5;draw();return
  }
  const item=incomingUrl(field.value)
  const url=item?.url||musicUrl(field.value)
  if(!url){msg.textContent='請貼上完整設定連結或 Spotify 一般歌單連結，請勿使用協作者邀請。';return}
  try{
   {
    if(url!==safeGet(id()))localStorage.removeItem(slotTitle(mode.selectedIndex))
    if(item)localStorage.setItem(slotTitle(mode.selectedIndex),workouts[mode.selectedIndex-1]+'歌單')
    localStorage.setItem(id(),url)
   }
   alternate=0;show();msg.textContent='已儲存，回到今天即可開啟。'
  }catch{msg.textContent='本機儲存失敗。'}
 }
 $('#forgetMusic').onclick=()=>{try{
  localStorage.removeItem(id())
  localStorage.removeItem(slotTitle(mode.selectedIndex))
  alternate=0;show();msg.textContent='已移除本機捷徑。'
 }catch{msg.textContent='無法變更本機儲存。'}}
 show()
}
function studio(){
 const tabs=[['health','健康'],['form','跑姿'],['music','Spotify'],['home','家用']]
 const body={health:healthPanel,form:formPanel,music:musicPanel,home:()=>''}
 return '<h1>我的訓練室</h1><div class="tabs">'+tabs.map(([k,l])=>button(l,'data-studio="'+k+'"',studioTab===k)).join('')+'</div>'+
 body[studioTab]()+'<a class="row" href="./progress.html" target="_blank" rel="noopener">開發進度與驗收清單 ↗</a><section class="homeCard"><h2>家用完整功能</h2><p>在家用電腦執行 first-start.cmd 後，可在此頁使用健康總覽、影片跑姿研究室和個人曲庫。手機不會連到家中的資料庫。</p>'+
 '<button id="openHome" class="cta">'+($('#localStudio')?.innerHTML?'回到家用功能':'連接家用電腦')+'</button></section>'
}
function draw(top=true){
 stopVideo()
 nav.hidden=$('#exit').hidden=false
 $('#refresh').hidden=tab===4&&studioTab==='form'
 nav.innerHTML=navOrder.map(i=>button('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg>'+navText[i],'data-tab="'+i+'"',i===(tab===2?0:tab))).join('')
 const analysis='<div class="tabs">'+button('運動報告','data-tab="0"',tab===0)+button('跑量趨勢','data-tab="2"',tab===2)+'</div>'
 main.innerHTML=(tab===0||tab===2?analysis:'')+[()=>report(data.reports[sel]),historyPage,trends,gear,studio,todayPage][tab]()
 if(tab===3&&data.shoes?.length)workouts.forEach((w,i)=>{
  const select=$('#shoe'+i)
  select.onchange=()=>{try{localStorage.setItem('pocket-shoe-'+i,select.value);$('#shoeNote').textContent='已更新常用鞋。'}catch{$('#shoeNote').textContent='無法儲存常用鞋。'}}
 })
 const pane=$('#localStudio')
 if(pane)pane.hidden=tab!==4||studioTab!=='home'||!pane.innerHTML
 if(tab===4&&studioTab==='form')bindVideo()
 if(tab===4&&studioTab==='music')bindMusic()
 if(top)scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.id==='copyForApp'&&pendingMusic?.rows){
  const link=encodeMix(pendingMusic.rows)
  const box=$('#appCopy'),hint=$('#appCopyHint')
  const fallback=()=>{box.hidden=false;box.value=link;box.select();hint.textContent='長按複製，再貼到主畫面版「我的 → Spotify → 匯入或更換歌單」。'}
  if(!navigator.clipboard?.writeText){fallback();return}
  navigator.clipboard.writeText(link).then(()=>{hint.textContent='已複製。回主畫面版「我的 → Spotify → 匯入或更換歌單」貼上。'},fallback)
  return
 }
 const accepting=['acceptMusic','fillMusic','keepMood'].includes(b.id)
 if(accepting||b.id==='cancelMusic'||b.id==='cancelMusicGate'){
  if(accepting&&pendingMusic){
   const success=pendingMusic.rows?saveMix(pendingMusic,b.id==='fillMusic',b.id==='keepMood'):saveMain(pendingMusic)
   if(!success){musicMessage='無法儲存，請確認瀏覽器允許本機儲存。'}
   else{pendingMusic=null;alternate=0;musicMessage='已儲存到這個瀏覽器。'+(data?'':'若主畫面 App 是另一個視窗，請在該視窗另外匯入一次。')}
  }else{pendingMusic=null;musicMessage=''}
  if(data){tab=5;draw()}else gate()
  return
 }
 if(data&&!pendingMusic)musicMessage=''
 if(b.id==='openHome'){
  if(data){studioTab='home';tab=4;draw(false)}
  else main.innerHTML='<h1>家用訓練室</h1><p class="muted">健康、運動日誌、跑姿與音樂由這台電腦提供。關閉後回到報告登入頁。</p>'
  homeFrame();$('#localStudio').scrollIntoView({block:'start'});return
 }
 if(b.id==='disconnect'){clearStudio();if(data)draw();else gate();return}
 if(!data)return
 const d=b.dataset
 if('mode'in d){chosenMode=[...workouts,'休息日'][+d.mode];alternate=0}
 else if(b.id==='restorePlan'){chosenMode='';alternate=0}
 else if(b.id==='nextMusic'){alternate++;draw(false);return}
 else if('mood'in d){
  const list=musicChoices(activeMusicMode),item=list[alternate%list.length]
  if(!item)return
  try{
   const k='pocket-mood-'+item.url
   if(item.score===+d.mood)localStorage.removeItem(k)
   else localStorage.setItem(k,d.mood)
   alternate=0;draw(false);note.textContent=item.score===+d.mood?'已取消回饋。':'已記住你對「'+item.title+'」的回饋。'
  }catch{note.textContent='無法儲存回饋。'}
  return
 }
 else if('runform'in d){sel=+d.runform;tab=4;studioTab='form'}
 else if('tab'in d)tab=+d.tab
 else if('studio'in d){tab=4;studioTab=d.studio}
 else if('id'in d){sel=+d.id;tab=0}
 else if('period'in d)period=+d.period
 else if('filter'in d)filter=+d.filter
 else if(b.id==='more')return load(null,true)
 else return
 draw()
})
window.addEventListener('pageshow',e=>{if(e.persisted)load()})
window.addEventListener('storage',e=>{if(e.key===key){gate();load()}})
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
window.addEventListener('hashchange',()=>{if(/^#(music|mix)=/.test(window.location?.hash||'')){readImport();if(data)draw();else gate()}})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&data&&tab===5&&selectedDay!==taipeiDay())draw()})
if(self===top){readImport();load()}
