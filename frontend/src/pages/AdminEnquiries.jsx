import { useEffect, useState, useCallback } from "react";
import {
  Trash2, Eye, X, FileText, Phone, Mail, MapPin,
  Package, Calendar, MessageSquare, Paperclip, ChevronLeft, ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { enquiriesApi, resolveImage, UPLOADS_BASE } from "@/services/api";

/* ─── Status config ─────────────────────────────────────────────────────────── */
const STATUSES = ["New", "In Progress", "Quoted", "Confirmed", "Closed"];

const STATUS_STYLE = {
  "New":         "bg-blue-500/10 text-blue-600 border-blue-500/20",
  "In Progress": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "Quoted":      "bg-violet-500/10 text-violet-600 border-violet-500/20",
  "Confirmed":   "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  "Closed":      "bg-muted text-muted-foreground border-border",
};

/* ─── Helpers ───────────────────────────────────────────────────────────────── */
const fmt = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    year: "numeric", month: "short", day: "numeric",
  });
};

const fmtFull = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-IN", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};

/* ─── Detail drawer ─────────────────────────────────────────────────────────── */
function EnquiryDrawer({ enquiry, onClose, onStatusChange, onDelete }) {
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const handleStatus = async (newStatus) => {
    if (newStatus === enquiry.status) return;
    setUpdatingStatus(true);
    try {
      await enquiriesApi.updateStatus(enquiry._id, newStatus);
      toast.success(`Status updated to "${newStatus}"`);
      onStatusChange(enquiry._id, newStatus);
    } catch (e) {
      toast.error(e?.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete enquiry from "${enquiry.name}"? This cannot be undone.`)) return;
    try {
      await enquiriesApi.remove(enquiry._id);
      toast.success("Enquiry deleted");
      onDelete(enquiry._id);
      onClose();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Failed to delete");
    }
  };

  // Resolve reference file — may be an /uploads/enquiries/... path
  const refFileUrl = enquiry.referenceFile
    ? (enquiry.referenceFile.startsWith("http")
        ? enquiry.referenceFile
        : `${UPLOADS_BASE}${enquiry.referenceFile.startsWith("/") ? "" : "/"}${enquiry.referenceFile}`)
    : null;

  const isPdf = refFileUrl && enquiry.referenceFile?.toLowerCase().endsWith(".pdf");

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex justify-end"
      style={{ background: "rgba(8,5,2,0.45)", backdropFilter: "blur(3px)" }}
      onClick={onClose}
    >
      {/* Drawer panel */}
      <div
        className="relative h-full w-full max-w-lg bg-card border-l border-border overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-card border-b border-border">
          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-primary mb-0.5">
              Bulk Quote Enquiry
            </div>
            <h2 className="font-serif text-lg leading-tight">{enquiry.name}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">

          {/* Status selector */}
          <div>
            <Label>Lead Status</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => handleStatus(s)}
                  disabled={updatingStatus}
                  className={[
                    "text-xs px-3 py-1 rounded-full border font-medium transition-all",
                    enquiry.status === s
                      ? STATUS_STYLE[s] + " ring-2 ring-offset-1 ring-primary/30"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
                    updatingStatus ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
                  ].join(" ")}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Product */}
          <Section icon={Package} label="Product">
            <p className="text-sm font-medium">{enquiry.productName}</p>
          </Section>

          {/* Customer details */}
          <div className="grid grid-cols-2 gap-4">
            <Section icon={Phone} label="WhatsApp / Phone">
              <a
                href={`tel:${enquiry.phone}`}
                className="text-sm text-primary hover:underline"
              >
                {enquiry.phone}
              </a>
            </Section>
            <Section icon={Mail} label="Email">
              {enquiry.email ? (
                <a
                  href={`mailto:${enquiry.email}`}
                  className="text-sm text-primary hover:underline break-all"
                >
                  {enquiry.email}
                </a>
              ) : (
                <p className="text-sm text-muted-foreground">—</p>
              )}
            </Section>
          </div>

          {/* Order details */}
          <div className="grid grid-cols-2 gap-4">
            <Section icon={Package} label="Quantity">
              <p className="text-sm font-medium">{enquiry.quantity?.toLocaleString()}</p>
            </Section>
            <Section icon={Calendar} label="Event / Wedding Date">
              <p className="text-sm font-medium">{fmt(enquiry.eventDate)}</p>
            </Section>
          </div>

          {/* Delivery location */}
          <Section icon={MapPin} label="Delivery City / Location">
            <p className="text-sm">
              {enquiry.deliveryLocation || <span className="text-muted-foreground">Not provided</span>}
            </p>
          </Section>

          {/* Customization requirements */}
          <Section icon={MessageSquare} label="Customization Requirements">
            {enquiry.customizationRequirements ? (
              <p className="text-sm whitespace-pre-line leading-relaxed">
                {enquiry.customizationRequirements}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">None provided</p>
            )}
          </Section>

          {/* Reference file */}
          <Section icon={Paperclip} label="Reference / Design File">
            {refFileUrl ? (
              isPdf ? (
                <a
                  href={refFileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                >
                  <Paperclip className="h-3.5 w-3.5" /> Open PDF
                </a>
              ) : (
                <a href={refFileUrl} target="_blank" rel="noreferrer">
                  <img
                    src={refFileUrl}
                    alt="Reference file"
                    className="mt-1 max-h-48 rounded-xl border border-border object-contain bg-muted"
                  />
                </a>
              )
            ) : (
              <p className="text-sm text-muted-foreground">No file uploaded</p>
            )}
          </Section>

          {/* Timestamps */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/50">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">
                Submitted
              </div>
              <div className="text-xs">{fmtFull(enquiry.createdAt)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">
                Last Updated
              </div>
              <div className="text-xs">{fmtFull(enquiry.updatedAt)}</div>
            </div>
          </div>

          {/* Delete */}
          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDelete}
              className="text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete Enquiry
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Main page ─────────────────────────────────────────────────────────────── */
export default function AdminEnquiries() {
  const [items, setItems]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [statusFilter, setStatus] = useState("all");
  const [page, setPage]           = useState(1);
  const [pagination, setPagination] = useState(null);
  const [selected, setSelected]   = useState(null);   // enquiry open in drawer

  const LIMIT = 20;

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const params = { page, limit: LIMIT };
    if (statusFilter !== "all") params.status = statusFilter;

    enquiriesApi
      .list(params)
      .then((res) => {
        setItems(res?.data?.enquiries || []);
        setPagination(res?.data?.pagination || null);
      })
      .catch((err) => {
        setError(err?.response?.data?.message || "Failed to load enquiries");
        setItems([]);
      })
      .finally(() => setLoading(false));
  }, [page, statusFilter]);

  useEffect(() => { load(); }, [load]);

  // Reset to page 1 when filter changes
  const handleFilterChange = (s) => {
    setPage(1);
    setStatus(s);
  };

  // Optimistic status update in list
  const handleStatusChange = (id, newStatus) => {
    setItems((prev) =>
      prev.map((e) => (e._id === id ? { ...e, status: newStatus } : e))
    );
    if (selected?._id === id) {
      setSelected((prev) => ({ ...prev, status: newStatus }));
    }
  };

  // Remove deleted item from list
  const handleDelete = (id) => {
    setItems((prev) => prev.filter((e) => e._id !== id));
    if (pagination) {
      setPagination((prev) => ({ ...prev, total: prev.total - 1 }));
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-3xl">Bulk Quote Enquiries</h1>
          <p className="text-sm text-muted-foreground">
            Customer enquiries submitted via the Bulk Quote form.
            {pagination && (
              <span className="ml-2 text-primary font-medium">
                {pagination.total} total
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Status filter tabs */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {["all", ...STATUSES].map((s) => (
          <Button
            key={s}
            size="sm"
            variant={statusFilter === s ? "default" : "outline"}
            onClick={() => handleFilterChange(s)}
            className="rounded-full text-xs"
          >
            {s === "all" ? "All" : s}
          </Button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-card gold-border luxe-shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60">
              <tr>
                <Th>Customer</Th>
                <Th>Product</Th>
                <Th>Qty</Th>
                <Th>Event Date</Th>
                <Th>Delivery</Th>
                <Th>Status</Th>
                <Th>Submitted</Th>
                <Th className="text-right pr-4">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-muted-foreground">
                    Loading enquiries…
                  </td>
                </tr>
              )}

              {!loading && error && (
                <tr>
                  <td colSpan={8} className="p-10 text-center">
                    <p className="text-destructive text-sm">{error}</p>
                    <Button size="sm" variant="outline" className="mt-3" onClick={load}>
                      Retry
                    </Button>
                  </td>
                </tr>
              )}

              {!loading && !error && items.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-muted-foreground">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No bulk quote enquiries found.</p>
                    {statusFilter !== "all" && (
                      <p className="text-xs mt-1 opacity-70">
                        Try clearing the status filter.
                      </p>
                    )}
                  </td>
                </tr>
              )}

              {!loading && !error && items.map((e) => (
                <tr
                  key={e._id}
                  className="border-t hover:bg-accent/30 transition cursor-pointer"
                  onClick={() => setSelected(e)}
                >
                  <Td>
                    <div className="font-medium text-foreground">{e.name}</div>
                    <div className="text-xs text-muted-foreground">{e.phone}</div>
                    {e.email && (
                      <div className="text-xs text-muted-foreground truncate max-w-[140px]">
                        {e.email}
                      </div>
                    )}
                  </Td>
                  <Td className="max-w-[160px]">
                    <span className="text-sm leading-snug line-clamp-2">
                      {e.productName}
                    </span>
                  </Td>
                  <Td className="text-sm font-medium">{e.quantity?.toLocaleString()}</Td>
                  <Td className="text-xs text-muted-foreground whitespace-nowrap">
                    {fmt(e.eventDate)}
                  </Td>
                  <Td className="text-xs text-muted-foreground max-w-[120px] truncate">
                    {e.deliveryLocation || "—"}
                  </Td>
                  <Td>
                    <span
                      className={`inline-block text-xs px-2.5 py-0.5 rounded-full border font-medium whitespace-nowrap ${STATUS_STYLE[e.status] || STATUS_STYLE["New"]}`}
                    >
                      {e.status}
                    </span>
                  </Td>
                  <Td className="text-xs text-muted-foreground whitespace-nowrap">
                    {fmt(e.createdAt)}
                  </Td>
                  <Td className="text-right pr-4" onClick={(ev) => ev.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 w-8 p-0"
                      title="View details"
                      onClick={() => setSelected(e)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-secondary/20 text-xs text-muted-foreground">
            <span>
              Page {pagination.page} of {pagination.totalPages} — {pagination.total} enquiries
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-7 w-7 p-0"
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 w-7 p-0"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Detail drawer */}
      {selected && (
        <EnquiryDrawer
          enquiry={selected}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatusChange}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

/* ─── Table helpers ─────────────────────────────────────────────────────────── */
const Th = ({ children, className = "" }) => (
  <th className={`text-left text-xs uppercase tracking-widest font-medium text-muted-foreground px-4 py-3 ${className}`}>
    {children}
  </th>
);
const Td = ({ children, className = "" }) => (
  <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>
);

/* ─── Drawer section helper ─────────────────────────────────────────────────── */
function Section({ icon: Icon, label, children }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
      </div>
      {children}
    </div>
  );
}

function Label({ children }) {
  return (
    <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">
      {children}
    </div>
  );
}
