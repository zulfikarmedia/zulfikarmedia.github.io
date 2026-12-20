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
   const h=safeText("h3","🕌 "+(d.name||"ስም የለም"));card.appendChild(h);
   const p=safeText("p",[d.region,d.city,d.notes].filter(Boolean).join(" • "));card.appendChild(p);
   const meta=safeText("div","ኮርዲኔት፦ "+d.lat+", "+d.lon+" | ሁኔታ፦ "+(d.status==="approved"?"ጸድቋል":"በመጠባበቅ ላይ")+(d.contact?" | ስልክ፦ "+d.contact:""));meta.className="news-meta";card.appendChild(meta);
   const mapLink=document.createElement("a");mapLink.href="https://www.google.com/maps?q="+d.lat+","+d.lon;mapLink.target="_blank";mapLink.rel="noopener";mapLink.textContent="ቦታውን በካርታ ክፈት ↗";card.appendChild(mapLink);
   const actions=document.createElement("div");actions.className="actions";
   if(d.status!=="approved"){const approve=document.createElement("button");approve.type="button";approve.textContent="አጽድቅ";approve.addEventListener("click",async()=>{if(!isAdmin(auth.currentUser))return;approve.disabled=true;try{await db.collection("mosquesPublic").doc(doc.id).set({name:d.name,region:d.region,city:d.city,notes:d.notes||"",lat:d.lat,lon:d.lon,createdAt:d.createdAt||null,sourceSubmissionId:doc.id});
   await doc.ref.update({status:"approved",reviewedAt:firebase.firestore.FieldValue.serverTimestamp(),reviewedBy:auth.currentUser.uid});loadMosqueSubmissions()}catch(err){alert("ማጽደቅ አልተቻለም፦ "+err.message);approve.disabled=false}});actions.appendChild(approve)}
   const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="አጥፋ";del.addEventListener("click",async()=>{if(!isAdmin(auth.currentUser)||!confirm("ይህን የመስጂድ ጥያቄ ማጥፋት ይፈልጋሉ?"))return;try{await db.collection("mosquesPublic").doc(doc.id).delete();await doc.ref.delete();loadMosqueSubmissions()}catch(err){alert("ማጥፋት አልተቻለም፦ "+err.message)}});actions.appendChild(del);card.appendChild(actions);list.appendChild(card);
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