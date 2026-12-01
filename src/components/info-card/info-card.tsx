import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Pencil } from "lucide-react";
import { type InfoCardConfigItem } from "./customer-details-config";
import { useState, useEffect, useRef } from "react";
import { isAxiosError } from "axios";
import { Input } from "../ui/input";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "../ui/form";
import { Button } from "../ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SingleDatePicker } from "@/components/filters/date-filter/single-date-picker";
import { format, parseISO } from "date-fns";

interface InfoCardProps {
  title: string;
  data: Record<string, string>;
  config: InfoCardConfigItem[];
  schema: z.ZodType<Record<string, any>>;
  onSave?: (payload: Record<string, any>) => Promise<unknown>;
}

const InfoCard = ({ title, data, config, schema, onSave }: InfoCardProps) => {
  const form = useForm({
    resolver: zodResolver(schema as any), //think about it
    defaultValues: data,
    mode: "onSubmit",
  });

  const [isEditMode, setIsEditMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const { dirtyFields } = form.formState;

  useEffect(() => {
    form.reset(data, { keepDirtyValues: isEditMode });
  }, [data, form, isEditMode]);

  // If any config item is editable, allow editing
  const isEditable = config.some((item) => item.editable !== false);
  const handleSubmit = async (values: Record<string, any>) => {
    if (!onSave || inFlight.current) return;
    const dirtyKeys = Object.keys(dirtyFields);

    // Skip API call if nothing has changed
    if (dirtyKeys.length === 0) {
      setIsEditMode(false);
      return;
    }

    // Build payload with only changed fields
    const payload: Record<string, any> = {};
    dirtyKeys.forEach((key) => {
      const configItem = config.find((c) => c.key === key);
      if (!configItem) return;

      payload[configItem.apiKey] = values[key] || null;
    });
    inFlight.current = true;
    setIsSaving(true);
    setError("");
    try {
      await onSave(payload);
      setIsEditMode(false);
    } catch (failure) {
      const message = isAxiosError<{ message?: string }>(failure)
        ? failure.response?.data?.message ?? failure.message
        : failure instanceof Error ? failure.message : null;
      setError(message || "Could not save these details. Please try again.");
    } finally {
      inFlight.current = false;
      setIsSaving(false);
    }
  };

  // Render the appropriate input based on item type
  const renderInput = (item: InfoCardConfigItem, field: any) => {
    const itemType = item.type || "text";
    const isDisabled = !isEditMode || isSaving || item.editable === false;

    switch (itemType) {
      case "date":
        if (!isEditMode) {
          // Format date for display: "March 15, 2027"
          const displayValue =
            field.value && field.value !== "—"
              ? format(parseISO(field.value + "T00:00:00"), "MMMM dd, yyyy")
              : field.value;

          return (
            <Input
              {...field}
              value={displayValue ?? ""}
              disabled={true}
              className="border-0 border-b border-gray-300 rounded-none px-0 shadow-none focus-visible:border-primary focus-visible:ring-0 h-auto py-1 disabled:opacity-100 disabled:cursor-default font-medium"
            />
          );
        }
        return (
          <SingleDatePicker
            value={field.value || ""}
            onChange={field.onChange}
            disabled={isDisabled}
            placeholder={`Select ${item.title}`}
          />
        );

      case "text":
      default:
        return (
          <Input
            {...field}
            value={field.value ?? ""}
            disabled={isDisabled}
            className="border-0 border-b border-gray-300 rounded-none px-0 shadow-none focus-visible:border-primary focus-visible:ring-0 h-auto py-1 disabled:opacity-100 disabled:cursor-default font-medium"
          />
        );
    }
  };

  return (
    <Card className="w-[330px] shadow-none border pb-8">
      <CardHeader className="pb-1">
        <CardTitle className="text-sm font-medium uppercase">{title}</CardTitle>
        <CardAction>
          <button
            type="button"
            aria-label={`${isEditMode ? "Cancel editing" : "Edit"} ${title}`}
            disabled={!isEditable || isSaving}
            onClick={() => {
              if (inFlight.current) return;
              setError("");
              setIsEditMode(!isEditMode);
            }}
          >
            <Pencil className={`h-5 w-5 ${isEditable ? "cursor-pointer text-gray-600" : "text-gray-300 cursor-not-allowed"}`} />
          </button>
        </CardAction>
      </CardHeader>

      <div className="px-6 pb-5">
        <Separator />
      </div>

      <CardContent className="grid gap-6">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6 w-full"
          >
            <div className="max-h-[300px] space-y-6 overflow-y-auto">
              {config.map((item) => (
                <FormField
                  key={item.key}
                  control={form.control}
                  name={item.key}
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-4">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100  text-gray-500">
                          {item.icon}
                        </div>

                        <div className="flex flex-col gap-1 min-w-0 flex-1">
                          <p className="text-sm font-medium text-muted-foreground">
                            {item.title}
                          </p>

                          <FormControl>{renderInput(item, field)}</FormControl>
                        </div>
                      </div>

                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {isEditMode && isEditable && (
              <Button type="submit" disabled={isSaving}>{isSaving ? "Saving…" : "Save"}</Button>
            )}
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default InfoCard;
