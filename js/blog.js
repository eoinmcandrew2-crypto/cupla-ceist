const BLOG_BADGES = { Focal: 'badge--focal', Contae: 'badge--contae', Ceangail: 'badge--ceangail' };

document.addEventListener('DOMContentLoaded', () => {
  const list = document.getElementById('posts');
  const article = document.getElementById('post');
  if (list) showPostList(list);
  if (article) showPost(article);
});

function makeBadge(category) {
  const badge = document.createElement('span');
  badge.className = 'badge ' + (BLOG_BADGES[category] || 'badge--irish');
  badge.textContent = category;
  return badge;
}

async function showPostList(list) {
  try {
    const posts = await loadJSON('data/posts.json');
    list.replaceChildren();
    for (const post of posts) {
      const card = document.createElement('article');
      card.className = 'card card--raised game-card';
      const title = document.createElement('h2'); title.textContent = post.title;
      const summary = document.createElement('p'); summary.textContent = post.summary;
      const link = document.createElement('a'); link.className = 'btn btn--light'; link.href = 'blog-post.html?id=' + encodeURIComponent(post.id); link.textContent = 'Read more'; link.setAttribute('aria-label', 'Read ' + post.title);
      card.append(makeBadge(post.category), title, summary, link); list.append(card);
    }
  } catch (error) { list.textContent = 'Could not load posts. Please use Live Server and try again.'; }
}

async function showPost(article) {
  try {
    const posts = await loadJSON('data/posts.json');
    const id = new URLSearchParams(location.search).get('id');
    const post = posts.find(item => String(item.id) === id);
    if (!post) { article.textContent = 'Post not found. Return to the blog to choose an article.'; return; }
    document.title = post.title + ' | Cúpla Ceist';
    const heading = document.createElement('h1'); heading.textContent = post.title;
    article.replaceChildren(makeBadge(post.category), heading);
    for (const text of post.paragraphs) { const paragraph = document.createElement('p'); paragraph.textContent = text; article.append(paragraph); }
  } catch (error) { article.textContent = 'Could not load this article. Please use Live Server and try again.'; }
}
