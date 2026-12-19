import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Paperclip, X, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { enquiriesApi } from "@/services/api";

/* ─────────────────────────────────────────────────────────────────────────────
   BulkQuoteForm
   Props:
     productId   {string}  – MongoDB ObjectId of the current template (required)
     productName {string}  – Displayed in the heading so customer sees context
     onClose     {fn}      – Optional callback when form should be hidden
─────────────────────────────────────────────────────────────────────────────── */
export default function BulkQuoteForm({ productId, productName, onClose }) {
  /* ── form state ── */
  const EMPTY = {
    name: "",
    phone: "",
    quantity: "",
    eventDate: "",
    email: "",
    customizationRequirements: "",
    deliveryLocation: "",
  };

  const [fields, setFields] = useState(EMPTY);
  const [file, setFile] = useState(null);          // File object
  const [fileError, setFileError] = useState("");

  /* ── submission state ── */
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const fileInputRef = useRef(null);

  /* ── today as minimum date string ── */
  const todayStr = new Date().toISOString().split("T")[0];

  /* ── helpers ── */
  const set = (key) => (e) => {
    setFields((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleFile = (e) => {
    setFileError("");
    const f = e.target.files?.[0];
    if (!f) return;
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(f.type)) {
      setFileError("Only JPEG, PNG, WebP images or PDF files are allowed.");
      e.target.value = "";
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setFileError("File must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }
    setFile(f);
  };

  const removeFile = () => {
    setFile(null);
    setFileError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  /* ── client-side validation ── */
  const validate = () => {
    const errs = {};
    if (!fields.name.trim()) errs.name = "Name is required.";
    if (!fields.phone.trim()) {
      errs.phone = "WhatsApp / phone number is required.";
    } else if (!/^[+\d][\d\s\-().]{6,18}$/.test(fields.phone.trim())) {
      errs.phone = "Please enter a valid phone number.";
    }
    if (!fields.quantity) {
      errs.quantity = "Quantity is required.";
    } else if (!Number.isInteger(Number(fields.quantity)) || Number(fields.quantity) < 1) {
      errs.quantity = "Quantity must be a positive whole number.";
    }
    if (!fields.eventDate) errs.eventDate = "Event / wedding date is required.";
    if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
      errs.email = "Please enter a valid email address.";
    }
    return errs;
  };

  /* ── submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setServerError("");
    setFieldErrors({});

    const errs = validate();
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      await enquiriesApi.submit(
        { ...fields, productId },
        file
      );
      setSubmitted(true);
      setFields(EMPTY);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      // Surface validation errors from express-validator if present
      const data = err?.response?.data;
      if (data?.errors && Array.isArray(data.errors)) {
        const mapped = {};
        data.errors.forEach((e) => { if (e.path) mapped[e.path] = e.msg; });
        setFieldErrors(mapped);
        if (!Object.keys(mapped).length) {
          setServerError(data.message || "Something went wrong. Please try again.");
        }
      } else {
        setServerError(
          data?.message ||
          "Unable to submit your enquiry. Please try again or contact us via WhatsApp."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  /* ── success screen ── */
  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border/60 bg-card p-8 text-center space-y-4 luxe-shadow"
      >
        <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
        <h3 className="font-serif text-2xl text-foreground">Enquiry Received!</h3>
        <p className="text-muted-foreground text-sm leading-relaxed max-w-sm mx-auto">
          Thank you! Your bulk quote enquiry has been submitted successfully. Our team will
          contact you shortly.
        </p>
        <Button
          variant="outline"
          className="rounded-full px-6 gold-border"
          onClick={() => {
            setSubmitted(false);
            if (onClose) onClose();
          }}
        >
          Close
        </Button>
      </motion.div>
    );
  }

  /* ── form ── */
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border/60 bg-card luxe-shadow overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/40 bg-secondary/30">
        <div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-primary mb-0.5">
            Bulk Quote Enquiry
          </div>
          <h2 className="font-serif text-lg text-foreground leading-tight">
            {productName}
          </h2>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close form"
            className="h-8 w-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="px-6 py-5 space-y-4">

        {/* Server-level error */}
        <AnimatePresence>
          {serverError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-start gap-2.5 rounded-xl bg-destructive/8 border border-destructive/20 px-4 py-3 text-sm text-destructive"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{serverError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Row 1: Name + Phone */}
        <div className="grid sm:grid-cols-2 gap-4">
          <Field
            label="Your Name"
            required
            error={fieldErrors.name}
          >
            <input
              type="text"
              placeholder="Full name"
              value={fields.name}
              onChange={set("name")}
              autoComplete="name"
              className={inputCls(fieldErrors.name)}
            />
          </Field>

          <Field
            label="WhatsApp / Phone"
            required
            error={fieldErrors.phone}
          >
            <input
              type="tel"
              placeholder="+91 98765 43210"
              value={fields.phone}
              onChange={set("phone")}
              autoComplete="tel"
              inputMode="tel"
              className={inputCls(fieldErrors.phone)}
            />
          </Field>
        </div>

        {/* Row 2: Quantity + Event Date */}
        <div className="grid sm:grid-cols-2 gap-4">
          <Field
            label="Quantity"
            required
            error={fieldErrors.quantity}
          >
            <input
              type="number"
              placeholder="e.g. 200"
              min={1}
              step={1}
              value={fields.quantity}
              onChange={set("quantity")}
              inputMode="numeric"
              className={inputCls(fieldErrors.quantity)}
            />
          </Field>

          <Field
            label="Wedding / Event Date"
            required
            error={fieldErrors.eventDate}
          >
            <input
              type="date"
              min={todayStr}
              value={fields.eventDate}
              onChange={set("eventDate")}
              className={inputCls(fieldErrors.eventDate)}
            />
          </Field>
        </div>

        {/* Row 3: Email (optional) */}
        <Field
          label="Email Address"
          error={fieldErrors.email}
          hint="Optional"
        >
          <input
            type="email"
            placeholder="you@example.com"
            value={fields.email}
            onChange={set("email")}
            autoComplete="email"
            inputMode="email"
            className={inputCls(fieldErrors.email)}
          />
        </Field>

        {/* Row 4: Customization */}
        <Field
          label="Customization Requirements"
          hint="Optional"
          error={fieldErrors.customizationRequirements}
        >
          <textarea
            placeholder="Describe any custom text, colours, photos, or design preferences…"
            value={fields.customizationRequirements}
            onChange={set("customizationRequirements")}
            rows={3}
            className={inputCls(fieldErrors.customizationRequirements) + " resize-none"}
          />
        </Field>

        {/* Row 5: Delivery Location */}
        <Field
          label="Delivery City / Location"
          hint="Optional"
          error={fieldErrors.deliveryLocation}
        >
          <input
            type="text"
            placeholder="e.g. Mumbai"
            value={fields.deliveryLocation}
            onChange={set("deliveryLocation")}
            className={inputCls(fieldErrors.deliveryLocation)}
          />
        </Field>

        {/* Row 6: Reference Upload */}
        <div>
          <div className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
            Upload Reference / Design
            <span className="text-[10px] tracking-wide text-muted-foreground/60">(Optional)</span>
          </div>
          {file ? (
            <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-secondary/30 px-3 py-2">
              <Paperclip className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="text-xs text-foreground/80 truncate flex-1">{file.name}</span>
              <span className="text-[10px] text-muted-foreground shrink-0">
                {(file.size / 1024 / 1024).toFixed(1)} MB
              </span>
              <button
                type="button"
                onClick={removeFile}
                aria-label="Remove file"
                className="h-5 w-5 rounded-full flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <label className="flex items-center gap-2 cursor-pointer rounded-xl border border-dashed border-border/70 hover:border-primary/50 bg-secondary/20 hover:bg-secondary/40 px-3 py-2.5 transition-colors group">
              <Paperclip className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">
                Attach image or PDF (max 5 MB)
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,application/pdf"
                onChange={handleFile}
                className="sr-only"
              />
            </label>
          )}
          {fileError && (
            <p className="mt-1 text-xs text-destructive">{fileError}</p>
          )}
        </div>

        {/* Submit */}
        <div className="pt-1">
          <Button
            type="submit"
            disabled={submitting}
            size="lg"
            className="w-full rounded-full h-12 bg-primary text-primary-foreground hover:bg-primary/90 font-medium tracking-wide disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting…
              </>
            ) : (
              "Submit Bulk Quote Enquiry"
            )}
          </Button>
          <p className="mt-2.5 text-center text-[10px] text-muted-foreground/60">
            We'll get back to you via WhatsApp or email within 24 hours.
          </p>
        </div>
      </form>
    </motion.div>
  );
}

/* ─── Small reusable field wrapper ─────────────────────────────────────────── */
function Field({ label, required, hint, error, children }) {
  return (
    <div className="space-y-1">
      <label className="flex items-center gap-1.5 text-xs font-medium text-foreground/80">
        {label}
        {required && <span className="text-primary text-xs leading-none">*</span>}
        {hint && (
          <span className="text-[10px] tracking-wide text-muted-foreground/60 font-normal ml-0.5">
            {hint}
          </span>
        )}
      </label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-xs text-destructive"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Input class helper ────────────────────────────────────────────────────── */
function inputCls(error) {
  return [
    "w-full rounded-xl border bg-background px-3 py-2 text-sm text-foreground",
    "placeholder:text-muted-foreground/50",
    "focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/60",
    "transition-colors duration-150",
    error ? "border-destructive/70 bg-destructive/5" : "border-border/60 hover:border-border",
  ].join(" ");
}
