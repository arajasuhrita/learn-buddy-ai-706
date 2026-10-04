import { createFileRoute } from "@tanstack/react-router";
import { User } from "lucide-react";
import { PageHeader, Panel } from "@/components/edumate/ui";
import { ProfileForm } from "./onboarding";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — EduMate AI" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  return (
    <div className="max-w-2xl">
      <PageHeader icon={User} title="Your Profile" subtitle="EduMate uses this to personalise every explanation." />
      <Panel>
        <ProfileForm submitLabel="Save changes" onSaved={() => {}} />
      </Panel>
    </div>
  );
}
