const BLOG = "https://almowatinmaghribi.blogspot.com";
const FEED = BLOG + "/feeds/posts/default?alt=json-in-script&max-results=40&callback=bloggerFeed";
const $ = s => document.querySelector(s);
let allPosts = [], currentPost = null, activeLabel = "";

function safeText(html) {
  const d = document.createElement("div"); d.innerHTML = html || "";
  return (d.textContent || "").replace(/\s+/g," ").trim();
}
function render() {
  $("#posts").innerHTML = "";
  const list = allPosts.filter(p => !activeLabel || (p.labels||[]).includes(activeLabel));
  if (!list.length) {
    $("#posts").innerHTML = '<div class="post">لا توجد مقالات محفوظة في هذا التصنيف حالياً.</div>';
    return;
  }
  list.forEach(p => {
    const card = document.createElement("div"); card.className = "post";
    const h = document.createElement("h2"); h.textContent = p.title;
    const desc = document.createElement("p"); desc.textContent = p.summary || "افتح المقال لقراءة التفاصيل.";
    const meta = document.createElement("div"); meta.className = "meta";
    meta.textContent = (p.labels||[]).join(" · ") + (p.saved ? " · محفوظ دون إنترنت" : "");
    const btn = document.createElement("button"); btn.textContent = "قراءة المقال";
    btn.onclick = () => openPost(p);
    card.append(h,desc,meta,btn); $("#posts").append(card);
  });
}
function openPost(p) {
  currentPost = p; $("#posts").hidden = true; $("#reader").hidden = false;
  $("#article").innerHTML = p.content || "";
  const title = document.createElement("h2"); title.textContent = p.title;
  $("#article").prepend(title);
  $("#save").textContent = p.saved ? "المقال محفوظ على هذا الهاتف" : "حفظ للقراءة دون إنترنت";
}
function closePost(){ $("#reader").hidden=true; $("#posts").hidden=false; }
function savePost() {
  if (!currentPost) return;
  const saved = JSON.parse(localStorage.getItem("savedPosts") || "{}");
  saved[currentPost.id] = {...currentPost, saved:true};
  localStorage.setItem("savedPosts", JSON.stringify(saved));
  currentPost.saved = true;
  $("#save").textContent = "تم الحفظ على هذا الهاتف";
  allPosts = allPosts.map(p => p.id === currentPost.id ? {...p,saved:true} : p);
}
function showOffline() {
  const saved = Object.values(JSON.parse(localStorage.getItem("savedPosts") || "{}"));
  allPosts = saved;
  $("#status").textContent = saved.length ? "أنت دون اتصال. هذه المقالات المحفوظة متاحة للقراءة." : "لا يوجد اتصال، ولم تُحفظ مقالات بعد.";
  render();
}
window.bloggerFeed = data => {
  const saved = JSON.parse(localStorage.getItem("savedPosts") || "{}");
  const entries = data.feed?.entry || [];
  allPosts = entries.map(e => {
    const content = e.content?.$t || e.summary?.$t || "";
    const id = e.id?.$t || e.link?.find(x=>x.rel==="alternate")?.href;
    return {id, title:e.title?.$t || "بدون عنوان", content,
      summary:safeText(e.summary?.$t || content).slice(0,180),
      labels:(e.category||[]).map(c=>c.term), saved:!!saved[id]};
  });
  $("#status").textContent = `تم تحميل ${allPosts.length} مقالاً. افتح المقال واحفظه لقراءته دون إنترنت.`;
  render();
};
function loadFeed() {
  if (!navigator.onLine) { showOffline(); return; }
  $("#status").textContent = "جارٍ تحديث المقالات من الموقع…";
  const old = document.getElementById("blogger-json");
  if (old) old.remove();
  const s = document.createElement("script"); s.id="blogger-json"; s.src=FEED;
  s.onerror = () => { showOffline(); $("#status").textContent += " تعذر الاتصال بخلاصة Blogger؛ تحقق من الاتصال أو إعدادات الخلاصة."; };
  document.body.appendChild(s);
}
$("#refresh").onclick = loadFeed;
$("#back").onclick = closePost;
$("#save").onclick = savePost;
$("#categories").addEventListener("click", e => {
  if(e.target.tagName !== "BUTTON") return;
  document.querySelectorAll("nav button").forEach(b=>b.classList.remove("active"));
  e.target.classList.add("active"); activeLabel=e.target.dataset.label; closePost(); render();
});
window.addEventListener("online", loadFeed);
window.addEventListener("offline", showOffline);
if ("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
loadFeed();