import React from 'react';
import { Link } from 'react-router-dom';
import { CardGrid } from '../../components/ListingCard';
import { Empty, ErrorBox, PageHeader, PageLoader } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useLoad } from '../../lib/hooks';

export default function Saved() {
  const { currency } = useAuth();
  const res = useLoad(() => api.favorites(), [currency]);
  const items = res.data?.results ?? res.data ?? [];
  return (
    <div>
      <PageHeader title="Saved" subtitle="Places you want to come back to." />
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} onRetry={res.reload} /> : items.length === 0
        ? <Empty title="Nothing saved yet" action={<Link to="/search" className="btn-dark btn-sm">Find something</Link>}>Tap the heart on any listing to keep it here.</Empty>
        : <CardGrid items={items.map((l) => ({ ...l, is_favorite: true }))} />}
    </div>
  );
}
