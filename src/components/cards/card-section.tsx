import CustomCard from "./card";
import { getCardDetails } from "./config";

export type CardDetails = {
  total: number;
  trueTotal: number;
  leadLost: number;
  leadConverted: number;
  qualifiedLead: number;
  followUp?: number;
  confirmed?: number;
};

interface CardSectionProps {
  cardDetails: CardDetails;
  isPending: boolean;
  onCardClick?: (key: string) => void;
  activeCardKey?: string;
}

const cardColors: Record<string, string> = {
  leadsGenerated: "border-violet-300/70 bg-violet-500/10",
  qualifiedLeads: "border-red-300/70 bg-red-500/10",
  followUp: "border-amber-300/70 bg-amber-500/10",
  confirmed: "border-blue-300/70 bg-blue-500/10",
  leadsLost: "border-rose-300/70 bg-rose-500/10",
  leadsConverted: "border-emerald-300/70 bg-emerald-500/10",
};

const glowColors: Record<string, string> = {
  leadsGenerated: "#8b5cf6",
  qualifiedLeads: "#ef4444",
  followUp: "#f59e0b",
  confirmed: "#3b82f6",
  leadsLost: "#f43f5e",
  leadsConverted: "#10b981",
};

const CardSection = ({
  cardDetails,
  isPending,
  onCardClick,
  activeCardKey,
}: CardSectionProps) => {
  const cards = getCardDetails(cardDetails);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 w-full">
      {cards.map((card, index) => (
        <div
          key={index}
          className="flex-1 cursor-pointer transition-transform active:scale-95 duration-200"
          onClick={() => onCardClick?.(card.key)}
        >
          <CustomCard
            title={card.title}
            value={card.value}
            trend={card.trend}
            isPending={isPending}
            bgColor={cardColors[card.key] || "bg-white"}
            isActive={activeCardKey === card.key}
            glowColor={glowColors[card.key]}
          />
        </div>
      ))}
    </div>
  );
};

export default CardSection;

