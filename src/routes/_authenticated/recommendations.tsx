import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Target, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { generateRecommendations } from "@/lib/edumate.functions";
import { friendlyError } from "@/lib/edumate";
import { Markdown, ThinkingCard } from "@/components/edumate/AnswerCard";
import { EmptyState, PageHeader, Panel, Spinner } from "@/components/edumate/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/recommendations")({
  head: () => ({ meta: [{ title: "Recommendations — EduMate AI" }] }),
  component: Recommendations,
});

function Recommendations() {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const run = useServerFn(generateRecommendations);
  const { data: latest, isLoading } = useQuery({
    queryKey: ["recommendations"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase
        .from("recommendations")
        .select("content, created_at")
        .eq("user_id", u.user!.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const generate = async () => {
    setLoading(true);
    try {
      await run();
      await queryClient.invalidateQueries({ queryKey: ["recommendations"] });
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        icon={Target}
        title="Recommendations"
        subtitle="What to learn next, based on your own history."
        action={<Button onClick={generate} disabled={loading} className="rounded-xl">{loading ? <Spinner /> : <Sparkles />} {latest ? "Refresh" : "Get Recommendations"}</Button>}
      />
      {loading ? (
        <ThinkingCard />
      ) : latest ? (
        <Panel>
          <p className="mb-3 text-xs text-muted-foreground">Generated {new Date(latest.created_at).toLocaleString()}</p>
          <Markdown>{latest.content}</Markdown>
        </Panel>
      ) : !isLoading ? (
        <EmptyState icon={Target} title="No recommendations yet" text="EduMate looks at your questions and quiz scores to suggest your next steps." action={<Button onClick={generate}>Get Recommendations</Button>} />
      ) : null}
    </div>
  );
}
