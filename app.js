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
  renderPosts();
}

function renderPosts() {
  postsBox.innerHTML = "";

  let filtered;
  if (currentLabel === "__saved") filtered = getSaved();
  else if (currentLabel) filtered = posts.filter(p => p.labels.includes(currentLabel));
  else filtered = posts;

  if (filtered.length === 0) {
    postsBox.textContent = currentLabel === "__saved"
      ? "لا توجد مقالات محفوظة بعد."
      : "لا توجد مقالات في هذا التصنيف.";
    return;
  }

  filtered.forEach(post => {
    const card = document.createElement("div");
    card.className = "post";
    const title = document.createElement("h2");
    title.textContent = (isSaved(post) ? "🔖 " : "") + post.title;
    const button = document.createElement("button");
    button.textContent = "قراءة المقال";
    button.onclick = () => openPost(post);
    card.append(title, button);
    postsBox.appendChild(card);
  });
}

function openPost(post) {
  currentPost = post;
  postsBox.hidden = true;
  reader.hidden = false;
  window.scrollTo(0, 0);
  article.innerHTML = "";
  const heading = document.createElement("h2");
  heading.textContent = post.title;
  const content = document.createElement("div");
  content.innerHTML = post.content;
  article.append(heading, content);
  updateSaveButton();
}

document.getElementById("back").onclick = () => {
  reader.hidden = true;
  postsBox.hidden = false;
  renderPosts();
};
document.getElementById("refresh").onclick = loadPosts;

loadPosts();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
