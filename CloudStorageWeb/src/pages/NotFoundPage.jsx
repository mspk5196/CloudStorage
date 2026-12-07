import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { Card, Button, BrandLogo } from '../components/ui/index.js';

export default function NotFoundPage() {
  return (
    <PublicLayout title="Page Not Found">
      <section className="flex-1 flex items-center justify-center py-20 px-5 sm:px-8">
        <Card padding="p-8 sm:p-12" className="max-w-md w-full text-center space-y-6">
          <div className="flex justify-center">
            <BrandLogo size="lg" iconOnly />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-accent-text uppercase tracking-wider m-0">404</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary m-0">Page not found</h1>
            <p className="text-[0.9375rem] text-muted m-0">
              The page you are looking for doesn&apos;t exist or has been moved.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link to="/" className="no-underline">
              <Button size="md">Back to Home</Button>
            </Link>
            <Link to="/dashboard" className="no-underline">
              <Button variant="secondary" size="md">Dashboard</Button>
            </Link>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}
