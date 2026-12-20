import { Copy, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Strings } from "@/ui/i18n";

/**
 * Placeholder for the AI report (milestone M4): the model will write this
 * card from the engine's JSON alone, with its name and response time in the
 * badge. Until then it shows its shape, honestly labelled.
 */
export function AiReportCard({ strings }: { strings: Strings }) {
  const t = strings.results.ai;
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{t.heading}</CardTitle>
        <Badge variant="warning">
          <Zap className="size-3" aria-hidden />
          {t.badge}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-2" aria-hidden>
          <Skeleton className="h-4 w-full bg-muted" />
          <Skeleton className="h-4 w-[92%] bg-muted" />
          <Skeleton className="h-4 w-[75%] bg-muted" />
        </div>
        <p className="text-xs text-muted-foreground">{t.note}</p>
        <Button variant="outline" size="sm" className="w-fit" disabled>
          <Copy className="size-3.5" aria-hidden />
          {t.copy}
        </Button>
      </CardContent>
    </Card>
  );
}
