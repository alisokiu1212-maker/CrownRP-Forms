const loginBox=document.getElementById("loginBox"), dashboard=document.getElementById("dashboard"), list=document.getElementById("list");
async function load(){const r=await fetch("/api/admin/submissions");if(!r.ok){loginBox.hidden=false;dashboard.hidden=true;return;}const items=await r.json();loginBox.hidden=true;dashboard.hidden=false;list.innerHTML="";
 if(!items.length){list.innerHTML='<p class="desc">لا توجد طلبات حتى الآن.</p>';return;}
 for(const item of items){const card=document.createElement("article");card.className="item";
 const title=document.createElement("div");title.className="itemhead";
 const name=document.createElement("strong");name.textContent=(item.type==="partner"?"طلب شراكة":"عرض ترويجي")+" — "+(item.fields.name||"بدون اسم");
 const pill=document.createElement("span");pill.className="pill";pill.textContent=item.status;title.append(name,pill);card.append(title);
 const meta=document.createElement("p");meta.textContent="رقم الطلب: "+item.id+" • "+new Date(item.createdAt).toLocaleString("ar");card.append(meta);
 for(const [k,v] of Object.entries(item.fields)){const p=document.createElement("p");p.textContent=k+": "+v;card.append(p);}
 const select=document.createElement("select");["جديد","قيد المراجعة","مقبول","مرفوض"].forEach(s=>select.add(new Option(s,s)));select.value=item.status;
 select.addEventListener("change",async()=>{await fetch("/api/admin/submissions/"+item.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:select.value})});pill.textContent=select.value;});
 card.append(select);list.append(card);
 }
}
document.getElementById("loginForm").addEventListener("submit",async e=>{e.preventDefault();const r=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:document.getElementById("password").value})});if(r.ok)load();else{const x=await r.json();const el=document.getElementById("loginError");el.textContent=x.error;el.style.display="block";}});
document.getElementById("logout").addEventListener("click",async()=>{await fetch("/api/admin/logout",{method:"POST"});location.reload();});
load();
