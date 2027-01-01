"use strict";
const SUB=["國文","數學","英語","社會","自然"],G=["A++","A+","A","B++","B+","B","C"];
const PT={"A++":7,"A+":6,"A":5,"B++":4,"B+":3,"B":2,"C":1};
const SCHOOLS=[["武陵高中",33,32],["中壢高中",31,27],["中大壢中",31,28],["桃園高中",31,25],["內壢高中",29,23],["復旦高中(私)",27,24],["陽明高中",27,24],["平鎮高中",27,19],["永豐高中",25,20],["中壢高商(綜高)",25,17],["南崁高中",25,15],["大園高中",25,18],["壽山高中",23,17],["振聲高中(私)",23,15],["楊梅高中",23,14],["觀音高中",23,11],["新屋高中",19,0],["大溪高中",19,0]];
const TIPS={國文:["先顧字詞、修辭與文意主旨，每天1篇短文","練跨文本與圖表閱讀，寫出每個選項錯在哪","加強文言文推論與長文限時作答"],
數學:["從計算、一元一次方程、比例、基本幾何圖形補起","整理函數、相似形、圓的錯題，每週重做一次","練多步驟素養題與非選擇題的完整說明"],
英語:["每天20個基本單字，聽力每天10分鐘","補文法句型，每天1到2篇閱讀與聽力","限時做長篇閱讀，整理易混淆用法"],
社會:["用時間軸和地圖整理課本主幹","史地公跨科比較，多做圖表題","練資料判讀題，訂正時寫下推論依據"],
自然:["先掌握定義、單位、基本實驗","理化計算與實驗變因分類練習","練情境題與多變因圖表判讀"]};
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let S={cls:"",exams:[[],[]],schools:SCHOOLS.map(a=>[...a]),bump:0};
try{const s=JSON.parse(localStorage.getItem("tl1"));if(s&&s.exams)S=s}catch(e){}
function save(){try{localStorage.setItem("tl1",JSON.stringify(S))}catch(e){say("這個瀏覽器無法保存資料，請用「備份」下載。")}}
function say(t){$("#msg").textContent=t}
let tab=0,ex=0,cur=0,busy=false,pending=null,progress=null,pageSeq=0,lastFiles=null,failed=false;
const VERSION="3.1";

function clean(r){const o={no:String(r.no??"").trim().slice(0,6),name:String(r.name??"").trim().slice(0,20),g:[],w:null};
 for(let i=0;i<5;i++){let v=String((r.g||[])[i]??"").toUpperCase().replace(/\s/g,"").replace(/＋/g,"+");o.g.push(G.includes(v)?v:"")}
 const w=Number(r.w);if(r.w!==null&&r.w!==""&&r.w!==undefined&&Number.isInteger(w)&&w>=0&&w<=6)o.w=w;return o}
function score(r){if(!r||r.g.some(x=>!x))return null;
 const base=r.g.reduce((a,x)=>a+(x[0]=="A"?6:x[0]=="B"?4:2),0),pts=r.g.reduce((a,x)=>a+PT[x],0);
 const w=r.w==null?4:r.w,ws=w>=4?3:w>=2?2:w>=1?1:0;
 const n={A:0,B:0,C:0};r.g.forEach(x=>n[x[0]]++);
 return{total:base+ws,pts,label:(n.A?n.A+"A":"")+(n.B?n.B+"B":"")+(n.C?n.C+"C":""),assumed:r.w==null}}
const LAB={30:"5A",28:"4A1B",26:"3A2B",24:"2A3B",22:"1A4B",20:"5B",18:"4B1C",16:"3B2C"};
const lab=(b,p)=>(LAB[b]||b+"分")+" "+p+"+";
const COMBO={A:5,B:2,C:1};
/* 學生在量尺上的位置：積分底(不含作文) 與 +數 */
const spot=r=>({b:r.g.reduce((a,x)=>a+(x[0]=="A"?6:x[0]=="B"?4:2),0),p:r.g.reduce((a,x)=>a+PT[x]-COMBO[x[0]],0)});
const ge=(s,b,p)=>s.b>b||(s.b===b&&s.p>=p);
const genCuts=()=>GEN_CUT.map(([name,tb,tp,lb,lp,req,src])=>{const o=(S.cut||{})[name]||{};return{name,tb,tp:o.t??tp,lb,lp:o.l??lp,req,src}});
function judge(s,c){const up=Number(S.bump),tp=c.tp+up,lp=c.lp+up;
 return ge(s,c.tb,tp+2)?"保":ge(s,c.tb,tp)?"穩":ge(s,c.lb,lp-2)?"衝":null}
const unmet=(r,req)=>Object.entries(req).filter(([i,g])=>PT[r.g[i]]<PT[g]).map(([i,g])=>SUB[i]+g);
function place(r){const s=spot(r),out={衝:[],穩:[],保:[]};
 for(const c of genCuts()){const k=judge(s,c);if(k)out[k].push({...c,miss:unmet(r,c.req)})}
 const hi=(a,b)=>b.tb-a.tb||b.tp-a.tp,lo=(a,b)=>-hi(a,b);
 out.衝.sort(lo);out.穩.sort(hi);out.保.sort(hi);return out}
const refText=c=>"參考 "+lab(c.tb,c.tp+Number(S.bump))+(c.src=="估"?"（圖外估計）":"")+(c.miss&&c.miss.length?"；未達圖上標示 "+c.miss.join("、"):"");
function wishes(pl){const first=[pl.衝[0]&&["衝",pl.衝[0]],pl.穩[0]&&["穩",pl.穩[0]],pl.保[0]&&["保",pl.保[0]]].filter(Boolean);
 const used=new Set(first.map(x=>x[1].name));
 const rest=[...pl.穩.map(s=>["穩",s]),...pl.保.map(s=>["保",s])].filter(x=>!used.has(x[1].name));
 return[...first,...rest].slice(0,6)}
function advice(r){const list=r.g.map((v,i)=>{let pri,why;
  if(v=="C"){pri=1;why="先升到B，積分可加2分"}
  else if(v=="B++"){pri=2;why="差一步到A，積分可加2分"}
  else if(v=="B+"){pri=3;why="先穩住B++，再挑戰A"}
  else if(v=="B"){pri=4;why="補基本概念，往B+、B++推進"}
  else if(v=="A"){pri=5;why="爭取A+，增加積點"}
  else if(v=="A+"){pri=6;why="爭取A++，增加積點"}
  else{pri=9;why="維持手感"}
  return{s:SUB[i],v,pri,why,tip:TIPS[SUB[i]][v=="C"?0:v[0]=="B"?1:2]}}).filter(x=>x.pri<9).sort((a,b)=>a.pri-b.pri).slice(0,3);
 if(r.w!=null&&r.w<4)list.unshift({s:"寫作",v:r.w+"級",why:"達4級分即可拿滿3分",tip:"每週寫1篇，先求切題、分段清楚、有具體事例"});
 return list}
const key=r=>r.no?"n"+Number(r.no):"m"+r.name;
/* ---------- 原住民加分（桃連區免試入學）：超額比序總積分 +10%，有族語認證 +35%，外加名額 ---------- */
const RATE={1:1.1,2:1.35};
const otherPts=()=>S.other??67; // 適性輔導 32 ＋ 多元學習 35
function indOf(r){const e=(S.ind||{})[key(r)];return e&&(!e.n||!r.name||[...r.name].some(c=>e.n.includes(c)))?e.v:0}
function setInd(r,v){if(!r.no&&!r.name)return;const m=S.ind=S.ind||{};if(v)m[key(r)]={n:r.name,v};else delete m[key(r)]}
const num2=n=>String(Math.round(n*100)/100);
function weigh(r,v){const sc=score(r);if(!sc||!v)return null;const raw=otherPts()+sc.total;return{raw,w:raw*RATE[v],rate:v==2?35:10,exam:sc.total}}
const indLine=(g,label)=>label+"：原始總積分 "+g.raw+"（會考 "+g.exam+"）→ 加權總積分 "+num2(g.w)+"（+"+g.rate+"%）";
const IND_NOTE="分發時先用原始總積分和一般生比序，未錄取才用加權總積分，在外加名額內和原住民生比序。加權分數不能拿一般生門檻判斷衝穩保。";
/* 外加名額部分：原始成績還不到的學校（可靠加分爭取），有填歷年參考分才判斷衝穩保 */
function indPlan(r,v){const g=weigh(r,v);if(!g)return null;const pl=place(r),got=new Set([...pl.穩,...pl.保].map(x=>x.name)),cuts=S.indCut||{};
 const above=genCuts().filter(c=>!got.has(c.name)).sort((a,b)=>a.tb-b.tb||a.tp-b.tp);
 const judgeW=n=>{const t=cuts[n];if(!t)return"";const d=g.w-t;return d>=2?"保":d>=0?"穩":d>=-2?"衝":"需加強"};
 const known=genCuts().filter(c=>cuts[c.name]).map(c=>({name:c.name,k:judgeW(c.name),t:cuts[c.name]}));
 return{g,reach:above.slice(0,4).map(c=>c.name),known}}
const planText=p=>[p.reach.length?"原始成績未達或僅能衝、可用加分爭取的學校："+p.reach.join("、"):"原始成績已達清單中各校的一般落點。",
 ...(p.known.length?p.known.map(x=>"【"+x.k+"】"+x.name+"（外加名額參考 "+num2(x.t)+" 分）"):["尚未填入外加名額參考分數，不判斷衝穩保（可在「門檻設定」填入）。"])];
function students(){const m=new Map();S.exams.forEach((e,i)=>e.forEach(r=>{const k=key(r);if(!m.has(k))m.set(k,{no:r.no,name:r.name,r:[null,null]});const s=m.get(k);s.r[i]=r;s.name=s.name||r.name}));
 return[...m.values()].sort((a,b)=>(Number(a.no)||999)-(Number(b.no)||999))}
function compare(st){const[a,b]=st.r;if(!a||!b)return null;
 if(a.name&&b.name&&a.name!==b.name)return{mismatch:true,lines:["兩次的姓名不同（"+a.name+"／"+b.name+"），請先核對座號。"]};
 const up=[],down=[];SUB.forEach((s,i)=>{const x=a.g[i],y=b.g[i];if(!x||!y)return;const d=PT[y]-PT[x];if(d>0)up.push(s+" "+x+"→"+y);if(d<0)down.push(s+" "+x+"→"+y)});
 if(a.w!=null&&b.w!=null&&a.w!=b.w)(b.w>a.w?up:down).push("寫作 "+a.w+"→"+b.w+"級");
 const A=score(a),B=score(b),lines=[];let dt=null,dp=null;
 if(A&&B){dt=B.total-A.total;dp=B.pts-A.pts;const f=n=>(n>0?"+":"")+n;lines.push("積分 "+A.total+"→"+B.total+"（"+f(dt)+"），積點 "+A.pts+"→"+B.pts+"（"+f(dp)+"）")}
 if(up.length)lines.push("進步："+up.join("、"));if(down.length)lines.push("待找回："+down.join("、"));
 let msg;
 if(dt==null)msg="資料補齊後就能完整比較。你願意再考一次、看見自己的位置，就是往前的一步。";
 else if(dt>0||(dt==0&&dp>0))msg="你的努力看得到成果！"+(up.length?"特別是"+up[0].split(" ")[0]+"。":"")+"把這次有效的讀法記下來，繼續用。";
 else if(dt==0&&dp==0)msg=up.length?"總成績持平，但有科目往上了。下一步把退步那科補回來，總分就會動。":"成績穩住了。挑一個最有機會升級的科目，每天多練20分鐘。";
 else msg="一次模考的起伏不代表你的實力上限。"+(up.length?up[0].split(" ")[0]+"有進步，這點值得肯定。":"")+"先找出失分最多的單元，一次補一個。";
 lines.push(msg);return{lines,dt,dp}}
function latest(st){return st.r[1]||st.r[0]}
/* 各科進退步：比較兩次等級並給建議 */
const STEP=["C","B","B+","B++","A","A+","A++"],BAND={A:6,B:4,C:2};
function subjects(st){const[a,b]=st.r,c=compare(st);if(!c||c.mismatch)return[];
 const out=SUB.map((name,i)=>{const x=a.g[i],y=b.g[i];
  if(!x||!y)return{name,kind:"缺資料",head:(x||"—")+" → "+(y||"—"),note:"有一次沒有等級，無法比較。",todo:"到「2 核對」確認是否缺考或漏填。",order:9};
  const d=PT[y]-PT[x],bd=BAND[y[0]]-BAND[x[0]],next=STEP[STEP.indexOf(y)+1],tip=TIPS[name][y=="C"?0:y[0]=="B"?1:2];
  const kind=d>0?"進步":d<0?"退步":"持平",head=x+" → "+y+(d?"（"+(d>0?"進":"退")+Math.abs(d)+"級）":"");
  let note,todo,order;
  if(d>0){note=bd>0?"跨上一個標示，積分多 "+bd+" 分，這是很實在的成果。":"同一標示內往上，積點增加 "+d+" 點。";
   todo="把這次有效的讀法固定下來"+(next?"，下次目標 "+next:"，保持限時練習")+"。"+tip+"。";order=next?3:5}
  else if(d<0){note=bd<0?"掉了一個標示，積分少 "+(-bd)+" 分，建議列為優先。":"同一標示內下滑，積點少 "+(-d)+" 點，及早補回。";
   todo="比對兩次考卷，分清楚錯在觀念不熟、粗心還是時間不夠；兩週內重做錯題，目標回到 "+x+"。"+tip+"。";order=bd<0?0:1}
  else{note=next?"兩次相同，下一步是 "+next+"。":"兩次都是最高等級，表現穩定。";
   todo=(next?"每週固定加練一次最常錯的題型。":"")+tip+"。";order=!next?6:y[0]=="A"?4:2}
  return{name,kind,head,note,todo,order,d}});
 if(a.w!=null&&b.w!=null){const d=b.w-a.w;out.push({name:"寫作",kind:d>0?"進步":d<0?"退步":"持平",head:a.w+"級 → "+b.w+"級",d,order:d<0?1:b.w<4?2:6,
  note:b.w>=4?"已達 4 級分，寫作積分可拿滿 3 分。":"目前寫作積分未拿滿，達 4 級分可得 3 分。",
  todo:(d<0?"和老師一起看兩次作文，找出是立意、結構還是錯字扣分。":"")+(b.w<4?"每週寫1篇，先求切題、分段清楚、有具體事例。":"每兩週練1篇，維持手感。")})}
 return out}
function focus(list){const up=list.filter(x=>x.d>0).sort((a,b)=>b.d-a.d)[0],need=list.filter(x=>x.order<=2).sort((a,b)=>a.order-b.order).slice(0,2);
 return[up?"進步最多："+up.name+"（"+up.head.split("（")[0]+"）":"",need.length?"接下來優先："+need.map(x=>x.name).join("、"):""].filter(Boolean)}
const CMPNOTE="等級是區間，同一等級內的分數起伏看不出來；兩次模考範圍與難度不同，請搭配考卷一起看。";
function vInd(st){const v=indOf(latest(st));if(!v)return"";
 const rows=st.r.map((r,i)=>{const g=r&&weigh(r,v);return g?`<tr><td>${EX[i]}</td><td>${g.exam}</td><td>${g.raw}</td><td><b>${num2(g.w)}</b></td></tr>`:""}).join("");
 return`<h3>原始成績與加權成績（原住民 +${v==2?35:10}%）</h3><div class="scroll"><table><tr><th>考次</th><th>會考積分</th><th>原始總積分</th><th>加權總積分</th></tr>${rows}</table></div><p class="mute">總積分＝非會考項目 ${otherPts()} 分＋會考積分。各科等級與積點不加權。</p>`}
function indCmp(st){const v=indOf(latest(st)),[a,b]=st.r,A=v&&a&&weigh(a,v),B=v&&b&&weigh(b,v);if(!A||!B)return"";const f=n=>(n>0?"+":"")+num2(n);
 return"原始總積分 "+A.raw+"→"+B.raw+"（"+f(B.raw-A.raw)+"），加權總積分 "+num2(A.w)+"→"+num2(B.w)+"（"+f(B.w-A.w)+"）"}
function vCmp(st){const c=compare(st);if(!c)return`<p class="mute">兩次模考都有資料才能比較。</p>`;
 const list=subjects(st);
 return[...c.lines,...(c.mismatch?[]:[indCmp(st)].filter(Boolean))].map(l=>`<p>${esc(l)}</p>`).join("")+(list.length?`<h3>各科進退步與建議</h3>${focus(list).map(l=>`<p><b>${esc(l)}</b></p>`).join("")}${list.map(x=>`<div class="stu"><b>${x.name}</b> <span class="tag">${x.kind}</span> ${esc(x.head)}<p>${esc(x.note)}</p><p>建議：${esc(x.todo)}</p></div>`).join("")}<p class="mute">${CMPNOTE}</p>`:"")}
function cmpPage(st){const W=1240,H=1754,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);
 let y=100;const text=(t,n=24,b=false,col="#17241f")=>{x.font=(b?"700 ":"400 ")+n+'px "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';x.fillStyle=col;let line="";for(const ch of String(t)){if(x.measureText(line+ch).width>W-160){x.fillText(line,80,y);y+=n*1.45;line=ch}else line+=ch}x.fillText(line,80,y);y+=n*1.45};
 text("兩次模考比較與各科建議",40,true,"#0e6b55");text("座號 "+(st.no||"—")+"　"+(st.name||""),30,true);
 const cm=compare(st),list=subjects(st);cm.lines.forEach(l=>text(l));if(!cm.mismatch&&indCmp(st))text(indCmp(st));focus(list).forEach(l=>text(l,24,true));
 for(const s of list){y+=14;text(s.name+"【"+s.kind+"】"+s.head,28,true,"#0e6b55");text(s.note);text("建議："+s.todo)}
 y=Math.max(y+20,H-90);text(CMPNOTE,19,false,"#5b6b64");return c}

/* ---------- 畫面 ---------- */
const TABS=["1 上傳","2 核對","3 個人分析","4 全班與下載","門檻設定"];
function render(){$("#nav").innerHTML=TABS.map((t,i)=>`<button data-tab="${i}" aria-selected="${i==tab}">${t}</button>`).join("");
 $("#view").innerHTML=[vUpload,vCheck,vOne,vClass,vSet][tab]();paintProgress()}
const EX=["前一次","這一次"];
const examPick=()=>`<div class="row">${[0,1].map(i=>`<button data-ex="${i}" class="${ex==i?"pri":""}">${EX[i]}模考（${S.exams[i].length}人）</button>`).join("")}</div>`;
function vUpload(){const dis=busy?"disabled":"";return`<section><h2>班級與考次</h2><p><input id="cls" placeholder="班級，例如 903" value="${esc(S.cls)}"></p>${examPick()}</section>
<section><h2>班級名冊（建議先建立）</h2><p class="mute">小字中文姓名常辨識錯誤。建立名冊後，姓名改用座號帶出。每行「座號,姓名」，可從 Excel 複製座號、姓名兩欄直接貼上。上傳 Excel 成績檔也會自動建立。換班請整份覆蓋。</p>
<textarea id="roster" aria-label="班級名冊" placeholder="1,王小明&#10;2,陳怡君">${esc(rosterText())}</textarea>
<p><button data-act="roster">儲存名冊（目前 ${Object.keys(S.roster||{}).length} 人）</button></p></section>
<section><h2>拍照或上傳檔案</h2><p>辨識結果會先到「2 核對」，確認後才加入<b>${EX[ex]}</b>模考。</p>
<div class="row"><label class="btn pri">拍照<input type="file" class="up-file" accept="image/*" capture="environment" hidden ${dis}></label>
<label class="btn pri">上傳照片／圖片<input type="file" class="up-file" accept="image/*" multiple hidden ${dis}></label>
<label class="btn">上傳 PDF／Excel／CSV<input type="file" class="up-file" accept=".pdf,.xlsx,.xls,.csv,.txt" multiple hidden ${dis}></label>
<button data-act="template">下載 CSV 範本</button></div>
<p class="mute">照片與掃描 PDF 在這台裝置上辨識，不會上傳。第一次使用需連網下載辨識模型，請稍候。正面、平整、光線均勻、全班總表的效果最好。</p>${failed&&lastFiles?`<p><button data-act="retry">重試上次的檔案</button></p>`:""}<p class="mute">版本 ${VERSION}</p></section>
<section><h2>或貼上文字</h2><p class="mute">每行一人：座號,姓名,國,數,英,社,自,寫作級分</p><textarea id="paste" placeholder="1,王小明,A,B++,B+,A+,B,4"></textarea><button data-act="paste" ${dis}>送到核對</button></section>
<section><div class="row"><button data-act="demo">載入示範資料</button><button data-act="backup">下載備份</button><label class="btn">還原備份<input type="file" id="restore" accept=".json" hidden></label><button data-act="clear">清除全部</button></div></section>`}
function editTable(rows,src){const sel=(v,i,j,low)=>`<select data-src="${src}" data-row="${i}" data-g="${j}" class="${!v||low?"low":""}" aria-label="${SUB[j]}"><option value="">？</option>${G.map(x=>`<option ${x==v?"selected":""}>${x}</option>`).join("")}</select>`;
 return rows.map((r,i)=>`<div class="stu">${src=="p"&&r.page&&(!i||rows[i-1].page!==r.page)?`<p><b>${esc(pageName(r.page))}</b></p>`:""}${r.img?`<div class="scroll"><img class="strip" src="${r.img}" alt="原始成績列"></div>`:""}
<div class="grid"><label>座號<input inputmode="numeric" data-src="${src}" data-row="${i}" data-f="no" value="${esc(r.no)}" class="${r.low&&r.low.no?"low":""}"></label><label class="wide">姓名<input data-src="${src}" data-row="${i}" data-f="name" value="${esc(r.name)}" class="${r.low&&r.low.name?"low":""}"></label>
${r.g.map((v,j)=>`<label>${SUB[j]}${sel(v,i,j,r.low&&r.low.g&&r.low.g[j])}</label>`).join("")}<label>寫作<select data-src="${src}" data-row="${i}" data-f="w" class="${r.low&&r.low.w?"low":""}"><option value="">—</option>${[0,1,2,3,4,5,6].map(n=>`<option ${r.w===n?"selected":""}>${n}</option>`).join("")}</select></label></div>
${(v=>`<div class="row"><label><input type="checkbox" data-src="${src}" data-row="${i}" data-ind="1" ${v?"checked":""}> 是否為原住民</label>${v?`<label><input type="checkbox" data-src="${src}" data-row="${i}" data-ind="2" ${v==2?"checked":""}> 有族語認證（加35%）</label>`:""}</div>`)(src=="p"?r.ind??indOf(r):indOf(r))}
${r.hints&&r.hints.length?`<p class="warn">待確認　${esc(r.hints.join("；"))}</p>`:""}<button data-src="${src}" data-del="${i}">刪除這筆</button></div>`).join("")}
const pageName=id=>{const p=pending&&pending.pages.find(p=>p.id===id);return p?p.label:""};
function pageCard(p){const n=pending.rows.filter(r=>r.page===p.id).length,d=p.diag||{},dis=busy?"disabled":"";
 return`<div class="stu"><p><b>${esc(p.label)}</b>　辨識出 <b>${n}</b> 位學生</p>${p.error?`<p class="warn">${esc(p.error)}</p>`:""}
<img src="${p.url}" alt="${esc(p.label)} 原始影像">
<div class="row"><button data-page="${p.id}" data-pa="again" ${dis}>重新辨識</button><button data-page="${p.id}" data-pa="left" ${dis}>左轉90°後辨識</button><button data-page="${p.id}" data-pa="right" ${dis}>右轉90°後辨識</button><button data-page="${p.id}" data-pa="crop" ${dis}>裁切後辨識</button><button class="pri" data-page="${p.id}" data-pa="cols" ${dis}>指定欄位後辨識</button></div>
<details><summary>OCR 原始文字與座標</summary><p class="mute">${esc((d.steps||[]).join("｜"))}</p><pre>${esc(d.text||"（沒有文字）")}</pre><pre>${esc((d.words||[]).slice(0,400).map(w=>`[${Math.round(w.x0)},${Math.round(w.y0)},${Math.round(w.x1)},${Math.round(w.y1)}] ${Math.round(w.conf)} ${w.text}`).join("\n"))}</pre></details></div>`}
function vCheck(){const pend=pending?`<section class="pend"><h2>待確認：${EX[pending.exam]}模考（${pending.rows.length}筆）</h2><p class="mute">請對照原始成績單。黃色欄位代表看不清楚或把握度低，其他欄位也請檢查。尚未按確認前不會加入。</p>
${pending.pages.map(pageCard).join("")}${editTable(pending.rows,"p")}<p><button data-act="addp">新增一筆</button></p>
<div class="row"><button class="pri" data-act="confirm">確認無誤，加入${EX[pending.exam]}</button><button data-act="discard">放棄這批</button></div></section>`:"";
 return pend+`<section><h2>已確認的成績</h2>${examPick()}${editTable(S.exams[ex],"s")||'<p class="mute">這次模考還沒有資料。</p>'}<p><button data-act="add">新增一位</button></p>${dupes()}</section>`}
function dupes(){const s=S.exams[ex].map(key),d=S.exams[ex].filter((r,i)=>s.indexOf(s[i])!=i);return d.length?`<p class="warn">座號重複：${esc(d.map(r=>r.no||r.name||"（空白）").join("、"))}，分析時只會取最後一筆。</p>`:""}
function empty(){return`<section><p>還沒有資料。先到「1 上傳」拍照、貼上，或載入示範資料。</p></section>`}
function vOne(){const L=students();if(!L.length)return empty();cur=Math.min(cur,L.length-1);const st=L[cur],r=latest(st),sc=score(r);
 const both=compare(st),head="<h3>兩次比較與鼓勵</h3>",cmp=both?head+vCmp(st):"",note=both?"":head+vCmp(st);
 let body="";
 if(!sc)body=`<p class="warn">五科等級不完整，請到「2 核對」補齊。</p>`;
 else{const pl=place(r),w=wishes(pl),ad=advice(r),me=spot(r);
  body=`<p><b style="font-size:24px">${sc.label}</b>　積分 <b>${sc.total}</b>/33　積點 <b>${sc.pts}</b>/35　量尺位置 <b>${lab(me.b,me.p)}</b></p>${sc.assumed?`<p class="mute">沒有寫作成績，暫以4級分估算。</p>`:""}
${vInd(st)}
${cmp}
<h3>志願建議（依序填寫）${indOf(r)?"－原始成績":""}</h3>${w.length?`<ol>${w.map(([k,s])=>`<li><span class="tag">${k}</span> ${esc(s.name)} <span class="mute">${esc(refText(s))}</span></li>`).join("")}</ol>`:`<p>目前成績低於清單中的普高門檻。建議和導師討論技術型高中、五專或優先免試。</p>`}
<p class="mute">前3志願同得15分，建議衝、穩、保各一。想讀技高或五專，請看下方職科建議。</p>
${(p=>p?`<h3>加權成績與外加名額</h3>${planText(p).map(l=>`<p>${esc(l)}</p>`).join("")}<p class="mute">${IND_NOTE}</p>`:"")(indPlan(r,indOf(r)))}
<h3>會考加強方向</h3><ul>${ad.map(a=>`<li><b>${a.s}（${a.v}）</b>${a.why}。${a.tip}。</li>`).join("")||"<li>各科已達頂標，維持限時練習與作息。</li>"}</ul>${vVoc(st,r)}`}
 return`<section><div class="row"><select id="who" aria-label="學生">${L.map((s,i)=>`<option value="${i}" ${i==cur?"selected":""}>${esc(s.no)} ${esc(s.name)}</option>`).join("")}</select><button data-act="prev">上一位</button><button data-act="next">下一位</button></div>
<p class="mute">依${EX[st.r[1]?1:0]}模考分析</p>${body}
${cmp&&sc?"":cmp||note}
<p><button class="pri" data-act="pdf1" >下載這位的 PDF</button></p></section>`}
/* 全班各科 A/B/C 人數 */
function abc(){return SUB.map((name,i)=>({name,n:S.exams.map(e=>{const c={A:0,B:0,C:0,none:0};e.forEach(r=>c[r.g[i]?r.g[i][0]:"none"]++);return c})}))}
const signed=d=>d>0?"+"+d:String(d);
function vAbc(){const has=S.exams.map(e=>e.length>0),both=has[0]&&has[1],list=abc();
 const cell=(d,good)=>`<td><span class="${d*good>0?"up":d*good<0?"down":""}">${signed(d)}</span></td>`;
 const body=list.map(x=>{const rows=[0,1].filter(i=>has[i]).map(i=>[EX[i],["A","B","C","none"].map(k=>`<td>${x.n[i][k]}</td>`).join("")]);
  if(both)rows.push(["增減",["A","B","C","none"].map((k,j)=>cell(x.n[1][k]-x.n[0][k],[1,0,-1,0][j])).join("")]);
  return rows.map((r,j)=>`<tr>${j?"":`<th rowspan="${rows.length}">${x.name}</th>`}<td>${r[0]}</td>${r[1]}</tr>`).join("")}).join("");
 return`<section><h2>各科 A、B、C 人數${both?"比較":""}</h2><p class="mute">${[0,1].filter(i=>has[i]).map(i=>EX[i]+" "+S.exams[i].length+" 人").join("，")}。A 含 A++、A+，B 含 B++、B+。</p>
<div class="scroll"><table><tr><th>科目</th><th>考次</th><th>A</th><th>B</th><th>C</th><th>缺</th></tr>${body}</table></div>
${both?(S.exams[0].length!==S.exams[1].length?`<p class="warn">兩次人數不同，增減會受人數影響。</p>`:""):`<p class="mute">前一次與這一次都有資料，才會顯示增減。</p>`}
<p><button data-act="abccsv">下載人數統計（CSV）</button></p></section>`}
function abcCsv(){const has=S.exams.map(e=>e.length>0),out=[["科目","考次","A","B","C","缺"]];
 for(const x of abc()){for(const i of[0,1])if(has[i])out.push([x.name,EX[i],x.n[i].A,x.n[i].B,x.n[i].C,x.n[i].none]);
  if(has[0]&&has[1])out.push([x.name,"增減",...["A","B","C","none"].map(k=>x.n[1][k]-x.n[0][k])])}
 return"\ufeff"+out.map(r=>r.join(",")).join("\n")+"\n"}
function vClass(){const L=students();if(!L.length)return empty();
 const anyInd=L.some(s=>indOf(latest(s)));
 const rows=L.map(s=>{const g=weigh(latest(s),indOf(latest(s))),sc=score(latest(s)),c=compare(s),w=sc?wishes(place(latest(s))):[],t=w.find(x=>x[0]=="穩")||w.find(x=>x[0]=="保")||w[0];
  const d=c&&c.dt!=null?(c.dt||c.dp):null;
  return`<tr><td>${esc(s.no)}</td><td>${esc(s.name)}</td><td>${sc?sc.label:"資料不全"}</td><td>${sc?sc.total:"—"}</td><td>${sc?sc.pts:"—"}</td><td>${d==null?"—":`<span class="${d>0?"up":d<0?"down":""}">${d>0?"▲ 進步":d<0?"▼ 退步":"持平"}</span>`}</td><td>${t?esc(t[1].name):"—"}</td>${anyInd?`<td>${g?g.raw:"—"}</td><td>${g?num2(g.w)+"（+"+g.rate+"%）":"—"}</td>`:""}</tr>`}).join("");
 const need=SUB.map((s,i)=>[s,L.filter(x=>{const r=latest(x);return r.g[i]&&r.g[i][0]!="A"}).length,L.filter(x=>latest(x).g[i]=="C").length]).sort((a,b)=>b[1]-a[1]);
 return vAbc()+`<section><h2>${esc(S.cls)} 全班總覽（${L.length}人）</h2><div class="scroll"><table><tr><th>座號</th><th>姓名</th><th>成績</th><th>積分</th><th>積點</th><th>兩次變化</th><th>落點</th>${anyInd?"<th>原始總積分</th><th>加權總積分</th>":""}</tr>${rows}</table></div>${anyInd?`<p class="mute">「落點」依原始成績。加權總積分只列原住民學生。</p>`:""}
<h3>全班加強順序</h3><ul>${need.map(n=>`<li>${n[0]}：${n[1]}人未達A，其中${n[2]}人為C</li>`).join("")}</ul></section>
<section><h2>下載個人成績單</h2><div class="row"><button class="pri" data-act="zip">每人一個 PDF（zip）</button><button data-act="all">全班合併成一個 PDF</button></div><p class="mute">每份只含該生自己的資料。</p></section>`}
function vSet(){return`<section><h2>落點門檻</h2><p>普高門檻依<b>治平高中114年更新第2版</b>分佈圖判讀，代表平均錄取落點，<b>不是官方錄取標準</b>。標「估」的學校不在圖上。</p>
<p>考生人數增加時可提高門檻做保守估計：<select id="bump">${[0,1,2,3].map(n=>`<option value="${n}" ${S.bump==n?"selected":""}>+${n}</option>`).join("")}</select></p>
<div class="scroll"><table><tr><th>學校</th><th>標示</th><th>一般+數</th><th>較低落點</th></tr>${genCuts().map(c=>`<tr><td>${esc(c.name)}${c.src=="估"?"（估）":""}</td><td>${LAB[c.tb]}</td><td><input type="number" min="0" max="10" style="width:4.5em" data-cut="${esc(c.name)}" data-cf="t" value="${c.tp}" aria-label="${esc(c.name)}一般+數"></td><td>${LAB[c.lb]} <input type="number" min="0" max="10" style="width:4.5em" data-cut="${esc(c.name)}" data-cf="l" value="${c.lp}" aria-label="${esc(c.name)}較低+數"></td></tr>`).join("")}</table></div>
<h3>原住民加分</h3><p class="mute">加 10%（有族語認證 35%）算在超額比序總積分上。非會考項目（適性輔導 32＋多元學習 35）預設 67 分，請依實際情形調整。</p>
<p><label>非會考項目積分 <input id="other" type="number" min="0" max="100" style="width:5em" value="${otherPts()}"></label></p>
<details><summary>外加名額參考分數（加權總積分，選填）</summary><div class="scroll"><table><tr><th>學校</th><th>加權總積分</th></tr>${genCuts().map(c=>`<tr><td>${esc(c.name)}</td><td><input type="number" step="0.01" style="width:6em" data-indcut="${esc(c.name)}" value="${(S.indCut||{})[c.name]||""}" aria-label="${esc(c.name)}外加名額參考分數"></td></tr>`).join("")}</table></div></details>
<h3>職科參考分數（選填）</h3><p class="mute">向輔導室取得數字後填入，會改用衝／穩／保判斷。</p>
<div class="scroll"><table><tr><th>學校</th><th>積分</th><th>積點</th></tr>${VOC_SCHOOLS.map(([n,t])=>`<tr><td>${esc(n)}（${t}）</td>${["t","p"].map(f=>`<td><input type="number" style="width:5em" data-voc="${esc(n)}" data-vf="${f}" value="${((S.voc||{})[n]||{})[f]||""}" aria-label="${esc(n)}${f=="t"?"積分":"積點"}"></td>`).join("")}</tr>`).join("")}</table></div>
<p><button data-act="reset">還原預設值</button></p><h3>計算方式</h3><p class="mute">落點比較：先比五科標示組合（5A、4A1B…），同組合再比 + 的總數。保：高出一般落點 2 個+以上；穩：達一般落點；衝：接近較低落點（差 2 個+以內）。作文不影響圖表比較。</p><p class="mute">會考積分：每科A 6分、B 4分、C 2分，加寫作（4–6級3分、2–3級2分、1級1分），滿分33。積點：A++到C依序7到1，滿分35。假設適性輔導與多元學習表現都拿滿分；未滿分者實際落點會較低。模考難度與會考不同，結果僅供參考。</p></section>`}

/* ---------- 公私立職科 ---------- */
const levelPoints=t=>{let n=0;for(const m of t.matchAll(/(\d)([ABC])/g))n+=+m[1]*{A:6,B:4,C:2}[m[2]];return n};
const baseScore=r=>r.g.reduce((a,x)=>a+(x[0]=="A"?6:x[0]=="B"?4:2),0);
function vocList(r,group){const sc=score(r),base=baseScore(r),me=spot(r),re=group?(GROUPS.find(g=>g[0]===group)||[])[1]:null;
 const match=list=>list.split(",").filter(d=>!re||re.test(d)),RANK={保:0,穩:1,衝:2,較有把握:0,可考慮:1,無參考資料:3,需加強:4},out=[];
 for(const [name,type,lo,hi,list] of VOC_SCHOOLS){const own=(S.voc||{})[name]||{},chart=VOC_CUT.filter(c=>c[0]===name),covered=[];
  for(const [,d,tb,tp,lb,lp,req] of chart){covered.push(...d.split(","));const deps=match(d);if(!deps.length)continue;
   out.push({name,type,deps,status:judge(me,{tb,tp,lb,lp})||"需加強",ref:"圖表 "+lab(tb,tp+Number(S.bump))+(unmet(r,req).length?"；未達標示 "+unmet(r,req).join("、"):""),sort:tb*100+tp})}
  const deps=match(list).filter(d=>!covered.includes(d));if(!deps.length)continue;
  let status="無參考資料",ref="請洽輔導室",sort=0;
  if(own.t){const d=sc.total-own.t,e=own.p?sc.pts-own.p:0;status=d>=2||(d>=0&&e>=2)?"保":d>0||(d==0&&e>=0)?"穩":d>=-2?"衝":"需加強";ref="自填 "+own.t+"分"+(own.p?" "+own.p+"點":"")}
  else if(lo){status=base>=levelPoints(hi)?"較有把握":base>=levelPoints(lo)?"可考慮":"需加強";ref="網路估計 "+lo+"～"+hi;sort=levelPoints(lo)*100}
  out.push({name,type,deps,status,ref,sort})}
 return out.sort((a,b)=>RANK[a.status]-RANK[b.status]||b.sort-a.sort)}
const groupOf=st=>(S.interest||{})[key(st)]||"";
function vVoc(st,r){const g=groupOf(st),L=vocList(r,g);
 const ig=weigh(r,indOf(r));
 return`<h3>公私立職科建議</h3>${ig?`<p>${esc(indLine(ig,"這次"))}</p><p class="mute">下列判斷依原始成績；加權分數僅用於外加名額比序。</p>`:""}<p><label>興趣群科 <select id="group"><option value="">全部群科</option>${GROUPS.map(x=>`<option ${x[0]===g?"selected":""}>${x[0]}</option>`).join("")}</select></label></p>
${["公","私"].map(t=>`<h3>${t}立</h3>${L.filter(x=>x.type===t).map(x=>`<div class="voc"><b>${esc(x.name)}</b> <span class="tag">${x.status}</span> <span class="mute">${esc(x.ref)}</span><br>${esc(x.deps.join("、"))}</div>`).join("")||'<p class="mute">沒有符合的科別。</p>'}`).join("")}
<p class="mute">公立「圖表」值依治平高中114年分佈圖判讀，是平均錄取落點，不是最低錄取標準。私立為網路估計。科別以當年度簡章為準。</p>`}
function vocPage(st){const r=latest(st),g=groupOf(st),L=vocList(r,g);const W=1240,H=1754,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);
 let y=90;const text=(t,n,b,col="#17241f")=>{x.font=(b?"700 ":"400 ")+n+'px "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';x.fillStyle=col;let line="";for(const ch of String(t)){if(x.measureText(line+ch).width>W-160){x.fillText(line,80,y);y+=n*1.4;line=ch}else line+=ch}x.fillText(line,80,y);y+=n*1.4};
 text("公私立職科建議（"+(g||"全部群科")+"）",38,true,"#0e6b55");text("座號 "+(st.no||"—")+"　"+(st.name||""),26,true);
 const ig=weigh(r,indOf(r));if(ig)text(indLine(ig,"原住民加分")+"；下列判斷依原始成績。",21,true);
 // 全部群科時字較小，確保一頁放得下
 const n=g?24:19;
 for(const t of["公","私"]){y+=8;text(t+"立",n+6,true,"#0e6b55");for(const s of L.filter(s=>s.type===t)){if(t=="公")text("【"+s.status+"】"+s.name+" "+s.deps.join("、")+"　"+s.ref,n-1,false);else{text(s.name+"【"+s.status+"】"+s.ref,n,true);text(s.deps.join("、"),n-2,false)}}}
 y=H-60;text("公立依治平高中114年分佈圖判讀(平均落點)，私立為網路估計，均非官方錄取標準。",19,false,"#5b6b64");return c}

/* ---------- PDF ---------- */
function page(st){const W=1240,H=1754,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);
 const F=(n,b)=>x.font=(b?"700 ":"400 ")+n+'px "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';let y=100;
 const text=(t,n=26,b=false,col="#17241f",indent=0)=>{F(n,b);x.fillStyle=col;let line="";for(const ch of String(t)){if(x.measureText(line+ch).width>W-160-indent){x.fillText(line,80+indent,y);y+=n*1.5;line=ch}else line+=ch}x.fillText(line,80+indent,y);y+=n*1.5};
 const head=t=>{y+=14;x.fillStyle="#e4efea";x.fillRect(70,y-34,W-140,48);text(t,30,true,"#0e6b55");y+=6};
 text("桃連區模擬考個人分析單",44,true,"#0e6b55");
 text((S.cls?S.cls+"班　":"")+"座號 "+(st.no||"—")+"　"+(st.name||""),32,true);
 head("成績");const cols=[80,280,400,520,640,760,880,980,1080];
 const tr=(a,b)=>{F(25,b);x.fillStyle="#17241f";a.forEach((v,i)=>x.fillText(v,cols[i],y));y+=40};
 tr(["考次",...SUB,"寫作","積分","積點"],true);
 st.r.forEach((r,i)=>{if(!r)return;const s=score(r);tr([EX[i],...r.g.map(v=>v||"—"),r.w==null?"—":String(r.w),s?String(s.total):"—",s?String(s.pts):"—"])});
 const r=latest(st),sc=score(r),iv=indOf(r);
 if(iv&&sc){head("原始成績與加權成績");st.r.forEach((q,i)=>{const g=q&&weigh(q,iv);if(g)text(indLine(g,EX[i]),24)})}
 if(sc){const w=wishes(place(r));head("落點與志願建議（"+sc.label+(iv?"，原始成績":"")+"）");
  if(sc.assumed)text("未提供寫作成績，以4級分估算。",22,false,"#5b6b64");
  if(!w.length)text("目前低於清單中的普高門檻，請和導師討論技高、五專或優先免試。");
  w.forEach(([k,s],i)=>text((i+1)+". 【"+k+"】"+s.name+"（"+refText(s)+"）"));
  const pn=indPlan(r,iv);if(pn){head("加權成績與外加名額");planText(pn).forEach(l=>text(l,23));text(IND_NOTE,20,false,"#5b6b64")}
  head("會考加強方向");const ad=advice(r);if(!ad.length)text("各科已達頂標，維持限時練習與作息。");
  ad.forEach(a=>{text(a.s+"（"+a.v+"）"+a.why,26,true);text(a.tip+"。",24,false,"#17241f",28)})}
 else{head("落點分析");text("五科等級不完整，暫不分析。")}
 y=H-90;text("落點為依參考門檻推估，非官方結果；假設非會考項目為滿分。請與導師、輔導老師討論後填志願。",20,false,"#5b6b64");
 return c}
/* 署名：下載的每個檔案都帶上 */
const CREDIT=["桃園數學輔導團 楊梅國中 張正鏡老師 編製","♡分析內容僅供參考♡"];
const CREDIT_CSV=CREDIT.join("\n")+"\n";
function stamp(c){const x=c.getContext("2d");x.save();x.textAlign="center";x.fillStyle="#0e6b55";x.font='700 22px "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';x.fillText(CREDIT.join("　"),c.width/2,40);x.restore();return c}
async function makePdf(list){await document.fonts.ready;const doc=new jspdf.jsPDF({unit:"mm",format:"a4"});
 for(let i=0;i<list.length;i++){if(i)doc.addPage();doc.addImage(stamp(page(list[i])).toDataURL("image/jpeg",.9),"JPEG",0,0,210,297);
  if(compare(list[i])){doc.addPage();doc.addImage(stamp(cmpPage(list[i])).toDataURL("image/jpeg",.9),"JPEG",0,0,210,297)}
  if(score(latest(list[i]))){doc.addPage();doc.addImage(stamp(vocPage(list[i])).toDataURL("image/jpeg",.9),"JPEG",0,0,210,297)}say("製作中 "+(i+1)+"/"+list.length);await new Promise(r=>setTimeout(r))}
 return doc.output("blob")}
const safe=s=>String(s).replace(/[^\p{L}\p{N} _.-]/gu,"");
const fname=s=>safe((S.cls?S.cls+"-":"")+String(s.no||"").padStart(2,"0")+"-"+(s.name||"學生"))+".pdf";
function offer(filename,data){const blob=data instanceof Blob?data:new Blob([data],{type:"text/plain;charset=utf-8"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);say("已下載 "+filename)}
async function download(kind){if(busy)return;busy=true;try{const L=students();
  if(kind=="pdf1"){const s=L[cur];offer(fname(s),await makePdf([s]))}
  else if(kind=="all")offer(safe(S.cls||"全班")+"-個人分析單.pdf",await makePdf(L));
  else{const z=new JSZip(),used=new Set();for(let i=0;i<L.length;i++){let n=fname(L[i]);if(used.has(n))n=i+"-"+n;used.add(n);z.file(n,await makePdf([L[i]]));say("製作中 "+(i+1)+"/"+L.length)}
   offer(safe(S.cls||"全班")+"-個人成績單.zip",await z.generateAsync({type:"blob"}))}
 }catch(e){say("無法製作 PDF，請重新整理後再試。")}busy=false}

/* ---------- 檔案 ---------- */
const norm=v=>String(v??"").toUpperCase().replace(/\s/g,"").replace(/＋/g,"+").replace(/Ａ/g,"A").replace(/Ｂ/g,"B").replace(/Ｃ/g,"C").replace(/^(精熟|基礎|待加強)(?=[ABC])/,"");
/* 會考模擬測驗班級成績表(RN201 總表、RK202C 統計表)：多層表頭，每科底下有「等級標示」或「能力等級」欄 */
function parseReport(rows){const bare=v=>v.replace(/\s/g,"");
 const h=rows.findIndex(r=>r.some(c=>bare(c)==="姓名")&&r.some(c=>bare(c)==="國文"));if(h<0)return null;
 const subRows=rows.slice(h+1,h+4),isSub=(j,t)=>subRows.some(r=>bare(r[j]??"")===t);
 const head=rows[h].map((c,j)=>[bare(c),j]).filter(x=>x[0]),col=n=>{const x=head.find(x=>x[0]===n);return x?x[1]:-1};
 const range=n=>{const i=head.findIndex(x=>x[0]===n);if(i<0)return[];const end=i+1<head.length?head[i+1][1]:rows[h].length;return Array.from({length:end-head[i][1]},(_,k)=>head[i][1]+k)};
 // 英語的閱讀、聽力也各有「能力等級」，最後一個才是整科等級
 const gc=["國文","數學","英語","社會","自然"].map(n=>range(n).find(j=>isSub(j,"等級標示"))??range(n).filter(j=>isSub(j,"能力等級")).pop()??-1);
 if(gc.some(j=>j<0))return null;
 const no=col("座號"),name=col("姓名"),wc=[...range("作文"),...range("寫作測驗")].find(j=>isSub(j,"級分"))??-1,anyCol=(...n)=>n.map(col).find(j=>j>=0)??-1,total=anyCol("總積分","六科考區積分"),points=anyCol("總積點","五科總點數");
 return rows.slice(h+1).filter(r=>/^\d+$/.test(r[no]??"")&&r[name]).map(r=>{
  const none=/^[-－—]$|缺考/.test(r[wc]??""),w=none?0:/^[0-6]$/.test(r[wc]??"")?+r[wc]:null,o={no:r[no],name:r[name],g:gc.map(j=>norm(r[j])),w,hints:none?["寫作無級分，以 0 級計，請確認"]:[]};
  const sc=score(clean(o));
  // 與報表上的總積分、總積點互相核對
  if(!sc)o.hints.push("報表缺少部分等級");
  else{if(/^\d+$/.test(r[total]??"")&&w!=null&&+r[total]!==sc.total)o.hints.push("總積分與報表（"+r[total]+"）不符");
   if(/^\d+$/.test(r[points]??"")&&+r[points]!==sc.pts)o.hints.push("總積點與報表（"+r[points]+"）不符")}
  return o})}
function parseRows(rows){rows=rows.map(r=>Array.from(r,v=>String(v??"").trim()));
 const report=parseReport(rows);if(report)return report;
 const h=rows.findIndex(r=>r.some(c=>c.includes("姓名"))&&r.some(c=>c.includes("國")));
 let cols,body;
 if(h<0){cols=[0,1,2,3,4,5,6,7];body=rows}
 else{const head=rows[h].map(c=>c.replace(/\s/g,""));body=rows.slice(h+1);
  const pick=(re,ok)=>{const c=head.map((t,i)=>re.test(t)?i:-1).filter(i=>i>=0);const n=i=>body.filter(r=>ok(r[i]??"")).length;return c.sort((a,b)=>n(b)-n(a))[0]??-1};
  const isG=v=>G.includes(norm(v));
  cols=[pick(/座號|^號$|號碼/,v=>v!==""),pick(/姓名/,v=>v!==""),...[/國/,/數/,/英/,/社/,/自/].map(re=>pick(re,isG)),pick(/寫|作文/,v=>/^[0-6]/.test(v))]}
 return body.map(r=>{const c=i=>i<0?"":r[cols[i]]??"";const w=String(c(7)).match(/^([0-6])(級|級分)?$/);
  return{no:c(0),name:c(1),g:[2,3,4,5,6].map(i=>norm(c(i))),w:w?+w[1]:null}}).filter(o=>(o.no||o.name)&&o.g.some(v=>G.includes(v)))}
function merge(i,list){for(const raw of list){const r=clean(raw);if(!r.no&&!r.name)continue;const k=key(r),at=S.exams[i].findIndex(o=>key(o)==k);
  if(at<0)S.exams[i].push(r);else{const o=S.exams[i][at];S.exams[i][at]={no:r.no||o.no,name:r.name||o.name,g:r.g.map((v,j)=>v||o.g[j]),w:r.w??o.w}}}
 S.exams[i].sort((a,b)=>(Number(a.no)||999)-(Number(b.no)||999));save()}
async function sheetRows(f){const buf=await f.arrayBuffer();let wb;
 if(/\.(csv|txt)$/i.test(f.name)){let t;try{t=new TextDecoder("utf-8",{fatal:true}).decode(buf)}catch(e){t=new TextDecoder("big5").decode(buf)}
  wb=XLSX.read(t,{type:"string",raw:true})}
 else wb=XLSX.read(buf,{type:"array"});
 return wb.SheetNames.flatMap(n=>parseRows(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:""})))}
function paintProgress(){const el=$("#prog");el.hidden=!progress;if(!progress)return;el.querySelector("span").textContent=progress.text;el.querySelector("progress").value=progress.value;el.querySelector("button").hidden=!busy}
function setProgress(text,value){progress={text,value};paintProgress()}
/* 班級名冊：座號 → 姓名。圖片辨識的姓名以名冊為準 */
const rosterText=()=>Object.entries(S.roster||{}).sort((a,b)=>a[0]-b[0]).map(([n,v])=>n+","+v).join("\n");
function parseRoster(t){const m={};for(const line of String(t).split("\n")){const x=line.trim().match(/^(\d{1,3})[\s,，、.]+(.+)$/);if(x)m[Number(x[1])]=x[2].replace(/[\s,，]/g,"").slice(0,20)}return m}
function applyRoster(r){const name=r.no&&(S.roster||{})[Number(r.no)];if(!name)return;
 // 圖上讀到的字和名冊完全對不上：可能是別班的名冊
 const odd=r.name&&![...r.name].some(ch=>name.includes(ch));
 r.name=name;if(r.low)r.low={...r.low,name:!!odd};if(odd)r.hints=[...(r.hints||[]),"姓名和圖片差異大，請確認名冊是這一班的"]}
function learnRoster(rows){const m={};for(const r of rows)if(Number(r.no)&&r.name)m[Number(r.no)]=String(r.name).slice(0,20);
 if(!Object.keys(m).length)return;
 const old=S.roster||{},other=Object.keys(m).some(k=>old[k]&&old[k]!==m[k]); // 同座號不同人＝換班，整份換掉
 S.roster=other?m:{...old,...m};if(other)S.ind={};save()}
function toPending(exam,rows,pageId){if(!pending||pending.exam!==exam)pending={exam,rows:[],pages:[]};
 for(const raw of rows){const r=clean(raw);r.img=raw.img||"";r.low=raw.low||null;r.hints=raw.hints||[];r.page=pageId||null;applyRoster(r);pending.rows.push(r)}}
const KIND={load:"套件載入失敗",ocr:"OCR 執行失敗",notext:"沒有讀到文字",parse:"表格解析失敗",image:"檔案無法開啟",cancel:"已取消"};
const describe=e=>(KIND[e.kind]||"發生錯誤")+"："+(e.message||e);
function newPage(exam,label){if(!pending||pending.exam!==exam)pending={exam,rows:[],pages:[]};const p={id:++pageSeq,label,blob:null,url:"",error:"",diag:null};pending.pages.push(p);return p}
async function setImage(p,canvas){p.blob=await OCR.toBlob(canvas);if(p.url)URL.revokeObjectURL(p.url);p.url=URL.createObjectURL(p.blob)}
function dropPending(){if(pending)pending.pages.forEach(p=>p.url&&URL.revokeObjectURL(p.url));pending=null}
/* 辨識一頁。成功時取代該頁原有資料；失敗時保留原因與診斷 */
async function runPage(p,canvas,report,opts){
 try{const res=await OCR.recognize(canvas,report,{...opts,roster:S.roster||{}});p.diag=res.diag;p.error="";await setImage(p,res.canvas);
  pending.rows=pending.rows.filter(r=>r.page!==p.id);toPending(pending.exam,res.rows,p.id);if(res.canvas!==canvas)OCR.free(res.canvas);return res.rows.length}
 catch(e){p.error=describe(e);p.diag=e.diag||p.diag;if(!p.blob)await setImage(p,canvas);if(e.kind=="cancel"||e.kind=="load")throw e;failed=true;return 0}}
async function upload(files){if(busy||!files.length)return;
 if(pending&&pending.exam!==ex){say(EX[pending.exam]+"模考還有待確認資料，請先到「2 核對」確認或放棄。");return}
 busy=true;failed=false;lastFiles=files;OCR.reset();const target=ex,notes=[];let added=0;say("");setProgress("讀取檔案…",0);render();
 for(let i=0;i<files.length;i++){const f=files[i],label="("+(i+1)+"/"+files.length+") ";
  const report=(t,v)=>setProgress(label+t,(i+(v||0))/files.length);
  try{
   if(/\.(xlsx|xls|csv|txt)$/i.test(f.name)){const L=await sheetRows(f);if(!L.length)throw Object.assign(new Error("找不到成績欄位"),{kind:"parse"});learnRoster(L);toPending(target,L);added+=L.length;continue}
   const isPdf=/\.pdf$/i.test(f.name)||f.type=="application/pdf";
   if(!isPdf&&!(f.type.startsWith("image/")||/\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i.test(f.name)))throw Object.assign(new Error("格式不支援"),{kind:"image"});
   const pdf=isPdf?await OCR.openPdf(f):null,count=pdf?pdf.count:1;
   if(pdf&&pdf.cut)notes.push(f.name+" 只讀前20頁");
   for(let k=0;k<count;k++){ // 一次只處理一頁，節省手機記憶體
    const pg=pdf?await pdf.page(k):{canvas:await OCR.loadImage(f),words:[]};
    const p=newPage(target,f.name+(pdf?"　第"+(k+1)+"/"+count+"頁":""));
    const rep=(t,v)=>report((pdf?"第"+(k+1)+"/"+count+"頁：":"")+t,(k+(v||0))/count);
    const text=pg.words.length?OCR.fromWords(pg.words):[];
    if(text.length){await setImage(p,pg.canvas);toPending(target,text,p.id);p.diag={steps:["使用 PDF 文字層"],words:pg.words,text:pg.words.map(w=>w.text).join(" ")};added+=text.length}
    else{added+=await runPage(p,pg.canvas,rep);if(p.error)notes.push(p.label+" "+p.error)}
    OCR.free(pg.canvas)}
  }catch(e){failed=true;notes.push(f.name+" "+describe(e));if(e.kind=="cancel"||e.kind=="load")break}}
 busy=false;progress=null;if(pending)tab=1;say((added?"讀到 "+added+" 筆，請核對後按確認。":"")+notes.join("；"));render()}
async function again(p,transform,opts){if(busy)return;busy=true;failed=false;OCR.reset();say("");setProgress("準備重新辨識…",0);render();
 let note="";try{const base=await OCR.loadImage(p.blob),c=transform?transform(base):base;if(c!==base)OCR.free(base);
  await setImage(p,c);const n=await runPage(p,c,(t,v)=>setProgress(t,v||0),opts);note=n?"這一頁讀到 "+n+" 位，請核對。":p.error;OCR.free(c)}
 catch(e){p.error=describe(e);note=p.error}
 busy=false;progress=null;say(note);render()}

/* ---------- 裁切與指定欄位 ---------- */
const FIELDS=[["no","座號"],["name","姓名"],[0,"國文"],[1,"數學"],[2,"英語"],[3,"社會"],[4,"自然"],["w","寫作"]];
let ed=null;
function openEditor(p,mode){const img=new Image();img.onload=()=>{ed={p,mode,img,step:0,points:[],rect:null};
  const box=$("#editor"),c=$("#edc");box.hidden=false;const k=Math.min(1,1600/img.width);c.width=img.width*k;c.height=img.height*k;
  if(mode=="crop"&&p.diag&&p.diag.tableBox){const[a,b,x,y]=p.diag.tableBox;ed.rect=[Math.max(0,a-.02),Math.max(0,b-.08),Math.min(1,x+.02),Math.min(1,y+.02)]}
  $("#edskip").hidden=$("#edundo").hidden=mode!="cols";$("#edz").value=1;c.style.width="100%";c.style.touchAction=mode=="crop"?"none":"pan-x pan-y pinch-zoom";draw()};img.src=p.url}
function draw(){const c=$("#edc"),x=c.getContext("2d");x.drawImage(ed.img,0,0,c.width,c.height);x.lineWidth=Math.max(3,c.width/300);x.strokeStyle="#e0336b";x.font="700 "+Math.max(20,c.width/40)+"px sans-serif";
 if(ed.rect){const[a,b,d,e]=ed.rect;x.strokeRect(a*c.width,b*c.height,(d-a)*c.width,(e-b)*c.height)}
 for(const p of ed.points){const px=p.x*c.width,py=p.y*c.height,name=FIELDS.find(f=>f[0]===p.key)[1];x.beginPath();x.arc(px,py,x.lineWidth*2,0,7);x.stroke();x.fillStyle="#e0336b";x.fillText(name,px-20,py-14)}
 $("#edhelp").textContent=ed.mode=="crop"?"用手指或滑鼠拖曳，框住表格（含表頭），再按「開始辨識」。":ed.step<FIELDS.length?"請點圖上表頭的「"+FIELDS[ed.step][1]+"」。沒有這一欄就按「略過」。可放大後點選。":"欄位已指定完成，按「開始辨識」。"}
function at(e){const r=$("#edc").getBoundingClientRect();return{x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))}}
function closeEditor(){$("#editor").hidden=true;ed=null}
function editorGo(){const{p,mode,rect,points}=ed;
 if(mode=="crop"){if(!rect||rect[2]-rect[0]<.05||rect[3]-rect[1]<.05){$("#edhelp").textContent="請先拖曳框出範圍。";return}closeEditor();again(p,c=>OCR.cropCanvas(c,rect),{noOrient:true})}
 else{if(!points.some(q=>typeof q.key=="number")){$("#edhelp").textContent="至少要指定一個科目欄。";return}closeEditor();again(p,null,{columns:points})}}
function setupEditor(){const c=$("#edc");let start=null;
 c.addEventListener("pointerdown",e=>{if(ed&&ed.mode=="crop"){start=at(e);c.setPointerCapture(e.pointerId)}});
 c.addEventListener("pointermove",e=>{if(ed&&start){const q=at(e);ed.rect=[Math.min(start.x,q.x),Math.min(start.y,q.y),Math.max(start.x,q.x),Math.max(start.y,q.y)];draw()}});
 c.addEventListener("pointerup",()=>start=null);c.addEventListener("pointercancel",()=>start=null);
 c.addEventListener("click",e=>{if(ed&&ed.mode=="cols"&&ed.step<FIELDS.length){const q=at(e);ed.points.push({key:FIELDS[ed.step][0],...q});ed.step++;draw()}});
 $("#edz").addEventListener("change",e=>c.style.width=e.target.value*100+"%");
 $("#edgo").onclick=editorGo;$("#edclose").onclick=closeEditor;
 $("#edskip").onclick=()=>{if(ed.step<FIELDS.length){ed.step++;draw()}};
 $("#edundo").onclick=()=>{if(!ed.step)return;ed.step--;ed.points=ed.points.filter(q=>q.key!==FIELDS[ed.step][0]);draw()};
 $("#cancel").onclick=()=>{OCR.cancel();setProgress("正在取消…",0)}}

let armed=false;
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.closest("#editor")||b.id=="cancel")return;const d=b.dataset;
 if(d.pa){const p=pending.pages.find(p=>p.id===+d.page);if(d.pa=="again")again(p);else if(d.pa=="left")again(p,c=>OCR.turn(c,-1),{noOrient:true});else if(d.pa=="right")again(p,c=>OCR.turn(c,1),{noOrient:true});else openEditor(p,d.pa);return}
 if(busy&&["confirm","discard","clear","retry"].includes(d.act)){say("辨識進行中，請稍候或按取消。");return}
 if(d.act=="retry"){upload(lastFiles);return}
 if(d.tab!=null){tab=+d.tab;say("")}
 else if(d.ex!=null)ex=+d.ex;
 else if(d.del!=null){if(d.src=="p")pending.rows.splice(+d.del,1);else{S.exams[ex].splice(+d.del,1);save()}}
 else if(d.act=="addp")pending.rows.push(clean({}));
 else if(d.act=="discard"){dropPending();say("已放棄這批資料。")}
 else if(d.act=="confirm"){const ok=pending.rows.filter(r=>r.no||r.name);if(ok.length!=pending.rows.length){say("每一筆都需要座號或姓名。");return}
  merge(pending.exam,ok);for(const r of ok)if(r.ind!==undefined)setInd(clean(r),r.ind);save();ex=pending.exam;say("已加入"+EX[ex]+"模考，共 "+ok.length+" 筆。");dropPending();tab=2}
 else if(d.act=="add"){S.exams[ex].push(clean({}));save()}
 else if(d.act=="paste"){const L=$("#paste").value.split("\n").map(l=>l.split(/[,，\t]/).map(t=>t.trim())).filter(p=>p.length>=7).map(p=>({no:p[0],name:p[1],g:p.slice(2,7),w:p[7]??null}));
  if(!L.length){say("格式不符，每行需要座號、姓名與五科。");return}if(pending&&pending.exam!==ex){say("請先確認或放棄待核對的資料。");return}toPending(ex,L);tab=1;say("請核對後按確認。")}
 else if(d.act=="abccsv"){offer((safe(S.cls)||"全班")+"-各科ABC人數.csv",abcCsv()+CREDIT_CSV);return}
 else if(d.act=="roster"){const m=parseRoster($("#roster").value),n=Object.keys(m).length;
  if(!n&&$("#roster").value.trim()){say("格式不符，每行需要「座號,姓名」。");return}
  S.roster=m;for(const e of[...S.exams,pending?pending.rows:[]])for(const r of e){const name=m[Number(r.no)];if(name){r.name=name;if(r.low)r.low={...r.low,name:false}}}
  save();say(n?"名冊已儲存 "+n+" 人，已套用到現有資料。":"名冊已清空。")}
 else if(d.act=="template"){offer("模考成績範本.csv","\ufeff座號,姓名,國文,數學,英語,社會,自然,寫作\n1,範例學生,A,B++,B+,A+,B,4\n"+CREDIT_CSV);return}
 else if(d.act=="demo"){if(students().length){say("已有資料。要看示範請先備份並清除。");return}S.cls="示範";
  S.exams[0]=[["1","示範甲","A","B++","A","B++","A",4],["2","示範乙","B+","C","B","B+","B",3],["3","示範丙","A+","A++","A","A","A+",5]].map(a=>clean({no:a[0],name:a[1],g:a.slice(2,7),w:a[7]}));
  S.exams[1]=[["1","示範甲","A","A","A+","B++","A",5],["2","示範乙","B++","B","B","B+","B",4],["3","示範丙","A++","A++","A","A+","A",5]].map(a=>clean({no:a[0],name:a[1],g:a.slice(2,7),w:a[7]}));save();tab=2;say("這是虛構的示範資料。")}
 else if(d.act=="clear"){if(!armed){armed=true;say("再按一次「清除全部」即刪除，無法復原。");setTimeout(()=>armed=false,5000);return}armed=false;S.exams=[[],[]];S.cls="";S.roster={};S.ind={};save();say("已清除。")}
 else if(d.act=="backup"){offer("模考備份.json",JSON.stringify({credit:CREDIT.join("　"),...S}));return}
 else if(d.act=="reset"){S.cut={};S.bump=0;S.voc={};delete S.other;S.indCut={};save()}
 else if(d.act=="prev")cur=Math.max(0,cur-1);
 else if(d.act=="next")cur=Math.min(students().length-1,cur+1);
 else if(["pdf1","zip","all"].includes(d.act)){download(d.act);return}
 render()});
document.addEventListener("change",e=>{const t=e.target,d=t.dataset;
 if(t.classList.contains("up-file")){upload([...t.files]);return}
 if(t.id=="restore"){const f=t.files[0];if(f)f.text().then(x=>{const s=JSON.parse(x);S={cls:String(s.cls||""),other:s.other==null?undefined:Number(s.other)||0,indCut:Object.fromEntries(Object.entries(s.indCut||{}).map(([k,v])=>[k,Number(v)||0])),ind:Object.fromEntries(Object.entries(s.ind||{}).map(([k,v])=>[k,{n:String(v.n||""),v:v.v==2?2:1}])),roster:parseRoster(Object.entries(s.roster||{}).map(x=>x.join(",")).join("\n")),bump:Number(s.bump)||0,exams:[0,1].map(i=>s.exams[i].map(clean)),schools:s.schools.map(a=>[String(a[0]),Number(a[1]),Number(a[2])]),cut:Object.fromEntries(Object.entries(s.cut||{}).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).filter(([f])=>f=="t"||f=="l").map(([f,n])=>[f,Number(n)||0]))])),interest:Object.fromEntries(Object.entries(s.interest||{}).map(([k,v])=>[k,String(v)])),voc:Object.fromEntries(Object.entries(s.voc||{}).map(([k,v])=>[k,{t:Number(v.t)||0,p:Number(v.p)||0}]))};save();say("已還原。");render()}).catch(()=>say("備份檔無法讀取。"));return}
 if(t.id=="cloud"){useCloud=t.checked;render();return}
 if(t.id=="code"){code=t.value;return}
 if(t.id=="cls"){S.cls=t.value.slice(0,20);save()}
 else if(t.id=="who"){cur=+t.value;render()}
 else if(t.id=="group"){const st=students()[cur];(S.interest=S.interest||{})[key(st)]=t.value;save();render()}
 else if(d.voc){const o=((S.voc=S.voc||{})[d.voc]=S.voc[d.voc]||{});o[d.vf]=Number(t.value)||0;save()}
 else if(d.cut){const o=((S.cut=S.cut||{})[d.cut]=S.cut[d.cut]||{});o[d.cf]=Math.max(0,Math.min(10,Number(t.value)||0));save()}
 else if(t.id=="bump"){S.bump=+t.value;save()}
 else if(d.sch!=null){S.schools[d.sch][d.c]=Number(t.value)||0;save()}
 else if(d.ind){const r=d.src=="p"?pending.rows[d.row]:S.exams[ex][d.row],v=!t.checked?(d.ind=="2"?1:0):Number(d.ind);
  if(d.src=="p")r.ind=v;else{setInd(r,v);save()}render()}
 else if(d.row!=null){const r=d.src=="p"?pending.rows[d.row]:S.exams[ex][d.row],was=d.src=="p"?0:indOf(r),oldKey=key(r);t.classList.remove("low");if(d.g!=null)r.g[d.g]=t.value;else if(d.f=="w")r.w=t.value===""?null:+t.value;else r[d.f]=t.value.trim();if(d.src!="p"){if(was&&(d.f=="no"||d.f=="name")){delete S.ind[oldKey];setInd(r,was)}save()}}
 else if(d.indcut){const m=S.indCut=S.indCut||{},n=Number(t.value);if(n>0)m[d.indcut]=n;else delete m[d.indcut];save()}
 else if(t.id=="other"){S.other=Math.max(0,Math.min(100,Number(t.value)||0));save()}});
setupEditor();render();
window.addEventListener("beforeunload",e=>{if(pending||busy){e.preventDefault();e.returnValue=""}});
