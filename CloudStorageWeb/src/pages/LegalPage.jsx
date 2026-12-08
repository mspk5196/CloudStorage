import React from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { Card, Button } from '../components/ui/index.js';

export default function LegalPage({ type = 'privacy' }) {
  const isPrivacy = type === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Service';

  return (
    <PublicLayout title={title}>
      <section className="py-16 sm:py-24 max-w-[52rem] mx-auto px-5 sm:px-8 w-full">
        <Card padding="p-7 sm:p-10" className="space-y-6">
          <div className="space-y-2 border-b border-border-row pb-5">
            <h1 className="text-3xl font-bold text-primary tracking-[-0.01em] m-0">{title}</h1>
            <p className="text-sm text-muted m-0">
              MyStor · Developed by{' '}
              <a
                href="https://mspkapps.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-text hover:underline no-underline font-medium"
              >
                MSPK Apps
              </a>
            </p>
          </div>

          {isPrivacy ? (
            <div className="space-y-4 text-[0.9375rem] text-secondary leading-relaxed">
              <p>
                MyStor is designed for 100% data sovereignty. Your physical files remain on your own connected hardware and are encrypted at rest with AES-256-CTR using workspace keys.
              </p>
              <p>
                The control plane stores only account metadata, workspace memberships, device heartbeats, folder/file catalog indexes, and audit logs required to coordinate access across your devices.
              </p>
              <p>
                We never sell your data or inspect your private file contents. You may delete your workspaces or revoke device connectors at any time.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-[0.9375rem] text-secondary leading-relaxed">
              <p>
                By using MyStor, you agree to use the service and desktop connector software responsibly and in compliance with applicable laws.
              </p>
              <p>
                You retain full ownership and responsibility for all files stored on your connected devices and for managing workspace permissions, shared links, and backup codes.
              </p>
              <p>
                MyStor is provided by{' '}
                <a
                  href="https://mspkapps.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-text hover:underline no-underline font-medium"
                >
                  MSPK Apps
                </a>{' '}
                on an as-is basis without warranties of any kind.
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-border-row flex items-center justify-between">
            <Link to="/" className="no-underline">
              <Button variant="secondary" size="md">← Back to Home</Button>
            </Link>
            <Link to={isPrivacy ? '/terms' : '/privacy'} className="text-sm font-medium text-accent-text hover:underline no-underline">
              {isPrivacy ? 'Read Terms of Service →' : 'Read Privacy Policy →'}
            </Link>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}
