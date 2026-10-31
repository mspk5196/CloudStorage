import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { devicesApi } from '../api/devices.js';
import AppLayout, { Sidebar } from '../components/layout/AppLayout.jsx';
import CreateWorkspaceModal from '../components/ui/CreateWorkspaceModal.jsx';

// ── Icons ──────────────────────────────────────────────────────────────────
const FolderIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
  </svg>
);

const ServerIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="8" x="2" y="2" rx="2" ry="2"/>
    <rect width="20" height="8" x="2" y="14" rx="2" ry="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/>
    <line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);

const SharedIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="3"/>
    <circle cx="6" cy="12" r="3"/>
    <circle cx="18" cy="19" r="3"/>
    <line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/>
    <line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>
  </svg>
);

const PlusIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/>
  </svg>
);

const DownloadIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" x2="12" y1="15" y2="3"/>
  </svg>
);

const ArrowRightIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
  </svg>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [loadingWs, setLoadingWs] = useState(true);
  const [onlineDevices, setOnlineDevices] = useState(0);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const fetchWorkspaces = () => {
    setLoadingWs(true);
    workspacesApi.getAll()
      .then(async res => {
        const wsList = res.data?.data ?? [];
        setWorkspaces(wsList);
        
        // Fetch devices for all workspaces to tally online count
        let onlineCount = 0;
        try {
          const devicePromises = wsList.map(ws => devicesApi.getByWorkspace(ws.id));
          const results = await Promise.all(devicePromises);
          results.forEach(deviceRes => {
            const devices = deviceRes.data?.data || [];
            onlineCount += devices.filter(d => d.status === 'ONLINE' && (!d.last_seen || (Date.now() - new Date(d.last_seen).getTime() < 90000))).length;
          });
        } catch (e) {
          console.error("Failed to load device stats", e);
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

  const displayName = user?.name?.split(' ')[0] || user?.username || 'there';

  return (
    <AppLayout
      active="/dashboard"
      title="Dashboard"
      subtitle="Overview of your storage workspaces, connected devices, and activities"
      actions={
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/25 transition-all duration-150 cursor-pointer"
        >
          <PlusIcon /> New Workspace
        </button>
      }
    >
      {/* Hero Welcome Banner */}
      <div className="mb-8 rounded-2xl p-8 bg-gradient-to-br from-blue-600/10 via-indigo-600/5 to-purple-600/10 border border-blue-500/20 relative overflow-hidden backdrop-blur-md">
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-4 border border-blue-500/25">
            <span>⚡</span> MyStor Cloud Workspace
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2 leading-tight">
            Welcome back, {displayName}!
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
            Manage your self-hosted storage nodes, collaborate on team workspaces, and access distributed storage from one intuitive dashboard.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
        <div className="bg-white dark:bg-[#0c1322] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-slate-950/40 hover:border-blue-500/30 transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <FolderIcon />
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              Workspaces
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {loadingWs ? '—' : workspaces.length}
          </div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Active storage environments
          </div>
        </div>

        <div className="bg-white dark:bg-[#0c1322] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-slate-950/40 hover:border-emerald-500/30 transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ServerIcon />
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Online
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {onlineDevices}
          </div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Connected desktop connectors
          </div>
        </div>

        <div className="bg-white dark:bg-[#0c1322] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-slate-950/40 hover:border-purple-500/30 transition-all duration-200 hover:-translate-y-0.5">
          <div className="flex items-center justify-between mb-4">
            <div className="w-11 h-11 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <SharedIcon />
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              Collaboration
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Multi-User
          </div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Granular access controls & sharing
          </div>
        </div>
      </div>

      {/* Workspaces Section */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Your Workspaces
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Browse files, manage members, and monitor storage devices.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <PlusIcon /> Create
          </button>
        </div>

        {loadingWs ? (
          <div className="p-12 text-center text-sm text-slate-400">
            Loading workspaces...
          </div>
        ) : workspaces.length === 0 ? (
          <div className="bg-white dark:bg-[#0c1322] rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto mb-4">
              <FolderIcon />
            </div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              No workspaces found
            </h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-5">
              Workspaces isolate your files, members, and connected storage devices. Create your first workspace to begin.
            </p>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/25 transition-all cursor-pointer"
            >
              <PlusIcon /> Create Workspace
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {workspaces.map(ws => (
              <Link
                key={ws.id || ws.uuid}
                to={`/workspaces/${ws.id}`}
                className="group no-underline"
              >
                <div className="h-full bg-white dark:bg-[#0c1322] rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-slate-950/40 hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-200 flex flex-col justify-between hover:-translate-y-0.5">
                  <div>
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors duration-200">
                        <FolderIcon />
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        {ws.status || 'ACTIVE'}
                      </span>
                    </div>

                    <div className="font-bold text-base text-slate-900 dark:text-white mb-1.5 tracking-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {ws.name}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-6">
                      {ws.description || 'Dedicated cloud storage workspace'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800/60">
                    <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                      ID: {String(ws.id).slice(0, 8)}...
                    </span>
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      Open <ArrowRightIcon />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Desktop Connector Banner */}
      <div className="bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-blue-500/5 border border-blue-500/20 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 backdrop-blur-md">
        <div className="flex items-start sm:items-center gap-4 max-w-2xl">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/25">
            <ServerIcon />
          </div>
          <div>
            <div className="font-bold text-base text-slate-900 dark:text-white mb-1">
              MyStor Connector for Desktop & Server
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed m-0">
              Transform any PC, NAS, or Server into an indexed storage node. Files remain safely on your host hardware.
            </p>
          </div>
        </div>

        <Link
          to="/releases"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/25 transition-all no-underline shrink-0"
        >
          <DownloadIcon /> Download Connector
        </Link>
      </div>

      {/* Modals */}
      <CreateWorkspaceModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
        onSuccess={handleWorkspaceCreated} 
      />
    </AppLayout>
  );
}

export { Sidebar };
