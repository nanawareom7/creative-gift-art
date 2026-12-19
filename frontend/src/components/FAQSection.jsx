import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";

/* ─────────────────────────────────────────────────────────────────────────────
   Shared FAQ data — single source of truth for product page + footer.
   Answers are honest placeholders so the business can fill them in via the
   admin panel / CMS later.  No invented quantities, prices, or policies.
─────────────────────────────────────────────────────────────────────────────── */
export const FAQ_ITEMS = [
  {
    id: "moq",
    question: "What is the minimum order quantity?",
    answer:
      "Our minimum order quantity varies depending on the product and design selected. Please submit a Bulk Quote enquiry or contact us on WhatsApp and we'll confirm the MOQ for your chosen design.",
  },
  {
    id: "customize",
    question: "Can I customise the design?",
    answer:
      "Yes — all our designs are fully customisable. You can personalise text, colours, photos, and other design elements. Share your requirements in the enquiry form or via WhatsApp and our design team will guide you.",
  },
  {
    id: "proof",
    question: "Can I see a digital proof before printing?",
    answer:
      "Yes, we provide a digital proof for your approval before any printing begins. You will be able to review the design and request changes before we proceed.",
  },
  {
    id: "revisions",
    question: "How many revisions are allowed?",
    answer:
      "The number of revisions included depends on the package selected. Please get in touch via WhatsApp or the enquiry form for details specific to your order.",
  },
  {
    id: "turnaround",
    question: "How long does printing take?",
    answer:
      "Printing and production timelines vary based on order size, design complexity, and current capacity. We recommend contacting us at least 3–4 weeks before your event date to ensure timely delivery. Get in touch for an accurate timeline for your order.",
  },
  {
    id: "envelopes",
    question: "Do you provide envelopes / inserts?",
    answer:
      "Many of our stationery packages can include matching envelopes and inserts. Please ask about this when submitting your enquiry and we'll provide the available options.",
  },
  {
    id: "sample",
    question: "Can I order a sample?",
    answer:
      "Sample availability depends on the product. Please contact us via WhatsApp or the enquiry form to find out if a sample is available for your chosen design.",
  },
  {
    id: "delivery",
    question: "Do you deliver outside Mumbai / across India?",
    answer:
      "Yes, we deliver across India. Delivery timelines and charges will depend on your location. Please mention your city in the enquiry form and we'll provide delivery details.",
  },
  {
    id: "payment",
    question: "What are the payment terms?",
    answer:
      "Payment terms are discussed at the time of order confirmation. Please reach out via WhatsApp or the enquiry form and our team will share the current payment structure for your order.",
  },
  {
    id: "quantity",
    question: "How is the final quantity confirmed?",
    answer:
      "The final quantity is confirmed in writing before production begins. We recommend adding a small buffer to your order to account for extras needed after the event.",
  },
];

/* ─────────────────────────────────────────────────────────────────────────────
   FAQSection — accordion for product pages
   Props:
     items  {Array}   – defaults to FAQ_ITEMS, can pass a subset
     title  {string}  – section heading
─────────────────────────────────────────────────────────────────────────────── */
export default function FAQSection({ items = FAQ_ITEMS, title = "Frequently Asked Questions" }) {
  const [open, setOpen] = useState(null);

  const toggle = (id) => setOpen((prev) => (prev === id ? null : id));

  return (
    <section className="section-pad" aria-label="Frequently asked questions">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="text-center mb-10">
          <div className="text-[11px] uppercase tracking-[0.28em] text-primary mb-3">
            Questions &amp; Answers
          </div>
          <h2 className="font-serif text-3xl md:text-4xl text-foreground">{title}</h2>
          <div
            className="mx-auto mt-4"
            style={{
              width: "3rem",
              height: "1px",
              background:
                "linear-gradient(90deg, transparent, oklch(0.72 0.12 78), transparent)",
            }}
          />
        </div>

        {/* Accordion */}
        <div className="space-y-2">
          {items.map((item, idx) => {
            const isOpen = open === item.id;
            return (
              <div
                key={item.id}
                className={[
                  "rounded-xl border transition-colors duration-200",
                  isOpen
                    ? "border-primary/30 bg-secondary/40"
                    : "border-border/50 bg-card hover:border-border",
                ].join(" ")}
              >
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${item.id}`}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-xl"
                >
                  <span className="flex items-start gap-3">
                    <span
                      className="mt-0.5 shrink-0 text-[10px] font-medium text-primary/60 tabular-nums w-5 text-right"
                      aria-hidden="true"
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-sm font-medium text-foreground leading-snug">
                      {item.question}
                    </span>
                  </span>
                  <ChevronDown
                    className={[
                      "h-4 w-4 shrink-0 text-primary/70 transition-transform duration-200",
                      isOpen ? "rotate-180" : "",
                    ].join(" ")}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-answer-${item.id}`}
                      key="answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-4 pl-14 text-sm text-muted-foreground leading-relaxed">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   FooterFAQ — compact collapsible list for the footer column
   Shows all FAQ questions as a minimal accordion with no numbering/icons
─────────────────────────────────────────────────────────────────────────────── */
export function FooterFAQ({ items = FAQ_ITEMS }) {
  const [open, setOpen] = useState(null);
  const toggle = (id) => setOpen((prev) => (prev === id ? null : id));

  return (
    <div className="space-y-1">
      {items.map((item) => {
        const isOpen = open === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              className="w-full flex items-start justify-between gap-2 text-left py-1 group focus:outline-none"
            >
              <span className="text-sm text-foreground/80 group-hover:text-primary transition-colors leading-snug">
                {item.question}
              </span>
              <ChevronDown
                className={[
                  "h-3.5 w-3.5 shrink-0 mt-0.5 text-muted-foreground/50 group-hover:text-primary/70 transition-all duration-200",
                  isOpen ? "rotate-180" : "",
                ].join(" ")}
                aria-hidden="true"
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="footer-answer"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <p className="text-xs text-muted-foreground leading-relaxed pb-1.5 pt-0.5 pl-1">
                    {item.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
