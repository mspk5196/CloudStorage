import api from './auth.js';

export const devicesApi = {
  /** Get all devices for a given workspace */
  getByWorkspace(workspaceId) {
    return api.get(`/devices/workspace/${workspaceId}`);
  },

  /** Delete/unlink a device from a workspace */
  delete(deviceId, workspaceId) {
    return api.delete(`/devices/${deviceId}`, {
      data: { workspaceId }
    });
  }
};
