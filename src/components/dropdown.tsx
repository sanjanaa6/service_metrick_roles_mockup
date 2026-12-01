import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

type DropdownProps = {
  label?: string;
  icon?: React.ReactNode;
  items: Record<string, string>;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

const Dropdown = ({
  items,
  icon,
  value,
  onChange,
  placeholder = "Select an option",
}: DropdownProps) => {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        {icon}
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(items).map(([key, label]) => (
          <SelectItem key={key} value={key}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default Dropdown;
