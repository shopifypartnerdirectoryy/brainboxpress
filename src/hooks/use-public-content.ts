import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getPublicContent } from "@/lib/public-content.functions";

export function usePublicContent() {
  const fetchContent = useServerFn(getPublicContent);
  return useQuery({ queryKey: ["public-content"], queryFn: () => fetchContent(), staleTime: 60_000 });
}
