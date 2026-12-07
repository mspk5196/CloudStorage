import { useState } from 'react';
import { workspacesApi } from '../../api/workspaces.js';
import { Modal } from './Overlays.jsx';
import { FormField, Input, Textarea } from './FormControls.jsx';
import { Button } from './Button.jsx';

export default function CreateWorkspaceModal({ isOpen, onClose, onSuccess }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Workspace name is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await workspacesApi.create({ name: name.trim(), description: description.trim() });
      setName('');
      setDescription('');
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create workspace');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Workspace"
      size="sm"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="create-workspace-form" loading={loading}>
            {loading ? 'Creating...' : 'Create'}
          </Button>
        </>
      }
    >
      {error && (
        <div className="mb-4 px-3.5 py-2.5 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
          {error}
        </div>
      )}

      <form id="create-workspace-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Workspace Name" htmlFor="ws-name-input" required>
          <Input
            id="ws-name-input"
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. My Home Server"
            disabled={loading}
            autoFocus
          />
        </FormField>

        <FormField label="Description (Optional)" htmlFor="ws-desc-input">
          <Textarea
            id="ws-desc-input"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="What is this workspace for?"
            disabled={loading}
            rows={3}
          />
        </FormField>
      </form>
    </Modal>
  );
}
