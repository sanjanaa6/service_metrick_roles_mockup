import { Card, CardContent } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";

const NoAnalyticsFound = () => {
  return (
    <Card className="w-full h-full flex flex-col items-center justify-center p-8 text-center border-none">
      <CardContent className="flex flex-col items-center justify-center space-y-4">
        {/* Icon */}
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-muted/40">
          <BarChart3 className="w-8 h-8 text-muted-foreground" />
        </div>

        {/* Text */}
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            No Data Found
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            There’s no data to display right now. Once your data is available,
            you’ll see them here.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default NoAnalyticsFound;
