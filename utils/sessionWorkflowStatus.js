'use strict';

const WORKFLOW_STATUSES = [
  'SIAP_SORTIR',
  'SORTIR',
  'MENUNGGU_EDIT',
  'EDITING',
  'SELESAI',
  'NONAKTIF',
];

/**
 * Menurunkan status pengerjaan sesi sortir (step 2-5) secara otomatis
 * dari status galeri, jumlah foto terpilih, dan status edit.
 */
function deriveSessionWorkflowStatus(session) {
  if (!session) return 'SIAP_SORTIR';
  const status = String(session.status || 'active').toLowerCase();
  const editStatus = String(session.edit_status || 'received').toLowerCase();
  const photoCount = Number(session.photo_count || 0);

  if (status === 'expired') return 'NONAKTIF';
  if (status === 'active') {
    return photoCount > 0 ? 'SORTIR' : 'SIAP_SORTIR';
  }
  if (editStatus === 'done') return 'SELESAI';
  if (editStatus === 'editing') return 'EDITING';
  return 'MENUNGGU_EDIT';
}

module.exports = {
  WORKFLOW_STATUSES,
  deriveSessionWorkflowStatus,
};

