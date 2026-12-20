const express=require("express"),fs=require("fs"),path=require("path"),crypto=require("crypto"),AdmZip=require("adm-zip");
const app=express(),PORT=process.env.PORT||3000,ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||"CHANGE-THIS-PASSWORD";
const ROOT=__dirname,PUBLIC=path.join(ROOT,"public"),DATA=path.join(ROOT,"data"),DB=path.join(DATA,"submissions.json"),ZIP=path.join(ROOT,"CrownRP_Forms_Starter.zip"),sessions=new Set();
function preparePublic(){
 const needed=["form.html","form.js","admin.html","admin.js","style.css","crown-rp-cover.png"];
 if(needed.every(x=>fs.existsSync(path.join(PUBLIC,x))))return;
 if(!fs.existsSync(ZIP)){console.error("Missing public files and CrownRP_Forms_Starter.zip");return;}
 fs.mkdirSync(PUBLIC,{recursive:true});let count=0;
 for(const e of new AdmZip(ZIP).getEntries()){
  if(e.isDirectory)continue;
  const n=e.entryName.replace(/\\/g,"/"),mark="CrownRP_Forms/public/",i=n.indexOf(mark);
  if(i<0)continue;const rel=n.slice(i+mark.length);
  if(!rel||rel.startsWith("../")||path.isAbsolute(rel))continue;
  const dest=path.join(PUBLIC,rel);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,e.getData());count++;
 }
 console.log("Crown RP public assets extracted:",count);
}
preparePublic();fs.mkdirSync(DATA,{recursive:true});if(!fs.existsSync(DB))fs.writeFileSync(DB,"[]");
app.use(express.urlencoded({extended:false,limit:"40kb"}));app.use(express.json({limit:"40kb"}));app.use(express.static(PUBLIC));
const clean=(v,n=500)=>String(v??"").trim().slice(0,n);
const read=()=>{try{return JSON.parse(fs.readFileSync(DB,"utf8"))}catch{return[]}};
const save=x=>{const t=DB+".tmp";fs.writeFileSync(t,JSON.stringify(x,null,2));fs.renameSync(t,DB)};
function auth(req,res,next){const c=req.headers.cookie?.split(";").map(x=>x.trim()).find(x=>x.startsWith("crown_admin="))?.split("=")[1];if(!c||!sessions.has(c))return res.status(401).json({error:"غير مصرح"});next()}
app.get("/api/health",(q,s)=>s.json({ok:true,app:"Crown RP Forms"}));
app.post("/api/submit",(q,s)=>{const type=clean(q.body.type,20),f=q.body.fields&&typeof q.body.fields==="object"?q.body.fields:{};if(!["partner","promotion"].includes(type))return s.status(400).json({error:"نوع الطلب غير صحيح"});const fields={};for(const[k,v]of Object.entries(f))fields[clean(k,60)]=clean(v,1000);const req=type==="partner"?["name","discord","platform","profile","followers","reason"]:["name","discord","offerType","description","contact"];if(req.some(k=>!fields[k]))return s.status(400).json({error:"يرجى إكمال الحقول المطلوبة"});const items=read(),item={id:crypto.randomBytes(5).toString("hex").toUpperCase(),type,status:"جديد",createdAt:new Date().toISOString(),fields};items.unshift(item);save(items);s.json({ok:true,id:item.id})});
app.post("/api/admin/login",(q,s)=>{const a=Buffer.from(clean(q.body.password,200)),b=Buffer.from(ADMIN_PASSWORD);if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return s.status(401).json({error:"كلمة المرور غير صحيحة"});const token=crypto.randomBytes(32).toString("hex");sessions.add(token);s.setHeader("Set-Cookie",`crown_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);s.json({ok:true})});
app.get("/api/admin/submissions",auth,(q,s)=>s.json(read()));
app.patch("/api/admin/submissions/:id",auth,(q,s)=>{const status=clean(q.body.status,30),allowed=["جديد","قيد المراجعة","مقبول","مرفوض"];if(!allowed.includes(status))return s.status(400).json({error:"حالة غير صحيحة"});const items=read(),item=items.find(x=>x.id===q.params.id);if(!item)return s.status(404).json({error:"الطلب غير موجود"});item.status=status;save(items);s.json({ok:true})});
app.post("/api/admin/logout",auth,(q,s)=>{const c=q.headers.cookie?.split(";").map(x=>x.trim()).find(x=>x.startsWith("crown_admin="))?.split("=")[1];sessions.delete(c);s.setHeader("Set-Cookie","crown_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0");s.json({ok:true})});
app.get("/partners",(q,s)=>s.sendFile(path.join(PUBLIC,"form.html")));app.get("/promotions",(q,s)=>s.sendFile(path.join(PUBLIC,"form.html")));app.get("/admin",(q,s)=>s.sendFile(path.join(PUBLIC,"admin.html")));
app.listen(PORT,()=>console.log("Crown RP Forms running on port "+PORT));
