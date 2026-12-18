
const BLOG = "https://almowatinmaghribi.blogspot.com";
const FEED = BLOG + "/feeds/posts/default?alt=json&max-results=100";

const postsBox = document.getElementById("posts");
const statusBox = document.getElementById("status");
const reader = document.getElementById("reader");
const article = document.getElementById("article");

let posts = [];
let currentLabel = "";

async function loadPosts() {
  statusBox.textContent = "جارٍ تحديث المقالات...";
  try {
    const response = await fetch(FEED);
    if (!response.ok) throw new Error();
    const data = await response.json();

    posts = (data.feed.entry || []).map(entry => ({
      title: entry.title.$t,
      content: entry.content?.$t || entry.summary?.$t || "",
      labels: (entry.category || []).map(c => c.term)
    }));

    renderPosts();
    statusBox.textContent = "عدد المقالات: " + posts.length;
  } catch {
    statusBox.textContent = "تعذر تحديث المقالات.";
  }
}

function renderPosts() {
  postsBox.innerHTML = "";
  const filtered = currentLabel
    ? posts.filter(p => p.labels.includes(currentLabel))
    : posts;

  if (!filtered.length) {
    postsBox.textContent = "لا توجد مقالات في هذا المحور حالياً.";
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
  article.append(heading);
  const content = document.createElement("div");
  content.innerHTML = post.content;
  article.append(content);
}

document.getElementById("back").onclick = () => {
  reader.hidden = true;
  postsBox.hidden = false;
};

document.getElementById("refresh").onclick = loadPosts;

document.querySelectorAll("#categories button").forEach(button => {
  button.onclick = () => {
    currentLabel = button.dataset.label || "";
    document.querySelectorAll("#categories button")
      .forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    renderPosts();
  };
});

loadPosts();
