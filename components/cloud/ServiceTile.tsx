import { SERVICES } from "@/lib/cloud/services";
import type { ServiceId } from "@/lib/cloud/types";

export default function ServiceTile({ service }: { service: ServiceId }) {
  const { mark, color } = SERVICES[service];
  return (
    <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-bold text-white" style={{ background: color }}>
      {mark}
    </span>
  );
}
