import React, { useState } from 'react';
import {
  AppShell,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Topbar,
  PageHeader,
  Button,
  IconButton,
  Input,
  SearchInput,
  Select,
  Textarea,
  DatePicker,
  Checkbox,
  Radio,
  Switch,
  FormField,
  Card,
  StatCard,
  FolderCard,
  StatusPill,
  Avatar,
  ProgressBar,
  Tabs,
  SegmentedToggle,
  EmptyState,
  Skeleton,
  DataTable,
  Modal,
  Drawer,
  ConfirmDialog,
  Dropdown,
  Menu,
  Popover,
  Toast,
  BrandLogo,
  Badge,
  PublicFooter,
  AppFooter,
  usePageTitle,
} from '../components/ui/index.js';
import { useAuthModal } from '../context/AuthModalContext.jsx';

export default function DesignSystemPage() {
  usePageTitle('Design System');
  const { openAuthModal } = useAuthModal();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [viewMode, setViewMode] = useState('grid');
  const [switchVal, setSwitchVal] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSize, setModalSize] = useState('md');
  const [longModalOpen, setLongModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const sampleRows = [
    { id: 1, name: 'Engineering Specs.pdf', size: '2.4 MB', status: 'Synced', variant: 'success' },
    { id: 2, name: 'Quarterly Roadmap.xlsx', size: '840 KB', status: 'Shared', variant: 'info' },
    { id: 3, name: 'Archive Backup.zip', size: '128 MB', status: 'Private', variant: 'neutral' },
  ];

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'size', label: 'Size', sortable: true },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusPill variant={r.variant} dot={r.variant === 'success'}>{r.status}</StatusPill>,
    },
  ];

  const sidebar = (
    <Sidebar
      header={
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="MyStor" className="w-7 h-7 rounded-control" />
          <span className="font-semibold text-sm text-primary">MyStor UI</span>
        </div>
      }
      primaryAction={<Button className="w-full">+ Primary Action</Button>}
      footer={
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-secondary">
            <span>Storage</span>
            <span>64%</span>
          </div>
          <ProgressBar value={64} />
        </div>
      }
    >
      <SidebarSection title="Core">
        <SidebarItem label="Active Nav" active />
        <SidebarItem label="Default Nav" />
      </SidebarSection>
    </Sidebar>
  );

  const topbar = (
    <Topbar
      left={<SearchInput value={search} onChange={e => setSearch(e.target.value)} placeholder="Search components..." className="max-w-sm" />}
      right={<Avatar name="Design System" />}
    />
  );

  return (
    <AppShell sidebar={sidebar} topbar={topbar}>
      <PageHeader
        title="Design System"
        subtitle="Visual reference for Cool Mist (Light) and Minimal Obsidian (Dark)"
        breadcrumbs={[{ label: 'App', href: '/dashboard' }, { label: 'Design System' }]}
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(true)}>Confirm Dialog</Button>
            <Button onClick={() => setModalOpen(true)}>Open Modal</Button>
          </>
        }
      />

      <div className="space-y-6">
        {/* Buttons */}
        <Card>
          <h2 className="text-sm font-semibold text-primary mb-3">Buttons</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="primary" loading>Loading</Button>
            <Button variant="secondary" disabled>Disabled</Button>
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
            <IconButton label="More" variant="secondary">⋯</IconButton>
          </div>
        </Card>

        {/* Pills, Avatars, Progress */}
        <Card>
          <h2 className="text-sm font-semibold text-primary mb-3">Status Pills, Avatars & Progress</h2>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <StatusPill variant="success">Synced</StatusPill>
            <StatusPill variant="info">Shared</StatusPill>
            <StatusPill variant="neutral">Private</StatusPill>
            <StatusPill variant="warning">Pending</StatusPill>
            <StatusPill variant="danger">Revoked</StatusPill>
            <Avatar name="Alice Smith" size="sm" />
            <Avatar name="Bob Jones" size="md" />
            <Avatar name="Carol" size="lg" />
          </div>
          <div className="space-y-2 max-w-md">
            <ProgressBar value={35} tone="accent" />
            <ProgressBar value={75} tone="warning" />
            <ProgressBar value={95} tone="danger" />
          </div>
        </Card>

        {/* StatCard & FolderCard */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="Total Files" value="1,248" badge={<StatusPill variant="info">Active</StatusPill>} />
          <FolderCard title="Design Assets" subtitle="24 items" badge={<StatusPill variant="success">Synced</StatusPill>} onClick={() => {}} />
          <FolderCard title="Engineering" subtitle="112 items" badge={<StatusPill variant="neutral">Private</StatusPill>} onClick={() => {}} />
        </div>

        {/* Forms */}
        <Card>
          <h2 className="text-sm font-semibold text-primary mb-4">Form Controls</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Text Input" helper="Standard helper text">
              <Input placeholder="Enter value..." />
            </FormField>
            <FormField label="Error State" error="This field is required">
              <Input error placeholder="Invalid input" />
            </FormField>
            <FormField label="Select">
              <Select>
                <option>Viewer (READ)</option>
                <option>Editor (WRITE)</option>
                <option>Full Access (FULL)</option>
              </Select>
            </FormField>
            <FormField label="Date Picker">
              <DatePicker />
            </FormField>
            <FormField label="Textarea" className="sm:col-span-2">
              <Textarea placeholder="Enter description..." rows={2} />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center gap-5 mt-4">
            <Checkbox label="Checkbox" defaultChecked />
            <Radio label="Radio Option" name="r1" defaultChecked />
            <Switch checked={switchVal} onChange={setSwitchVal} label="Toggle Switch" />
            <SegmentedToggle
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'list', label: 'List' },
                { value: 'grid', label: 'Grid' },
              ]}
            />
          </div>
        </Card>

        {/* Tabs & DataTable */}
        <Card>
          <Tabs
            activeId={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'overview', label: 'Overview', count: 3 },
              { id: 'members', label: 'Members', count: 12 },
              { id: 'settings', label: 'Settings' },
            ]}
            className="mb-4"
          />
          <DataTable
            columns={columns}
            data={sampleRows}
            selectable
            selectedKeys={selectedRows}
            onSelectionChange={setSelectedRows}
          />
        </Card>

        {/* Overlays, EmptyState, Skeleton, Toast */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="space-y-3">
            <h2 className="text-sm font-semibold text-primary">Menus & Toasts</h2>
            <div className="flex gap-2">
              <Dropdown
                trigger={<Button variant="secondary" size="sm">Dropdown ▾</Button>}
                items={[
                  { label: 'Rename', onClick: () => {} },
                  { label: 'Share', onClick: () => {} },
                  { divider: true },
                  { label: 'Delete', danger: true, onClick: () => {} },
                ]}
              />
              <Popover
                trigger={<Button variant="secondary" size="sm">Popover</Button>}
                content={<div className="text-xs text-secondary w-48">Popover content styled with theme tokens.</div>}
              />
            </div>
            <Toast variant="success" title="Saved" message="Changes applied cleanly." />
            <Skeleton className="h-4 w-3/4" />
          </Card>

          <EmptyState
            title="Empty State"
            description="Standard reusable empty state component."
            action={<Button size="sm">Create Item</Button>}
          />
        </div>

        {/* BrandLogo, AuthModal & Footers */}
        <Card className="space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-base font-semibold text-primary m-0">Branding, AuthModal &amp; Footers</h2>
            <Button size="sm" onClick={() => openAuthModal({ tab: 'signin' })}>
              Open AuthModal
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <BrandLogo size="sm" />
            <BrandLogo size="md" tagline="Private Distributed Storage" />
            <BrandLogo size="lg" />
            <BrandLogo size="md" iconOnly />
          </div>
          <div className="rounded-control border border-border-default overflow-hidden">
            <AppFooter />
          </div>
          <div className="rounded-control border border-border-default overflow-hidden">
            <PublicFooter />
          </div>
        </Card>

        {/* File Toolbar, Bulk Bar, Timeline & Category Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-primary m-0">File Toolbar &amp; Bulk Bar</h2>
            <div className="p-3 rounded-control border border-border-default bg-subtle flex items-center justify-between gap-2 flex-wrap">
              <SearchInput placeholder="Search files…" shortcut="⌘K" className="flex-1 min-w-[10rem]" />
              <SegmentedToggle
                value={viewMode}
                onChange={setViewMode}
                options={[{ value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }]}
              />
            </div>
            <div className="px-4 py-2.5 rounded-full bg-surface border border-border-default shadow-card inline-flex items-center gap-3">
              <span className="text-sm font-semibold text-primary">2 selected</span>
              <Button size="sm" variant="secondary">Download</Button>
              <Button size="sm" variant="danger">Delete</Button>
              <Button size="sm" variant="ghost">Clear</Button>
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-primary m-0">Release Timeline &amp; Category Card</h2>
            <div className="pl-4 border-l-2 border-border-default space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="info" className="font-mono">v2.4.0</Badge>
                <StatusPill variant="success" dot>Latest</StatusPill>
                <Badge variant="success">Improved</Badge>
              </div>
              <p className="text-sm text-secondary m-0">AES-256 streaming decryption and automatic partition indexing.</p>
            </div>
            <div className="p-4 rounded-[1rem] border border-accent bg-accent-soft/60 flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm text-primary">Bug Report</div>
                <div className="text-xs text-muted">Selected category card state</div>
              </div>
              <span className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center text-xs">✓</span>
            </div>
          </Card>
        </div>

        {/* Portal Overlays, Menu Flip & States */}
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-primary m-0">Portal Overlays, Modal Sizes &amp; Collision States</h2>
          <div className="flex flex-wrap items-center gap-3">
            {['sm', 'md', 'lg', 'xl'].map((sz) => (
              <Button key={sz} size="sm" variant="secondary" onClick={() => { setModalSize(sz); setModalOpen(true); }}>
                Modal {sz.toUpperCase()}
              </Button>
            ))}
            <Button size="sm" variant="secondary" onClick={() => setLongModalOpen(true)}>
              Long Content Modal
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setDrawerOpen(true)}>
              Open Drawer
            </Button>
            <Menu
              header={{ title: 'Quarterly Report.pdf', subtitle: '2.4 MB' }}
              trigger={<Button size="sm" variant="secondary">File Menu (Auto-Flip) ▾</Button>}
              items={[
                { label: 'Preview', onClick: () => {} },
                { label: 'Download', onClick: () => {} },
                { label: 'Permissions & Share', onClick: () => {} },
                { label: 'Rename', onClick: () => {} },
                { divider: true },
                { label: 'Delete', danger: true, onClick: () => {} },
              ]}
            />
          </div>
          <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
            Error state banner example — styled with theme tokens.
          </div>
        </Card>

        {/* Checkbox States, PathBar, SidebarItem (Expanded & Rail) & WorkspaceSwitcher */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-primary m-0">Custom Checkbox States &amp; PathBar</h2>
            <div className="flex flex-wrap items-center gap-6">
              <Checkbox checked={false} onChange={() => {}} label="Unchecked" />
              <Checkbox checked={true} onChange={() => {}} label="Checked" />
              <Checkbox checked={false} indeterminate={true} onChange={() => {}} label="Indeterminate" />
              <Checkbox checked={true} disabled label="Disabled" />
            </div>
            <div className="px-3 py-2 rounded-control border border-border-default bg-subtle flex items-center gap-2 text-sm">
              <span className="text-muted">‹</span>
              <span className="text-muted">⌃</span>
              <span className="text-secondary">Primary Storage</span>
              <span className="text-muted">›</span>
              <span className="text-secondary">…</span>
              <span className="text-muted">›</span>
              <span className="font-semibold text-primary">Invoices</span>
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-primary m-0">SidebarItem (Expanded / Rail) &amp; Switcher</h2>
            <div className="flex items-start gap-4">
              <div className="w-[76px] p-2 rounded-card bg-sidebar border border-border-sidebar space-y-2">
                <SidebarItem label="Dashboard" active collapsed icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect width="7" height="9" x="3" y="3" rx="1"/></svg>} />
                <SidebarItem label="Workspaces" dot collapsed icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>} />
              </div>
              <div className="flex-1 space-y-2 min-w-0">
                <div className="p-2.5 rounded-[0.875rem] bg-surface border border-border-default flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent-text font-bold text-sm flex items-center justify-center shrink-0">P</div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-primary truncate">Primary Storage</div>
                      <div className="text-xs text-muted">Active Workspace</div>
                    </div>
                  </div>
                  <span className="text-muted text-xs">⌄</span>
                </div>
                <SidebarItem label="Files" active icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>} />
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} size={modalSize} title={`Sample Modal (${modalSize.toUpperCase()})`} footer={<Button onClick={() => setModalOpen(false)}>Close</Button>}>
        <p className="text-sm text-secondary m-0">Modal size &quot;{modalSize}&quot; rendered via Portal with --modal-w token.</p>
      </Modal>

      <Modal
        open={longModalOpen}
        onClose={() => setLongModalOpen(false)}
        size="md"
        title="Long Scrolling Modal"
        subtitle="Sticky header and footer with independently scrolling body"
        footer={<Button onClick={() => setLongModalOpen(false)}>Done</Button>}
      >
        <div className="space-y-3">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="p-3 rounded-control bg-subtle border border-border-default text-sm text-secondary">
              Scrollable item #{i + 1} — tests max-height 88vh and sticky header/footer.
            </div>
          ))}
        </div>
      </Modal>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Sample Drawer"
        subtitle="Portal Drawer"
        footer={<Button onClick={() => setDrawerOpen(false)}>Close</Button>}
      >
        <p className="text-sm text-secondary m-0">Drawer rendered via Portal with full-viewport backdrop and focus trap.</p>
      </Drawer>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => setConfirmOpen(false)}
        title="Confirm Action"
        description="Are you sure you want to continue?"
      />
    </AppShell>
  );
}
