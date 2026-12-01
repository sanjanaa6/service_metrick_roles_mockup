import { Card, CardContent } from "../ui/card";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Form, FormControl, FormField, FormItem } from "../ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { SaveConfirmDialog } from "./save-confirm-dialog";
import { SingleDatePicker } from "@/components/filters/date-filter/single-date-picker";
import { format, parseISO } from "date-fns";

export interface SelectOption {
  label: string;
  value: string;
}

export interface InfoItem {
  key: string;
  title: string;
  value: string | null | undefined;
  editable?: boolean;
  type?: "text" | "date" | "select";
  options?: SelectOption[];
}

interface InfoCardProps {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  items: InfoItem[];
  onSave?: (payload: Record<string, string | null>) => void;
  isLoading?: boolean;
  layout?: "horizontal" | "vertical";
}

export const InfoCard = ({
  icon: Icon,
  title,
  subtitle,
  items,
  onSave,
  isLoading = false,
  layout = "horizontal",
}: InfoCardProps) => {
  const [isEditMode, setIsEditMode] = useState(false);

  const form = useForm<Record<string, string>>({
    defaultValues: items.reduce(
      (acc, item) => {
        acc[item.key] = item.value ?? "";
        return acc;
      },
      {} as Record<string, string>,
    ),
  });

  const isEditable = items.some((i) => i.editable !== false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingValues, setPendingValues] = useState<Record<
    string,
    string | null
  > | null>(null);

  const handleSubmit = (values: Record<string, string>) => {
    const normalizedValues = Object.entries(values).reduce(
      (acc, [key, value]) => {
        acc[key] = value.trim() === "" ? null : value;
        return acc;
      },
      {} as Record<string, string | null>,
    );
    setPendingValues(normalizedValues);
    console.log("Form submitted with values:", normalizedValues);
    setShowConfirm(true);
  };

  const handleConfirm = () => {
    if (!pendingValues) return;

    onSave?.(pendingValues);
    console.log("Changes confirmed with values:", pendingValues);
    setShowConfirm(false);
    setIsEditMode(false);
    setPendingValues(null);
  };

  // Render the appropriate input based on item type
  const renderInput = (item: InfoItem, field: any) => {
    const itemType = item.type || "text";
    const isDisabled = !isEditMode || item.editable === false || isLoading;

    switch (itemType) {
      case "select":
        if (!isEditMode) {
          return (
            <Input
              {...field}
              value={field.value || "—"}
              disabled={true}
              className="border-0 border-b border-gray-300 rounded-none px-0 shadow-none focus-visible:ring-0 focus-visible:border-primary disabled:opacity-100 disabled:cursor-default font-medium"
            />
          );
        }
        return (
          <Select
            value={field.value}
            onValueChange={field.onChange}
            disabled={isLoading}
          >
            <SelectTrigger className="border-0 border-b border-gray-300 rounded-none px-0 shadow-none focus:ring-0 font-medium">
              <SelectValue placeholder={`Select ${item.title}`} />
            </SelectTrigger>
            <SelectContent>
              {item.options?.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "date":
        if (!isEditMode) {
          // Format date for display: "March 15, 2027"
          const displayValue =
            field.value && field.value !== ""
              ? format(parseISO(field.value + "T00:00:00"), "MMMM dd, yyyy")
              : "—";

          return (
            <Input
              {...field}
              value={displayValue}
              disabled={true}
              className="border-0 border-b border-gray-300 rounded-none px-0 shadow-none focus-visible:ring-0 focus-visible:border-primary disabled:opacity-100 disabled:cursor-default font-medium"
            />
          );
        }
        return (
          <SingleDatePicker
            value={field.value}
            onChange={field.onChange}
            disabled={isLoading}
            placeholder={`Select ${item.title}`}
          />
        );

      case "text":
      default:
        if (!isEditMode) {
          return (
            <Input
              {...field}
              value={field.value || "—"}
              disabled={true}
              className="border-0 border-b border-gray-300 rounded-none px-0 shadow-none focus-visible:ring-0 focus-visible:border-primary disabled:opacity-100 disabled:cursor-default font-medium"
            />
          );
        }
        return (
          <Input
            {...field}
            disabled={isDisabled}
            className="border-0 border-b border-gray-300 rounded-none px-0 shadow-none focus-visible:ring-0 focus-visible:border-primary disabled:opacity-100 disabled:cursor-default font-medium"
          />
        );
    }
  };

  return (
    <Card className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow w-full">
      <CardContent className="px-6 py-4">
        <div className="flex flex-col gap-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Icon className="w-5 h-5 text-gray-500" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900">
                  {title}
                </h3>
                <p className="text-sm text-gray-500">{subtitle}</p>
              </div>
            </div>

            <Pencil
              className={`h-5 w-5 ${
                isEditable
                  ? "cursor-pointer text-gray-600"
                  : "cursor-not-allowed text-gray-300"
              }`}
              onClick={() => isEditable && setIsEditMode((v) => !v)}
            />
          </div>

          {/* Content */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)}>
              <div className={`grid grid-cols-1 ${layout === "horizontal" ? "md:grid-cols-3" : ""} gap-4`}>
                {items.map((item) => (
                  <FormField
                    key={item.key}
                    control={form.control}
                    name={item.key}
                    render={({ field }) => (
                      <FormItem>
                        <p className="text-sm font-medium text-gray-500 mb-1">
                          {item.title}
                        </p>
                        <FormControl>{renderInput(item, field)}</FormControl>
                      </FormItem>
                    )}
                  />
                ))}
              </div>

              {isEditMode && isEditable && (
                <div className="flex justify-end mt-4">
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? "Saving..." : "Save"}
                  </Button>
                </div>
              )}
              <SaveConfirmDialog
                open={showConfirm}
                onClose={() => setShowConfirm(false)}
                onConfirm={handleConfirm}
                title={title}
              />
            </form>
          </Form>
        </div>
      </CardContent>
    </Card>
  );
};
