const SUPABASE_URL="https://kgglhsslxudomtyodxzn.supabase.co";
const SUPABASE_KEY="sb_publishable_8PX5wakKGZ5Cfb1Rn3VWTw_ZFY6w54d";

const boards={main:document.getElementById("main-sticky-area"),projects:document.getElementById("projects-sticky-area"),extra:document.getElementById("extra-sticky-area"),yearplus:document.getElementById("yearplus-sticky-area")};
const dialog=document.getElementById("note-dialog"),form=document.getElementById("note-form"),add=document.getElementById("add-note");
const fields={text:document.getElementById("note-text"),board:document.getElementById("note-board"),priority:document.getElementById("note-priority"),time:document.getElementById("note-time"),started:document.getElementById("note-started")};
let editing=null,drag=null,notes=[];

const boardToDb={main:"main",projects:"projects",extra:"extracurricular",yearplus:"year-plus"};
const dbToBoard={main:"main",projects:"projects",extracurricular:"extra","year-plus":"yearplus"};
const priorityToDb={"priority-high":"high","priority-medium":"medium","priority-long":"long","priority-complete":"complete"};
const dbToPriority={high:"priority-high",medium:"priority-medium",long:"priority-long",complete:"priority-complete"};

async function supabase(path,options={}){
  const response=await fetch(SUPABASE_URL+"/rest/v1/"+path,{
    ...options,
    headers:{
      apikey:SUPABASE_KEY,
      Authorization:"Bearer "+SUPABASE_KEY,
      "Content-Type":"application/json",
      Prefer:"return=representation",
      ...(options.headers||{})
    }
  });
  if(!response.ok) throw new Error(await response.text());
  const text=await response.text();
  return text?JSON.parse(text):[];
}

function fromDb(row){
  return {
    id:row.id,
    text:row.title,
    description:row.description||"",
    board:dbToBoard[row.board]||"main",
    priority:dbToPriority[row.priority]||"priority-medium",
    time:row.timeframe||"0–6 months",
    started:row.start_date||"",
    x:row.position_x||0,
    y:row.position_y||0,
    rotation:0
  };
}

function label(p){return({"priority-high":"High","priority-medium":"Medium","priority-long":"Longer-term","priority-complete":"Complete"})[p]}

function render(){
  Object.values(boards).forEach(b=>b.replaceChildren());
  notes.forEach((n,i)=>makeNote(n,i));
}

function makeNote(n,i){
  const el=document.createElement("button");
  el.type="button";
  el.className="sticky";
  el.dataset.index=i;
  el.style.left=n.x+"%";
  el.style.top=n.y+"%";
  el.style.transform="rotate("+n.rotation+"deg)";
  el.textContent=n.text;

  const dot=document.createElement("span");
  dot.className="priority-dot "+n.priority;

  const preview=document.createElement("span");
  preview.className="preview";
  preview.innerHTML="<strong>"+escapeHtml(n.text)+"</strong><span>Priority: "+label(n.priority)+"</span><span>Time: "+escapeHtml(n.time)+"</span><span>Started: "+escapeHtml(n.started)+"</span>";

  el.append(dot,preview);
  (boards[n.board]||boards.main).appendChild(el);

  el.addEventListener("click",()=>{if(drag?.moved)return;openEditor(i)});
  el.addEventListener("pointerdown",e=>startDrag(e,el,n,i));
}

function startDrag(e,el,n,i){
  drag={el,n,i,startX:e.clientX,startY:e.clientY,ox:n.x,oy:n.y,moved:false};
  el.setPointerCapture(e.pointerId);
  el.addEventListener("pointermove",moveDrag);
  el.addEventListener("pointerup",endDrag,{once:true});
}

function moveDrag(e){
  if(!drag)return;
  const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
  if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;
  const area=drag.el.parentElement,r=area.getBoundingClientRect();
  drag.n.x=Math.max(0,Math.min(82,drag.ox+dx/r.width*100));
  drag.n.y=Math.max(0,Math.min(82,drag.oy+dy/r.height*100));
  drag.el.style.left=drag.n.x+"%";
  drag.el.style.top=drag.n.y+"%";
}

async function endDrag(){
  if(!drag)return;
  if(drag.moved&&drag.n.id){
    try{
      await supabase("iyo_ideas?id=eq."+encodeURIComponent(drag.n.id),{
        method:"PATCH",
        body:JSON.stringify({position_x:Math.round(drag.n.x),position_y:Math.round(drag.n.y),updated_at:new Date().toISOString()})
      });
    }catch(error){console.error("Could not save note position",error)}
  }
  drag=null;
}

function openEditor(i){
  editing=i;
  const n=notes[i];
  document.getElementById("dialog-title").textContent="Edit idea";
  fields.text.value=n.text;
  fields.board.value=n.board;
  fields.priority.value=n.priority;
  fields.time.value=n.time;
  fields.started.value=n.started;
  dialog.showModal();
}

function openNew(){
  editing=null;
  document.getElementById("dialog-title").textContent="Add idea";
  form.reset();
  fields.started.value=new Date().toISOString().slice(0,10);
  fields.priority.value="priority-medium";
  dialog.showModal();
  fields.text.focus();
}

form.addEventListener("submit",async e=>{
  e.preventDefault();
  const text=fields.text.value.trim();
  if(!text)return;

  const existing=editing===null?null:notes[editing];
  const payload={
    title:text,
    description:"",
    board:boardToDb[fields.board.value],
    priority:priorityToDb[fields.priority.value],
    timeframe:fields.time.value,
    start_date:fields.started.value||new Date().toISOString().slice(0,10),
    position_x:existing?Math.round(existing.x):Math.round(8+Math.random()*55),
    position_y:existing?Math.round(existing.y):Math.round(8+Math.random()*55),
    updated_at:new Date().toISOString()
  };

  try{
    if(editing===null){
      const created=await supabase("iyo_ideas",{method:"POST",body:JSON.stringify(payload)});
      notes.push(fromDb(created[0]));
    }else{
      const updated=await supabase("iyo_ideas?id=eq."+encodeURIComponent(existing.id),{method:"PATCH",body:JSON.stringify(payload)});
      notes[editing]=fromDb(updated[0]);
    }
    render();
    dialog.close();
  }catch(error){
    console.error(error);
    alert("I couldn't save that idea to the Iyo database. Please try again.");
  }
});

document.getElementById("cancel-note").addEventListener("click",()=>dialog.close());
add.addEventListener("click",openNew);

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"})[c]);
}

async function load(){
  try{
    const rows=await supabase("iyo_ideas?select=*&order=created_at.asc");
    notes=rows.map(fromDb);
    render();
  }catch(error){
    console.error("Could not load Iyo Vision Board data",error);
    alert("Iyo couldn't connect to its database. The board may be temporarily unavailable.");
  }
}

load();