/* ZULFIKAR MEDIA admin dashboard — Firebase Auth + Cloud Firestore */
(function(){
"use strict";
const firebaseConfig={
 apiKey:"AIzaSyANF3TFG_Kq9oKvJNR8QfykMu2u5KN9yPo",
 authDomain:"zulfikar-media.firebaseapp.com",
 projectId:"zulfikar-media",
 storageBucket:"zulfikar-media.firebasestorage.app",
 messagingSenderId:"320163255690",
 appId:"1:320163255690:web:0c42c38f0a50076aa52473",
 measurementId:"G-C5TB8YJYF7"
};
const ADMIN_UID="vWmEUfQQXvaITG07Xp7XCIkcdia2";
const $=id=>document.getElementById(id);
const loginPanel=$("loginPanel"),dashboard=$("dashboard");
const loginStatus=$("loginStatus"),newsStatus=$("newsStatus");
if(!window.firebase){loginStatus.textContent="Firebase መጫን አልተቻለም። ኢንተርኔትዎን ያረጋግጡና ገጹን ያድሱ።";return;}
if(!firebase.apps.length)firebase.initializeApp(firebaseConfig);
const auth=firebase.auth(),db=firebase.firestore();
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(()=>{});
let unsubscribeNews=null;
function showLogin(message){loginPanel.classList.remove("hidden");dashboard.classList.add("hidden");if(message)loginStatus.textContent=message;}
function showDashboard(){loginPanel.classList.add("hidden");dashboard.classList.remove("hidden");loginStatus.textContent="";loadNews();loadMediaAdmin();loadMosqueSubmissions();}
function isAdmin(user){return !!user&&user.uid===ADMIN_UID;}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();const button=$("loginButton");button.disabled=true;loginStatus.textContent="በመግባት ላይ...";
 try{const result=await auth.signInWithEmailAndPassword($("email").value.trim(),$("password").value);if(!isAdmin(result.user)){await auth.signOut();showLogin("ይህ መለያ የአስተዳዳሪ ፈቃድ የለውም።");}else{showDashboard();}}
 catch(err){loginStatus.textContent=err.code==="auth/invalid-credential"?"ኢሜይሉ ወይም የይለፍ ቃሉ ትክክል አይደለም።":"መግባት አልተሳካም። "+(err.message||"");}
 finally{button.disabled=false;}
});
$("logoutButton").addEventListener("click",()=>auth.signOut());
auth.onAuthStateChanged(user=>{if(isAdmin(user))showDashboard();else{if(user)auth.signOut();showLogin();}});
function clearForm(){ $("newsForm").reset();$("editId").value="";$("formHeading").textContent="ዜና ጨምር";$("saveButton").textContent="ዜናውን አስቀምጥ";$("cancelEdit").classList.add("hidden");}
$("cancelEdit").addEventListener("click",clearForm);
$("newsForm").addEventListener("submit",async e=>{
 e.preventDefault();const user=auth.currentUser;if(!isAdmin(user)){showLogin("እንደገና ይግቡ።");return;}
 const title=$("newsTitle").value.trim(),body=$("newsBody").value.trim(),imageUrl=$("newsImage").value.trim(),id=$("editId").value;
 if(!title||!body)return;
 if(imageUrl){
  try{
   const parsedImageUrl=new URL(imageUrl);
   if(parsedImageUrl.protocol!=="https:"){newsStatus.textContent="የምስል ሊንኩ HTTPS መሆን አለበት።";return;}
  }catch(e){newsStatus.textContent="የምስል ሊንኩ ትክክል አይደለም።";return;}
 }
 const button=$("saveButton");button.disabled=true;newsStatus.textContent="በማስቀመጥ ላይ...";
 try{
  const data={title,body,imageUrl,updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:user.uid};
  if(id){await db.collection("news001").doc(id).update(data);newsStatus.textContent="ለውጡ ተቀምጧል።";}
  else{data.createdAt=firebase.firestore.FieldValue.serverTimestamp();data.createdBy=user.uid;await db.collection("news001").add(data);newsStatus.textContent="ዜናው ተጨምሯል።";}
  clearForm();
 }catch(err){newsStatus.textContent="ማስቀመጥ አልተቻለም። "+(err.message||"");}
 finally{button.disabled=false;}
});


const mediaCollection=db.collection("media001");
$("mediaForm").addEventListener("submit",async e=>{
 e.preventDefault();const user=auth.currentUser;
 if(!isAdmin(user)){showLogin("እንደገና ይግቡ።");return;}
 const type=$("mediaType").value,title=$("mediaTitle").value.trim(),url=$("mediaUrl").value.trim(),id=$("mediaEditId").value;
 try{const u=new URL(url);if(u.protocol!=="https:")throw new Error();}catch(_){$("mediaStatus").textContent="ትክክለኛ HTTPS ሊንክ ያስገቡ።";return;}
 if(!title)return;
 const b=$("mediaSaveButton");b.disabled=true;$("mediaStatus").textContent="በማስቀመጥ ላይ...";
 const data={type,title,url,teacher:$("mediaTeacher").value.trim(),category:$("mediaCategory").value.trim(),updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:user.uid};
 try{if(id)await mediaCollection.doc(id).update(data);else{data.createdAt=firebase.firestore.FieldValue.serverTimestamp();data.createdBy=user.uid;await mediaCollection.add(data);}
 $("mediaForm").reset();$("mediaEditId").value="";b.textContent="ሚዲያውን መዝግብ";$("mediaStatus").textContent="ሚዲያው ተመዝግቧል።";loadMediaAdmin();}
 catch(err){$("mediaStatus").textContent="ማስቀመጥ አልተቻለም። "+err.message;}finally{b.disabled=false;}
});
function loadMediaAdmin(){
 const list=$("mediaAdminList");if(!list)return;list.textContent="ሚዲያዎች እየተጫኑ ነው...";
 mediaCollection.get().then(snap=>{list.replaceChildren();if(snap.empty){list.textContent="ገና ሚዲያ አልተመዘገበም።";return;}
 snap.docs.forEach(doc=>{const d=doc.data(),card=document.createElement("article");card.className="news-item";
 const h=document.createElement("h3");h.textContent=(d.type==="audio"?"🎧 ":d.type==="video"?"🎬 ":"🖼️ ")+(d.title||"");card.appendChild(h);
 const a=document.createElement("a");a.href=d.url;a.target="_blank";a.rel="noopener";a.textContent="ሊንኩን ክፈት";card.appendChild(a);
 const row=document.createElement("div");row.className="actions";
 const edit=document.createElement("button");edit.type="button";edit.className="secondary";edit.textContent="አስተካክል";edit.onclick=()=>{$("mediaEditId").value=doc.id;$("mediaType").value=d.type;$("mediaTitle").value=d.title;$("mediaUrl").value=d.url;$("mediaTeacher").value=d.teacher||"";$("mediaCategory").value=d.category||"";$("mediaSaveButton").textContent="ለውጡን አስቀምጥ";window.scrollTo({top:0,behavior:"smooth"});};
 const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="አጥፋ";del.onclick=async()=>{if(!isAdmin(auth.currentUser)||!confirm("ይህን መዝገብ ማጥፋት ይፈልጋሉ?"))return;try{await mediaCollection.doc(doc.id).delete();loadMediaAdmin();}catch(err){$("mediaStatus").textContent=err.message;}};
 row.append(edit,del);card.appendChild(row);list.appendChild(card);});
 }).catch(err=>{list.textContent="ሚዲያዎችን ማምጣት አልተቻለም። "+err.message;});
}


function loadMosqueSubmissions(){
 const list=$("mosqueSubmissionList");if(!list)return;list.textContent="ጥያቄዎች እየተጫኑ ነው...";
 db.collection("mosqueSubmissions").orderBy("createdAt","desc").get().then(snap=>{
  list.replaceChildren();if(snap.empty){list.textContent="ገና የቀረበ የመስጂድ ጥያቄ የለም።";return}
  snap.forEach(doc=>{
   const d=doc.data(),card=document.createElement("article");card.className="news-item";
   card.appendChild(safeText("h3","🕌 "+(d.name||"ስም የለም")));
   card.appendChild(safeText("p",[d.region,d.city,d.notes].filter(Boolean).join(" • ")));
   const statusLabel=d.status==="approved"?"ጸድቋል":d.status==="rejected"?"ተከልክሏል":"በመጠባበቅ ላይ";
   const meta=safeText("div","ኮርዲኔት፦ "+d.lat+", "+d.lon+" | ሁኔታ፦ "+statusLabel+(d.contact?" | ስልክ፦ "+d.contact:"")+(d.rejectionReason?" | ምክንያት፦ "+d.rejectionReason:""));meta.className="news-meta";card.appendChild(meta);
   const mapLink=document.createElement("a");mapLink.href="https://www.google.com/maps?q="+d.lat+","+d.lon;mapLink.target="_blank";mapLink.rel="noopener";mapLink.textContent="ቦታውን በካርታ ክፈት ↗";card.appendChild(mapLink);
   const actions=document.createElement("div");actions.className="actions";
   if(d.status!=="approved"){
    const edit=document.createElement("button");edit.type="button";edit.className="secondary";edit.textContent="አስተካክል";
    edit.addEventListener("click",async()=>{
     if(!isAdmin(auth.currentUser))return;
     const name=prompt("የመስጂዱ ስም፦",d.name||"");if(name===null)return;
     const region=prompt("ክልል / ከተማ፦",d.region||"");if(region===null)return;
     const city=prompt("ዞን / ከተማ / አካባቢ፦",d.city||"");if(city===null)return;
     const notes=prompt("ተጨማሪ አድራሻ፦",d.notes||"");if(notes===null)return;
     if(name.trim().length<2||region.trim().length<2||city.trim().length<2){alert("ስም፣ ክልልና አካባቢ ቢያንስ 2 ፊደል መሆን አለባቸው።");return}
     edit.disabled=true;
     try{await doc.ref.update({name:name.trim(),region:region.trim(),city:city.trim(),notes:notes.trim(),editedAt:firebase.firestore.FieldValue.serverTimestamp(),editedBy:auth.currentUser.uid});loadMosqueSubmissions();}
     catch(err){alert("ማስተካከል አልተቻለም፦ "+err.message);edit.disabled=false}
    });
    actions.appendChild(edit);
    const approve=document.createElement("button");approve.type="button";approve.textContent="አጽድቅ";
    approve.addEventListener("click",async()=>{
     if(!isAdmin(auth.currentUser)||!confirm("ይህን መስጂድ አረጋግጠው በህዝብ ዝርዝር ላይ ማሳየት ይፈልጋሉ?"))return;
     approve.disabled=true;
     try{
      const latest=(await doc.ref.get()).data();
      if(!latest)throw new Error("የጥያቄው መረጃ አልተገኘም።");
      const publicSnap=await db.collection("mosquesPublic").get();
      const normalize=value=>String(value||"").toLocaleLowerCase().replace(/[\\u200b-\\u200f\\uFEFF]/g,"").replace(/[\\s\\-_.،,؛;:()\\[\\]{}]+/g,"").replace(/^(masjid|mosque|ማስጂድ|መስጂድ)/,"");
      const distance=(aLat,aLon,bLat,bLon)=>{const rad=v=>v*Math.PI/180,R=6371000,dLat=rad(bLat-aLat),dLon=rad(bLon-aLon),x=Math.sin(dLat/2)**2+Math.cos(rad(aLat))*Math.cos(rad(bLat))*Math.sin(dLon/2)**2;return 2*R*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));};
      const matches=[];
      publicSnap.forEach(existing=>{
       if(existing.id===doc.id)return;
       const p=existing.data(),lat=Number(p.lat),lon=Number(p.lon),newLat=Number(latest.lat),newLon=Number(latest.lon);
       if(!Number.isFinite(lat)||!Number.isFinite(lon)||!Number.isFinite(newLat)||!Number.isFinite(newLon))return;
       const meters=distance(newLat,newLon,lat,lon);
       if(meters<=35||(normalize(latest.name)&&normalize(latest.name)===normalize(p.name)&&meters<=180))matches.push({name:p.name||"ስም የለም",region:p.region||"",city:p.city||"",meters:Math.round(meters)});
      });
      if(matches.length){
       const detail=matches.slice(0,3).map(x=>"• "+x.name+" — "+[x.region,x.city].filter(Boolean).join(" / ")+" ("+x.meters+" ሜትር)").join("\\n");
       if(!confirm("በአቅራቢያው ወይም በተመሳሳይ ስም የተመዘገበ መስጂድ ተገኝቷል፦\\n"+detail+"\\n\\nይህ ድግግሞሽ ሊሆን ይችላል። ለማንኛውም ማጽደቅ ይፈልጋሉ?")){approve.disabled=false;return;}
      }
      await db.collection("mosquesPublic").doc(doc.id).set({name:latest.name,region:latest.region,city:latest.city,notes:latest.notes||"",lat:latest.lat,lon:latest.lon,createdAt:latest.createdAt||null,sourceSubmissionId:doc.id,verifiedAt:firebase.firestore.FieldValue.serverTimestamp()});
      await doc.ref.update({status:"approved",reviewedAt:firebase.firestore.FieldValue.serverTimestamp(),reviewedBy:auth.currentUser.uid,rejectionReason:firebase.firestore.FieldValue.delete()});
      loadMosqueSubmissions();
     }catch(err){alert("ማጽደቅ አልተቻለም፦ "+err.message);approve.disabled=false}
    });
    actions.appendChild(approve);
    const reject=document.createElement("button");reject.type="button";reject.className="danger";reject.textContent="ከልክል";
    reject.addEventListener("click",async()=>{
     if(!isAdmin(auth.currentUser))return;
     const reason=prompt("የመከልከያ ምክንያት (አማራጭ)፦","");if(reason===null)return;
     if(!confirm("ይህን ጥያቄ መከልከል ይፈልጋሉ?"))return;
     reject.disabled=true;
     try{await doc.ref.update({status:"rejected",rejectionReason:reason.trim(),reviewedAt:firebase.firestore.FieldValue.serverTimestamp(),reviewedBy:auth.currentUser.uid});loadMosqueSubmissions();}
     catch(err){alert("መከልከል አልተቻለም፦ "+err.message);reject.disabled=false}
    });
    actions.appendChild(reject);
   }
   if(d.status==="approved"){
    const editApproved=document.createElement("button");editApproved.type="button";editApproved.className="secondary";editApproved.textContent="የተረጋገጠውን መረጃ አስተካክል";
    editApproved.addEventListener("click",async()=>{
     if(!isAdmin(auth.currentUser))return;
     const name=prompt("የመስጂዱ ስም፦",d.name||"");if(name===null)return;
     const region=prompt("ክልል / ከተማ፦",d.region||"");if(region===null)return;
     const city=prompt("ዞን / ከተማ / አካባቢ፦",d.city||"");if(city===null)return;
     const notes=prompt("ተጨማሪ አድራሻ፦",d.notes||"");if(notes===null)return;
     const latText=prompt("Latitude (የአሁኑ፦ "+d.lat+")፦",String(d.lat));if(latText===null)return;
     const lonText=prompt("Longitude (የአሁኑ፦ "+d.lon+")፦",String(d.lon));if(lonText===null)return;
     const lat=Number(latText),lon=Number(lonText);
     if(name.trim().length<2||region.trim().length<2||city.trim().length<2||!Number.isFinite(lat)||lat<3||lat>15||!Number.isFinite(lon)||lon<32||lon>48){
      alert("ስም፣ ክልል፣ አካባቢ ወይም ኮርዲኔት ትክክል አይደለም።");return;
     }
     editApproved.disabled=true;
     const update={name:name.trim(),region:region.trim(),city:city.trim(),notes:notes.trim(),lat,lon,updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:auth.currentUser.uid};
     try{
      await db.collection("mosquesPublic").doc(doc.id).update(update);
      await doc.ref.update(update);
      loadMosqueSubmissions();
     }catch(err){alert("ማስተካከል አልተቻለም፦ "+err.message);editApproved.disabled=false;}
    });
    actions.appendChild(editApproved);
   }
   const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="አጥፋ";
   del.addEventListener("click",async()=>{
    if(!isAdmin(auth.currentUser)||!confirm("ይህን የመስጂድ ጥያቄ ማጥፋት ይፈልጋሉ?"))return;
    try{if(d.status==="approved")await db.collection("mosquesPublic").doc(doc.id).delete();await doc.ref.delete();loadMosqueSubmissions();}
    catch(err){alert("ማጥፋት አልተቻለም፦ "+err.message)}
   });
   actions.appendChild(del);card.appendChild(actions);list.appendChild(card);
  });
 }).catch(err=>{list.textContent="ጥያቄዎችን ማምጣት አልተቻለም። "+err.message});
}
function safeText(tag,value){const node=document.createElement(tag);node.textContent=value||"";return node;}
function loadNews(){
 if(unsubscribeNews)unsubscribeNews();
 const list=$("newsList");list.textContent="ዜናዎች እየተጫኑ ነው...";
 unsubscribeNews=db.collection("news001").onSnapshot(snapshot=>{
  list.replaceChildren();
  if(snapshot.empty){list.textContent="ገና ዜና አልተጨመረም።";return;}
  const docs=snapshot.docs.slice().sort((a,b)=>{const av=a.data().createdAt?.toMillis?.()||0,bv=b.data().createdAt?.toMillis?.()||0;return bv-av;});
  docs.forEach(doc=>{
   const data=doc.data(),card=document.createElement("article");card.className="news-item";
   card.appendChild(safeText("h3",data.title||"ርዕስ የለውም"));
   if(data.body)card.appendChild(safeText("p",data.body));
   if(data.imageUrl)card.appendChild(safeText("p","የምስል ሊንክ፦ "+data.imageUrl));
   const meta=safeText("div","መለያ፦ "+doc.id);meta.className="news-meta";card.appendChild(meta);
   const actions=document.createElement("div");actions.className="actions";
   const edit=document.createElement("button");edit.type="button";edit.className="secondary";edit.textContent="አስተካክል";edit.addEventListener("click",()=>{$("editId").value=doc.id;$("newsTitle").value=data.title||"";$("newsBody").value=data.body||"";$("newsImage").value=data.imageUrl||"";$("formHeading").textContent="ዜና አስተካክል";$("saveButton").textContent="ለውጡን አስቀምጥ";$("cancelEdit").classList.remove("hidden");window.scrollTo({top:0,behavior:"smooth"});});
   const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="አጥፋ";del.addEventListener("click",async()=>{if(!isAdmin(auth.currentUser))return;if(!confirm("ይህን ዜና ማጥፋት ይፈልጋሉ?"))return;try{await db.collection("news001").doc(doc.id).delete();newsStatus.textContent="ዜናው ተሰርዟል።";}catch(err){newsStatus.textContent="ማጥፋት አልተቻለም። "+(err.message||"");}});
   actions.append(edit,del);card.appendChild(actions);list.appendChild(card);
  });
 },err=>{list.textContent="ዜናዎችን ማንበብ አልተቻለም። "+(err.message||"");});
}
})();