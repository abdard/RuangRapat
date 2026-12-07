import { getSessionUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { ScheduleTimeline } from "@/components/ScheduleTimeline";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Navbar user={user} />
      <main>
        <ScheduleTimeline user={user} />
      </main>
    </div>
  );
}
