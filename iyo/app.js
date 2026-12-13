const boards={main:document.getElementById("main-sticky-area"),projects:document.getElementById("projects-sticky-area"),extra:document.getElementById("extra-sticky-area"),yearplus:document.getElementById("yearplus-sticky-area")};
const dialog=document.getElementById("note-dialog"),form=document.getElementById("note-form"),add=document.getElementById("add-note");
const fields={text:document.getElementById("note-text"),board:document.getElementById("note-board"),priority:document.getElementById("note-priority"),time:document.getElementById("note-time"),started:document.getElementById("note-started")};
let editing=null, drag=null;
const key="iyoVisionNotes";
function load(){try{return JSON.parse(localStorage.getItem(key)||"[]")}catch{return[]}}
function save(data){localStorage.setItem(key,JSON.stringify(data))}
let notes=load();
function label(p){return({"priority-high":"High","priority-medium":"Medium","priority-long":"Longer-term","priority-complete":"Complete"})[p]}
function render(){Object.values(boards).forEach(b=>b.replaceChildren());notes.forEach((n,i)=>makeNote(n,i))}
function makeNote(n,i){const el=document.createElement("button");el.type="button";el.className="sticky";el.dataset.index=i;el.style.left=n.x+"%";el.style.top=n.y+"%";el.style.transform="rotate("+n.rotation+"deg)";el.textContent=n.text;
const dot=document.createElement("span");dot.className="priority-dot "+n.priority;
const preview=document.createElement("span");preview.className="preview";preview.innerHTML="<strong>"+escapeHtml(n.text)+"</strong><span>Priority: "+label(n.priority)+"</span><span>Time: "+escapeHtml(n.time)+"</span><span>Started: "+escapeHtml(n.started)+"</span>";
el.append(dot,preview);boards[n.board].appendChild(el);
el.addEventListener("click",e=>{if(drag?.moved)return;openEditor(i)});
el.addEventListener("pointerdown",e=>startDrag(e,el,n,i))}
function startDrag(e,el,n,i){drag={el,n,i,startX:e.clientX,startY:e.clientY,ox:n.x,oy:n.y,moved:false};el.setPointerCapture(e.pointerId);el.addEventListener("pointermove",moveDrag);el.addEventListener("pointerup",endDrag,{once:true})}
function moveDrag(e){if(!drag)return;const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;const area=drag.el.parentElement,r=area.getBoundingClientRect();drag.n.x=Math.max(0,Math.min(82,drag.ox+dx/r.width*100));drag.n.y=Math.max(0,Math.min(82,drag.oy+dy/r.height*100));drag.el.style.left=drag.n.x+"%";drag.el.style.top=drag.n.y+"%"}
function endDrag(){if(!drag)return;if(drag.moved){notes[drag.i]=drag.n;save(notes)}drag=null}
function openEditor(i){editing=i;const n=notes[i];document.getElementById("dialog-title").textContent="Edit idea";fields.text.value=n.text;fields.board.value=n.board;fields.priority.value=n.priority;fields.time.value=n.time;fields.started.value=n.started;dialog.showModal()}
function openNew(){editing=null;document.getElementById("dialog-title").textContent="Add idea";form.reset();fields.started.value=new Date().toISOString().slice(0,10);fields.priority.value="priority-medium";dialog.showModal();fields.text.focus()}
form.addEventListener("submit",e=>{e.preventDefault();const n={text:fields.text.value.trim(),board:fields.board.value,priority:fields.priority.value,time:fields.time.value,started:fields.started.value||new Date().toISOString().slice(0,10),x:editing===null?8+Math.random()*55:notes[editing].x,y:editing===null?8+Math.random()*55:notes[editing].y,rotation:editing===null?(Math.random()*6-3):notes[editing].rotation};if(!n.text)return;if(editing===null)notes.push(n);else notes[editing]=n;save(notes);render();dialog.close()});
document.getElementById("cancel-note").addEventListener("click",()=>dialog.close());add.addEventListener("click",openNew);
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"})[c])}
render();