const isPartner = location.pathname.startsWith("/partners");
const config = isPartner ? {
 type:"partner", title:"طلب الانضمام إلى الشركاء", desc:"إذا كنت صانع محتوى أو تملك مجتمعاً وترغب بالتعاون مع Crown RP، أرسل طلبك من هنا.",
 fields:[
  ["name","الاسم الكامل","text",true],["discord","اسم المستخدم في Discord","text",true],
  ["age","العمر","number",false],["country","الدولة","text",false],
  ["platform","منصة صناعة المحتوى","select",true,["TikTok","YouTube","Twitch","Discord","أخرى"]],
  ["profile","رابط حسابك أو قناتك","url",true],["followers","عدد المتابعين أو أعضاء المجتمع","text",true],
  ["views","متوسط المشاهدات (إن وجد)","text",false],["reason","لماذا ترغب بالشراكة مع Crown RP؟","textarea",true],
  ["ideas","ما الذي يمكنك تقديمه للعبة؟","textarea",false]
 ]
} : {
 type:"promotion", title:"طلب عرض ترويجي", desc:"قدّم فكرتك أو خدمتك الإعلانية لفريق Crown RP. إرسال الطلب لا يعني الموافقة النهائية.",
 fields:[
  ["name","الاسم الكامل","text",true],["discord","اسم المستخدم في Discord","text",true],
  ["contact","وسيلة التواصل أو رابط الحساب","text",true],
  ["offerType","نوع العرض الترويجي","select",true,["إعلان TikTok","إعلان YouTube","إعلان Discord","تعاون إعلاني","رعاية فعالية","أخرى"]],
  ["description","اشرح تفاصيل العرض وما الذي ستقدمه","textarea",true],
  ["link","رابط الحساب أو مثال على أعمال سابقة","url",false],
  ["duration","مدة العرض المقترحة","text",false],["price","التكلفة أو المقابل المطلوب (إن وجد)","text",false]
 ]
};
document.title = "Crown RP | " + config.title;
document.getElementById("formTitle").textContent = config.title;
document.getElementById("formDesc").textContent = config.desc;
const fields = document.getElementById("fields");
for (const [key,label,type,required,options] of config.fields) {
 const wrap = document.createElement("div"); wrap.className = "field";
 const lab = document.createElement("label"); lab.htmlFor = key; lab.innerHTML = label + (required ? ' <span class="req">*</span>' : "");
 let el;
 if (type === "select") {
  el = document.createElement("select"); el.add(new Option("اختر من القائمة",""));
  options.forEach(x => el.add(new Option(x,x)));
 } else if (type === "textarea") el = document.createElement("textarea");
 else { el = document.createElement("input"); el.type = type; if(type==="number") el.min="13"; }
 el.id=key; el.name=key; el.required=required; el.placeholder=label;
 wrap.append(lab,el); fields.append(wrap);
}
document.getElementById("applicationForm").addEventListener("submit", async e=>{
 e.preventDefault();
 const btn=document.getElementById("submitBtn"), note=document.getElementById("notice");
 const data={}; config.fields.forEach(([key])=>data[key]=document.getElementById(key).value.trim());
 btn.disabled=true; btn.textContent="جارٍ إرسال الطلب...";
 try{
  const r=await fetch("/api/submit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:config.type,fields:data})});
  const result=await r.json(); if(!r.ok) throw new Error(result.error||"تعذر إرسال الطلب");
  note.className="notice"; note.style.display="block"; note.textContent="تم استلام طلبك بنجاح. رقم الطلب: "+result.id+" — احتفظ به للمتابعة.";
  e.target.reset(); btn.textContent="تم إرسال الطلب";
 }catch(err){note.className="notice error";note.style.display="block";note.textContent=err.message;btn.textContent="إرسال الطلب";}
 finally{btn.disabled=false;}
});
