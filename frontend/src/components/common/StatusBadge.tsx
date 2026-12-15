import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS } from "@/lib/format";
import type { AppointmentStatus } from "@/lib/types";

const STYLES: Record<AppointmentStatus, string> = {
  confirmed: "border-transparent bg-[#DCFCE7] text-[#15803D] hover:bg-[#DCFCE7]",
  completed: "border-transparent bg-[#E0E7FF] text-[#4338CA] hover:bg-[#E0E7FF]",
  cancelled: "border-transparent bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FEE2E2]",
};

interface Props {
  status: AppointmentStatus;
  testId?: string;
}

export default function StatusBadge({ status, testId }: Props) {
  return (
    <Badge className={STYLES[status]} data-testid={testId ?? `status-badge-${status}`}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
