
const BLOG = "https://almowatinmaghribi.blogspot.com";
const FEED = BLOG + "/feeds/posts/default?alt=json&max-results=40";

const postsBox = document.getElementById("posts");
const statusBox = document.getElementById("status");
const reader = document.getElementById("reader");
const article = document.getElementById("article");

let posts = [];
let current = null;

async function loadPosts() {
  statusBox.textContent = "جارٍ تحميل المقالات...";

  try {
    const response = await fetch(FEED);
    if (!response.ok) throw new Error("Feed error");

    const data = await response.json();
    posts = (data.feed.entry || []).map(entry => ({
      id: entry.id.$t,
      title: entry.title.$t,
      content: entry.content?.$t || entry.summary?.$t || "",
      labels: (entry.category || []).map(c => c.term)
    }));

    renderPosts();
    statusBox.textContent = "تم تحميل " + posts.length + " مقالاً";
  } catch (error) {
    statusBox.textContent = "تعذر تحميل المقالات. تحقق من الاتصال.";
  }
}

function renderPosts() {
  postsBox.innerHTML = "";

  posts.forEach(post => {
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
  current = post;
  postsBox.hidden = true;
  reader.hidden = false;

  article.innerHTML = current.content;
}

document.getElementById("back").onclick = () => {
  reader.hidden = true;
  postsBox.hidden = false;
};

document.getElementById("refresh").onclick = loadPosts;

loadPosts();
