// 인터넷 없이도 열리게 앱을 통째로 기기에 간직한다.
// 같은 사용자 이름 아래의 다른 저장소와는 저장 칸을 함께 쓰므로, 이름에 주소를 넣어 서로의 것을 건드리지 않는다.
const APP = "sports",
  VER = "446485db62",
  LIST = [
 [
  "./",
  0
 ],
 [
  "hd-alps.jpg?v=bc5c6896",
  439554
 ],
 [
  "hd-clouds.jpg?v=8f68f951",
  210087
 ],
 [
  "hd-clouds_sky.jpg?v=19535380",
  217981
 ],
 [
  "thumbs-g_dodge.jpg?v=92c2d842",
  31314
 ],
 [
  "thumbs-g_fruit.jpg?v=56e77c64",
  42152
 ],
 [
  "thumbs-g_mosq.jpg?v=d2b2e74f",
  27495
 ],
 [
  "thumbs-g_tennis.jpg?v=4dd9f142",
  44088
 ],
 [
  "thumbs-g_tomato.jpg?v=1bf5486e",
  36466
 ],
 [
  "thumbs-jungle.jpg?v=367ae227",
  40795
 ],
 [
  "thumbs-monster.jpg?v=60ae1c8b",
  36058
 ],
 [
  "thumbs-robot.jpg?v=950b0a95",
  47683
 ],
 [
  "thumbs-sea.jpg?v=f7340620",
  40392
 ],
 [
  "thumbs-sky.jpg?v=6f40e64d",
  35421
 ],
 [
  "thumbs-sled.jpg?v=87bed2e8",
  56079
 ],
 [
  "thumbs-snow.jpg?v=156d9b6b",
  45579
 ],
 [
  "thumbs-street.jpg?v=8afd7ecb",
  52927
 ],
 [
  "fonts-bin.bin?v=1ffa1126",
  365820
 ],
 [
  "three-min-js.bin?v=e1c6588a",
  137622
 ],
 [
  "vision_bundle-js.bin?v=c5e6a368",
  45053
 ],
 [
  "vision_loader-js.bin?v=47a52e96",
  81497
 ],
 [
  "vision-wasm.bin?v=5565f47b",
  4251185
 ],
 [
  "pose-task.bin?v=6f927d8e",
  4955438
 ],
 [
  "LICENSES.txt?v=61824940",
  17918
 ],
 [
  "app.webmanifest",
  589
 ],
 [
  "icon-180.png",
  13445
 ],
 [
  "icon-192.png",
  14355
 ],
 [
  "icon-512.png",
  39822
 ],
 [
  "icon-mask.png",
  39822
 ]
]; // [주소, 크기]. 크기 0은 첫 화면(index.html)
const HOME = new URL('./', location.href).pathname,
  MINE = `${APP} ${HOME} `,
  NAME = MINE + VER;
const old = async () => (await caches.keys()).filter(k => k.startsWith(MINE) && k !== NAME);
const tell = async m => {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(m);
};
async function take(cache, before, url, size) {
  if (await cache.match(url)) return; // 받다가 끊긴 적이 있으면 이어서 받는다
  if (size) for (const k of before) {
    const r = await (await caches.open(k)).match(url); // 바뀌지 않은 조각은 앞 판의 것을 옮긴다
    if (r) return cache.put(url, r);
  }
  const r = await fetch(url, { cache: 'reload' });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  const b = await r.blob();
  // 학교 와이파이의 로그인 화면 같은 엉뚱한 답을 앱으로 알고 간직하지 않도록 확인한다
  if (size ? b.size !== size : !(await b.text()).includes(`content="${VER}"`)) throw new Error(`${url} 내용이 다름`);
  await cache.put(url, new Response(b, { headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream' } }));
}
self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(NAME),
        before = await old(),
        all = LIST.reduce((n, x) => n + x[1], 0);
      let got = 0;
      for (const [url, size] of LIST) {
        await take(cache, before, url, size);
        got += size;
        tell({ k: 'load', got, all });
      }
      if (!before.length) await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', e =>
  e.waitUntil(
    (async () => {
      for (const k of await old()) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('message', e => {
  if (e.data?.k === 'go') self.skipWaiting();
});
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  e.respondWith(
    (async () => {
      const c = await caches.open(NAME);
      // 자기 첫 화면만 맡고, 아래 폴더에 있는 다른 앱의 화면은 그대로 보낸다
      const mine = q.mode === 'navigate' && [HOME, HOME + 'index.html'].includes(new URL(q.url).pathname);
      return (await c.match(mine ? './' : q)) || fetch(q);
    })(),
  );
});
