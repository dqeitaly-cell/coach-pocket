'use strict'
const $=s=>document.querySelector(s), main=$('article'), nav=$('nav'),note=$('#notice')
const endpoint='https://ofozpgxuovxothtgqcfu.supabase.co/functions/v1/line-shoe-menu/mobile'
const key='coach-pocket-v1', esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const install='<details><summary>加入手機主畫面</summary><p class="text">從 LINE 請先改用外部瀏覽器開啟。\niPhone 在 Safari 點分享 → 加入主畫面。\nAndroid 在 Chrome 點選單 → 加入主畫面或安裝。\n從主畫面開啟後再登入，避免切換瀏覽器需要重新驗證。</p></details>'
const labels=['報告','歷史','趨勢','跑鞋'],icons=['M3 12h4l3-8 4 16 3-8h4','M4 4h16v17H4z M4 9h16M8 2v4m8-4v4M8 14h8','M3 20h18M5 16v-4m7 4V8m7 8V3','M3 8l4 2 4-5 5 7 5 2v4H3zM3 15h17M13 9l-2 2']
let data,tab=0,sel=0,period=28,filter=0,epoch=0
const button=(label,attr,active)=>'<button '+attr+' class="'+(active?'active':'')+'">'+label+'</button>'
const line=s=>'<a rel="noreferrer" href="https://line.me/R/oaMessage/'+encodeURIComponent(data.bot)+'/?'+encodeURIComponent(s)+'">在 LINE 開啟「'+s+'」 ↗</a>'
function gate(){
 data=null;sel=tab=filter=0;nav.hidden=$('#refresh').hidden=$('#exit').hidden=true
 main.innerHTML='<div class="hero"><h3>RUN JOURNAL　/　02</h3><h1>每次運動，都有紀錄。</h1><p>從運動數據找出下次練習的重點，追蹤跑量與每雙跑鞋。</p></div><section><h2>本人登入</h2><p>在教練 LINE 私聊點「完整報告」，複製最新的 16 碼驗證碼。五分鐘內有效。</p><form><input type="password" aria-label="一次性驗證碼" autocomplete="one-time-code" placeholder="貼上驗證碼" required maxlength="32"><button class="cta">開啟我的報告 →</button></form>' + '<p class="muted">僅限私人裝置。登入維持 30 天，重新驗證會取代上一台裝置。</p></section>'+install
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
function gear(){
 const state={open:'待選鞋',selected:'待確認',queued:'已確認',working:'寫回中',done:'已完成',review:'請核對'}
 return '<h1>跑鞋管理</h1><section><h2>活動選鞋</h2><p>到 LINE 送出預填文字，核對活動和鞋款。按「確認寫回」後才會更新 Garmin。</p>'+line('活動選鞋')+line('寫回進度')+'</section><h2>最近選鞋進度</h2>'+(data.activity.map(a=>'<section><small>'+esc(a.stamp)+'</small><h3>'+esc(state[a.state]||'待核對')+'</h3>'+esc(a.old||'未指定')+(a.shoe?' → '+esc(a.shoe):'')+'</section>').join('')||'尚無資料')+'<section><h2>最近同步的跑鞋 · '+data.shoes.length+'</h2>'+data.shoes.map(s=>'<p>◈　'+esc(s)+'</p>').join('')+line('我的跑鞋')+'</section>'
}
function draw(top=true){
 nav.hidden=$('#refresh').hidden=$('#exit').hidden=false
 nav.innerHTML=labels.map((l,i)=>button('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg>'+l,'data-tab="'+i+'"',i===tab)).join('')
 main.innerHTML=[()=>report(data.reports[sel]),historyPage,trends,gear][tab]()
 if(top)scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!data||!b)return
 const d=b.dataset
 if('tab'in d)tab=+d.tab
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
if(self===top)load()
