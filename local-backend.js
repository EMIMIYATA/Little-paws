/* LITTLE PAWS: ブラウザ内保存バックエンド
 * GitHub Pages などの静的ホスティングで動かすための代替実装です。
 * 掲載・予約リクエスト・お気に入り・写真を、そのブラウザの localStorage に保存します。
 * 他の端末や他の人とは共有されません。 */
(function () {
  if (window.claude) return;
  const P = "littlepaws:";
  const load = n => { try { return JSON.parse(localStorage.getItem(P + n) || "{}"); } catch (e) { return {}; } };
  const save = (n, o) => localStorage.setItem(P + n, JSON.stringify(o)); // 容量超過時は例外
  const subs = {};
  const snap = o => ({ docs: Object.entries(o).map(([id, v]) => ({ id, data: () => v })) });
  const emit = n => (subs[n] || []).forEach(cb => cb(snap(load(n))));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function collection(name) {
    return {
      async add(v) { const o = load(name), id = uid(); o[id] = v; save(name, o); emit(name); return { id }; },
      doc(id) {
        return {
          async get() { const v = load(name)[id]; return { exists: v !== undefined, id, data: () => v }; },
          async set(v) { const o = load(name); o[id] = v; save(name, o); emit(name); },
          async update(v) { const o = load(name); if (!(id in o)) throw new Error("not found"); o[id] = { ...o[id], ...v }; save(name, o); emit(name); },
          async delete() { const o = load(name); delete o[id]; save(name, o); emit(name); }
        };
      },
      onSnapshot(cb) {
        (subs[name] = subs[name] || []).push(cb);
        setTimeout(() => cb(snap(load(name))), 0);
        return () => { subs[name] = subs[name].filter(f => f !== cb); };
      }
    };
  }

  const impl = {
    db: { collection },
    user: { async id() { return "local"; }, async isOwner() { return true; } },
    assets: {
      // 容量節約のため、写真は長辺900pxに縮小して data URL として保存します
      async upload(blob) {
        const im = await createImageBitmap(blob);
        const k = Math.min(1, 900 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        return { id: c.toDataURL("image/jpeg", 0.72) };
      }
    }
  };
  // AI機能(sample)はこの版では未対応のため null を返し、ボタンは非表示になります
  window.claude = { async use(name) { return impl[name] || null; } };
})();
