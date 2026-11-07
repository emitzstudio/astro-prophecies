import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PencilLine } from "lucide-react";
import { toast } from "sonner";
import { BirthForm } from "./BirthForm";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { encodeBirth, type BirthInput } from "@/lib/astro/time";
import { cn } from "@/lib/utils";

/** URL keys written by encodeBirth; everything else (view, tabs…) is preserved on edit. */
export const BIRTH_KEYS = ["n", "d", "t", "u", "p", "la", "lo", "z", "zm", "o"];

/** Same page, new birth details, other query params kept. */
export function useReplaceBirth() {
  const nav = useNavigate();
  const { pathname, search, hash } = useLocation();
  return (b: BirthInput) => {
    const q = new URLSearchParams(search);
    BIRTH_KEYS.forEach((k) => q.delete(k));
    const next = new URLSearchParams(encodeBirth(b));
    q.forEach((v, k) => next.set(k, v));
    nav(`${pathname}?${next.toString()}${hash}`);
  };
}

/**
 * "Edit birth details": opens the birth form prefilled with the current chart
 * and recomputes in place. Used on every chart page.
 */
export function EditBirthButton({
  birth, onSave, label = "Edit birth details", variant = "outline", className, who,
}: {
  birth: BirthInput;
  /** Defaults to replacing the birth in the current URL. */
  onSave?: (b: BirthInput) => void;
  label?: string;
  variant?: "outline" | "link" | "light";
  className?: string;
  /** Used in the dialog title, e.g. "first person". */
  who?: string;
}) {
  const [open, setOpen] = useState(false);
  const replace = useReplaceBirth();
  const { pathname } = useLocation();
  const save = (b: BirthInput) => {
    setOpen(false);
    (onSave ?? replace)(b);
    toast.success("Chart updated with the new birth details");
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={cn(
          variant === "outline" && "btn-outline-plum",
          variant === "light" && "btn-outline-gold",
          variant === "link" && "inline-flex items-center gap-1 rounded text-sm font-semibold text-saffron-deep hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron",
          className,
        )}
      >
        <PencilLine className={variant === "link" ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden /> {label}
      </DialogTrigger>
      <DialogContent className="max-h-[92svh] max-w-lg overflow-y-auto border-gold/40 bg-cream p-0 sm:rounded-2xl">
        <div aria-hidden className="h-1.5 bg-gradient-to-r from-gold via-saffron to-gold" />
        <div className="p-6 pt-5">
          <DialogHeader className="mb-4 text-left">
            <p className="eyebrow text-magenta">Edit birth details</p>
            <DialogTitle className="font-display text-3xl font-semibold text-plum">
              {who ? `Change ${who}` : birth.name ? `${birth.name}'s details` : "Your details"}
            </DialogTitle>
            <DialogDescription className="text-plum/70">
              Correct the date, time or place and the chart is recalculated straight away. Nothing is uploaded.
            </DialogDescription>
          </DialogHeader>
          <BirthForm
            key={encodeBirth(birth)}
            idPrefix={`edit${pathname.replace(/\W/g, "")}${who ? who.replace(/\W/g, "") : ""}`}
            initial={birth}
            requireConsent={false}
            submitLabel="Update chart"
            onSubmit={save}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
