"use client";
import { useHost } from "./HostShell";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";

// Who has joined, who is still missing, and which team each person is on.
export function LiveView() {
  const { data } = useHost();
  const teamOf = (id: string | null) => data.teams.find((t) => t.id === id);
  const joined = data.players.filter((p) => p.joined);
  const missing = data.players.filter((p) => !p.joined);
  const walkIns = joined.filter((p) => !p.teamId);

  return (
    <Card title="Live view">
      <p className="text-xl">
        <strong>{joined.length}</strong> of {data.players.length} have joined
      </p>

      {walkIns.length > 0 && (
        <p className="mt-3 rounded-2xl bg-mustard px-4 py-3 text-lg">
          Waiting to be placed: <strong>{walkIns.map((p) => p.name).join(", ")}</strong>
        </p>
      )}

      <h3 className="label mt-5 text-sm">Still missing ({missing.length})</h3>
      <p className="mt-1 text-lg">{missing.length ? missing.map((p) => p.name).join(", ") : "Everyone is here."}</p>

      <h3 className="label mt-5 text-sm">Joined ({joined.length})</h3>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {joined.map((p) => {
          const t = teamOf(p.teamId);
          return (
            <li key={p.id} className="flex items-center gap-3">
              <Avatar name={p.name} src={p.photoUrl} color={t?.color ?? "pink"} size={44} />
              <span className="text-lg">{p.name}</span>
              <span className="label ml-auto flex items-center gap-2 text-xs">
                {t ? (
                  <>
                    <span className="h-4 w-4 rounded-full ring-2 ring-navy" style={{ background: `var(--${t.color})` }} />
                    {t.name}
                  </>
                ) : (
                  "Unassigned"
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
