import { createFileRoute } from "@tanstack/react-router";
import { AdminWorkspace } from "@/components/site/AdminWorkspace";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => { const head = pageHead({ title: "Staff Workspace | BrainboxPress", description: "Private BrainboxPress staff workspace for enquiries, expert replies and content management.", path: "/admin" }); return { ...head, meta: [...head.meta, { name: "robots", content: "noindex, nofollow" }] }; },
  component: AdminWorkspace,
});
