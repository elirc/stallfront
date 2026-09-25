import type { Health } from '@stallfront/contracts';
import { useQuery } from '@tanstack/react-query';
import { api } from '../shared/api';
import { ErrorMessage, Loading } from '../shared/ui';

export function HomePage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => api<Health>('/health/ready', { signal }),
  });

  return (
    <>
      <h1>Small shops, one basket</h1>
      <p className="lead">
        The storefront is on its way. This page checks that everything is wired up.
      </p>
      {health.isPending && <Loading label="Checking the services" />}
      {health.isError && <ErrorMessage error={health.error} retry={() => void health.refetch()} />}
      {health.data && (
        <dl className="status-list">
          {Object.entries(health.data.checks).map(([name, state]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{state}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
