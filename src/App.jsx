import { useEffect, useState } from "react";
import HoloScene from "./HoloScene.jsx";

const KEY = "holo-books";
const COLORS = ["#3df2ff", "#ff5fd2", "#8dff6a", "#ffc857"];
const EMPTY = { title: "", author: "", about: "", color: COLORS[0], image: "" };
const SEED = [
  { id: "1", title: "الأيام", author: "طه حسين", about: "سيرة ذاتية يروي فيها الكاتب طفولته وشبابه ورحلته مع العلم.", color: COLORS[0] },
  { id: "2", title: "رجال في الشمس", author: "غسان كنفاني", about: "ثلاثة رجال فلسطينيين يحاولون العبور في صهريج بحثاً عن حياة أفضل.", color: COLORS[1] },
];

const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? SEED; } catch { return SEED; }
};

// تصغير صورة الغلاف حتى لا تمتلئ مساحة التخزين
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const c = document.createElement("canvas");
  c.width = 384; c.height = 576;
  const s = Math.max(c.width / bmp.width, c.height / bmp.height);
  c.getContext("2d").drawImage(bmp, (c.width - bmp.width * s) / 2, (c.height - bmp.height * s) / 2, bmp.width * s, bmp.height * s);
  return c.toDataURL("image/jpeg", 0.8);
}

export default function App() {
  const [books, setBooks] = useState(load);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const selected = books.find((b) => b.id === selectedId);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(books)); }
    catch { setError("امتلأت مساحة التخزين. احذف كتاباً أو أضف غلافاً أصغر."); }
  }, [books]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const pickImage = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const image = await shrink(file);
      setForm((f) => ({ ...f, image }));
      setError("");
    } catch { setError("تعذرت قراءة الصورة. جرّب ملف JPG أو PNG."); }
  };

  const add = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("اكتب عنوان الكتاب أولاً.");
    setBooks([...books, { ...form, id: crypto.randomUUID?.() ?? String(Date.now()) }]);
    setForm(EMPTY); setError(""); e.target.reset();
  };

  const remove = () => {
    setBooks(books.filter((b) => b.id !== selectedId));
    setSelectedId(null);
  };

  const step = (d) => {
    const i = books.findIndex((b) => b.id === selectedId);
    setSelectedId(books[(i + d + books.length) % books.length].id);
  };

  return (
    <main>
      <section className="stage">
        <h1>المكتبة الهولوجرامية</h1>
        <HoloScene books={books} selectedId={selectedId} onSelect={setSelectedId} />
        {selected ? (
          <div className="preview">
            <h2>{selected.title}</h2>
            <p className="author">{selected.author}</p>
            <p>{selected.about || "لا يوجد وصف لهذا الكتاب."}</p>
            <div className="row">
              <button onClick={() => step(-1)}>السابق</button>
              <button onClick={() => step(1)}>التالي</button>
              <button onClick={() => setSelectedId(null)}>إغلاق المعاينة</button>
              <button className="danger" onClick={remove}>حذف الكتاب</button>
            </div>
          </div>
        ) : (
          <p className="hint">{books.length ? "اسحب لتدوير الكتب، واضغط على كتاب لمعاينته." : "المكتبة فارغة. أضف أول كتاب."}</p>
        )}
      </section>

      <aside>
        <form onSubmit={add}>
          <h2>إضافة كتاب</h2>
          <label>العنوان<input value={form.title} onChange={set("title")} maxLength={60} /></label>
          <label>المؤلف<input value={form.author} onChange={set("author")} maxLength={40} /></label>
          <label>الوصف<textarea value={form.about} onChange={set("about")} rows={3} maxLength={300} /></label>
          <label>صورة الغلاف (اختياري)<input type="file" accept="image/*" onChange={pickImage} /></label>
          <div className="row" role="group" aria-label="لون الإضاءة">
            {COLORS.map((c) => (
              <button type="button" key={c} className="swatch" style={{ background: c }}
                aria-label={c} aria-pressed={form.color === c} onClick={() => setForm({ ...form, color: c })} />
            ))}
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit">أضف الكتاب</button>
        </form>
        <h2>الكتب ({books.length})</h2>
        <ul>
          {books.map((b) => (
            <li key={b.id}>
              <button style={{ borderColor: b.color }} aria-pressed={b.id === selectedId} onClick={() => setSelectedId(b.id)}>{b.title}</button>
            </li>
          ))}
        </ul>
      </aside>
    </main>
  );
}
