
const BLOG = "https://almowatinmaghribi.blogspot.com";
const FEED = BLOG + "/feeds/posts/default?alt=json&max-results=100";

const postsBox = document.getElementById("posts");
const statusBox = document.getElementById("status");
const reader = document.getElementById("reader");
const article = document.getElementById("article");
const categoriesBox = document.getElementById("categories");

let posts = [];
let currentLabel = "";

async function loadPosts() {
  statusBox.textContent = "جارٍ تحميل المقالات والتصنيفات...";

  try {
    const response = await fetch(FEED);
    if (!response.ok) throw new Error("Feed error");

    const data = await response.json();
    const entries = data.feed?.entry || [];

    posts = entries.map(entry => ({
      title: entry.title?.$t || "بدون عنوان",
      content: entry.content?.$t || entry.summary?.$t || "",
      labels: (entry.category || []).map(item => item.term)
    }));

    createCategories();
    renderPosts();

    statusBox.textContent = "المقالات: " + posts.length;
  } catch (error) {
    statusBox.textContent = "تعذر تحميل البيانات.";
  }
}

function createCategories() {
  categoriesBox.innerHTML = "";

  const labels = new Set();

  posts.forEach(post => {
    post.labels.forEach(label => labels.add(label));
  });

  const allButton = document.createElement("button");
  allButton.textContent = "الكل";
  allButton.dataset.label = "";
  allButton.classList.add("active");
  allButton.onclick = () => selectCategory("");
  categoriesBox.appendChild(allButton);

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
    button.classList.toggle(
      "active",
      button.dataset.label === label
    );
  });

  renderPosts();
}

function renderPosts() {
  postsBox.innerHTML = "";

  const filtered = currentLabel
    ? posts.filter(post => post.labels.includes(currentLabel))
    : posts;

  if (filtered.length === 0) {
    postsBox.textContent = "لا توجد مقالات في هذا التصنيف.";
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
