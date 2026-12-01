import { Skeleton } from "../ui/skeleton";
import { Card, CardContent, CardHeader } from "../ui/card";

const CardSkeleton = () => {
  return (
    <Card>
      {/* Header */}
      <CardHeader>
        <Skeleton className="h-4 w-32 rounded-md bg-gray-200 animate-pulse" />
      </CardHeader>

      {/* Content */}
      <CardContent>
        <div className="flex items-center gap-5 mt-2">
          {/* Long line */}
          <Skeleton className="h-8 w-24 rounded-md bg-gray-200 animate-pulse" />

          {/* Short square */}
          <Skeleton className="h-6 w-6 rounded-md bg-gray-200 animate-pulse" />
        </div>
      </CardContent>
    </Card>
  );
};

export default CardSkeleton;
