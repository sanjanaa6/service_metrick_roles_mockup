// import { CardHeader, CardTitle } from "@/components/ui/card";
// import { Shield, TestTube, ClipboardCheck } from "lucide-react";
// import { InfoCard } from "./info-card";

// interface PolicyDetails {
//   insurance_provider?: string;
//   insurance_expiry?: string;
//   emission_test_expiry?: string;
//   fitness_certificate_date?: string;
//   insurance_policy_number?: string;
// }

// interface PolicyDetailsProps {
//   data?: PolicyDetails;
// }

// const DEFAULT_POLICY: Required<PolicyDetails> = {
//   insurance_provider: "HDFC ERGO General Insurance",
//   insurance_expiry: "2025-12-20",
//   emission_test_expiry: "2025-12-20",
//   fitness_certificate_date: "2025-12-20",
//   insurance_policy_number: "POL/2024/123456789",
// };

// const PolicyDetails = ({ data }: PolicyDetailsProps) => {
//   const {
//     insurance_provider,
//     insurance_expiry,
//     emission_test_expiry,
//     fitness_certificate_date,
//     insurance_policy_number,
//   } = { ...DEFAULT_POLICY, ...data };

//   console.log("Policy Details Data: ", data);

//   const formatDate = (dateString?: string) => {
//     if (!dateString) return "—";
//     const date = new Date(dateString);
//     if (isNaN(date.getTime())) return "—";

//     return date.toLocaleDateString("en-IN", {
//       day: "2-digit",
//       month: "short",
//       year: "numeric",
//     });
//   };

//   return (
//     <div className="w-full max-w-8xl">
//       <CardHeader className="pb-4">
//         <div className="flex items-center gap-2">
//           <CardTitle className="text-lg font-semibold text-gray-900">
//             Policy Details
//           </CardTitle>
//         </div>
//       </CardHeader>

//       <div className="px-6 pb-4">
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
//           {/* Insurance Details */}
//           <div className="lg:col-span-2">
//             <InfoCard
//               icon={Shield}
//               title="Insurance Details"
//               subtitle="Active policy coverage information"
//               items={[
//                 {
//                   title: "Policy Number",
//                   value: insurance_policy_number,
//                 },
//                 {
//                   title: "Insurance Provider",
//                   value: insurance_provider,
//                 },
//                 {
//                   title: "Expiry Date",
//                   value: formatDate(insurance_expiry),
//                 },
//               ]}
//             />
//           </div>

//           {/* Emission Test */}
//           <InfoCard
//             icon={TestTube}
//             title="Emission Test"
//             subtitle="PUC certificate validity"
//             items={[
//               {
//                 title: "Expiry Date",
//                 value: formatDate(emission_test_expiry),
//               },
//             ]}
//           />

//           {/* Fitness Certificate */}
//           <InfoCard
//             icon={ClipboardCheck}
//             title="Fitness Certificate"
//             subtitle="Vehicle fitness validity"
//             items={[
//               {
//                 title: "Expiry Date",
//                 value: formatDate(fitness_certificate_date),
//               },
//             ]}
//           />
//         </div>
//       </div>
//     </div>
//   );
// };

// export default PolicyDetails;
