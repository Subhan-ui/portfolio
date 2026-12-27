import { llmsText } from "@/lib/search";

export const dynamic = "force-static";

export const GET = () => new Response(llmsText(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
