// import { useState, useEffect, useMemo } from "react";
// import { Filter } from "../filters";
// import { updatePicConfig } from "./config";
// import { Pencil } from "lucide-react";
// import { useQuery } from "@tanstack/react-query";
// import { getFilters } from "@/services/queries/filters/getFilters";

// interface UpdatePicProps {
//   data: Record<string, string>;
//   onSave?: (payload: Record<string, any>) => void;
//   context: Record<string, string>;
// }

// const UpdatePic = ({ data, onSave, context }: UpdatePicProps) => {
//   const [filters, setLocalFilters] = useState<Record<string, string>>(data);

//   useEffect(() => {
//     setLocalFilters(data);
//   }, [data]);

//   const handleSubmit = (e: React.FormEvent) => {
//     e.preventDefault();

//     onSave?.(filters);
//   };

//   const { data: filterData } = useQuery({
//     queryKey: ["leadDetailsFilters", context.branch, context.module],
//     queryFn: () =>
//       getFilters({
//         branch: context.branch,
//         module: context.module,
//         options: ["secondary_pic"],
//       }),
//   });

//   const configFieldMap: Record<string, string> = {
//     secondary_pic: "secondary_pic",
//   };

//   const dynamicFilterConfig = useMemo(() => {
//     if (!filterData) return updatePicConfig;

//     return updatePicConfig.map((item) => {
//       const apiKey = configFieldMap[item.name];
//       if (apiKey) {
//         return { ...item, options: filterData[apiKey] };
//       }
//       return item;
//     });
//   }, [filterData]);

//   return (
//     <div>
//       {/* <Filter
//         title="Update PIC"
//         subtitle="Update pic details for this lead"
//         filters={filters}
//         setLocalFilters={setLocalFilters}
//         handleSubmit={handleSubmit}
//         filterConfig={dynamicFilterConfig}
//         icon={<Pencil size={20} />}
//       /> */}
//     </div>
//   );
// };

// export default UpdatePic;
