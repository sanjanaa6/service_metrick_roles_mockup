import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "../ui/input-group";

const SearchBar = ({
  value,
  onSearch,
  placeholder = "Search...",
  static: isStatic,
}: {
  value: string;
  onSearch: (query: string) => void;
  placeholder?: string;
  static?: boolean;
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(!!isStatic || value.length > 0);

  // When parent loads old search from localStorage → open bar automatically
  useEffect(() => {
    if (value.length > 0) {
      setSearchOpen(true);
    } else if (!isStatic) {
      setSearchOpen(false);
    }
  }, [value, isStatic]);

  const isOpen = !!isStatic || searchOpen;

  const inputGroup = (
    <InputGroup
      className={isStatic
        ? "h-10 rounded-full bg-background shadow-none"
        : "bg-transparent border-none shadow-none"}
    >
      {/* Left search icon - focuses input */}
      <InputGroupAddon
        className={isStatic
          ? "shrink-0 pl-2 sm:pl-3"
          : "cursor-pointer rounded-full p-1 transition-all duration-300 bg-white text-[#3F4D67] hover:bg-gray-200"}
        onClick={() => {
          inputRef.current?.focus();
          if (!isStatic) {
            if (isOpen && value === "") setSearchOpen(false);
            else setSearchOpen(true);
          }
        }}
      >
        <Search size={18} aria-hidden="true" />
      </InputGroupAddon>

      <InputGroupInput
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onSearch(e.target.value)}
        placeholder={isOpen ? placeholder : ""}
        aria-label={placeholder}
        className={isStatic
          ? "pr-2 text-foreground placeholder:text-xs max-[360px]:placeholder:tracking-tight sm:placeholder:text-sm"
          : `text-sm transition-all duration-300 ${isOpen ? "opacity-100 ml-2" : "opacity-0 w-0"}`}
        onBlur={() => {
          if (value === "" && !isStatic) setSearchOpen(false);
        }}
      />

      {/* Clear button when there is a value */}
      {value.length > 0 ? (
        <InputGroupAddon align="inline-end" className={isStatic ? "shrink-0 py-0 pr-2" : "p-0"}>
          <InputGroupButton
            size="icon-xs"
            aria-label="Clear search"
            onClick={(e) => {
              e.stopPropagation();
              onSearch("");
              setSearchOpen(true);
              inputRef.current?.focus();
            }}
          >
            <X size={16} />
          </InputGroupButton>
        </InputGroupAddon>
      ) : (
        !isStatic && (
          <InputGroupAddon
            className="cursor-pointer rounded-full p-1 transition-all duration-300 bg-white text-[#3F4D67] hover:bg-gray-200"
            onClick={() => {
              if (searchOpen && value === "") setSearchOpen(false);
              else setSearchOpen(true);
            }}
          >
            {isOpen ? <X size={18} /> : <Search size={18} />}
          </InputGroupAddon>
        )
      )}
    </InputGroup>
  );

  if (isStatic) return inputGroup;

  return (
    <div
      className={`flex h-10 max-w-full min-w-0 items-center overflow-hidden rounded-full border bg-sidebar
        transition-all duration-500 ease-in-out ${isOpen ? "w-full px-3" : "w-10 justify-center px-2"}`}
    >
      {inputGroup}
    </div>
  );
};

export default SearchBar;
