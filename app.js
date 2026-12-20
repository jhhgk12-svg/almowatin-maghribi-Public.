const BLOG = "https://almowatinmaghribi.blogspot.com";
const SAVED_KEY = "almowatin_saved";

const postsBox = document.getElementById("posts");
const statusBox = document.getElementById("status");
const reader = document.getElementById("reader");
const article = document.getElementById("article");
const categoriesBox = document.getElementById("categories");
const saveBtn = document.getElementById("save");

let posts = [];
let currentLabel = "";
let currentPost = null;
let query = "";

const searchInput = document.createElement("input");
searchInput.type = "search";
searchInput.placeholder = "ابحث في المقالات...";
searchInput.style.cssText =
  "width:100%;box-sizing:border-box;padding:12px 14px;margin:0 0 12px;" +
  "border:1px solid #c9d6d1;border-radius:12px;font:inherit;background:#fff;";
searchInput.oninput = () => {
  query = searchInput.value.trim().toLowerCase();
  renderPosts();
};
statusBox.after(searchInput);

function getSaved() {
  try { return JSON.parse(localStorage.getItem(SAVED_KEY)) || []; }
  catch { return []; }
}
function setSaved(list) {
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); return true; }
  catch { return false; }
}
function isSaved(post) {
  return getSaved().some(p => p.id === post.id);
}
function updateSaveButton() {
  saveBtn.textContent = isSaved(currentPost)
    ? "إزالة من المحفوظات"
    : "حفظ للقراءة دون إنترنت";
}

saveBtn.onclick = () => {
  if (!currentPost) return;
  let list = getSaved();
  if (isSaved(currentPost)) list = list.filter(p => p.id !== currentPost.id);
  else list.push(currentPost);
  if (!setSaved(list)) {
    statusBox.textContent = "تعذر الحفظ: مساحة التخزين ممتلئة.";
    return;
  }
  updateSaveButton();
};

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleDateString("ar-MA", {
    year: "numeric", month: "long", day: "numeric"
  });
}

function plainText(html) {
  const div = document.createElement("div");
  div.innerHTML = html || "";
  return div.textContent || "";
}

function matchesQuery(post) {
  if (!query) return true;
  if (post._text === undefined) {
    post._text = (post.title + " " + plainText(post.content)).toLowerCase();
  }
  return post._text.includes(query);
}

function fetchFeed() {
  return new Promise((resolve, reject) => {
    const cb = "blogCb" + Date.now();
    const s = document.createElement("script");
    const timer = setTimeout(() => { cleanup(); reject(new Error("انتهت المهلة")); }, 15000);
    function cleanup() { clearTimeout(timer); delete window[cb]; s.remove(); }
    window[cb] = d => { cleanup(); resolve(d); };
    s.onerror = () => { cleanup(); reject(new Error("تعذر الوصول للمدونة")); };
    s.src = BLOG + "/feeds/posts/default?alt=json-in-script&max-results=100&callback=" + cb;
    document.head.appendChild(s);
  });
}

async function loadPosts() {
  statusBox.textContent = "جارٍ تحميل المقالات والتصنيفات...";
  try {
    const data = await fetchFeed();
    const entries = data.feed?.entry || [];

    posts = entries.map(entry => ({
      id: entry.id?.$t || entry.title?.$t,
      title: entry.title?.$t || "بدون عنوان",
      content: entry.content?.$t || entry.summary?.$t || "",
      date: entry.published?.$t || "",
      labels: (entry.category || []).map(item => item.term)
    }));

    createCategories();
    renderPosts();
    statusBox.textContent = "المقالات: " + posts.length;
  } catch (error) {
    const saved = getSaved();
    if (saved.length) {
      posts = saved;
      createCategories();
      renderPosts();
      statusBox.textContent = "لا يوجد اتصال. المقالات المحفوظة: " + saved.length;
    } else {
      statusBox.textContent = "تعذر تحميل البيانات: " + error.message;
    }
  }
}

function createCategories() {
  categoriesBox.innerHTML = "";
  currentLabel = "";
  const labels = new Set();
  posts.forEach(post => post.labels.forEach(l => labels.add(l)));

  const allButton = document.createElement("button");
  allButton.textContent = "الكل";
  allButton.dataset.label = "";
  allButton.classList.add("active");
  allButton.onclick = () => selectCategory("");
  categoriesBox.appendChild(allButton);

  const savedButton = document.createElement("button");
  savedButton.textContent = "🔖 المحفوظات";
  savedButton.dataset.label = "__saved";
  savedButton.onclick = () => selectCategory("__saved");
  categoriesBox.appendChild(savedButton);

  [...labels].sort().forEach(label => {
    const button = document.createElement("button");
    button.textContent = label;
    button.dataset.label = label;
    button.onclick = () => selectCategory(label);
    categoriesBox.appendChild(button);
  });
}

function selectCategory(label) {
  currentLabel = label;
  categoriesBox.querySelectorAll("button").forEach(button => {
    button.classList.toggle("active", button.dataset.label === label);
  });

  reader.hidden = true;
  postsBox.hidden = false;
  searchInput.hidden = false;
  window.scrollTo(0, 0);

  renderPosts();
}

function renderPosts() {
  postsBox.innerHTML = "";

  let list;
  if (currentLabel === "__saved") list = getSaved();
  else if (currentLabel) list = posts.filter(p => p.labels.includes(currentLabel));
  else list = posts;

  const filtered = list.filter(matchesQuery);

  if (filtered.length === 0) {
    postsBox.textContent = query
      ? "لا توجد نتائج للبحث."
      : currentLabel === "__saved"
        ? "لا توجد مقالات محفوظة بعد."
        : "لا توجد مقالات في هذا التصنيف.";
    return;
  }

  filtered.forEach(post => {
    const card = document.createElement("div");
    card.className = "post";

    const title = document.createElement("h2");
    title.textContent = (isSaved(post) ? "🔖 " : "") + post.title;

    const dateText = formatDate(post.date);
    const date = document.createElement("small");
    date.textContent = dateText;
    date.style.cssText = "display:block;margin:4px 0 10px;color:#6b7b76;";

    const button = document.createElement("button");
    button.textContent = "قراءة المقال";
    button.onclick = () => openPost(post);

    card.append(title);
    if (dateText) card.append(date);
    card.append(button);
    postsBox.appendChild(card);
  });
}

function openPost(post) {
  currentPost = post;
  postsBox.hidden = true;
  searchInput.hidden = true;
  reader.hidden = false;
  window.scrollTo(0, 0);
  article.innerHTML = "";

  const heading = document.createElement("h2");
  heading.textContent = post.title;

  const dateText = formatDate(post.date);
  const date = document.createElement("small");
  date.textContent = dateText;
  date.style.cssText = "display:block;margin:0 0 14px;color:#6b7b76;";

  const content = document.createElement("div");
  content.innerHTML = post.content;

  article.append(heading);
  if (dateText) article.append(date);
  article.append(content);
  updateSaveButton();
}

document.getElementById("back").onclick = () => {
  reader.hidden = true;
  postsBox.hidden = false;
  searchInput.hidden = false;
  renderPosts();
};
document.getElementById("refresh").onclick = loadPosts;

loadPosts();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
