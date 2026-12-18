
const BLOG = "https://almowatinmaghribi.blogspot.com";
const FEED = BLOG + "/feeds/posts/default?alt=json&max-results=100";

const postsBox = document.getElementById("posts");
const statusBox = document.getElementById("status");
const reader = document.getElementById("reader");
const article = document.getElementById("article");
const categoriesBox = document.getElementById("categories");

let posts = [];
let currentLabel = "";

async function getFeed(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Feed error");
  return await response.json();
}

async function loadPosts() {
  statusBox.textContent = "جارٍ تحديث المقالات والتصنيفات...";
  try {
    const data = await getFeed(FEED);
    posts = (data.feed.entry || []).map(entry => ({
      title: entry.title.$t,
      content: entry.content?.$t || entry.summary?.$t || "",
      labels: (entry.category || []).map(c => c.term)
    }));

    createCategories();
    renderPosts();
    statusBox.textContent = "تم تحميل " + posts.length + " مقالاً";
  } catch (error) {
    statusBox.textContent = "تعذر تحميل المقالات. تحقق من الاتصال.";
  }
}

function createCategories() {
  const labels = [...new Set(posts.flatMap(p => p.labels))].sort();
  categoriesBox.innerHTML = "";

  const all = document.createElement("button");
  all.textContent = "الكل";
  all.dataset.label = "";
  all.className = "active";
  all.onclick = () => selectCategory("");
  categoriesBox.appendChild(all);

  labels.forEach(label => {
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
  const filtered = currentLabel
    ? posts.filter(p => p.labels.includes(currentLabel))
    : posts;

  if (!filtered.length) {
    postsBox.textContent = "لا توجد مقالات في هذا التصنيف حالياً.";
    return;
  }

  filtered.forEach(post => {
    const card = document.createElement("div");
    card.className = "post";

    const title = document.createElement("h2");
    title.textContent = post.title;

    const button = document.createElement("button");
    button.textContent = "قراءة المقال";
    button.onclick = () => openPost(post);

    card.append(title, button);
    postsBox.appendChild(card);
  });
}

function openPost(post) {
  postsBox.hidden = true;
  reader.hidden = false;
  article.innerHTML = "";

  const heading = document.createElement("h2");
  heading.textContent = post.title;

  const content = document.createElement("div");
  content.innerHTML = post.content;

  article.append(heading, content);
}

document.getElementById("back").onclick = () => {
  reader.hidden = true;
  postsBox.hidden = false;
};

document.getElementById("refresh").onclick = loadPosts;

loadPosts();
