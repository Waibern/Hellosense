export function canPerformAdminAction(
  callerRole: string,
  action: string,
  targetRole?: string
): boolean {
  if (callerRole !== 'Admin' && callerRole !== 'Coordinator') {
    return false;
  }
  if ((action === 'create_staff' || action === 'delete_staff') && targetRole === 'Admin') {
    return callerRole === 'Admin';
  }
  return true;
}
