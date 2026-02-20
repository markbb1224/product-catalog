"use client";
import { useState, useEffect, useRef } from "react";
import { supabase, uploadImage, deleteImage } from "../lib/supabase";

const STATUS_OPTIONS = ["上架中", "停產", "售完不補"];
const SEASON_OPTIONS = ["春夏", "秋冬", "配件"];

/* ---- UI Components ---- */
const StatusBadge = ({ status }) => {
  const c = { "上架中": { bg: "rgba(16,185,129,0.12)", color: "#059669", dot: "#10b981" }, "停產": { bg: "rgba(156,163,175,0.12)", color: "#6b7280", dot: "#9ca3af" }, "售完不補": { bg: "rgba(239,68,68,0.10)", color: "#dc2626", dot: "#ef4444" } }[status] || { bg: "#f1f5f9", color: "#6b7280", dot: "#9ca3af" };
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 20, background: c.bg, color: c.color, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}><span style={{ width: 6, height: 6, borderRadius: "50%", background: c.dot, flexShrink: 0 }} />{status}</span>;
};

const SeasonTag = ({ label }) => {
  const c = { "春夏": { bg: "rgba(251,191,36,0.12)", color: "#b45309" }, "秋冬": { bg: "rgba(99,102,241,0.10)", color: "#4f46e5" }, "配件": { bg: "rgba(168,85,247,0.10)", color: "#7c3aed" } }[label] || { bg: "#f1f5f9", color: "#475569" };
  return <span style={{ padding: "2px 8px", borderRadius: 6, background: c.bg, color: c.color, fontSize: 11, fontWeight: 600 }}>{label}</span>;
};

const AddCatInput = ({ onAdd, onCancel }) => {
  const [v, setV] = useState(""); const r = useRef(null);
  useEffect(() => { r.current?.focus(); }, []);
  return (
    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
      <input ref={r} value={v} onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && v.trim()) onAdd(v.trim()); if (e.key === "Escape") onCancel(); }}
        placeholder="新分類..." style={{ padding: "5px 10px", border: "1.5px solid #c7d2fe", borderRadius: 8, fontSize: 13, width: 100, outline: "none", background: "#f8faff" }} />
      <button onClick={() => v.trim() && onAdd(v.trim())} style={{ padding: "5px 10px", borderRadius: 8, border: "none", background: "#6366f1", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>加入</button>
      <button onClick={onCancel} style={{ padding: "5px 7px", borderRadius: 8, border: "none", background: "#f1f5f9", color: "#94a3b8", fontSize: 12, cursor: "pointer" }}>✕</button>
    </div>
  );
};

const RoleToggle = ({ isAdmin, onToggle }) => (
  <button onClick={onToggle} style={{
    padding: "6px 14px", borderRadius: 20, border: "1.5px solid rgba(255,255,255,0.15)",
    background: isAdmin ? "rgba(99,102,241,0.25)" : "rgba(255,255,255,0.08)",
    color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap",
  }}>
    <span style={{ width: 8, height: 8, borderRadius: "50%", background: isAdmin ? "#818cf8" : "#64748b" }} />
    {isAdmin ? "🔓 管理員" : "👁 員工瀏覽"}
  </button>
);

const ConfirmDelete = ({ sku, onConfirm, onCancel }) => (
  <div onClick={onCancel} className="modal-wrap" style={{ zIndex: 1100 }}>
    <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 20, padding: "28px 24px", maxWidth: 340, width: "90%", boxShadow: "0 20px 50px rgba(0,0,0,0.2)", textAlign: "center" }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>🗑️</div>
      <div style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>確認刪除？</div>
      <div style={{ fontSize: 13, color: "#64748b", marginBottom: 20 }}>將刪除商品 <strong>{sku || "(未命名)"}</strong></div>
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={onCancel} style={{ flex: 1, padding: "11px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#fff", color: "#475569", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>取消</button>
        <button onClick={onConfirm} style={{ flex: 1, padding: "11px", borderRadius: 10, border: "none", background: "#ef4444", color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>刪除</button>
      </div>
    </div>
  </div>
);

/* ---- Detail Modal (employee) ---- */
const DetailModal = ({ product, onClose }) => {
  if (!product) return null;
  return (
    <div onClick={onClose} className="modal-wrap">
      <div onClick={e => e.stopPropagation()} className="modal-sheet">
        <div style={{ position: "relative", width: "100%", paddingTop: "100%", background: "#f0f4ff", overflow: "hidden", borderRadius: "20px 20px 0 0" }}>
          {product.image_url ? <img src={product.image_url} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> :
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 72, color: "#cbd5e1" }}>📷</div>}
          <button onClick={onClose} style={{ position: "absolute", top: 12, right: 12, width: 38, height: 38, borderRadius: "50%", border: "none", background: "rgba(255,255,255,0.85)", cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }}>✕</button>
        </div>
        <div style={{ padding: "20px 20px 28px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 26, fontWeight: 700, color: "#0f172a", letterSpacing: 1 }}>{product.sku || "未命名"}</span>
            <StatusBadge status={product.status} />
          </div>
          {product.season?.length > 0 && <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>{product.season.map((s, i) => <SeasonTag key={i} label={s} />)}</div>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {[{ label: "分類", value: product.category }, { label: "狀態", value: product.status }, { label: "上架日期", value: product.launch_date }].map((item, i) => (
              <div key={i} style={{ background: "#f8fafc", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, marginBottom: 3 }}>{item.label}</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#1e293b" }}>{item.value}</div>
              </div>
            ))}
          </div>
          {product.specs?.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600, marginBottom: 8 }}>商品規格</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{product.specs.map((s, i) => <span key={i} style={{ padding: "5px 12px", borderRadius: 8, background: "#f1f5f9", color: "#334155", fontSize: 13, fontWeight: 500 }}>{s}</span>)}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---- Edit Modal (admin) ---- */
const EditModal = ({ product, categories, onSave, onClose, onAddCategory, onDelete }) => {
  const [sku, setSku] = useState(product.sku || "");
  const [cat, setCat] = useState(product.category || categories[0]);
  const [status, setStatus] = useState(product.status || "上架中");
  const [season, setSeason] = useState(product.season || []);
  const [specText, setSpecText] = useState((product.specs || []).join(", "));
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(product.image_url);
  const [showAddCat, setShowAddCat] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const toggleS = (s) => setSeason(p => p.includes(s) ? p.filter(x => x !== s) : [...p, s]);
  const handleImg = (file) => {
    if (!file?.type.startsWith("image/")) return;
    setImageFile(file);
    const r = new FileReader(); r.onload = e => setImagePreview(e.target.result); r.readAsDataURL(file);
  };
  const save = async () => {
    if (!sku.trim() || saving) return;
    setSaving(true);
    try {
      let imageUrl = product.image_url;
      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
        if (product.image_url) await deleteImage(product.image_url);
      }
      await onSave({
        ...product,
        sku: sku.trim(), category: cat, status, season,
        image_url: imageUrl,
        specs: specText.split(",").map(s => s.trim()).filter(Boolean),
      });
      onClose();
    } catch (e) { console.error(e); }
    setSaving(false);
  };

  const inp = { width: "100%", padding: "10px 14px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, background: "#f8fafc", outline: "none" };
  const lbl = { fontSize: 12, fontWeight: 600, color: "#64748b", marginBottom: 6, display: "block" };
  const sColors = { "春夏": { bg: "rgba(251,191,36,0.12)", color: "#b45309" }, "秋冬": { bg: "rgba(99,102,241,0.10)", color: "#4f46e5" }, "配件": { bg: "rgba(168,85,247,0.10)", color: "#7c3aed" } };

  return (
    <>
      <div onClick={onClose} className="modal-wrap">
        <div onClick={e => e.stopPropagation()} className="modal-sheet">
          <div style={{ display: "flex", justifyContent: "center", padding: "12px 0 4px" }}><div style={{ width: 36, height: 4, borderRadius: 2, background: "#dde1e7" }} /></div>
          <div style={{ padding: "8px 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "#0f172a", margin: 0 }}>{product.id ? "編輯商品" : "新增商品"}</h2>
            <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: "50%", border: "none", background: "#f1f5f9", cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }}>✕</button>
          </div>
          <div style={{ padding: "16px 20px 28px", display: "flex", flexDirection: "column", gap: 14 }}>
            <div onClick={() => fileRef.current?.click()} style={{ position: "relative", width: "100%", paddingTop: "60%", borderRadius: 14, overflow: "hidden", cursor: "pointer", background: "#f0f4ff", border: "1.5px solid #e2e8f0" }}>
              {imagePreview ? <img src={imagePreview} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> :
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#b0b8c8", fontSize: 14, fontWeight: 500 }}>點擊更換圖片</div>}
              <div style={{ position: "absolute", bottom: 8, right: 8, background: "rgba(0,0,0,0.5)", color: "#fff", padding: "4px 10px", borderRadius: 8, fontSize: 11, fontWeight: 600 }}>📷 更換</div>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleImg(e.target.files[0])} />
            </div>
            <div><label style={lbl}>商品編號 *</label><input value={sku} onChange={e => setSku(e.target.value)} placeholder="ST-001" style={inp} /></div>
            <div>
              <label style={lbl}>分類</label>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <select value={cat} onChange={e => setCat(e.target.value)} style={{ ...inp, flex: 1, cursor: "pointer", minWidth: 0 }}>{categories.map(c => <option key={c} value={c}>{c}</option>)}</select>
                {!showAddCat ? <button onClick={() => setShowAddCat(true)} style={{ padding: "10px 12px", borderRadius: 10, border: "1.5px dashed #c7d2fe", background: "#fafaff", color: "#6366f1", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>＋</button>
                  : <AddCatInput onAdd={n => { onAddCategory(n); setCat(n); setShowAddCat(false); }} onCancel={() => setShowAddCat(false)} />}
              </div>
            </div>
            <div><label style={lbl}>狀態</label><select value={status} onChange={e => setStatus(e.target.value)} style={{ ...inp, cursor: "pointer" }}>{STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            <div>
              <label style={lbl}>季節 / 類型</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {SEASON_OPTIONS.map(s => (
                  <button key={s} onClick={() => toggleS(s)} style={{ padding: "7px 14px", borderRadius: 8, border: season.includes(s) ? "1.5px solid" : "1.5px solid #e2e8f0", borderColor: season.includes(s) ? (sColors[s]?.color || "#6366f1") : "#e2e8f0", background: season.includes(s) ? (sColors[s]?.bg || "#eef") : "#fff", color: season.includes(s) ? (sColors[s]?.color || "#6366f1") : "#64748b", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>{s}</button>
                ))}
              </div>
            </div>
            <div><label style={lbl}>規格（逗號分隔）</label><input value={specText} onChange={e => setSpecText(e.target.value)} placeholder="棉質, S-3XL, 黑/白" style={inp} /></div>
            <button onClick={save} disabled={saving} style={{ width: "100%", padding: "14px", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: saving ? "wait" : "pointer", background: sku.trim() ? "linear-gradient(135deg, #6366f1, #8b5cf6)" : "#e2e8f0", color: sku.trim() ? "#fff" : "#94a3b8", opacity: saving ? 0.7 : 1 }}>
              {saving ? "儲存中..." : "儲存"}
            </button>
            {product.id && (
              <button onClick={() => setConfirmDel(true)} style={{ width: "100%", padding: "12px", border: "1.5px solid rgba(239,68,68,0.2)", borderRadius: 12, fontSize: 13, fontWeight: 600, cursor: "pointer", background: "rgba(239,68,68,0.04)", color: "#dc2626" }}>🗑️ 刪除此商品</button>
            )}
          </div>
        </div>
      </div>
      {confirmDel && <ConfirmDelete sku={product.sku} onConfirm={() => { onDelete(product.id); onClose(); }} onCancel={() => setConfirmDel(false)} />}
    </>
  );
};

/* ---- Drop Slot ---- */
const DropSlot = ({ onDrop }) => {
  const [over, setOver] = useState(false);
  const fileRef = useRef(null);
  const handleFile = (file) => { if (file?.type.startsWith("image/")) onDrop(file); };
  return (
    <div onClick={() => fileRef.current?.click()}
      onDragOver={e => { e.preventDefault(); e.stopPropagation(); setOver(true); }}
      onDragLeave={e => { e.preventDefault(); setOver(false); }}
      onDrop={e => { e.preventDefault(); e.stopPropagation(); setOver(false); handleFile(e.dataTransfer.files[0]); }}
      style={{ background: over ? "rgba(99,102,241,0.06)" : "#fff", borderRadius: 14, border: over ? "2.5px dashed #6366f1" : "2.5px dashed #d4d8e0", cursor: "pointer", transition: "all 0.2s" }}>
      <div style={{ position: "relative", width: "100%", paddingTop: "100%" }}>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: over ? "#6366f1" : "#b0b8c8" }}>
          <div style={{ fontSize: 36, marginBottom: 6, transform: over ? "scale(1.15)" : "scale(1)", transition: "transform 0.2s" }}>＋</div>
          <div style={{ fontSize: 12, fontWeight: 600 }}>拖入圖片</div>
          <div style={{ fontSize: 10, marginTop: 2, color: "#c0c8d8" }}>或點擊上傳</div>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0])} />
    </div>
  );
};

/* ---- Product Card ---- */
const ProductCard = ({ product, isAdmin, onClick, onDelete, idx }) => {
  const [showDel, setShowDel] = useState(false);
  return (
    <>
      <div style={{ position: "relative", animation: `slideUp 0.35s ease ${idx * 0.03}s both` }}
        onMouseEnter={e => { const c = e.currentTarget.querySelector('.ci'); if(c){c.style.transform="translateY(-3px)";c.style.boxShadow="0 12px 32px rgba(0,0,0,0.08)";c.style.borderColor="#c7d2fe";} }}
        onMouseLeave={e => { const c = e.currentTarget.querySelector('.ci'); if(c){c.style.transform="";c.style.boxShadow="";c.style.borderColor="#e8ecf1";} }}>
        {isAdmin && (
          <button onClick={(e) => { e.stopPropagation(); setShowDel(true); }}
            style={{ position: "absolute", top: 6, right: 6, zIndex: 10, width: 30, height: 30, borderRadius: "50%", border: "none", background: "rgba(255,255,255,0.9)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "#94a3b8", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", transition: "all 0.15s" }}
            onMouseEnter={e => { e.currentTarget.style.background = "#fef2f2"; e.currentTarget.style.color = "#ef4444"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.9)"; e.currentTarget.style.color = "#94a3b8"; }}
          >✕</button>
        )}
        <div className="ci" onClick={onClick}
          style={{ background: "#fff", borderRadius: 14, overflow: "hidden", cursor: "pointer", border: "1.5px solid #e8ecf1", transition: "all 0.2s ease" }}>
          <div style={{ position: "relative", width: "100%", paddingTop: "100%", background: "#f0f4ff", overflow: "hidden" }}>
            {product.image_url ? <img src={product.image_url} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> :
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#c0c8d8" }}>
                <div style={{ fontSize: 36 }}>📷</div><div style={{ fontSize: 10, marginTop: 2 }}>尚未上傳</div>
              </div>}
            {product.season?.length > 0 && <div style={{ position: "absolute", top: 6, left: 6, display: "flex", gap: 3, flexWrap: "wrap" }}>{product.season.map((s, i) => <SeasonTag key={i} label={s} />)}</div>}
          </div>
          <div style={{ padding: "10px 12px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 17, fontWeight: 700, color: "#0f172a", letterSpacing: 0.5 }}>{product.sku || "未命名"}</span>
            <StatusBadge status={product.status} />
          </div>
        </div>
      </div>
      {showDel && <ConfirmDelete sku={product.sku} onConfirm={() => { onDelete(product.id); setShowDel(false); }} onCancel={() => setShowDel(false)} />}
    </>
  );
};

/* ---- Main ---- */
export default function ProductCatalog() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("全部");
  const [seasonFilter, setSeasonFilter] = useState("全部");
  const [sortBy, setSortBy] = useState("sku");
  const [statusFilter, setStatusFilter] = useState("全部");
  const [editProduct, setEditProduct] = useState(null);
  const [viewProduct, setViewProduct] = useState(null);
  const [showAddCat, setShowAddCat] = useState(false);
  const [toast, setToast] = useState(null);
  const searchRef = useRef(null);

  // Load data from Supabase
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [{ data: p }, { data: c }] = await Promise.all([
      supabase.from("products").select("*").order("sku"),
      supabase.from("categories").select("*").order("id"),
    ]);
    setProducts(p || []);
    setCategories((c || []).map(x => x.name));
    setLoading(false);
  };

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "Escape") { setEditProduct(null); setViewProduct(null); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const addCategory = async (name) => {
    if (categories.includes(name)) return;
    await supabase.from("categories").insert({ name });
    setCategories(prev => [...prev, name]);
  };

  const handleSave = async (p) => {
    const data = { sku: p.sku, category: p.category, status: p.status, season: p.season, specs: p.specs, image_url: p.image_url };
    if (p.id) {
      await supabase.from("products").update(data).eq("id", p.id);
    } else {
      await supabase.from("products").insert(data);
    }
    showToast("✅ 已儲存");
    loadData();
  };

  const handleDelete = async (id) => {
    const p = products.find(x => x.id === id);
    if (p?.image_url) await deleteImage(p.image_url);
    await supabase.from("products").delete().eq("id", id);
    setProducts(prev => prev.filter(x => x.id !== id));
    showToast("🗑️ 已刪除");
  };

  const handleSlotDrop = async (file) => {
    try {
      const imageUrl = await uploadImage(file);
      const newP = { sku: "", category: categories[0] || "未分類", status: "上架中", image_url: imageUrl, season: [], specs: [] };
      const { data } = await supabase.from("products").insert(newP).select().single();
      if (data) {
        setProducts(prev => [...prev, data]);
        setEditProduct(data);
        showToast("✅ 圖片已上傳，請填寫資訊");
      }
    } catch (e) {
      showToast("❌ 上傳失敗，請重試");
      console.error(e);
    }
  };

  const handleCardClick = (p) => { if (isAdmin) setEditProduct(p); else setViewProduct(p); };

  const filtered = products
    .filter(p => {
      const q = search.toLowerCase();
      return (!q || (p.sku || "").toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q))
        && (category === "全部" || p.category === category)
        && (statusFilter === "全部" || p.status === statusFilter)
        && (seasonFilter === "全部" || (p.season && p.season.includes(seasonFilter)));
    })
    .sort((a, b) => sortBy === "sku" ? (a.sku || "").localeCompare(b.sku || "") : new Date(b.launch_date || 0) - new Date(a.launch_date || 0));

  const counts = { total: products.length, active: products.filter(p => p.status === "上架中").length, disc: products.filter(p => p.status === "停產").length, sold: products.filter(p => p.status === "售完不補").length };

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f8fafc", fontFamily: "'Noto Sans TC', sans-serif" }}>
      <div style={{ textAlign: "center", color: "#64748b" }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>📦</div>
        <div style={{ fontSize: 16, fontWeight: 600 }}>載入中...</div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "'Noto Sans TC', -apple-system, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes slideUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes toastIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        *{box-sizing:border-box}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:2px}
        input:focus,select:focus{outline:none;box-shadow:0 0 0 2px rgba(99,102,241,0.25)}
        .modal-wrap{position:fixed;inset:0;z-index:1000;background:rgba(15,23,42,0.55);backdrop-filter:blur(8px);display:flex;align-items:flex-end;justify-content:center;animation:fadeIn 0.2s ease}
        @media(min-width:640px){.modal-wrap{align-items:center;padding:20px}}
        .modal-sheet{background:#fff;border-radius:20px 20px 0 0;width:100%;max-width:520px;max-height:92vh;overflow:auto;box-shadow:0 -10px 40px rgba(0,0,0,0.15)}
        @media(min-width:640px){.modal-sheet{border-radius:20px!important;max-height:85vh!important}}
        .product-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
        @media(min-width:640px){.product-grid{grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}}
        .toolbar-inner{padding:10px 16px;max-width:1280px;margin:0 auto}
        @media(min-width:640px){.toolbar-inner{padding:12px 32px}}
        .content-area{padding:16px 16px 40px;max-width:1280px;margin:0 auto}
        @media(min-width:640px){.content-area{padding:24px 32px 60px}}
        .header-inner{padding:20px 16px 18px;max-width:1280px;margin:0 auto}
        @media(min-width:640px){.header-inner{padding:28px 32px 24px}}
        .filter-scroll{display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px;scrollbar-width:none}
        .filter-scroll::-webkit-scrollbar{display:none}
      `}</style>

      {toast && <div style={{ position: "fixed", bottom: 30, left: "50%", transform: "translateX(-50%)", zIndex: 2000, background: "#1e293b", color: "#fff", padding: "12px 24px", borderRadius: 12, fontSize: 14, fontWeight: 600, boxShadow: "0 8px 30px rgba(0,0,0,0.2)", animation: "toastIn 0.3s ease", whiteSpace: "nowrap" }}>{toast}</div>}

      <header style={{ background: "linear-gradient(135deg, #1e293b 0%, #334155 50%, #1e293b 100%)", color: "#fff" }}>
        <div className="header-inner">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #6366f1, #8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>📦</div>
              <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>商品圖庫系統</h1>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                {[{ label: "總數", value: counts.total, accent: "#818cf8" }, { label: "上架中", value: counts.active, accent: "#34d399" }, { label: "停產", value: counts.disc, accent: "#94a3b8" }, { label: "售完不補", value: counts.sold, accent: "#f87171" }].map((s, i) => (
                  <div key={i} style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: s.accent, lineHeight: 1 }}>{s.value}</div>
                    <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 500, marginTop: 3 }}>{s.label}</div>
                  </div>
                ))}
              </div>
              <RoleToggle isAdmin={isAdmin} onToggle={() => setIsAdmin(!isAdmin)} />
            </div>
          </div>
        </div>
      </header>

      {!isAdmin && <div style={{ background: "linear-gradient(90deg, #f0f9ff, #eff6ff)", borderBottom: "1px solid #bfdbfe", padding: "8px 20px", textAlign: "center", fontSize: 13, color: "#2563eb", fontWeight: 600 }}>👁 員工瀏覽模式 — 僅可查看與搜尋</div>}

      <div style={{ background: "#fff", borderBottom: "1px solid #e2e8f0", position: "sticky", top: 0, zIndex: 100 }}>
        <div className="toolbar-inner" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: "1 1 140px", minWidth: 120 }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", fontSize: 15, pointerEvents: "none" }}>🔍</span>
              <input ref={searchRef} value={search} onChange={e => setSearch(e.target.value)} placeholder="搜尋編號..." style={{ width: "100%", padding: "9px 12px 9px 36px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, background: "#f8fafc" }} />
            </div>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ padding: "8px 10px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 13, background: "#fff", color: "#334155", cursor: "pointer" }}>
              <option value="全部">全部狀態</option>{STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={seasonFilter} onChange={e => setSeasonFilter(e.target.value)} style={{ padding: "8px 10px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 13, background: "#fff", color: "#334155", cursor: "pointer" }}>
              <option value="全部">全部季節</option>{SEASON_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ padding: "8px 10px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 13, background: "#fff", color: "#334155", cursor: "pointer" }}>
              <option value="sku">編號排序</option><option value="date">最新上架</option>
            </select>
          </div>
          <div className="filter-scroll">
            {["全部", ...categories].map(cat => (
              <button key={cat} onClick={() => setCategory(cat)} style={{ padding: "5px 14px", borderRadius: 20, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, background: category === cat ? "#1e293b" : "#f1f5f9", color: category === cat ? "#fff" : "#64748b", whiteSpace: "nowrap", flexShrink: 0 }}>{cat}</button>
            ))}
            {isAdmin && !showAddCat && <button onClick={() => setShowAddCat(true)} style={{ padding: "5px 14px", borderRadius: 20, border: "1.5px dashed #c7d2fe", background: "#fafaff", color: "#6366f1", fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}>＋ 新分類</button>}
            {isAdmin && showAddCat && <AddCatInput onAdd={n => { addCategory(n); setShowAddCat(false); }} onCancel={() => setShowAddCat(false)} />}
          </div>
        </div>
      </div>

      <div className="content-area">
        <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 12, fontWeight: 500 }}>共 <strong style={{ color: "#475569" }}>{filtered.length}</strong> 項商品</div>
        <div className="product-grid">
          {filtered.map((p, idx) => (
            <ProductCard key={p.id} product={p} isAdmin={isAdmin} idx={idx} onClick={() => handleCardClick(p)} onDelete={handleDelete} />
          ))}
          {isAdmin && <DropSlot onDrop={handleSlotDrop} />}
        </div>
      </div>

      {editProduct && isAdmin && <EditModal product={editProduct} categories={categories} onSave={handleSave} onClose={() => setEditProduct(null)} onAddCategory={addCategory} onDelete={handleDelete} />}
      {viewProduct && !isAdmin && <DetailModal product={viewProduct} onClose={() => setViewProduct(null)} />}
    </div>
  );
}
