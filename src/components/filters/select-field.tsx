import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";

export type SelectFieldOption = {
  key: string;
  value: string;
};

export type SelectFieldProps = {
  options: SelectFieldOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  resetLabel?: string;
  className?: string;
  disabled?: boolean;
  isLoading?: boolean;
};

export function SelectField({
  options,
  value,
  onChange,
  placeholder = "Select an option",
  resetLabel = "Reset",
  className,
  disabled,
  isLoading,
}: SelectFieldProps) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className={className}>
        {isLoading ? (
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-muted-foreground">Loading...</span>
          </div>
        ) : (
          <SelectValue placeholder={placeholder} />
        )}
      </SelectTrigger>
      <SelectContent>
        <div
          className="cursor-pointer px-2 py-1.5 text-sm hover:bg-accent rounded-sm"
          onClick={() => onChange("")}
        >
          {resetLabel}
        </div>
        <div className="h-px bg-muted my-1" />
        {options.map((opt) => (
          <SelectItem key={opt.key} value={opt.key}>
            {opt.value}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}