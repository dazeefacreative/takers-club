import { useState, useEffect, useRef, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Plus, Pencil, Ban, Eye, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { getImageUrl } from "@/lib/media";
import { Reveal } from "@/app/components/motion/Reveal";
import { MotionLink, MotionButton, ghostHoverVariants, tapScale, tapScaleSm } from "@/app/components/motion/primitives";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

const addButtonVariants = {
  rest: { backgroundColor: "var(--foreground)" },
  hover: { backgroundColor: "rgba(var(--action-rgb), 0.8)" },
};

const rowVariants = {
  rest: { backgroundColor: "rgba(0,0,0,0)" },
  hover: { backgroundColor: "var(--secondary)" },
};

const dangerHoverVariants = {
  rest: { color: "var(--muted-foreground)" },
  hover: { color: "#0a0a0a" },
};

const deleteHoverVariants = {
  rest: { color: "#dc2626" },
  hover: { color: "#991b1b" },
};

export default function AdminProductsPage() {
  useDocumentTitle("Admin · Products");
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteMessage, setDeleteMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [updatingProductId, setUpdatingProductId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deleteTarget && !dialog.open) dialog.showModal();
    if (!deleteTarget && dialog.open) dialog.close();
  }, [deleteTarget]);

  const load = () => {
    api.get("/admin/products")
      .then(({ data }) => setProducts(data.products || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const updateAvailability = async (product: any) => {
    const markingSoldOut = !!product.is_active;
    setUpdatingProductId(product.id);
    setActionError("");
    setActionMessage("");
    try {
      await api.put(`/products/${product.id}`, markingSoldOut ? { tag: "Sold Out" } : { is_active: 1 });
      setProducts((current) => current.map((item) => item.id === product.id
        ? markingSoldOut ? { ...item, tag: "Sold Out" } : { ...item, is_active: 1 }
        : item));
      setActionMessage(markingSoldOut ? `${product.name} marked as sold out.` : `${product.name} activated.`);
    } catch (err: any) {
      console.error("Failed to update product availability:", err);
      setActionError(err.response?.data?.error || "Could not update product.");
    } finally {
      setUpdatingProductId(null);
    }
  };

  const permanentlyDelete = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleting(true);
    setDeleteError("");
    try {
      const { data } = await api.delete(`/products/${target.id}/permanent`, {
        data: { password: deletePassword },
      });
      setProducts((current) => current.filter((product) => product.id !== target.id));
      setDeleteTarget(null);
      setDeletePassword("");
      setDeleteMessage(data.warning ? `${target.name} deleted. ${data.warning}` : `${target.name} permanently deleted.`);
    } catch (err: any) {
      setDeleteError(err.response?.data?.error || "Could not permanently delete product.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="p-4 md:p-8">
      <div className="flex items-center justify-between gap-4 flex-wrap mb-8">
        <div>
          <h1 className="text-2xl font-normal tracking-tight" style={{ fontFamily: "var(--font-display)" }}>Products</h1>
          <p className="text-muted-foreground text-xs tracking-widest uppercase mt-1">
            {products.filter((p) => p.is_active).length} active · {products.length} total
          </p>
        </div>
        <MotionLink to="/admin/products/new"
          initial="rest" whileHover="hover" whileTap={tapScale} variants={addButtonVariants}
          className="flex items-center gap-2 text-primary-foreground px-5 py-2.5 text-xs tracking-widest uppercase font-semibold">
          <Plus size={14} /> Add Product
        </MotionLink>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => <div key={i} className="h-16 bg-secondary animate-pulse" />)}
        </div>
      ) : (
        <Reveal>
          <div className="border border-border overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid grid-cols-[64px_1fr_120px_80px_100px_80px] gap-4 px-5 py-3 border-b border-border bg-secondary">
                {["", "Product", "Category", "Price", "Tag", ""].map((h, i) => (
                  <p key={i} className="text-[10px] tracking-widest uppercase text-muted-foreground font-bold">{h}</p>
                ))}
              </div>

              {products.map((p) => (
                <motion.div key={p.id}
                  initial="rest" whileHover="hover" variants={rowVariants} transition={{ duration: 0.2 }}
                  className={`grid grid-cols-[64px_1fr_120px_80px_100px_80px] gap-4 px-5 py-3 border-b border-border last:border-0 items-center ${!p.is_active ? "opacity-40" : ""}`}>
                  <div className="w-12 h-14 bg-secondary overflow-hidden shrink-0">
                    {p.image && <img src={getImageUrl(p.image)} alt={p.name} className="w-full h-full object-cover" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-snug">{p.name}</p>
                    <p className="text-[10px] text-muted-foreground">{p.slug}{!p.is_active && " · Hidden"}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.category || "—"}</p>
                  <p className="text-xs font-semibold">₦{Number(p.price).toLocaleString()}</p>
                  <span>
                    {p.tag ? (
                      <span className="text-[10px] tracking-widest uppercase border border-border px-2 py-0.5">{p.tag}</span>
                    ) : <span className="text-muted-foreground">—</span>}
                  </span>
                  <div className="flex items-center gap-3">
                    <MotionLink to={`/admin/products/${p.id}/edit`}
                      initial="rest" whileHover="hover" whileTap={tapScaleSm} variants={ghostHoverVariants}>
                      <Pencil size={14} />
                    </MotionLink>
                    {p.is_active && p.tag === "Sold Out" ? (
                      <span title="Sold out" aria-label={`${p.name} is sold out`} className="text-muted-foreground">
                        <Ban size={14} />
                      </span>
                    ) : (
                      <MotionButton onClick={() => updateAvailability(p)}
                        title={p.is_active ? "Set to sold out" : "Activate"}
                        aria-label={p.is_active ? `Set ${p.name} to sold out` : `Activate ${p.name}`}
                        disabled={updatingProductId === p.id}
                        initial="rest" whileHover="hover" whileTap={tapScaleSm} variants={dangerHoverVariants}>
                        {p.is_active ? <Ban size={14} /> : <Eye size={14} />}
                      </MotionButton>
                    )}
                    <MotionButton onClick={() => {
                      setDeleteTarget(p);
                      setDeletePassword("");
                      setDeleteError("");
                      setDeleteMessage("");
                    }}
                      title={`Permanently delete ${p.name}`}
                      aria-label={`Permanently delete ${p.name}`}
                      initial="rest" whileHover="hover" whileTap={tapScaleSm} variants={deleteHoverVariants}>
                      <Trash2 size={14} />
                    </MotionButton>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </Reveal>
      )}

      {deleteMessage && <p role="status" className="text-green-700 text-xs mt-5">{deleteMessage}</p>}
      {actionMessage && <p role="status" className="text-green-700 text-xs mt-5">{actionMessage}</p>}
      {actionError && <p role="alert" className="text-red-600 text-xs mt-5">{actionError}</p>}

      <dialog ref={deleteDialogRef} aria-labelledby="delete-product-title" aria-describedby="delete-product-description"
        onClose={() => {
          setDeleteTarget(null);
          setDeletePassword("");
          setDeleteError("");
        }}
        onCancel={(event) => {
          event.preventDefault();
          if (!deleting) setDeleteTarget(null);
        }}
        className="fixed left-1/2 top-1/2 m-0 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border bg-background p-6 text-foreground shadow-lg backdrop:bg-black/50">
        <h2 id="delete-product-title" className="text-lg font-semibold">Permanently delete product?</h2>
        <p id="delete-product-description" className="text-muted-foreground text-sm mt-2 mb-5">
          This permanently removes <strong className="text-foreground">{deleteTarget?.name}</strong>, its stock, and uploaded images. Existing order history keeps its saved item details. Enter your admin password to continue.
        </p>
        <form onSubmit={permanentlyDelete}>
          <label htmlFor="delete-product-password" className="block text-xs font-medium mb-2">
            Current admin password
          </label>
          <input id="delete-product-password" type="password" required autoComplete="current-password"
            value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)}
            className="w-full border border-border px-3 py-2.5 text-[16px] md:text-sm bg-transparent focus:outline-none focus:border-foreground" />
          {deleteError && <p role="alert" className="text-red-600 text-xs mt-3">{deleteError}</p>}
          <div className="flex flex-col-reverse gap-2 mt-5 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleting}
              className="border border-border px-4 py-2 text-sm disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={deleting || !deletePassword}
              className="bg-red-600 text-white px-4 py-2 text-sm font-medium disabled:opacity-50">
              {deleting ? "Deleting…" : "Permanently delete"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
