/*
 * Simulated live activity (a stand-in for a real backend): other members like and comment on your posts,
 * follow you, reply to your comments and message you, while you use the app.
 * Turn it off in Settings > Live activity.
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { store, people, posts } = A;

  const likers = () => Object.keys(people).filter((id) => /^t\d+$|^a-/.test(id) && !A.isBlocked(id));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const comments = ['Great post!', 'Love this.', 'Well said 👏', 'Thanks for sharing.', 'This is so true.', 'Made my day.', 'Count me in!', 'Nice one!'];
  const replies = ['Thanks for the comment!', 'Totally agree with you.', 'Good point, I had not thought of that.', 'Haha, exactly!', 'Appreciate you saying that.'];
  const dms = ['Hey, saw your profile. Nice to meet you!', 'Loved your last post. Do you have a minute to chat?', 'Welcome to NEED! Anything I can help with?', 'Quick question: how did you find the community?'];
  let events = 0;
  const MAX_EVENTS = 80;
  const enabled = () => A.settings.activity && !document.hidden && events < MAX_EVENTS;
  const myPosts = () => Object.values(posts).filter((p) => p.mine);

  function like(p) {
    const who = pick(likers()); if (!who) return;
    p.extraLikes = (p.extraLikes || 0) + 1;
    A.persistMyPosts(); A.updateCounts(p.id);
    A.pushNotification({ type: 'like', who, text: 'liked your post', target: ['post', p.id] });
  }
  function comment(p) {
    const who = pick(likers()); if (!who) return;
    const c = { id: p.id + '-a' + Date.now(), who, text: pick(comments), date: new Date().toISOString() };
    p.comments.unshift(c);
    A.persistMyPosts(); A.updateCounts(p.id);
    document.dispatchEvent(new CustomEvent('comments:changed'));
    A.pushNotification({ type: 'comment', who, text: 'commented on your post: “' + c.text + '”', target: ['comments', p.id] });
  }
  function follow() {
    const options = likers().filter((id) => !A.myFollowers.includes(id));
    const who = pick(options); if (!who) return;
    A.myFollowers.push(who); store.set('myFollowers', A.myFollowers);
    document.dispatchEvent(new CustomEvent('me:changed'));
    A.pushNotification({ type: 'follow', who, text: 'started following you', target: ['profile', who] });
  }
  function message() {
    const who = pick(likers().filter((id) => /^t\d+$/.test(id))); if (!who) return;
    if (A.receiveMessage) A.receiveMessage(who, pick(dms));
  }

  function tick() {
    if (enabled()) {
      events++;
      const mine = myPosts();
      const r = Math.random();
      if (mine.length && r < 0.4) like(pick(mine));
      else if (mine.length && r < 0.6) comment(pick(mine));
      else if (r < 0.85) follow();
      else message();
    }
    setTimeout(tick, 25000 + Math.random() * 20000);
  }
  setTimeout(tick, 20000);

  // a new post of mine gets quick attention
  document.addEventListener('post:created', (e) => {
    const p = posts[e.detail.id]; if (!p) return;
    [5000, 12000, 26000].forEach((ms, i) => setTimeout(() => { if (enabled() && posts[p.id]) { if (i === 1) comment(p); else like(p); } }, ms + Math.random() * 3000));
  });

  // someone answers when I comment on their post
  document.addEventListener('comment:added', (e) => {
    const p = posts[e.detail.postId]; if (!p || p.mine || A.isBlocked(p.author) || Math.random() > 0.6) return;
    setTimeout(() => {
      if (!enabled() || !posts[p.id]) return;
      const c = { id: p.id + '-r' + Date.now(), who: p.author, text: '@' + people.me.handle + ' ' + pick(replies), date: new Date().toISOString() };
      p.comments.unshift(c);
      A.updateCounts(p.id);
      document.dispatchEvent(new CustomEvent('comments:changed'));
      A.pushNotification({ type: 'comment', who: p.author, text: 'replied to your comment: “' + c.text.replace('@' + people.me.handle + ' ', '') + '”', target: ['comments', p.id] });
    }, 6000 + Math.random() * 5000);
  });

  // a gentle pop-up when something new arrives (not for message previews while the chat is open)
  document.addEventListener('notif:new', (e) => {
    const n = e.detail; const who = people[n.who];
    if (who && A.settings.activity) A.toast(who.name + ' ' + n.text.split(':')[0]);
  });
})();
