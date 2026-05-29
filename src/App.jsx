import { storage as _storage } from './supabase.js'
import { useState, useEffect, useRef } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, LineChart, Line, ResponsiveContainer, PieChart, Pie } from "recharts";

/* ══ CONSTANTS ══════════════════════════════════════════════════════ */
const STAGES = [
  { id:"negociacao",  label:"Em Negociação",     color:"#f59e0b", bg:"#2a1f05" },
  { id:"kickoff",     label:"Kick off Realizado", color:"#3b82f6", bg:"#051628" },
  { id:"implantacao", label:"Implantação",         color:"#a78bfa", bg:"#180d2e" },
  { id:"adocao",      label:"Adoção",             color:"#10b981", bg:"#05201a" },
  { id:"fidelizacao", label:"Fidelização",         color:"#06b6d4", bg:"#041e26" },
  { id:"churn",       label:"Churn",              color:"#ef4444", bg:"#250a0a" },
];
const OUTCOMES = [
  { id:"connected", label:"Conectado",    emoji:"✅", color:"#10b981" },
  { id:"no_answer", label:"Sem resposta", emoji:"📵", color:"#6b7280" },
  { id:"busy",      label:"Ocupado",      emoji:"🔴", color:"#f59e0b" },
  { id:"voicemail", label:"Caixa postal", emoji:"📬", color:"#8b5cf6" },
];
const DEFAULT_PRODUCTS = [
  { id:"px", name:"Produto X", color:"#818cf8", logo:null },
  { id:"py", name:"Produto Y", color:"#f472b6", logo:null },
  { id:"pz", name:"Produto Z", color:"#67e8f9", logo:null },
  { id:"sp", name:"Suporte Premium", color:"#6ee7b7", logo:null },
  { id:"co", name:"Consultoria", color:"#fbbf24", logo:null },
];
const ACT_META = {
  call:        { icon:"📞", color:"#10b981", label:"Ligação" },
  email:       { icon:"📧", color:"#3b82f6", label:"Email" },
  note:        { icon:"📝", color:"#f59e0b", label:"Nota" },
  comment:     { icon:"💬", color:"#a78bfa", label:"Status" },
  meeting:     { icon:"🤝", color:"#06b6d4", label:"Reunião" },
  stage_change:{ icon:"🔄", color:"#6b7280", label:"Etapa" },
};
const PERIODS = [
  { id:"7d",  label:"7 dias" },{ id:"30d", label:"30 dias" },
  { id:"90d", label:"90 dias" },{ id:"all", label:"Todo período" },
];

/* ══ UTILS ══════════════════════════════════════════════════════════ */
const genId    = () => Math.random().toString(36).slice(2,10);
const initials = n  => (n||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
const fmtDt    = ts => new Date(ts).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit"});
const fmtDate  = ts => new Date(ts).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric"});
const fmtDay   = ts => {
  const d=new Date(ts),t=new Date();
  if(d.toDateString()===t.toDateString()) return "Hoje";
  const y=new Date();y.setDate(y.getDate()-1);
  if(d.toDateString()===y.toDateString()) return "Ontem";
  return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"long",year:"numeric"});
};
const npsCat   = s => s>=9?"promoter":s>=7?"passive":"detractor";
const calcNPS  = scores => {
  if(!scores||!scores.length) return null;
  const p=scores.filter(s=>s.score>=9).length/scores.length*100;
  const d=scores.filter(s=>s.score<=6).length/scores.length*100;
  return Math.round(p-d);
};
const npsColor = v => v===null?"#4b5563":v>=50?"#10b981":v>=0?"#f59e0b":"#ef4444";
const isOverdue = fu => fu?.date && new Date(fu.date) < new Date();
const isDueSoon = fu => { if(!fu?.date) return false; const d=new Date(fu.date),n=new Date(); return d>=n&&d<new Date(n.getTime()+48*3600000); };
const daysUntil = dateStr => { if(!dateStr) return null; return Math.ceil((new Date(dateStr)-new Date())/(86400000)); };
const fmtSize   = b => b<1024?b+"B":b<1048576?(b/1024).toFixed(1)+"KB":(b/1048576).toFixed(1)+"MB";
const fmtCNPJ   = v => { const d=v.replace(/\D/g,"").slice(0,14); return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,"$1.$2.$3/$4-$5")||d; };

(()=>{ if(typeof document==="undefined") return; if(!document.getElementById("crmf")){ const l=document.createElement("link");l.id="crmf";l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&display=swap";document.head.appendChild(l); } })();

/* ══ DEMO ═══════════════════════════════════════════════════════════ */
const NOW=Date.now();
const DEMO=[
  { id:"c1",company:"Acme Ltda",logo:null,cnpj:"12.345.678/0001-90",
    products:["px","sp"],stage:"kickoff",contact:"Rafael Mendes",
    email:"rafael@acme.com",phone:"(11)99999-0001",notes:"Cliente estratégico.",
    followUp:{date:new Date(NOW+86400000*2).toISOString().slice(0,16),note:"Apresentar roadmap Q3"},
    reajustes:[{id:"r1",date:"2024-01-15",percentage:"8.5",note:"IGPM anual",appliedAt:NOW-86400000*120}],
    proximoReajuste:{date:"2025-01-15",note:"Reajuste anual IGPM"},
    people:[{id:"p1",name:"Rafael Mendes",sector:"Comercial",role:"Diretor",email:"rafael@acme.com",phone:"(11)99999-0001"}],
    nps:[{id:"n1",score:9,respondent:"Rafael Mendes",date:NOW-86400000*10,comment:"Ótimo suporte!",source:"manual"}],
    attachments:[],createdAt:NOW-86400000*20,
    activities:[
      {id:"a1",type:"call",date:NOW-86400000*5,author:"Você",recipient:"Rafael Mendes",phone:"(11)99999-0001",outcome:"connected",result:"Alinhamento do cronograma."},
      {id:"a2",type:"comment",date:NOW-86400000*3,author:"Você",content:"Cliente engajado. @Rafael Mendes confirmou reunião para sexta."},
      {id:"a3",type:"stage_change",date:NOW-86400000*7,author:"Sistema",fromStage:"negociacao",toStage:"kickoff"},
    ]},
  { id:"c2",company:"Beta Soluções",logo:null,cnpj:"98.765.432/0001-10",
    products:["py"],stage:"adocao",contact:"Fernanda Lima",
    email:"fernanda@beta.com.br",phone:"(21)98888-0002",notes:"Adoção crescendo.",
    followUp:null,
    reajustes:[],proximoReajuste:null,
    people:[{id:"p2",name:"Fernanda Lima",sector:"TI",role:"Gerente",email:"fernanda@beta.com.br",phone:"(21)98888-0002"}],
    nps:[{id:"n2",score:7,respondent:"Fernanda Lima",date:NOW-86400000*15,comment:"Bom, mas poderia melhorar.",source:"manual"}],
    attachments:[],createdAt:NOW-86400000*45,activities:[]},
];

/* ══ ROOT ═══════════════════════════════════════════════════════════ */
export default function CRM(){
  const [cards,setCards]       = useState([]);
  const [products,setProducts] = useState([]);
  const [view,setView]         = useState("board");
  const [selected,setSelected] = useState(null);
  const [newCard,setNewCard]   = useState(false);
  const [prodMgr,setProdMgr]   = useState(false);
  const [drag,setDrag]         = useState(null);
  const [dragOver,setDragOver] = useState(null);
  const [search,setSearch]     = useState("");
  const [filterProd,setFilterProd] = useState("all");
  const [loaded,setLoaded]     = useState(false);
  const [userName,setUserName] = useState("");
  const [namePrompt,setNamePrompt] = useState(false);
  const [nameInput,setNameInput]   = useState("");

  useEffect(()=>{
    async function load(){
      try{
        const [cr,ur,pr]=await Promise.all([
          _storage.get("crm4_cards").catch(()=>null),
          _storage.get("crm_user").catch(()=>null),
          _storage.get("crm4_products").catch(()=>null),
        ]);
        setCards(cr?.value?JSON.parse(cr.value):DEMO);
        setProducts(pr?.value?JSON.parse(pr.value):DEFAULT_PRODUCTS);
        if(ur?.value) setUserName(ur.value); else setNamePrompt(true);
      }catch{ setCards(DEMO);setProducts(DEFAULT_PRODUCTS);setNamePrompt(true); }
      setLoaded(true);
    }
    load();
  },[]);

  useEffect(()=>{ if(loaded){ _storage.set("crm4_cards",JSON.stringify(cards)).catch(()=>{}); } },[cards,loaded]);
  useEffect(()=>{ if(loaded){ _storage.set("crm4_products",JSON.stringify(products)).catch(()=>{}); } },[products,loaded]);

  function saveUser(){ const n=nameInput.trim()||"Usuário";setUserName(n);_storage.set("crm_user",n).catch(()=>{});setNamePrompt(false); }

  const sel=cards.find(c=>c.id===selected);
  const updCard =(id,u)=>setCards(p=>p.map(c=>c.id===id?{...c,...u}:c));
  const delCard =(id)=>{ setCards(p=>p.filter(c=>c.id!==id));setSelected(null); };
  const addAct  =(cid,a)=>setCards(p=>p.map(c=>c.id===cid?{...c,activities:[{id:genId(),date:Date.now(),author:userName||"Você",...a},...c.activities]}:c));
  const moveCard=(cid,to)=>{
    const c=cards.find(x=>x.id===cid);
    if(!c||c.stage===to) return;
    setCards(p=>p.map(x=>x.id===cid?{...x,stage:to,activities:[{id:genId(),date:Date.now(),author:"Sistema",type:"stage_change",fromStage:x.stage,toStage:to},...x.activities]}:x));
  };
  const addPerson =(cid,p)=>setCards(prev=>prev.map(c=>c.id===cid?{...c,people:[...(c.people||[]),{id:genId(),...p}]}:c));
  const rmPerson  =(cid,pid)=>setCards(p=>p.map(c=>c.id===cid?{...c,people:c.people.filter(x=>x.id!==pid)}:c));
  const addNPS    =(cid,n)=>setCards(p=>p.map(c=>c.id===cid?{...c,nps:[{id:genId(),date:Date.now(),...n},...(c.nps||[])]}:c));
  const addAttach =(cid,a)=>setCards(p=>p.map(c=>c.id===cid?{...c,attachments:[{id:genId(),uploadedAt:Date.now(),uploadedBy:userName,...a},...(c.attachments||[])]}:c));
  const rmAttach  =(cid,aid)=>setCards(p=>p.map(c=>c.id===cid?{...c,attachments:c.attachments.filter(a=>a.id!==aid)}:c));
  const addReajuste=(cid,r)=>setCards(p=>p.map(c=>c.id===cid?{...c,reajustes:[{id:genId(),appliedAt:Date.now(),...r},...(c.reajustes||[])]}:c));

  const saveProd=(p)=>setProducts(prev=>{ const idx=prev.findIndex(x=>x.id===p.id); if(idx>=0){const n=[...prev];n[idx]=p;return n;} return [...prev,{...p,id:genId()}]; });
  const delProd =(id)=>setProducts(p=>p.filter(x=>x.id!==id));

  const onDS=(e,id)=>{ setDrag(id);e.dataTransfer.effectAllowed="move"; };
  const onDO=(e,sid)=>{ e.preventDefault();setDragOver(sid); };
  const onDrop=(e,sid)=>{ e.preventDefault();if(drag)moveCard(drag,sid);setDrag(null);setDragOver(null); };
  const onDE=()=>{ setDrag(null);setDragOver(null); };

  const filtered=cards.filter(c=>{
    const q=search.toLowerCase();
    return (!q||c.company.toLowerCase().includes(q)||(c.contact||"").toLowerCase().includes(q))
      &&(filterProd==="all"||(c.products||[]).includes(filterProd));
  });

  const S=ST;
  return (
    <div style={S.root}>
      <CSS/>
      {namePrompt&&(
        <div style={S.overlay}>
          <div style={{...S.modal,maxWidth:360,textAlign:"center"}}>
            <div style={{fontSize:40,marginBottom:10}}>👋</div>
            <div style={{fontSize:18,fontWeight:700,color:"#e2e4f0",marginBottom:6}}>Qual é o seu nome?</div>
            <div style={{fontSize:13,color:"#6b7280",marginBottom:18}}>Para identificar suas atividades no histórico.</div>
            <input style={{...S.input,textAlign:"center",marginBottom:12}} placeholder="Ex: Maria Silva"
              value={nameInput} onChange={e=>setNameInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&saveUser()} autoFocus/>
            <button style={{...S.btnP,width:"100%"}} onClick={saveUser}>Entrar no CRM</button>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div style={S.header}>
        <div style={S.hLeft}>
          <div style={S.logo}>CS</div>
          <div><div style={S.logoT}>CRM Customer Success</div><div style={S.logoS}>{cards.length} empresas</div></div>
        </div>
        <div style={{display:"flex",gap:8,background:"#1a1d2e",borderRadius:10,padding:4}}>
          {[["board","🗂️ Board"],["dashboard","📊 Dashboard"]].map(([v,l])=>(
            <button key={v} onClick={()=>setView(v)} style={{...S.navBtn,...(view===v?S.navActive:{})}}>{l}</button>
          ))}
        </div>
        <div style={S.hRight}>
          {view==="board"&&<>
            <input style={S.search} placeholder="🔍 Buscar..." value={search} onChange={e=>setSearch(e.target.value)}/>
            <select style={S.select} value={filterProd} onChange={e=>setFilterProd(e.target.value)}>
              <option value="all">Todos os produtos</option>
              {products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button style={{...S.btnG,fontSize:12}} onClick={()=>setProdMgr(true)}>📦 Produtos</button>
            <button style={S.btnP} className="bhov" onClick={()=>setNewCard(true)}>+ Nova Empresa</button>
          </>}
          {userName&&(
            <div style={S.uChip} onClick={()=>{setNameInput(userName);setNamePrompt(true);}}>
              <div style={S.uAv}>{initials(userName)}</div>
              <span style={{fontSize:12,color:"#9ca3af"}}>{userName}</span>
            </div>
          )}
        </div>
      </div>

      {/* BOARD */}
      {view==="board"&&(
        <div style={S.board}>
          {STAGES.map(stage=>{
            const sc=filtered.filter(c=>c.stage===stage.id);
            return (
              <div key={stage.id} className={`sc${dragOver===stage.id?" dov":""}`} style={S.col}
                onDragOver={e=>onDO(e,stage.id)} onDrop={e=>onDrop(e,stage.id)}>
                <div style={S.colH}>
                  <div style={{...S.cDot,background:stage.color}}/>
                  <span style={{...S.cLbl,color:stage.color}}>{stage.label}</span>
                  <span style={S.cCnt}>{sc.length}</span>
                </div>
                <div style={S.cList}>
                  {sc.map(card=>{
                    const npsVal=calcNPS(card.nps||[]);
                    const fu=card.followUp;
                    const pr=card.proximoReajuste;
                    const days=daysUntil(pr?.date);
                    const cardProds=(card.products||[]).map(pid=>products.find(p=>p.id===pid)).filter(Boolean);
                    return (
                      <div key={card.id} className="ci" draggable onDragStart={e=>onDS(e,card.id)} onDragEnd={onDE}
                        onClick={()=>setSelected(card.id)}
                        style={{...S.card,opacity:drag===card.id?.4:1}}>
                        <div style={S.cTop}>
                          {/* Company logo or initials */}
                          <div style={S.cLogoWrap}>
                            {card.logo
                              ?<img src={card.logo} style={S.cLogoImg} alt=""/>
                              :<div style={S.cLogoInit}>{initials(card.company)}</div>}
                          </div>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={S.cComp}>{card.company}</div>
                            {card.cnpj&&<div style={{fontSize:10,color:"#4b5563"}}>{card.cnpj}</div>}
                          </div>
                          {npsVal!==null&&<span style={{...S.npsBadge,color:npsColor(npsVal),background:npsColor(npsVal)+"22"}}>NPS {npsVal}</span>}
                        </div>
                        {/* Products */}
                        {cardProds.length>0&&(
                          <div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:5}}>
                            {cardProds.map(p=>(
                              <span key={p.id} style={{...S.pPill,color:p.color,background:p.color+"18",display:"flex",alignItems:"center",gap:4}}>
                                {p.logo&&<img src={p.logo} style={{width:12,height:12,borderRadius:"50%",objectFit:"cover"}} alt=""/>}
                                {p.name}
                              </span>
                            ))}
                          </div>
                        )}
                        <div style={S.cCtc}>👤 {card.contact}</div>
                        {card.notes&&<div style={S.cNotes}>{card.notes.slice(0,50)}{card.notes.length>50?"…":""}</div>}
                        <div style={S.cFoot}>
                          {fu&&<span style={{fontSize:10,fontWeight:600,color:isOverdue(fu)?"#ef4444":isDueSoon(fu)?"#f59e0b":"#6b7280"}}>{isOverdue(fu)?"⚠️ FU atrasado":isDueSoon(fu)?"🔔 FU em breve":"📅 FU"}</span>}
                          {pr&&days!==null&&<span style={{fontSize:10,fontWeight:600,color:days<0?"#ef4444":days<30?"#f59e0b":"#10b981"}}>💰 {days<0?`Reaj. atrasado`:days===0?"Reaj. hoje":`${days}d p/ reaj.`}</span>}
                          <span style={S.cAct}>{card.activities.length} ativ.</span>
                        </div>
                      </div>
                    );
                  })}
                  {!sc.length&&<div style={S.eCo}>Arraste um card aqui</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view==="dashboard"&&<DashboardView cards={cards} products={products} onSelect={id=>{setSelected(id);setView("board");}}/>}

      {sel&&<DetailPanel card={sel} userName={userName} products={products}
        onClose={()=>setSelected(null)} onUpdate={u=>updCard(sel.id,u)} onDelete={()=>delCard(sel.id)}
        onMove={st=>moveCard(sel.id,st)} onAddActivity={a=>addAct(sel.id,a)}
        onAddPerson={p=>addPerson(sel.id,p)} onRemovePerson={pid=>rmPerson(sel.id,pid)}
        onAddNPS={n=>addNPS(sel.id,n)} onAddAttachment={a=>addAttach(sel.id,a)}
        onRemoveAttachment={aid=>rmAttach(sel.id,aid)} onAddReajuste={r=>addReajuste(sel.id,r)}
      />}

      {newCard&&<NewCardModal products={products} onSave={d=>{
        const c={id:genId(),...d,createdAt:Date.now(),people:[],nps:[],attachments:[],
          reajustes:[],proximoReajuste:null,
          activities:[{id:genId(),date:Date.now(),author:"Sistema",type:"stage_change",fromStage:null,toStage:d.stage}]};
        setCards(p=>[c,...p]);setNewCard(false);
      }} onClose={()=>setNewCard(false)}/>}

      {prodMgr&&<ProductManager products={products} onSave={saveProd} onDelete={delProd} onClose={()=>setProdMgr(false)}/>}
    </div>
  );
}

/* ══ PRODUCT MANAGER ════════════════════════════════════════════════ */
function ProductManager({products,onSave,onDelete,onClose}){
  const [editing,setEditing]=useState(null);
  const [form,setForm]=useState({name:"",color:"#818cf8",logo:null});
  const logoRef=useRef();
  const S=ST;

  function startEdit(p=null){ setEditing(p?.id||"new"); setForm(p?{name:p.name,color:p.color,logo:p.logo}:{name:"",color:"#818cf8",logo:null}); }
  function handleLogo(e){
    const f=e.target.files[0]; if(!f) return;
    const r=new FileReader(); r.onload=ev=>setForm(p=>({...p,logo:ev.target.result})); r.readAsDataURL(f);
  }
  function save(){
    if(!form.name.trim()){alert("Informe o nome");return;}
    onSave(editing==="new"?{...form}:{id:editing,...form});
    setEditing(null);
  }

  const COLORS=["#818cf8","#f472b6","#67e8f9","#6ee7b7","#fbbf24","#f87171","#a78bfa","#fb923c"];

  return(
    <div style={S.overlay} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{...S.modal,maxWidth:500}}>
        <div style={S.mHead}>
          <span style={S.mTitle}>📦 Gerenciar Produtos</span>
          <button style={S.btnG} onClick={onClose}>✕</button>
        </div>
        {/* List */}
        <div style={{marginBottom:16}}>
          {products.map(p=>(
            <div key={p.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:"1px solid #1e2238"}}>
              <div style={{width:36,height:36,borderRadius:10,background:p.color+"22",border:`2px solid ${p.color}44`,display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",flexShrink:0}}>
                {p.logo?<img src={p.logo} style={{width:"100%",height:"100%",objectFit:"cover"}} alt=""/>
                        :<span style={{fontSize:16}}>{p.name[0]}</span>}
              </div>
              <div style={{flex:1}}>
                <div style={{fontWeight:600,fontSize:14,color:"#e2e4f0"}}>{p.name}</div>
                <div style={{width:40,height:4,borderRadius:2,background:p.color,marginTop:4}}/>
              </div>
              <button style={{...S.btnG,fontSize:11,padding:"4px 10px"}} onClick={()=>startEdit(p)}>Editar</button>
              <button style={{...S.btnD,padding:"4px 8px"}} onClick={()=>{ if(confirm(`Remover "${p.name}"?`)) onDelete(p.id); }}>✕</button>
            </div>
          ))}
        </div>
        {editing?(
          <div style={{background:"#15172a",border:"1px solid #2a2d4a",borderRadius:12,padding:16}}>
            <div style={{fontSize:13,fontWeight:600,color:"#c4c9e8",marginBottom:12}}>{editing==="new"?"Novo Produto":"Editar Produto"}</div>
            {/* Logo upload */}
            <div style={{marginBottom:12}}>
              <div style={S.lbl}>Logo do Produto</div>
              <div style={{display:"flex",alignItems:"center",gap:12}}>
                <div style={{width:56,height:56,borderRadius:12,background:form.color+"22",border:`2px dashed ${form.color}44`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",overflow:"hidden"}}
                  onClick={()=>logoRef.current.click()}>
                  {form.logo?<img src={form.logo} style={{width:"100%",height:"100%",objectFit:"cover"}} alt=""/>
                             :<span style={{fontSize:24,color:form.color}}>{form.name[0]||"?"}</span>}
                </div>
                <div>
                  <button style={{...S.btnG,fontSize:12}} onClick={()=>logoRef.current.click()}>📁 Escolher imagem</button>
                  {form.logo&&<button style={{...S.btnD,fontSize:11,marginLeft:6}} onClick={()=>setForm(p=>({...p,logo:null}))}>Remover</button>}
                  <div style={{fontSize:11,color:"#4b5563",marginTop:4}}>PNG, JPG · Recomendado: 128×128px</div>
                </div>
                <input ref={logoRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleLogo}/>
              </div>
            </div>
            <div style={{marginBottom:10}}>
              <div style={S.lbl}>Nome do Produto *</div>
              <input style={S.input} value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="Ex: Produto Enterprise"/>
            </div>
            <div style={{marginBottom:14}}>
              <div style={S.lbl}>Cor de identificação</div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                {COLORS.map(c=>(
                  <div key={c} onClick={()=>setForm(p=>({...p,color:c}))}
                    style={{width:28,height:28,borderRadius:"50%",background:c,cursor:"pointer",border:form.color===c?"3px solid #fff":"3px solid transparent",transition:"all .1s"}}/>
                ))}
              </div>
            </div>
            <div style={{display:"flex",gap:8}}>
              <button style={S.btnP} onClick={save}>Salvar</button>
              <button style={S.btnG} onClick={()=>setEditing(null)}>Cancelar</button>
            </div>
          </div>
        ):(
          <button style={{...S.btnP,width:"100%"}} onClick={()=>startEdit()}>+ Novo Produto</button>
        )}
      </div>
    </div>
  );
}

/* ══ DASHBOARD ══════════════════════════════════════════════════════ */
function DashboardView({cards,products,onSelect}){
  const [period,setPeriod]=useState("30d");
  const [fprod,setFprod]=useState("all");
  const S=ST;
  const fCards=fprod==="all"?cards:cards.filter(c=>(c.products||[]).includes(fprod));
  const cutoff=period==="all"?0:Date.now()-parseInt(period)*86400000;
  const funnelData=STAGES.map(st=>({name:st.label.replace(" ","\n"),count:fCards.filter(c=>c.stage===st.id).length,color:st.color}));
  const allActs=fCards.flatMap(c=>(c.activities||[]).filter(a=>a.date>=cutoff));
  const actByType=Object.entries(ACT_META).map(([k,v])=>({name:v.label,value:allActs.filter(a=>a.type===k).length,color:v.color})).filter(x=>x.value>0);
  const allNPS=fCards.flatMap(c=>(c.nps||[]).filter(n=>n.date>=cutoff));
  const npsScore=calcNPS(allNPS);
  const followUps=fCards.filter(c=>c.followUp?.date).sort((a,b)=>new Date(a.followUp.date)-new Date(b.followUp.date));
  const reajsProximos=fCards.filter(c=>c.proximoReajuste?.date).map(c=>({...c,days:daysUntil(c.proximoReajuste.date)})).sort((a,b)=>a.days-b.days);

  const trend=[];
  if(allNPS.length){
    const sorted=[...allNPS].sort((a,b)=>a.date-b.date);
    const wMs=7*86400000,start=sorted[0].date,weeks=Math.ceil((Date.now()-start)/wMs)||1;
    for(let i=0;i<Math.min(weeks,12);i++){
      const ws=start+i*wMs,we=ws+wMs,sc=sorted.filter(n=>n.date>=ws&&n.date<we);
      if(sc.length) trend.push({w:`S${i+1}`,nps:calcNPS(sc)});
    }
  }

  const kpis=[
    {label:"Total de Empresas",value:fCards.length,icon:"🏢",color:"#818cf8"},
    {label:"NPS Médio Global",value:npsScore!==null?npsScore:"—",icon:"⭐",color:npsColor(npsScore)},
    {label:"Follow-ups Pendentes",value:followUps.length,icon:"📅",color:"#f59e0b"},
    {label:"Reajustes nos próximos 30d",value:reajsProximos.filter(c=>c.days>=0&&c.days<=30).length,icon:"💰",color:"#10b981"},
  ];

  return(
    <div style={{overflowY:"auto",flex:1,paddingBottom:40}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 24px",borderBottom:"1px solid #1e2238",flexWrap:"wrap",gap:10}}>
        <div style={{fontSize:18,fontWeight:700,color:"#e2e4f0"}}>📊 Dashboard Global</div>
        <div style={{display:"flex",gap:8}}>
          <select style={S.select} value={fprod} onChange={e=>setFprod(e.target.value)}>
            <option value="all">Todos os produtos</option>
            {products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select style={S.select} value={period} onChange={e=>setPeriod(e.target.value)}>
            {PERIODS.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,padding:"16px 24px"}}>
        {kpis.map(k=>(
          <div key={k.label} style={{background:"#15172a",border:"1px solid #1e2238",borderRadius:12,padding:16}}>
            <div style={{fontSize:24,marginBottom:8}}>{k.icon}</div>
            <div style={{fontSize:28,fontWeight:700,color:k.color,marginBottom:4}}>{k.value}</div>
            <div style={{fontSize:12,color:"#6b7280"}}>{k.label}</div>
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1.2fr 1fr",gap:16,padding:"0 24px 16px"}}>
        <div style={S.dCard}>
          <div style={S.dTitle}>🗂️ Distribuição por Etapa</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={funnelData} margin={{left:-20,right:10}}>
              <XAxis dataKey="name" tick={{fontSize:10,fill:"#6b7280"}} interval={0} angle={-12} textAnchor="end" height={44}/>
              <YAxis tick={{fontSize:10,fill:"#6b7280"}}/>
              <Tooltip contentStyle={{background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:8,fontSize:12}}/>
              <Bar dataKey="count" radius={[6,6,0,0]}>{funnelData.map((d,i)=><Cell key={i} fill={d.color}/>)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={S.dCard}>
          <div style={S.dTitle}>📋 Atividades por Tipo</div>
          {actByType.length?<ResponsiveContainer width="100%" height={200}>
            <PieChart><Pie data={actByType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({name,value})=>`${name}:${value}`} labelLine={false} fontSize={10}>
              {actByType.map((d,i)=><Cell key={i} fill={d.color}/>)}
            </Pie><Tooltip contentStyle={{background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:8,fontSize:12}}/></PieChart>
          </ResponsiveContainer>:<div style={{height:200,display:"flex",alignItems:"center",justifyContent:"center",color:"#374151",fontSize:13}}>Sem atividades</div>}
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,padding:"0 24px 16px"}}>
        {/* NPS */}
        <div style={S.dCard}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={S.dTitle}>⭐ NPS Global</div>
            <div style={{fontSize:28,fontWeight:700,color:npsColor(npsScore)}}>{npsScore!==null?npsScore:"—"}</div>
          </div>
          <div style={{display:"flex",gap:8,marginBottom:12}}>
            {[["Promotores",allNPS.filter(n=>n.score>=9).length,"#10b981"],["Neutros",allNPS.filter(n=>n.score>=7&&n.score<=8).length,"#f59e0b"],["Detratores",allNPS.filter(n=>n.score<=6).length,"#ef4444"]].map(([l,v,c])=>(
              <div key={l} style={{flex:1,background:c+"18",borderRadius:8,padding:"8px",textAlign:"center"}}>
                <div style={{fontSize:20,fontWeight:700,color:c}}>{v}</div>
                <div style={{fontSize:10,color:c+"cc"}}>{l}</div>
              </div>
            ))}
          </div>
          {trend.length>1?<ResponsiveContainer width="100%" height={90}>
            <LineChart data={trend}>
              <XAxis dataKey="w" tick={{fontSize:9,fill:"#6b7280"}}/><YAxis domain={[-100,100]} tick={{fontSize:9,fill:"#6b7280"}}/>
              <Tooltip contentStyle={{background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:8,fontSize:12}}/>
              <Line type="monotone" dataKey="nps" stroke="#818cf8" strokeWidth={2} dot={{r:3}}/>
            </LineChart>
          </ResponsiveContainer>:<div style={{height:80,display:"flex",alignItems:"center",justifyContent:"center",color:"#374151",fontSize:12}}>Colete mais respostas para ver tendência</div>}
        </div>
        {/* Reajustes */}
        <div style={S.dCard}>
          <div style={S.dTitle}>💰 Próximos Reajustes</div>
          <div style={{overflowY:"auto",maxHeight:220}}>
            {!reajsProximos.length&&<div style={{color:"#374151",fontSize:13,padding:"20px 0",textAlign:"center"}}>Nenhum reajuste agendado</div>}
            {reajsProximos.map(c=>(
              <div key={c.id} onClick={()=>onSelect(c.id)} style={S.fuRow}>
                <div style={{flex:1}}>
                  <div style={{fontWeight:600,fontSize:13,color:"#e2e4f0"}}>{c.company}</div>
                  <div style={{fontSize:11,color:"#6b7280"}}>{c.proximoReajuste.note||""}</div>
                </div>
                <div style={{textAlign:"right",flexShrink:0}}>
                  <div style={{fontSize:14,fontWeight:700,color:c.days<0?"#ef4444":c.days<30?"#f59e0b":"#10b981"}}>{c.days<0?`${Math.abs(c.days)}d atrasado`:c.days===0?"Hoje":`${c.days}d`}</div>
                  <div style={{fontSize:10,color:"#4b5563"}}>{fmtDate(new Date(c.proximoReajuste.date).getTime())}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* NPS table */}
      <div style={{padding:"0 24px"}}>
        <div style={S.dCard}>
          <div style={S.dTitle}>🏢 NPS por Empresa</div>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
            <thead><tr style={{borderBottom:"1px solid #1e2238"}}>
              {["Empresa","Produtos","Etapa","NPS","Resp."].map(h=>(
                <th key={h} style={{padding:"8px 10px",textAlign:"left",color:"#4b5563",fontSize:11,fontWeight:600}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>{fCards.map(c=>{
              const nv=calcNPS((c.nps||[]).filter(x=>x.date>=cutoff));
              const cardProds=(c.products||[]).map(pid=>products.find(p=>p.id===pid)).filter(Boolean);
              return(
                <tr key={c.id} onClick={()=>onSelect(c.id)} style={{borderBottom:"1px solid #1e2238",cursor:"pointer"}} className="trow">
                  <td style={{padding:"10px",fontWeight:600,color:"#e2e4f0",display:"flex",alignItems:"center",gap:8}}>
                    {c.logo?<img src={c.logo} style={{width:24,height:24,borderRadius:6,objectFit:"cover"}} alt=""/>
                           :<div style={{width:24,height:24,borderRadius:6,background:"#2a2d4a",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,color:"#9ca3af",fontWeight:700}}>{initials(c.company)}</div>}
                    {c.company}
                  </td>
                  <td style={{padding:"10px"}}><div style={{display:"flex",gap:3}}>{cardProds.map(p=><span key={p.id} style={{...ST.pPill,color:p.color,background:p.color+"18",fontSize:10}}>{p.name}</span>)}</div></td>
                  <td style={{padding:"10px"}}><span style={{color:STAGES.find(s=>s.id===c.stage)?.color,fontSize:12}}>{STAGES.find(s=>s.id===c.stage)?.label}</span></td>
                  <td style={{padding:"10px"}}><span style={{fontWeight:700,color:npsColor(nv)}}>{nv!==null?nv:"—"}</span></td>
                  <td style={{padding:"10px",color:"#6b7280"}}>{(c.nps||[]).filter(x=>x.date>=cutoff).length}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ══ DETAIL PANEL ═══════════════════════════════════════════════════ */
function DetailPanel({card,userName,products,onClose,onUpdate,onDelete,onMove,onAddActivity,onAddPerson,onRemovePerson,onAddNPS,onAddAttachment,onRemoveAttachment,onAddReajuste}){
  const [tab,setTab]=useState("historico");
  const [sub,setSub]=useState(null);
  const [editing,setEditing]=useState(false);
  const [edit,setEdit]=useState({});
  const logoRef=useRef();
  const S=ST;

  useEffect(()=>setEdit({company:card.company,contact:card.contact,email:card.email,phone:card.phone,notes:card.notes,products:card.products||[],cnpj:card.cnpj||""}),[card.id]);

  const stage=STAGES.find(s=>s.id===card.stage);
  const npsVal=calcNPS(card.nps||[]);
  const fu=card.followUp;
  const pr=card.proximoReajuste;
  const days=daysUntil(pr?.date);

  function handleLogoUpload(e){
    const f=e.target.files[0]; if(!f) return;
    if(f.size>2*1024*1024){alert("Imagem muito grande (máx 2MB)");return;}
    const r=new FileReader(); r.onload=ev=>onUpdate({logo:ev.target.result}); r.readAsDataURL(f);
  }

  const tabs=[
    {id:"historico",label:"🕐 Histórico"},
    {id:"info",label:"ℹ️ Info"},
    {id:"reajuste",label:"💰 Reajuste"},
    {id:"pessoas",label:`👥 Pessoas${card.people?.length?" ("+card.people.length+")":""}`},
    {id:"arquivos",label:`📎 Arquivos${card.attachments?.length?" ("+card.attachments.length+")":""}`},
    {id:"nps",label:"⭐ NPS"},
  ];

  const cardProds=(card.products||[]).map(pid=>products.find(p=>p.id===pid)).filter(Boolean);

  return(
    <div style={S.overlay} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={S.panel}>
        {/* Header */}
        <div style={S.panH}>
          <div style={{display:"flex",gap:12,alignItems:"flex-start",flex:1,minWidth:0}}>
            {/* Logo */}
            <div style={{flexShrink:0}}>
              <div style={S.panLogoWrap} onClick={()=>logoRef.current.click()} title="Clique para alterar logo">
                {card.logo?<img src={card.logo} style={{width:"100%",height:"100%",objectFit:"cover"}} alt=""/>
                          :<div style={S.panLogoInit}>{initials(card.company)}</div>}
                <div style={S.panLogoOverlay}>📷</div>
              </div>
              <input ref={logoRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleLogoUpload}/>
            </div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:5}}>
                <span style={{...S.stTag,color:stage.color,background:stage.bg}}>{stage.label}</span>
                {npsVal!==null&&<span style={{...S.npsBadge,color:npsColor(npsVal),background:npsColor(npsVal)+"22"}}>NPS {npsVal}</span>}
                {fu&&isOverdue(fu)&&<span style={S.alertBadge}>⚠️ Follow-up atrasado</span>}
                {pr&&days!==null&&days<=30&&<span style={{...S.alertBadge,background:days<0?"#2a0505":"#2a1f05",color:days<0?"#ef4444":"#f59e0b"}}>{days<0?`💰 Reajuste atrasado ${Math.abs(days)}d`:`💰 Reajuste em ${days}d`}</span>}
              </div>
              {editing?<input style={{...S.input,fontSize:16,fontWeight:700}} value={edit.company||""} onChange={e=>setEdit(p=>({...p,company:e.target.value}))}/>
                      :<div style={S.panTitle}>{card.company}</div>}
              {card.cnpj&&!editing&&<div style={{fontSize:12,color:"#4b5563",marginTop:2}}>CNPJ: {card.cnpj}</div>}
              {/* Product pills */}
              {cardProds.length>0&&<div style={{display:"flex",gap:5,flexWrap:"wrap",marginTop:6}}>
                {cardProds.map(p=>(
                  <span key={p.id} style={{...S.pPill,color:p.color,background:p.color+"18",display:"flex",alignItems:"center",gap:4}}>
                    {p.logo&&<img src={p.logo} style={{width:14,height:14,borderRadius:"50%",objectFit:"cover"}} alt=""/>}
                    {p.name}
                  </span>
                ))}
              </div>}
            </div>
          </div>
          <div style={{display:"flex",gap:6,flexShrink:0}}>
            {editing?<><button style={S.btnSuc} onClick={()=>{onUpdate(edit);setEditing(false);}}>Salvar</button><button style={S.btnG} onClick={()=>setEditing(false)}>✕</button></>
                    :<button style={S.btnG} onClick={()=>setEditing(true)}>✏️</button>}
            <button style={S.btnD} onClick={()=>{if(confirm("Remover?"))onDelete();}}>🗑️</button>
            <button style={S.btnG} onClick={onClose}>✕</button>
          </div>
        </div>
        {/* Move */}
        <div style={S.moveRow}>
          <span style={{color:"#4b5563",fontSize:11,fontWeight:600}}>Mover:</span>
          {STAGES.filter(st=>st.id!==card.stage).map(st=>(
            <button key={st.id} style={{...S.mvBtn,color:st.color,borderColor:st.color+"44"}} onClick={()=>onMove(st.id)}>{st.label}</button>
          ))}
        </div>
        {/* Actions */}
        <div style={S.actRow}>
          {[["call","📞 Ligação","#0d2a1f","#10b981"],["email","📧 Email","#0d1a2a","#3b82f6"],
            ["note","📝 Nota","#1a1a0d","#f59e0b"],["meeting","🤝 Reunião","#04201e","#06b6d4"]].map(([k,l,bg,co])=>(
            <button key={k} className="bhov" style={{...S.actBtn,background:bg,color:co}} onClick={()=>setSub(k)}>{l}</button>
          ))}
        </div>
        {/* Tabs */}
        <div style={{...S.tabRow,overflowX:"auto"}}>
          {tabs.map(t=><button key={t.id} style={{...S.tabBtn,...(tab===t.id?S.tabA:{})}} onClick={()=>setTab(t.id)}>{t.label}</button>)}
        </div>
        <div style={S.tabC}>
          {tab==="historico"&&<HistoricoTab card={card} userName={userName} onAddActivity={onAddActivity}/>}
          {tab==="info"&&<InfoTab card={card} edit={edit} setEdit={setEdit} editing={editing} products={products} onUpdate={onUpdate}/>}
          {tab==="reajuste"&&<ReajusteTab card={card} onUpdate={onUpdate} onAddReajuste={onAddReajuste}/>}
          {tab==="pessoas"&&<PessoasTab card={card} onAdd={onAddPerson} onRemove={onRemovePerson}/>}
          {tab==="arquivos"&&<ArquivosTab card={card} userName={userName} onAdd={onAddAttachment} onRemove={onRemoveAttachment}/>}
          {tab==="nps"&&<NPSTab card={card} onAdd={onAddNPS}/>}
        </div>
        {sub==="call"&&<CallModal card={card} userName={userName} onSave={a=>{onAddActivity(a);setSub(null);}} onClose={()=>setSub(null)}/>}
        {sub==="email"&&<EmailModal card={card} onSave={a=>{onAddActivity(a);setSub(null);}} onClose={()=>setSub(null)}/>}
        {sub==="note"&&<NoteModal userName={userName} onSave={a=>{onAddActivity(a);setSub(null);}} onClose={()=>setSub(null)}/>}
        {sub==="meeting"&&<MeetingModal card={card} userName={userName} onSave={a=>{onAddActivity(a);setSub(null);}} onClose={()=>setSub(null)}/>}
      </div>
    </div>
  );
}

/* ══ HISTORICO TAB ══════════════════════════════════════════════════ */
function HistoricoTab({card,userName,onAddActivity}){
  const [fType,setFType]=useState("all");
  const [fPeriod,setFPeriod]=useState("all");
  const [comment,setComment]=useState("");
  const [showBox,setShowBox]=useState(false);
  const [mentions,setMentions]=useState([]);
  const [mentionQ,setMentionQ]=useState("");
  const [showMention,setShowMention]=useState(false);
  const taRef=useRef();
  const S=ST;

  function handleChange(e){
    const val=e.target.value; setComment(val);
    const before=val.slice(0,e.target.selectionStart);
    const m=before.match(/@([\w ]*)$/);
    if(m){setMentionQ(m[1].toLowerCase());setShowMention(true);}
    else{setShowMention(false);setMentionQ("");}
  }
  function selectMention(person){
    const cur=taRef.current.selectionStart,before=comment.slice(0,cur),after=comment.slice(cur);
    const m=before.match(/@([\w ]*)$/);
    if(m){setComment(before.slice(0,m.index)+`@${person.name} `+after);setMentions(p=>[...p,person.id]);}
    setShowMention(false);taRef.current?.focus();
  }
  function submit(){ if(!comment.trim()) return; onAddActivity({type:"comment",content:comment.trim(),mentions}); setComment("");setMentions([]);setShowBox(false); }

  const cutoff=fPeriod==="all"?0:Date.now()-parseInt(fPeriod)*86400000;
  let acts=[...card.activities];
  if(fType!=="all") acts=acts.filter(a=>a.type===fType);
  acts=acts.filter(a=>a.date>=cutoff).sort((a,b)=>b.date-a.date);
  const groups=[];
  acts.forEach(a=>{ const d=fmtDay(a.date);const g=groups.find(x=>x.day===d);if(g)g.items.push(a);else groups.push({day:d,items:[a]}); });
  const filteredPeople=(card.people||[]).filter(p=>p.name.toLowerCase().includes(mentionQ));

  return(
    <div>
      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
        <select style={{...S.select,fontSize:12,padding:"5px 10px"}} value={fType} onChange={e=>setFType(e.target.value)}>
          <option value="all">Todos os tipos</option>
          {Object.entries(ACT_META).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}
        </select>
        <select style={{...S.select,fontSize:12,padding:"5px 10px"}} value={fPeriod} onChange={e=>setFPeriod(e.target.value)}>
          {PERIODS.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <span style={{fontSize:11,color:"#4b5563",alignSelf:"center"}}>{acts.length} registro{acts.length!==1?"s":""}</span>
      </div>
      {showBox?(
        <div style={S.cBox}>
          <div style={{display:"flex",gap:8,marginBottom:8}}>
            <div style={S.uAvSm}>{initials(userName)}</div>
            <span style={{fontSize:12,color:"#9ca3af",fontWeight:600,alignSelf:"center"}}>{userName}</span>
            <span style={{fontSize:11,color:"#4b5563",alignSelf:"center"}}>· @ para mencionar</span>
          </div>
          <div style={{position:"relative"}}>
            <textarea ref={taRef} style={{...S.input,minHeight:80,resize:"vertical",marginBottom:8}} value={comment}
              onChange={handleChange} autoFocus
              onKeyDown={e=>{ if(e.key==="Escape")setShowMention(false); if(e.key==="Enter"&&(e.metaKey||e.ctrlKey))submit(); }}
              placeholder="Status do cliente... Use @Nome para mencionar alguém."/>
            {showMention&&filteredPeople.length>0&&(
              <div style={S.mentionDrop}>
                {filteredPeople.map(p=>(
                  <div key={p.id} style={S.mentionItem} onClick={()=>selectMention(p)}>
                    <div style={S.uAvXs}>{initials(p.name)}</div>
                    <div><div style={{fontSize:13,color:"#e2e4f0",fontWeight:500}}>{p.name}</div><div style={{fontSize:11,color:"#6b7280"}}>{p.role}</div></div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
            <button style={S.btnG} onClick={()=>{setShowBox(false);setComment("");}}>Cancelar</button>
            <button style={{...S.btnP,background:"#5b21b6"}} onClick={submit}>💬 Comentar</button>
          </div>
        </div>
      ):(
        <button style={S.addCmt} onClick={()=>setShowBox(true)}>
          <div style={S.uAvSm}>{initials(userName)}</div>
          <span style={{color:"#4b5563",fontSize:13}}>Adicionar comentário de status...</span>
        </button>
      )}
      {!groups.length&&<div style={S.eAct}>Nenhuma atividade para os filtros selecionados.</div>}
      {groups.map(g=>(
        <div key={g.day}>
          <div style={S.dayDiv}><span style={S.dayLbl}>{g.day}</span></div>
          <div style={{paddingLeft:4}}>
            {g.items.map((a,i)=><TLItem key={a.id} act={a} isLast={i===g.items.length-1}/>)}
          </div>
        </div>
      ))}
    </div>
  );
}

function TLItem({act,isLast}){
  const S=ST;
  const m=ACT_META[act.type]||{icon:"•",color:"#333",label:"Atividade"};
  const outcome=act.outcome?OUTCOMES.find(o=>o.id===act.outcome):null;
  const fromSt=STAGES.find(s=>s.id===act.fromStage);
  const toSt=STAGES.find(s=>s.id===act.toStage);
  function renderContent(txt){ if(!txt) return null; return txt.split(/(@[\w ]+(?=\s|$))/g).map((p,i)=>p.startsWith("@")?<span key={i} style={{color:"#818cf8",fontWeight:600,background:"#818cf822",borderRadius:4,padding:"0 3px"}}>{p}</span>:<span key={i}>{p}</span>); }
  return(
    <div style={{display:"flex",gap:12,marginBottom:4}}>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",flexShrink:0,width:30}}>
        <div style={{width:26,height:26,borderRadius:"50%",background:m.color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,boxShadow:`0 0 8px ${m.color}55`}}>{m.icon}</div>
        {!isLast&&<div style={{width:2,flex:1,background:"#1e2238",minHeight:14,margin:"3px 0"}}/>}
      </div>
      <div style={{...S.tlCard,borderLeft:`3px solid ${m.color}44`,marginBottom:8,flex:1}}>
        <div style={{display:"flex",justifyContent:"space-between",gap:8,marginBottom:5,flexWrap:"wrap"}}>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
            <span style={{background:m.color+"22",color:m.color,borderRadius:5,padding:"2px 8px",fontSize:11,fontWeight:600}}>{m.label}</span>
            {outcome&&<span style={{background:outcome.color+"22",color:outcome.color,borderRadius:5,padding:"2px 8px",fontSize:11}}>{outcome.emoji} {outcome.label}</span>}
            {act.type==="stage_change"&&toSt&&<span style={{fontSize:12,color:"#9ca3af"}}>{fromSt?<>de <b style={{color:fromSt.color}}>{fromSt.label}</b> → </>:null}<b style={{color:toSt.color}}>{toSt.label}</b></span>}
            {act.type==="meeting"&&act.title&&<span style={{fontSize:13,fontWeight:600,color:"#c4c9e8"}}>{act.title}</span>}
          </div>
          <span style={{fontSize:10,color:"#4b5563",whiteSpace:"nowrap"}}>{fmtDt(act.date)}</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:5}}>
          <div style={{width:16,height:16,borderRadius:"50%",background:"#2a2d4a",display:"flex",alignItems:"center",justifyContent:"center",fontSize:7,color:"#9ca3af",fontWeight:700}}>{initials(act.author)}</div>
          <span style={{fontSize:11,color:"#6b7280"}}>{act.author||"Sistema"}</span>
        </div>
        {act.type==="call"&&<>{act.recipient&&<div style={{fontSize:12,color:"#9ca3af",marginBottom:3}}><b>Para:</b> {act.recipient}{act.phone?` · ${act.phone}`:""}</div>}{act.result&&<div style={{fontSize:13,color:"#c4c9e8",lineHeight:1.55}}>{act.result}</div>}</>}
        {act.type==="email"&&<><div style={{fontSize:12,color:"#9ca3af",marginBottom:3}}><b>Assunto:</b> {act.subject}</div>{act.to&&<div style={{fontSize:12,color:"#9ca3af",marginBottom:3}}><b>Para:</b> {act.to}</div>}{act.body&&<div style={{fontSize:13,color:"#c4c9e8",lineHeight:1.55}}>{act.body}</div>}</>}
        {act.type==="meeting"&&<>{act.participants?.length>0&&<div style={{fontSize:12,color:"#9ca3af",marginBottom:3}}><b>Participantes:</b> {act.participants.join(", ")}</div>}{act.agenda&&<div style={{fontSize:12,color:"#9ca3af",marginBottom:3}}><b>Pauta:</b> {act.agenda}</div>}{act.result&&<div style={{fontSize:13,color:"#c4c9e8",lineHeight:1.55}}>{act.result}</div>}{act.duration&&<div style={{fontSize:11,color:"#4b5563",marginTop:4}}>⏱️ {act.duration} min</div>}</>}
        {(act.type==="note"||act.type==="comment")&&act.content&&<div style={{fontSize:13,color:act.type==="comment"?"#c4b5fd":"#c4c9e8",lineHeight:1.55,fontStyle:act.type==="comment"?"italic":"normal"}}>{renderContent(act.content)}</div>}
      </div>
    </div>
  );
}

/* ══ INFO TAB ═══════════════════════════════════════════════════════ */
function InfoTab({card,edit,setEdit,editing,products,onUpdate}){
  const S=ST;
  const [fuDate,setFuDate]=useState(card.followUp?.date||"");
  const [fuNote,setFuNote]=useState(card.followUp?.note||"");
  const [fuEditing,setFuEditing]=useState(false);
  function saveFollowUp(){ onUpdate({followUp:fuDate?{date:fuDate,note:fuNote}:null});setFuEditing(false); }

  return(
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      {/* Products */}
      <div>
        <div style={S.iLbl}>Produtos contratados</div>
        {editing?(
          <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:6}}>
            {products.map(p=>{ const sel=(edit.products||[]).includes(p.id); return(
              <button key={p.id} onClick={()=>setEdit(prev=>({...prev,products:sel?(prev.products||[]).filter(x=>x!==p.id):[...(prev.products||[]),p.id]}))}
                style={{...S.prodChk,...(sel?{background:p.color+"22",border:`1px solid ${p.color}`,color:p.color}:{}),display:"flex",alignItems:"center",gap:6}}>
                {p.logo&&<img src={p.logo} style={{width:14,height:14,borderRadius:"50%",objectFit:"cover"}} alt=""/>}
                {sel?"✓ ":""}{p.name}
              </button>
            );})}
          </div>
        ):(
          <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:6}}>
            {(card.products||[]).map(pid=>{ const p=products.find(x=>x.id===pid); if(!p) return null; return(
              <span key={pid} style={{...S.pPill,color:p.color,background:p.color+"18",display:"flex",alignItems:"center",gap:4}}>
                {p.logo&&<img src={p.logo} style={{width:14,height:14,borderRadius:"50%",objectFit:"cover"}} alt=""/>}{p.name}
              </span>
            );})}
            {!(card.products||[]).length&&<span style={{color:"#4b5563",fontSize:13}}>Nenhum produto</span>}
          </div>
        )}
      </div>
      {/* CNPJ */}
      <div>
        <div style={S.iLbl}>CNPJ</div>
        {editing?<input style={S.input} value={edit.cnpj||""} onChange={e=>setEdit(p=>({...p,cnpj:fmtCNPJ(e.target.value)}))} placeholder="00.000.000/0001-00" maxLength={18}/>
                :<div style={S.iVal}>{card.cnpj||"—"}</div>}
      </div>
      {/* Follow-up */}
      <div style={{background:"#15172a",border:"1px solid #1e2238",borderRadius:12,padding:14}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <div style={{fontWeight:600,fontSize:13,color:"#c4c9e8"}}>📅 Próximo Follow-up</div>
          {!fuEditing&&<button style={{...S.btnG,fontSize:11,padding:"4px 10px"}} onClick={()=>setFuEditing(true)}>{card.followUp?"Editar":"Agendar"}</button>}
        </div>
        {fuEditing?(<>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
            <div><div style={S.lbl}>Data e hora</div><input type="datetime-local" style={S.input} value={fuDate} onChange={e=>setFuDate(e.target.value)}/></div>
            <div><div style={S.lbl}>Objetivo</div><input style={S.input} value={fuNote} onChange={e=>setFuNote(e.target.value)} placeholder="Ex: Apresentar proposta"/></div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button style={S.btnSuc} onClick={saveFollowUp}>Salvar</button>
            <button style={S.btnG} onClick={()=>setFuEditing(false)}>Cancelar</button>
            {card.followUp&&<button style={S.btnD} onClick={()=>{onUpdate({followUp:null});setFuDate("");setFuNote("");setFuEditing(false);}}>Remover</button>}
          </div>
        </>):card.followUp?(
          <div style={{fontSize:13,color:isOverdue(card.followUp)?"#ef4444":isDueSoon(card.followUp)?"#f59e0b":"#c4c9e8",fontWeight:500}}>
            {isOverdue(card.followUp)?"⚠️ ":isDueSoon(card.followUp)?"🔔 ":"📅 "}{fmtDt(new Date(card.followUp.date).getTime())}
            {card.followUp.note&&<span style={{color:"#9ca3af",fontWeight:400}}> · {card.followUp.note}</span>}
          </div>
        ):<div style={{color:"#4b5563",fontSize:13}}>Nenhum follow-up agendado.</div>}
      </div>
      {/* Contact */}
      {[["Contato principal","contact"],["Email","email"],["Telefone","phone"]].map(([l,f])=>(
        <div key={f}><div style={S.iLbl}>{l}</div>
          {editing?<input style={S.input} value={edit[f]||""} onChange={e=>setEdit(p=>({...p,[f]:e.target.value}))}/>:<div style={S.iVal}>{card[f]||"—"}</div>}
        </div>
      ))}
      <div><div style={S.iLbl}>Observações</div>
        {editing?<textarea style={{...S.input,minHeight:80,resize:"vertical"}} value={edit.notes||""} onChange={e=>setEdit(p=>({...p,notes:e.target.value}))}/>
                :<div style={{...S.iVal,lineHeight:1.6}}>{card.notes||"—"}</div>}
      </div>
    </div>
  );
}

/* ══ REAJUSTE TAB ═══════════════════════════════════════════════════ */
function ReajusteTab({card,onUpdate,onAddReajuste}){
  const [addOpen,setAddOpen]=useState(false);
  const [prOpen,setPrOpen]=useState(false);
  const [form,setForm]=useState({date:"",percentage:"",note:""});
  const [prForm,setPrForm]=useState({date:card.proximoReajuste?.date||"",note:card.proximoReajuste?.note||""});
  const S=ST;

  const reajustes=card.reajustes||[];
  const ultimo=reajustes[0]||null;
  const pr=card.proximoReajuste;
  const days=daysUntil(pr?.date);
  const dColor=days===null?"#4b5563":days<0?"#ef4444":days<30?"#f59e0b":days<90?"#818cf8":"#10b981";

  function saveReajuste(){ if(!form.date||!form.percentage){alert("Informe data e %");return;} onAddReajuste(form);setForm({date:"",percentage:"",note:""});setAddOpen(false); }
  function savePR(){ onUpdate({proximoReajuste:prForm.date?{date:prForm.date,note:prForm.note}:null});setPrOpen(false); }

  return(
    <div>
      {/* Último reajuste */}
      <div style={{background:"#15172a",border:"1px solid #1e2238",borderRadius:12,padding:16,marginBottom:14}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <div style={{fontWeight:600,fontSize:13,color:"#c4c9e8"}}>📌 Último Reajuste Aplicado</div>
          <button style={{...S.btnP,fontSize:11,padding:"5px 12px"}} onClick={()=>setAddOpen(!addOpen)}>
            {addOpen?"Cancelar":"+ Registrar reajuste"}
          </button>
        </div>
        {ultimo?(
          <div style={{display:"flex",gap:16,flexWrap:"wrap"}}>
            <div style={{textAlign:"center",background:"#1a1d2e",borderRadius:10,padding:"10px 18px"}}>
              <div style={{fontSize:26,fontWeight:700,color:"#10b981"}}>+{ultimo.percentage}%</div>
              <div style={{fontSize:11,color:"#6b7280"}}>Percentual aplicado</div>
            </div>
            <div style={{flex:1}}>
              <div style={{fontSize:13,color:"#c4c9e8",fontWeight:500,marginBottom:4}}>📅 {fmtDate(new Date(ultimo.date).getTime())}</div>
              {ultimo.note&&<div style={{fontSize:13,color:"#9ca3af"}}>{ultimo.note}</div>}
            </div>
          </div>
        ):<div style={{color:"#4b5563",fontSize:13}}>Nenhum reajuste registrado ainda.</div>}

        {addOpen&&(
          <div style={{marginTop:14,borderTop:"1px solid #1e2238",paddingTop:14}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:10}}>
              <div><div style={S.lbl}>Data do reajuste</div><input type="date" style={S.input} value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))}/></div>
              <div><div style={S.lbl}>Percentual (%)</div><input type="number" step="0.01" style={S.input} value={form.percentage} onChange={e=>setForm(p=>({...p,percentage:e.target.value}))} placeholder="Ex: 8.5"/></div>
              <div><div style={S.lbl}>Índice / Motivo</div><input style={S.input} value={form.note} onChange={e=>setForm(p=>({...p,note:e.target.value}))} placeholder="Ex: IGPM"/></div>
            </div>
            <button style={{...S.btnP,background:"#065f46"}} onClick={saveReajuste}>Salvar Reajuste</button>
          </div>
        )}
      </div>

      {/* Próximo reajuste — COUNTDOWN */}
      <div style={{background:"#15172a",border:"1px solid #1e2238",borderRadius:12,padding:16,marginBottom:14}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <div style={{fontWeight:600,fontSize:13,color:"#c4c9e8"}}>🗓️ Próximo Reajuste</div>
          <button style={{...S.btnG,fontSize:11,padding:"4px 10px"}} onClick={()=>setPrOpen(!prOpen)}>{pr?"Editar":"Agendar"}</button>
        </div>
        {pr?(
          <div style={{textAlign:"center",padding:"8px 0"}}>
            <div style={{fontSize:64,fontWeight:700,color:dColor,lineHeight:1,marginBottom:4}}>
              {days===null?"—":days<0?Math.abs(days):days}
            </div>
            <div style={{fontSize:13,color:dColor,fontWeight:600,marginBottom:12}}>
              {days===null?"—":days<0?"dias de atraso":days===0?"HOJE":days===1?"dia restante":"dias restantes"}
            </div>
            {/* Progress bar */}
            {ultimo&&days!==null&&days>=0&&(()=>{
              const total=Math.ceil((new Date(pr.date)-new Date(ultimo.date))/86400000)||1;
              const elapsed=total-(days);
              const pct=Math.min(100,Math.max(0,(elapsed/total)*100));
              return(
                <div style={{margin:"0 auto",maxWidth:260,marginBottom:12}}>
                  <div style={{height:6,background:"#1e2238",borderRadius:3,overflow:"hidden"}}>
                    <div style={{height:"100%",width:pct+"%",background:`linear-gradient(90deg,#5b6af8,${dColor})`,borderRadius:3,transition:"width .3s"}}/>
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",marginTop:4,fontSize:10,color:"#4b5563"}}>
                    <span>Último: {fmtDate(new Date(ultimo.date).getTime())}</span>
                    <span>Próximo: {fmtDate(new Date(pr.date).getTime())}</span>
                  </div>
                </div>
              );
            })()}
            <div style={{fontSize:13,color:"#9ca3af"}}>📅 {fmtDate(new Date(pr.date).getTime())}</div>
            {pr.note&&<div style={{fontSize:12,color:"#6b7280",marginTop:4}}>{pr.note}</div>}
          </div>
        ):<div style={{color:"#4b5563",fontSize:13}}>Nenhum próximo reajuste agendado.</div>}

        {prOpen&&(
          <div style={{marginTop:14,borderTop:"1px solid #1e2238",paddingTop:14}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
              <div><div style={S.lbl}>Data prevista</div><input type="date" style={S.input} value={prForm.date} onChange={e=>setPrForm(p=>({...p,date:e.target.value}))}/></div>
              <div><div style={S.lbl}>Objetivo / índice</div><input style={S.input} value={prForm.note} onChange={e=>setPrForm(p=>({...p,note:e.target.value}))} placeholder="Ex: Reajuste anual IGPM"/></div>
            </div>
            <div style={{display:"flex",gap:8}}>
              <button style={S.btnSuc} onClick={savePR}>Salvar</button>
              <button style={S.btnG} onClick={()=>setPrOpen(false)}>Cancelar</button>
              {pr&&<button style={S.btnD} onClick={()=>{onUpdate({proximoReajuste:null});setPrOpen(false);}}>Remover</button>}
            </div>
          </div>
        )}
      </div>

      {/* Histórico */}
      {reajustes.length>0&&(
        <div style={{background:"#15172a",border:"1px solid #1e2238",borderRadius:12,padding:16}}>
          <div style={{fontWeight:600,fontSize:13,color:"#c4c9e8",marginBottom:12}}>📋 Histórico de Reajustes</div>
          {reajustes.map((r,i)=>(
            <div key={r.id} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:i<reajustes.length-1?"1px solid #1e2238":"none"}}>
              <div style={{background:"#10b98122",borderRadius:8,padding:"6px 12px",textAlign:"center",flexShrink:0}}>
                <div style={{fontSize:16,fontWeight:700,color:"#10b981"}}>+{r.percentage}%</div>
              </div>
              <div style={{flex:1}}>
                <div style={{fontSize:13,color:"#c4c9e8",fontWeight:500}}>{fmtDate(new Date(r.date).getTime())}</div>
                {r.note&&<div style={{fontSize:12,color:"#6b7280"}}>{r.note}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ══ PESSOAS TAB ════════════════════════════════════════════════════ */
function PessoasTab({card,onAdd,onRemove}){
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState({name:"",sector:"",role:"",email:"",phone:""});
  const S=ST;
  function save(){ if(!form.name.trim()){alert("Informe o nome");return;} onAdd(form);setForm({name:"",sector:"",role:"",email:"",phone:""});setOpen(false); }
  const people=card.people||[];
  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <span style={{fontSize:13,color:"#6b7280"}}>{people.length} pessoa{people.length!==1?"s":""}</span>
        <button style={{...S.btnP,fontSize:12,padding:"6px 14px"}} onClick={()=>setOpen(!open)}>{open?"Cancelar":"+ Adicionar"}</button>
      </div>
      {open&&(
        <div style={{background:"#15172a",border:"1px solid #2a2d4a",borderRadius:12,padding:16,marginBottom:16}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:0}}>
            <FLD label="Nome completo *" val={form.name} onChange={v=>setForm(p=>({...p,name:v}))} ph="Ana Paula Ferreira"/>
            <FLD label="Cargo" val={form.role} onChange={v=>setForm(p=>({...p,role:v}))} ph="Gerente de TI"/>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <FLD label="Setor" val={form.sector} onChange={v=>setForm(p=>({...p,sector:v}))} ph="Tecnologia"/>
            <FLD label="Telefone" val={form.phone} onChange={v=>setForm(p=>({...p,phone:v}))} ph="(11) 99999-0000"/>
          </div>
          <FLD label="Email" val={form.email} onChange={v=>setForm(p=>({...p,email:v}))} ph="ana@empresa.com"/>
          <button style={{...S.btnP,marginTop:4,width:"100%"}} onClick={save}>Salvar</button>
        </div>
      )}
      {!people.length&&!open&&<div style={S.eAct}>Nenhuma pessoa cadastrada ainda.</div>}
      {people.map(p=>(
        <div key={p.id} style={S.pCard}>
          <div style={S.pAv}>{initials(p.name)}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontWeight:600,fontSize:14,color:"#e2e4f0",marginBottom:4}}>{p.name}</div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:6}}>
              {p.role&&<span style={S.pTag}>{p.role}</span>}
              {p.sector&&<span style={{...S.pTag,background:"#1a2a1a",color:"#6ee7b7"}}>{p.sector}</span>}
            </div>
            <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
              {p.email&&<a href={`mailto:${p.email}`} style={S.pLink}>📧 {p.email}</a>}
              {p.phone&&<a href={`tel:${p.phone}`} style={S.pLink}>📞 {p.phone}</a>}
            </div>
          </div>
          <button style={{...S.btnD,padding:"4px 8px",fontSize:11}} onClick={()=>onRemove(p.id)}>✕</button>
        </div>
      ))}
    </div>
  );
}

/* ══ ARQUIVOS TAB ═══════════════════════════════════════════════════ */
function ArquivosTab({card,userName,onAdd,onRemove}){
  const fileRef=useRef();
  const S=ST;
  const attachments=card.attachments||[];
  function handleFiles(e){
    [...e.target.files].forEach(file=>{
      if(file.size>4*1024*1024){alert(`"${file.name}" > 4MB`);return;}
      const r=new FileReader();r.onload=ev=>onAdd({name:file.name,size:file.size,mime:file.type,data:ev.target.result});r.readAsDataURL(file);
    });
    e.target.value="";
  }
  function download(a){ const l=document.createElement("a");l.href=a.data;l.download=a.name;l.click(); }
  const iconFor=m=>m?.includes("pdf")?"📄":m?.includes("image")?"🖼️":m?.includes("word")||m?.includes("document")?"📝":m?.includes("sheet")||m?.includes("excel")?"📊":m?.includes("presentation")||m?.includes("powerpoint")?"📑":"📎";
  return(
    <div>
      <div style={{border:"2px dashed #2a2d4a",borderRadius:12,padding:24,textAlign:"center",cursor:"pointer",marginBottom:14,background:"#15172a"}}
        onClick={()=>fileRef.current.click()}>
        <input ref={fileRef} type="file" multiple style={{display:"none"}} onChange={handleFiles}/>
        <div style={{fontSize:32,marginBottom:8}}>📁</div>
        <div style={{fontSize:14,color:"#9ca3af"}}>Clique ou arraste arquivos aqui</div>
        <div style={{fontSize:12,color:"#4b5563",marginTop:4}}>Apresentações, contratos · Máx 4MB</div>
      </div>
      {!attachments.length&&<div style={S.eAct}>Nenhum arquivo anexado.</div>}
      {attachments.map(a=>(
        <div key={a.id} style={S.fileRow}>
          <span style={{fontSize:24,flexShrink:0}}>{iconFor(a.mime)}</span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontWeight:500,fontSize:13,color:"#e2e4f0",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.name}</div>
            <div style={{fontSize:11,color:"#4b5563"}}>{fmtSize(a.size)} · {fmtDt(a.uploadedAt)}</div>
          </div>
          <button style={{...S.btnP,fontSize:11,padding:"5px 10px",background:"#0d1a2a"}} onClick={()=>download(a)}>⬇️</button>
          <button style={{...S.btnD,padding:"5px 8px"}} onClick={()=>onRemove(a.id)}>✕</button>
        </div>
      ))}
    </div>
  );
}

/* ══ NPS TAB ════════════════════════════════════════════════════════ */
function NPSTab({card,onAdd}){
  const [period,setPeriod]=useState("all");
  const [addOpen,setAddOpen]=useState(false);
  const [form,setForm]=useState({score:9,respondent:"",comment:""});
  const [formsUrl,setFormsUrl]=useState("");
  const [showForms,setShowForms]=useState(false);
  const S=ST;
  const cutoff=period==="all"?0:Date.now()-parseInt(period)*86400000;
  const filtered=(card.nps||[]).filter(n=>n.date>=cutoff);
  const npsVal=calcNPS(filtered);
  const trend=[];
  if(filtered.length){
    const sorted=[...filtered].sort((a,b)=>a.date-b.date);
    const wMs=7*86400000,start=sorted[0].date,weeks=Math.ceil((Date.now()-start)/wMs)||1;
    for(let i=0;i<Math.min(weeks,10);i++){
      const ws=start+i*wMs,we=ws+wMs,sc=sorted.filter(n=>n.date>=ws&&n.date<we);
      if(sc.length) trend.push({s:`S${i+1}`,nps:calcNPS(sc)});
    }
  }
  function save(){ if(!form.respondent.trim()){alert("Informe o respondente");return;} onAdd({score:parseInt(form.score),respondent:form.respondent,comment:form.comment,source:"manual"});setForm({score:9,respondent:"",comment:""});setAddOpen(false); }
  const CC={promoter:"#10b981",passive:"#f59e0b",detractor:"#ef4444"};
  return(
    <div>
      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
        <select style={{...S.select,fontSize:12,padding:"5px 10px"}} value={period} onChange={e=>setPeriod(e.target.value)}>
          {PERIODS.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <button style={{...S.btnP,fontSize:12,padding:"5px 12px"}} onClick={()=>setAddOpen(!addOpen)}>{addOpen?"Cancelar":"+ Registrar NPS"}</button>
        <button style={{...S.btnG,fontSize:12,padding:"5px 12px"}} onClick={()=>setShowForms(!showForms)}>🔗 Google Forms</button>
      </div>
      {addOpen&&(
        <div style={{background:"#15172a",border:"1px solid #2a2d4a",borderRadius:12,padding:16,marginBottom:14}}>
          <div style={{marginBottom:12}}><div style={S.lbl}>Pontuação NPS (0-10)</div>
            <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
              {[...Array(11)].map((_,i)=>(
                <button key={i} onClick={()=>setForm(p=>({...p,score:i}))}
                  style={{width:34,height:34,borderRadius:8,border:"1px solid",cursor:"pointer",fontWeight:700,fontSize:13,fontFamily:"'Sora',sans-serif",
                    background:form.score===i?CC[npsCat(i)]+"33":"#1a1d2e",color:form.score===i?CC[npsCat(i)]:"#6b7280",borderColor:form.score===i?CC[npsCat(i)]:"#2a2d4a"}}>{i}</button>
              ))}
            </div>
            <div style={{fontSize:11,color:CC[npsCat(form.score)],marginTop:6,fontWeight:600}}>{npsCat(form.score)==="promoter"?"✅ Promotor":npsCat(form.score)==="passive"?"😐 Neutro":"❌ Detrator"}</div>
          </div>
          <FLD label="Respondente *" val={form.respondent} onChange={v=>setForm(p=>({...p,respondent:v}))} ph="Ex: Rafael Mendes"/>
          <div style={{marginBottom:10}}><div style={S.lbl}>Comentário</div><textarea style={{...S.input,minHeight:60,resize:"vertical"}} value={form.comment} onChange={e=>setForm(p=>({...p,comment:e.target.value}))} placeholder="O que o cliente disse?"/></div>
          <button style={{...S.btnP,width:"100%"}} onClick={save}>Salvar Resposta</button>
        </div>
      )}
      {showForms&&(
        <div style={{background:"#041428",border:"1px solid #1e3a5a",borderRadius:12,padding:14,marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:600,color:"#3b82f6",marginBottom:8}}>🔗 Integração Google Forms</div>
          <div style={{fontSize:12,color:"#9ca3af",lineHeight:1.7,marginBottom:8}}>Crie um Google Form de NPS, configure um Apps Script com gatilho <b style={{color:"#60a5fa"}}>onFormSubmit</b> para registrar automaticamente. Ou cole o link para enviar ao cliente:</div>
          <div style={{display:"flex",gap:8}}>
            <input style={{...S.input,flex:1}} value={formsUrl} onChange={e=>setFormsUrl(e.target.value)} placeholder="https://forms.gle/..."/>
            {formsUrl&&<a href={formsUrl} target="_blank" rel="noreferrer" style={{...S.btnP,textDecoration:"none",display:"flex",alignItems:"center",fontSize:12}}>Abrir</a>}
          </div>
        </div>
      )}
      {filtered.length>0&&(
        <div style={{display:"flex",gap:10,marginBottom:14}}>
          <div style={{background:"#15172a",border:"1px solid #1e2238",borderRadius:10,flex:1,textAlign:"center",padding:14}}>
            <div style={{fontSize:32,fontWeight:700,color:npsColor(npsVal)}}>{npsVal!==null?npsVal:"—"}</div>
            <div style={{fontSize:11,color:"#6b7280"}}>NPS</div>
          </div>
          {[["✅",filtered.filter(n=>n.score>=9).length,"#10b981"],["😐",filtered.filter(n=>n.score>=7&&n.score<=8).length,"#f59e0b"],["❌",filtered.filter(n=>n.score<=6).length,"#ef4444"]].map(([e,v,c])=>(
            <div key={e} style={{background:c+"18",border:`1px solid ${c}33`,borderRadius:10,flex:1,textAlign:"center",padding:14}}>
              <div style={{fontSize:20,fontWeight:700,color:c}}>{v}</div>
              <div style={{fontSize:12}}>{e}</div>
            </div>
          ))}
        </div>
      )}
      {trend.length>1&&(
        <div style={{background:"#15172a",border:"1px solid #1e2238",borderRadius:12,padding:14,marginBottom:14}}>
          <div style={{fontWeight:600,fontSize:13,color:"#c4c9e8",marginBottom:10}}>Tendência NPS</div>
          <ResponsiveContainer width="100%" height={110}>
            <LineChart data={trend}>
              <XAxis dataKey="s" tick={{fontSize:9,fill:"#6b7280"}}/><YAxis domain={[-100,100]} tick={{fontSize:9,fill:"#6b7280"}}/>
              <Tooltip contentStyle={{background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:8,fontSize:12}}/>
              <Line type="monotone" dataKey="nps" stroke="#818cf8" strokeWidth={2} dot={{r:3}}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {!filtered.length&&<div style={S.eAct}>Nenhuma resposta NPS no período.</div>}
      {filtered.sort((a,b)=>b.date-a.date).map(n=>(
        <div key={n.id} style={S.npsRow}>
          <div style={{width:38,height:38,borderRadius:10,background:CC[npsCat(n.score)]+"22",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:17,color:CC[npsCat(n.score)],flexShrink:0}}>{n.score}</div>
          <div style={{flex:1}}>
            <div style={{fontWeight:500,fontSize:13,color:"#e2e4f0"}}>{n.respondent}</div>
            {n.comment&&<div style={{fontSize:12,color:"#9ca3af",fontStyle:"italic"}}>"{n.comment}"</div>}
            <div style={{fontSize:10,color:"#4b5563",marginTop:3}}>{fmtDt(n.date)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ══ MODALS ══════════════════════════════════════════════════════════ */
function MShell({title,children,onClose}){
  return(<div style={ST.subOv} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div style={ST.modal}><div style={ST.mHead}><span style={ST.mTitle}>{title}</span><button style={ST.btnG} onClick={onClose}>✕</button></div>{children}</div>
  </div>);
}
function FLD({label,val,onChange,ph,type="text"}){
  return(<div style={{marginBottom:10}}><div style={ST.lbl}>{label}</div><input type={type} style={ST.input} value={val} onChange={e=>onChange(e.target.value)} placeholder={ph}/></div>);
}
function CallModal({card,userName,onSave,onClose}){
  const [f,setF]=useState({recipient:card.contact,phone:card.phone,outcome:"connected",result:""});
  return(<MShell title="📞 Registrar Ligação" onClose={onClose}>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><FLD label="Contatado *" val={f.recipient} onChange={v=>setF(p=>({...p,recipient:v}))} ph="Nome"/><FLD label="Telefone" val={f.phone} onChange={v=>setF(p=>({...p,phone:v}))} ph="(11) 99999-0000"/></div>
    <div style={{marginBottom:12}}><div style={ST.lbl}>Desfecho</div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{OUTCOMES.map(o=><button key={o.id} onClick={()=>setF(p=>({...p,outcome:o.id}))} style={{...ST.outBtn,...(f.outcome===o.id?{background:o.color+"22",borderColor:o.color,color:o.color}:{})}}>{o.emoji} {o.label}</button>)}</div></div>
    <div style={{marginBottom:12}}><div style={ST.lbl}>Resultado</div><textarea style={{...ST.input,minHeight:80,resize:"vertical"}} value={f.result} onChange={e=>setF(p=>({...p,result:e.target.value}))} placeholder="O que foi discutido..."/></div>
    <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}><button style={ST.btnG} onClick={onClose}>Cancelar</button><button style={ST.btnP} onClick={()=>{if(!f.recipient)return alert("Informe o contato");onSave({type:"call",...f});}}>Salvar</button></div>
  </MShell>);
}
function EmailModal({card,onSave,onClose}){
  const [f,setF]=useState({to:card.email,subject:"",body:""});
  return(<MShell title="📧 Registrar Email" onClose={onClose}>
    <FLD label="Para *" val={f.to} onChange={v=>setF(p=>({...p,to:v}))} ph="contato@empresa.com"/>
    <FLD label="Assunto *" val={f.subject} onChange={v=>setF(p=>({...p,subject:v}))} ph="Ex: Follow-up pós reunião"/>
    <div style={{marginBottom:12}}><div style={ST.lbl}>Resumo</div><textarea style={{...ST.input,minHeight:80,resize:"vertical"}} value={f.body} onChange={e=>setF(p=>({...p,body:e.target.value}))} placeholder="Conteúdo do email..."/></div>
    <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}><button style={ST.btnG} onClick={onClose}>Cancelar</button><button style={{...ST.btnP,background:"#1d4ed8"}} onClick={()=>{if(!f.subject)return alert("Informe o assunto");onSave({type:"email",...f});}}>Salvar</button></div>
  </MShell>);
}
function NoteModal({onSave,onClose}){
  const [c,setC]=useState("");
  return(<MShell title="📝 Adicionar Nota" onClose={onClose}>
    <div style={{marginBottom:12}}><div style={ST.lbl}>Nota interna</div><textarea style={{...ST.input,minHeight:120,resize:"vertical"}} value={c} onChange={e=>setC(e.target.value)} placeholder="Observações, alertas..."/></div>
    <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}><button style={ST.btnG} onClick={onClose}>Cancelar</button><button style={{...ST.btnP,background:"#92400e"}} onClick={()=>{if(!c.trim())return;onSave({type:"note",content:c});}}>Salvar</button></div>
  </MShell>);
}
function MeetingModal({card,userName,onSave,onClose}){
  const [f,setF]=useState({title:"",meetingDate:"",participants:[],agenda:"",result:"",duration:60});
  const people=card.people||[];
  function toggleP(name){setF(p=>({...p,participants:p.participants.includes(name)?p.participants.filter(x=>x!==name):[...p.participants,name]}))}
  return(<MShell title="🤝 Registrar Reunião" onClose={onClose}>
    <FLD label="Título *" val={f.title} onChange={v=>setF(p=>({...p,title:v}))} ph="Ex: QBR Trimestral"/>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><FLD label="Data e hora" val={f.meetingDate} onChange={v=>setF(p=>({...p,meetingDate:v}))} type="datetime-local"/><div style={{marginBottom:10}}><div style={ST.lbl}>Duração (min)</div><input type="number" style={ST.input} value={f.duration} onChange={e=>setF(p=>({...p,duration:e.target.value}))}/></div></div>
    {people.length>0&&<div style={{marginBottom:10}}><div style={ST.lbl}>Participantes</div><div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{people.map(p=><button key={p.id} onClick={()=>toggleP(p.name)} style={{...ST.outBtn,...(f.participants.includes(p.name)?{background:"#1a1d4a",borderColor:"#818cf8",color:"#818cf8"}:{})}}>{p.name}</button>)}</div></div>}
    <div style={{marginBottom:10}}><div style={ST.lbl}>Pauta</div><textarea style={{...ST.input,minHeight:60,resize:"vertical"}} value={f.agenda} onChange={e=>setF(p=>({...p,agenda:e.target.value}))} placeholder="Tópicos..."/></div>
    <div style={{marginBottom:12}}><div style={ST.lbl}>Resultado</div><textarea style={{...ST.input,minHeight:70,resize:"vertical"}} value={f.result} onChange={e=>setF(p=>({...p,result:e.target.value}))} placeholder="Decisões, próximos passos..."/></div>
    <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}><button style={ST.btnG} onClick={onClose}>Cancelar</button><button style={{...ST.btnP,background:"#065f46"}} onClick={()=>{if(!f.title)return alert("Informe o título");onSave({type:"meeting",...f});}}>Salvar</button></div>
  </MShell>);
}
function NewCardModal({products,onSave,onClose}){
  const [f,setF]=useState({company:"",logo:null,cnpj:"",products:[],stage:"negociacao",contact:"",email:"",phone:"",notes:""});
  const logoRef=useRef();
  function toggleP(id){setF(p=>({...p,products:p.products.includes(id)?p.products.filter(x=>x!==id):[...p.products,id]}))}
  function handleLogo(e){const file=e.target.files[0];if(!file)return;const r=new FileReader();r.onload=ev=>setF(p=>({...p,logo:ev.target.result}));r.readAsDataURL(file);}
  return(
    <div style={ST.overlay} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{...ST.modal,maxWidth:520}}>
        <div style={ST.mHead}><span style={ST.mTitle}>🏢 Nova Empresa</span><button style={ST.btnG} onClick={onClose}>✕</button></div>
        {/* Logo upload */}
        <div style={{marginBottom:14}}>
          <div style={ST.lbl}>Logo da empresa</div>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{width:56,height:56,borderRadius:12,background:"#1a1d2e",border:"2px dashed #2a2d4a",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",overflow:"hidden"}} onClick={()=>logoRef.current.click()}>
              {f.logo?<img src={f.logo} style={{width:"100%",height:"100%",objectFit:"cover"}} alt=""/>:<span style={{fontSize:22,color:"#4b5563"}}>🏢</span>}
            </div>
            <button style={{...ST.btnG,fontSize:12}} onClick={()=>logoRef.current.click()}>📁 Escolher logo</button>
            {f.logo&&<button style={{...ST.btnD,fontSize:11}} onClick={()=>setF(p=>({...p,logo:null}))}>Remover</button>}
            <input ref={logoRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleLogo}/>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <FLD label="Nome da empresa *" val={f.company} onChange={v=>setF(p=>({...p,company:v}))} ph="Ex: Acme Ltda"/>
          <FLD label="CNPJ" val={f.cnpj} onChange={v=>setF(p=>({...p,cnpj:fmtCNPJ(v)}))} ph="00.000.000/0001-00"/>
        </div>
        <div style={{marginBottom:10}}><div style={ST.lbl}>Etapa</div><select style={ST.input} value={f.stage} onChange={e=>setF(p=>({...p,stage:e.target.value}))}>{STAGES.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
        <div style={{marginBottom:10}}><div style={ST.lbl}>Produtos</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {products.map(p=><button key={p.id} onClick={()=>toggleP(p.id)} style={{...ST.prodChk,...(f.products.includes(p.id)?{background:p.color+"22",border:`1px solid ${p.color}`,color:p.color}:{}),display:"flex",alignItems:"center",gap:6}}>
              {p.logo&&<img src={p.logo} style={{width:14,height:14,borderRadius:"50%",objectFit:"cover"}} alt=""/>}{f.products.includes(p.id)?"✓ ":""}{p.name}
            </button>)}
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <FLD label="Contato principal *" val={f.contact} onChange={v=>setF(p=>({...p,contact:v}))} ph="João Silva"/>
          <FLD label="Email" val={f.email} onChange={v=>setF(p=>({...p,email:v}))} ph="joao@empresa.com"/>
        </div>
        <FLD label="Telefone" val={f.phone} onChange={v=>setF(p=>({...p,phone:v}))} ph="(11) 99999-0000"/>
        <div style={{marginBottom:12}}><div style={ST.lbl}>Observações</div><textarea style={{...ST.input,minHeight:60,resize:"vertical"}} value={f.notes} onChange={e=>setF(p=>({...p,notes:e.target.value}))} placeholder="Contexto..."/></div>
        <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}><button style={ST.btnG} onClick={onClose}>Cancelar</button><button style={ST.btnP} onClick={()=>{if(!f.company)return alert("Informe a empresa");if(!f.contact)return alert("Informe o contato");onSave(f);}}>Criar</button></div>
      </div>
    </div>
  );
}

/* ══ CSS ════════════════════════════════════════════════════════════ */
function CSS(){return(<style>{`
  *{box-sizing:border-box;}
  ::-webkit-scrollbar{width:4px;height:4px;}
  ::-webkit-scrollbar-track{background:#0d0f1a;}
  ::-webkit-scrollbar-thumb{background:#2a2d4a;border-radius:4px;}
  @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
  @keyframes slideIn{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:translateX(0)}}
  .ci:hover{border-color:#3a3d5a!important;transform:translateY(-1px);transition:all .15s;}
  .bhov:hover{filter:brightness(1.15);transform:translateY(-1px);}
  .sc.dov{outline:2px dashed #5b6af8!important;}
  .trow:hover{background:#15172a;}
  input,textarea,select{font-family:'Sora',sans-serif!important;}
  input:focus,textarea:focus,select:focus{border-color:#5b6af8!important;outline:none;}
`}</style>);}

/* ══ STYLES ═════════════════════════════════════════════════════════ */
const ST={
  root:{fontFamily:"'Sora',sans-serif",background:"#0d0f1a",minHeight:"100vh",display:"flex",flexDirection:"column",color:"#e2e4f0"},
  header:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 20px",background:"#11131f",borderBottom:"1px solid #1e2238",gap:12,flexWrap:"wrap"},
  hLeft:{display:"flex",alignItems:"center",gap:12},
  logo:{width:36,height:36,borderRadius:10,background:"linear-gradient(135deg,#5b6af8,#a78bfa)",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:14,color:"#fff"},
  logoT:{fontWeight:700,fontSize:15,color:"#e2e4f0"},logoS:{fontSize:11,color:"#6b7280"},
  navBtn:{background:"transparent",border:"none",borderRadius:8,padding:"7px 16px",color:"#6b7280",fontSize:13,fontWeight:500,cursor:"pointer",fontFamily:"'Sora',sans-serif",transition:"all .15s"},
  navActive:{background:"linear-gradient(135deg,#5b6af8,#7c3aed)",color:"#fff",fontWeight:600},
  hRight:{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"},
  search:{background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:8,padding:"7px 14px",color:"#e2e4f0",fontSize:13,outline:"none",width:190},
  select:{background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:8,padding:"7px 12px",color:"#e2e4f0",fontSize:13,outline:"none",cursor:"pointer"},
  btnP:{background:"linear-gradient(135deg,#5b6af8,#7c3aed)",border:"none",borderRadius:8,padding:"8px 16px",color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap",transition:"all .15s",fontFamily:"'Sora',sans-serif"},
  btnG:{background:"transparent",border:"1px solid #2a2d4a",borderRadius:8,padding:"7px 13px",color:"#9ca3af",fontSize:13,cursor:"pointer",fontFamily:"'Sora',sans-serif"},
  btnSuc:{background:"#065f46",border:"none",borderRadius:8,padding:"7px 13px",color:"#10b981",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"'Sora',sans-serif"},
  btnD:{background:"transparent",border:"1px solid #3f1515",borderRadius:8,padding:"7px 11px",color:"#ef4444",fontSize:13,cursor:"pointer",fontFamily:"'Sora',sans-serif"},
  uChip:{display:"flex",alignItems:"center",gap:8,background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:20,padding:"4px 12px 4px 6px",cursor:"pointer"},
  uAv:{width:28,height:28,borderRadius:"50%",background:"linear-gradient(135deg,#5b6af8,#a78bfa)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:"#fff"},
  uAvSm:{width:22,height:22,borderRadius:"50%",background:"linear-gradient(135deg,#5b6af8,#a78bfa)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,color:"#fff",flexShrink:0},
  uAvXs:{width:16,height:16,borderRadius:"50%",background:"#2a2d4a",display:"flex",alignItems:"center",justifyContent:"center",fontSize:7,fontWeight:700,color:"#9ca3af",flexShrink:0},
  board:{display:"flex",gap:0,overflowX:"auto",flex:1,padding:"14px 10px"},
  col:{minWidth:220,maxWidth:220,background:"#11131f",borderRadius:12,margin:"0 5px",display:"flex",flexDirection:"column",border:"1px solid #1e2238"},
  colH:{display:"flex",alignItems:"center",gap:8,padding:"11px 13px 8px",borderBottom:"1px solid #1e2238"},
  cDot:{width:8,height:8,borderRadius:"50%",flexShrink:0},
  cLbl:{fontSize:11,fontWeight:600,flex:1,letterSpacing:.3},
  cCnt:{background:"#1e2238",borderRadius:20,padding:"1px 8px",fontSize:11,color:"#6b7280",fontWeight:600},
  cList:{padding:9,display:"flex",flexDirection:"column",gap:7,flex:1,overflowY:"auto"},
  card:{background:"#15172a",border:"1px solid #1e2238",borderRadius:10,padding:11,cursor:"pointer",animation:"fadeIn .2s ease"},
  cTop:{display:"flex",alignItems:"center",gap:8,marginBottom:5},
  cLogoWrap:{width:32,height:32,borderRadius:8,overflow:"hidden",flexShrink:0,background:"#2a2d4a",position:"relative"},
  cLogoImg:{width:"100%",height:"100%",objectFit:"cover"},
  cLogoInit:{width:32,height:32,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:"#9ca3af"},
  cComp:{fontWeight:600,fontSize:12,color:"#e2e4f0",lineHeight:1.3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},
  cCtc:{fontSize:11,color:"#6b7280",marginBottom:3},
  cNotes:{fontSize:11,color:"#4b5563",lineHeight:1.4,marginBottom:4},
  cFoot:{display:"flex",gap:6,flexWrap:"wrap",marginTop:4,alignItems:"center"},
  cAct:{fontSize:10,color:"#374151",background:"#1e2238",borderRadius:4,padding:"2px 6px"},
  eCo:{color:"#2d3047",fontSize:11,textAlign:"center",padding:"16px 0",border:"1px dashed #1e2238",borderRadius:8},
  pPill:{borderRadius:5,padding:"2px 7px",fontSize:10,fontWeight:600,background:"#1a1d4a",color:"#818cf8"},
  npsBadge:{borderRadius:6,padding:"2px 8px",fontSize:11,fontWeight:700},
  // Panel
  overlay:{position:"fixed",inset:0,background:"rgba(0,0,0,.65)",backdropFilter:"blur(3px)",zIndex:100,display:"flex",justifyContent:"flex-end"},
  panel:{width:560,background:"#11131f",borderLeft:"1px solid #1e2238",height:"100%",overflowY:"auto",display:"flex",flexDirection:"column",animation:"slideIn .2s ease"},
  panH:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"16px 20px 12px",borderBottom:"1px solid #1e2238",gap:10},
  panLogoWrap:{width:56,height:56,borderRadius:14,overflow:"hidden",background:"#2a2d4a",cursor:"pointer",position:"relative",flexShrink:0},
  panLogoInit:{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:700,color:"#9ca3af"},
  panLogoOverlay:{position:"absolute",inset:0,background:"rgba(0,0,0,.5)",display:"flex",alignItems:"center",justifyContent:"center",opacity:0,transition:"opacity .2s"},
  panTitle:{fontSize:18,fontWeight:700,color:"#e2e4f0",marginTop:5},
  stTag:{borderRadius:6,padding:"3px 10px",fontSize:11,fontWeight:600},
  alertBadge:{background:"#2a0505",color:"#ef4444",borderRadius:6,padding:"2px 8px",fontSize:11,fontWeight:600},
  moveRow:{display:"flex",alignItems:"center",gap:6,padding:"9px 20px",flexWrap:"wrap",borderBottom:"1px solid #1e2238"},
  mvBtn:{background:"transparent",border:"1px solid",borderRadius:6,padding:"3px 7px",fontSize:10,cursor:"pointer",fontWeight:500,fontFamily:"'Sora',sans-serif"},
  actRow:{display:"flex",gap:7,padding:"10px 20px",borderBottom:"1px solid #1e2238",flexWrap:"wrap"},
  actBtn:{borderRadius:8,padding:"7px 13px",fontSize:12,fontWeight:600,cursor:"pointer",border:"none",transition:"all .15s",fontFamily:"'Sora',sans-serif"},
  tabRow:{display:"flex",borderBottom:"1px solid #1e2238"},
  tabBtn:{flexShrink:0,padding:"10px 10px",background:"transparent",border:"none",color:"#6b7280",fontSize:11,cursor:"pointer",fontWeight:500,fontFamily:"'Sora',sans-serif",whiteSpace:"nowrap"},
  tabA:{color:"#818cf8",borderBottom:"2px solid #5b6af8"},
  tabC:{flex:1,padding:"16px 20px",overflowY:"auto"},
  // History
  cBox:{background:"#15172a",border:"1px solid #2a2d4a",borderRadius:10,padding:14,marginBottom:16,animation:"fadeIn .15s"},
  addCmt:{width:"100%",display:"flex",alignItems:"center",gap:10,background:"#15172a",border:"1px dashed #2a2d4a",borderRadius:10,padding:"9px 14px",cursor:"pointer",marginBottom:16,textAlign:"left"},
  dayDiv:{display:"flex",alignItems:"center",gap:10,margin:"10px 0 8px"},
  dayLbl:{fontSize:11,color:"#4b5563",fontWeight:600,textTransform:"uppercase",letterSpacing:.8,whiteSpace:"nowrap"},
  tlCard:{background:"#15172a",borderRadius:10,padding:11,animation:"fadeIn .2s ease"},
  mentionDrop:{position:"absolute",top:"100%",left:0,right:0,background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:10,zIndex:50,maxHeight:180,overflowY:"auto"},
  mentionItem:{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",cursor:"pointer",borderBottom:"1px solid #1e2238"},
  // Info
  iLbl:{fontSize:11,color:"#4b5563",fontWeight:600,textTransform:"uppercase",letterSpacing:.5,marginBottom:5},
  iVal:{fontSize:14,color:"#c4c9e8"},
  prodChk:{background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:8,padding:"6px 12px",fontSize:12,color:"#6b7280",cursor:"pointer",fontFamily:"'Sora',sans-serif"},
  // Pessoas
  pCard:{display:"flex",alignItems:"flex-start",gap:12,background:"#15172a",border:"1px solid #1e2238",borderRadius:12,padding:13,marginBottom:9},
  pAv:{width:40,height:40,borderRadius:"50%",background:"linear-gradient(135deg,#1e3a5a,#5b6af8)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:700,color:"#818cf8",flexShrink:0},
  pTag:{background:"#1a1d4a",color:"#818cf8",borderRadius:5,padding:"2px 8px",fontSize:11,fontWeight:500},
  pLink:{color:"#6b7280",fontSize:12,textDecoration:"none"},
  // Files/NPS
  fileRow:{display:"flex",alignItems:"center",gap:10,background:"#15172a",border:"1px solid #1e2238",borderRadius:10,padding:12,marginBottom:8},
  npsRow:{display:"flex",alignItems:"flex-start",gap:12,background:"#15172a",border:"1px solid #1e2238",borderRadius:10,padding:12,marginBottom:8},
  outBtn:{background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:8,padding:"6px 12px",fontSize:12,color:"#6b7280",cursor:"pointer",transition:"all .1s",fontFamily:"'Sora',sans-serif"},
  // Dashboard
  dCard:{background:"#15172a",border:"1px solid #1e2238",borderRadius:12,padding:"16px 18px"},
  dTitle:{fontSize:14,fontWeight:600,color:"#c4c9e8",marginBottom:12},
  fuRow:{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:"1px solid #1e2238",cursor:"pointer"},
  // Modal
  subOv:{position:"fixed",inset:0,background:"rgba(0,0,0,.7)",backdropFilter:"blur(4px)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:16},
  modal:{background:"#11131f",border:"1px solid #1e2238",borderRadius:14,padding:22,width:"100%",maxWidth:480,maxHeight:"90vh",overflowY:"auto",animation:"fadeIn .2s"},
  mHead:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18},
  mTitle:{fontSize:16,fontWeight:700,color:"#e2e4f0"},
  lbl:{display:"block",fontSize:11,color:"#6b7280",fontWeight:600,textTransform:"uppercase",letterSpacing:.5,marginBottom:5},
  input:{width:"100%",background:"#1a1d2e",border:"1px solid #2a2d4a",borderRadius:8,padding:"8px 12px",color:"#e2e4f0",fontSize:13,outline:"none"},
  eAct:{color:"#374151",fontSize:13,textAlign:"center",padding:"28px 0",lineHeight:1.7},
};