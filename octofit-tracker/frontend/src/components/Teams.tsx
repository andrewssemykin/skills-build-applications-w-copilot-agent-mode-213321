import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot?: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unavailable'))
      .finally(() => setLoading(false));
  }, []);
  return (
    <CapabilityCard title="Teams" description="Manage teams and members." loading={loading} emptyText={!loading && teams.length === 0 ? 'No teams yet.' : undefined} error={error}>
      <ul>{teams.map((team, index) => <li key={index}>{team.name}{team.mascot ? ` — ${team.mascot}` : ''}</li>)}</ul>
    </CapabilityCard>
  );
}
