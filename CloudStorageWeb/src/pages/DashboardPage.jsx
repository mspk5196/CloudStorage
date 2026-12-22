import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { devicesApi } from '../api/devices.js';
import { WINDOWS_STORE_URL, detectClientOs } from '../utils/connectorLinks.js';
import AppLayout, { Sidebar } from '../components/layout/AppLayout.jsx';
import CreateWorkspaceModal from '../components/ui/CreateWorkspaceModal.jsx';
import {
  Card,
  StatCard,
  StatusPill,
  Badge,
  Button,
  EmptyState,
} from '../components/ui/index.js';

// ── Icons (1.5px stroke) ───────────────────────────────────────────────────
const FolderIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
  </svg>
);

const ServerIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="8" x="2" y="2" rx="2" ry="2"/>
    <rect width="20" height="8" x="2" y="14" rx="2" ry="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/>
    <line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);

const SharedIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="3"/>
    <circle cx="6" cy="12" r="3"/>
    <circle cx="18" cy="19" r="3"/>
    <line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/>
    <line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>
  </svg>
);

const PlusIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/>
  </svg>
);

const DownloadIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" x2="12" y1="15" y2="3"/>
  </svg>
);

const ArrowRightIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
  </svg>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [loadingWs, setLoadingWs] = useState(true);
  const [onlineDevices, setOnlineDevices] = useState(0);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setIsCreateModalOpen(true);
      searchParams.delete('create');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const fetchWorkspaces = () => {
    setLoadingWs(true);
    workspacesApi.getAll()
      .then(async res => {
        const wsList = res.data?.data ?? [];
        setWorkspaces(wsList);

        let onlineCount = 0;
        try {
          const devicePromises = wsList.map(ws => devicesApi.getByWorkspace(ws.id));
          const results = await Promise.all(devicePromises);
          results.forEach(deviceRes => {
            const devices = deviceRes.data?.data || [];
            onlineCount += devices.filter(d => d.status === 'ONLINE' && (!d.last_seen || (Date.now() - new Date(d.last_seen).getTime() < 90000))).length;
          });
        } catch (e) {
          console.error('Failed to load device stats', e);
        }
        setOnlineDevices(onlineCount);
      })
      .catch(() => setWorkspaces([]))
      .finally(() => setLoadingWs(false));
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const handleWorkspaceCreated = () => {
    fetchWorkspaces();
  };

  return (
    <AppLayout
      active="/dashboard"
      title="Dashboard"
      subtitle="Overview of your storage workspaces, connected devices, and activities"
      actions={
        <Button type="button" size="sm" onClick={() => setIsCreateModalOpen(true)}>
          <PlusIcon /> New Workspace
        </Button>
      }
    >
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 mb-10">
        <StatCard
          label="Workspaces"
          value={loadingWs ? '—' : workspaces.length}
          hint="Active storage environments"
          icon={<FolderIcon />}
          badge={<StatusPill variant="info">Workspaces</StatusPill>}
        />
        <StatCard
          label="Online Devices"
          value={onlineDevices}
          hint="Connected desktop connectors"
          icon={<ServerIcon />}
          badge={<StatusPill variant="success" dot>Online</StatusPill>}
        />
        <StatCard
          label="Collaboration"
          value="Multi-User"
          hint="Granular access controls & sharing"
          icon={<SharedIcon />}
          badge={<StatusPill variant="info">Collaboration</StatusPill>}
        />
      </div>

      {/* Workspaces Section */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-[20px] font-semibold text-primary tracking-[-0.01em] m-0">
              Workspaces
            </h3>
            <p className="text-[14px] text-muted mt-1 m-0">
              Browse files, manage members, and monitor storage devices.
            </p>
          </div>
          <Button type="button" variant="secondary" size="md" onClick={() => setIsCreateModalOpen(true)}>
            <PlusIcon /> Create
          </Button>
        </div>

        {loadingWs ? (
          <div className="p-12 text-center text-[15px] text-muted">
            Loading workspaces...
          </div>
        ) : workspaces.length === 0 ? (
          <Card padding="p-0">
            <EmptyState
              icon={<FolderIcon />}
              title="No workspaces found"
              description="Workspaces isolate your files, members, and connected storage devices. Create your first workspace to begin."
              action={
                <Button type="button" size="md" onClick={() => setIsCreateModalOpen(true)}>
                  <PlusIcon /> Create Workspace
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {workspaces.map(ws => {
              let selectedId = '';
              try { selectedId = localStorage.getItem('mystor_selected_workspace_id') || ''; } catch {}
              const isSelected = String(ws.id) === String(selectedId);
              return (
              <Link
                key={ws.id || ws.uuid}
                to={`/workspaces/${ws.id}`}
                className="group no-underline"
              >
                <Card hover className={`h-full flex flex-col justify-between ${isSelected ? 'ring-1 ring-accent/35 border-accent/40' : ''}`}>
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-4">
                      <div className="w-12 h-12 rounded-[14px] bg-accent-soft text-accent-text flex items-center justify-center">
                        <FolderIcon />
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isSelected && <Badge variant="info">Selected</Badge>}
                        <StatusPill variant="success" dot>{ws.status || 'ACTIVE'}</StatusPill>
                      </div>
                    </div>

                    <div className="font-semibold text-[17px] text-primary mb-1.5 tracking-[-0.01em] group-hover:text-accent-text ui-transition">
                      {ws.name}
                    </div>

                    <p className="text-[14px] text-muted line-clamp-2 leading-relaxed mb-6 mt-0">
                      {ws.description || 'Dedicated cloud storage workspace'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-border-row">
                    <span className="text-[12.5px] font-medium text-muted tabular-nums">
                      ID: {String(ws.id).slice(0, 8)}
                    </span>
                    <span className="text-[14px] font-semibold text-accent-text inline-flex items-center gap-1.5 group-hover:translate-x-0.5 ui-transition">
                      Open Workspace <ArrowRightIcon />
                    </span>
                  </div>
                </Card>
              </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop Connector Card */}
      <Card padding="p-7 sm:p-8" className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-3.5 max-w-2xl">
          <div className="w-10 h-10 rounded-control bg-accent text-white flex items-center justify-center shrink-0">
            <ServerIcon />
          </div>
          <div>
            <div className="font-semibold text-sm text-primary mb-0.5">
              MyStor Connector for Desktop & Server
            </div>
            <p className="text-xs text-secondary leading-relaxed m-0">
              Transform any PC, NAS, or Server into an indexed storage node. Files remain safely on your host hardware.
            </p>
          </div>
        </div>

        {detectClientOs() === 'windows' ? (
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <a
              href={WINDOWS_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="no-underline shrink-0"
            >
              <Button type="button" size="sm">
                <DownloadIcon /> Download Connector
              </Button>
            </a>
            <Link to="/releases" className="no-underline shrink-0">
              <Button type="button" variant="ghost" size="sm">
                All Platforms
              </Button>
            </Link>
          </div>
        ) : (
          <Link to="/releases" className="no-underline shrink-0">
            <Button type="button" size="sm">
              <DownloadIcon /> Download Connector
            </Button>
          </Link>
        )}
      </Card>

      <CreateWorkspaceModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleWorkspaceCreated}
      />
    </AppLayout>
  );
}

export { Sidebar };
