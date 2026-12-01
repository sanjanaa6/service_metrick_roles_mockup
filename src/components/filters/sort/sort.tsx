import Dropdown from "@/components/dropdown";
import { useLeadFilters } from "@/hooks/use-lead-filters";

const sortOptions = {
  "created - oldest to newest": "Created - oldest to newest",
  "created - newest to oldest": "Created - newest to oldest",
  "updated - oldest to newest": "Updated - oldest to newest",
  "updated - newest to oldest": "Updated - newest to oldest",
};

const Sort = () => {
  const { filters, updateFilters } = useLeadFilters();

  const handleSortChange = (value: string) => {
    updateFilters({ sortOrder: value });
  };

  return (
    <Dropdown
      items={sortOptions}
      value={filters.sortOrder}
      onChange={handleSortChange}
      placeholder="Select sort option"
    />
  );
};

export default Sort;
