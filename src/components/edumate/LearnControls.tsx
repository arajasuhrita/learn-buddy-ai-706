import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GRADES, LANGUAGES, SUBJECTS } from "@/lib/edumate";

export type LearnSettings = { subject: string; grade: string; language: string };

function Field({ id, label, value, options, onChange }: {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="h-11 rounded-xl bg-background"><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

export function LearnControls({ value, onChange }: {
  value: LearnSettings;
  onChange: (v: LearnSettings) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field id="subject" label="Subject" value={value.subject} options={SUBJECTS} onChange={(subject) => onChange({ ...value, subject })} />
      <Field id="grade" label="Class" value={value.grade} options={GRADES} onChange={(grade) => onChange({ ...value, grade })} />
      <Field id="language" label="Language" value={value.language} options={LANGUAGES} onChange={(language) => onChange({ ...value, language })} />
    </div>
  );
}
