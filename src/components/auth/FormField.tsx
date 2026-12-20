import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type FieldConfig = {
  name: string;
  label: string;
  type: "text" | "email" | "tel" | "number" | "password" | "select";
  placeholder: string;
  autoComplete?: string;
  options?: string[];
  half?: boolean;
};

type FormFieldProps = {
  field: FieldConfig;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
};

export function FormField({ field, value, error, onChange }: FormFieldProps) {
  const [visible, setVisible] = useState(false);
  const id = `field-${field.name}`;
  const errorId = `${id}-error`;
  const invalid = Boolean(error);

  return (
    <div className={cn("space-y-1.5", field.half ? "sm:col-span-1" : "sm:col-span-2")}>
      <Label htmlFor={id}>{field.label}</Label>

      {field.type === "select" ? (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger
            id={id}
            aria-invalid={invalid}
            className={cn("h-11 w-full", invalid && "border-destructive")}
          >
            <SelectValue placeholder={field.placeholder} />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div className="relative">
          <Input
            id={id}
            name={field.name}
            type={field.type === "password" && visible ? "text" : field.type}
            value={value}
            placeholder={field.placeholder}
            autoComplete={field.autoComplete ?? "off"}
            aria-invalid={invalid}
            aria-describedby={invalid ? errorId : undefined}
            onChange={(event) => onChange(event.target.value)}
            className={cn(
              "h-11",
              field.type === "password" && "pr-11",
              invalid && "border-destructive focus-visible:ring-destructive/30",
            )}
          />
          {field.type === "password" && (
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? `Hide ${field.label.toLowerCase()}` : `Show ${field.label.toLowerCase()}`}
              className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
            >
              {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          )}
        </div>
      )}

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
