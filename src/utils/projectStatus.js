/**
 * Determines whether a project in 'Rejected' status had its PO/authorization
 * rejected by an admin (as opposed to the customer rejecting the quote).
 * Uses explicit `rejectedBy` when present, falling back to `statusHistory` / `poFile`
 * for legacy records.
 */
export function isPoRejectedByAdmin(project) {
  if (!project || project.status !== 'Rejected') return false;
  if (project.rejectedBy === 'admin') return true;
  if (project.rejectedBy === 'customer') return false;

  const history = project.statusHistory || [];
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i]?.status === 'Rejected') {
      return i > 0 && history[i - 1]?.status === 'Approved';
    }
  }

  return Boolean(project.poFile?.filename);
}
