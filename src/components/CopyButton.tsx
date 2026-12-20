import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type CopyButtonProps = {
  value: string;
  label?: string;
  variant?: "default" | "secondary" | "outline";
  className?: string;
};

export function CopyButton({ value, label = "Copy", variant = "outline", className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${value} copied`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Couldn't copy. Please copy it by hand.");
    }
  };

  return (
    <Button type="button" variant={variant} size="sm" onClick={copy} {...(className ? { className } : {})}>
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      {copied ? "Copied" : label}
    </Button>
  );
}
