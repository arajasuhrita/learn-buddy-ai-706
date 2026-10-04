import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { analyzeLearningImage } from "@/lib/edumate.functions";
import { compressImage, friendlyError, MESSAGES } from "@/lib/edumate";
import { LearnControls } from "@/components/edumate/LearnControls";
import { AnswerCard, ThinkingCard } from "@/components/edumate/AnswerCard";
import { PageHeader, Panel, Spinner } from "@/components/edumate/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCelebrate, useLearnSettings } from "@/hooks/use-learning";

export const Route = createFileRoute("/_authenticated/image")({
  head: () => ({ meta: [{ title: "Learn from Image — EduMate AI" }] }),
  component: ImageLearning,
});

function ImageLearning() {
  const [settings, setSettings] = useLearnSettings();
  const [image, setImage] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ answer: string; question: string; subject: string; language: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const analyze = useServerFn(analyzeLearningImage);
  const celebrate = useCelebrate();

  const onFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error(MESSAGES.invalidImage); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error(MESSAGES.imageTooLarge); return; }
    try {
      setImage(await compressImage(file));
    } catch (error) {
      toast.error(friendlyError(error));
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!image) { toast.error("Please upload an image first."); return; }
    setLoading(true);
    setResult(null);
    try {
      const res = await analyze({ data: { ...settings, question, image } });
      setResult({ answer: res.answer, question: question || "Explain this image", subject: settings.subject, language: settings.language });
      celebrate(res.xpEarned, res.newBadges);
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader icon={Camera} title="Learn from Image" subtitle="Snap a textbook page, handwritten sum, diagram or worksheet." />
      <Panel>
        <form onSubmit={onSubmit} className="space-y-5">
          <LearnControls value={settings} onChange={setSettings} />
          {image ? (
            <div className="relative overflow-hidden rounded-2xl border bg-muted">
              <img src={image} alt="Your uploaded question" className="mx-auto max-h-80 object-contain" />
              <Button type="button" size="icon" variant="secondary" className="absolute right-3 top-3" onClick={() => setImage(null)} aria-label="Remove image"><X /></Button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}
              className="flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed bg-muted/40 px-6 py-12 text-center transition-colors hover:border-primary hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="grid size-14 place-items-center rounded-2xl gradient-hero text-primary-foreground"><ImagePlus className="size-6" aria-hidden /></span>
              <span className="font-semibold">Tap to upload or take a photo</span>
              <span className="text-sm text-muted-foreground">JPG or PNG. We shrink it automatically to save data.</span>
            </button>
          )}
          <input ref={inputRef} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Upload image" onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="space-y-1.5">
            <Label htmlFor="img-q">Question about the image <span className="text-muted-foreground">(optional)</span></Label>
            <Textarea id="img-q" value={question} onChange={(e) => setQuestion(e.target.value)} rows={2} placeholder="e.g. Solve question 3" className="rounded-xl" />
          </div>
          <Button type="submit" disabled={loading || !image} className="h-12 rounded-xl px-6 text-base">
            {loading ? <Spinner /> : <Camera />} Explain this image
          </Button>
        </form>
      </Panel>
      <div className="mt-6">
        {loading && <ThinkingCard />}
        {result && <AnswerCard {...result} />}
      </div>
    </div>
  );
}
