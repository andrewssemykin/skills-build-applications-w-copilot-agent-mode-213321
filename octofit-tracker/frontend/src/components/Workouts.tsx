import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Workout = { title: string; focus?: string; reason?: string };

export default function Workouts() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com')
      .then((data) => setWorkouts(data.suggestions))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unavailable'))
      .finally(() => setLoading(false));
  }, []);
  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." loading={loading} emptyText={!loading && workouts.length === 0 ? 'No workout suggestions yet.' : undefined} error={error}>
      <ul>{workouts.map((workout, index) => <li key={index}><strong>{workout.title}</strong>{workout.reason ? `: ${workout.reason}` : ''}</li>)}</ul>
    </CapabilityCard>
  );
}
