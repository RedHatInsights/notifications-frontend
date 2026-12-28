import { NotificationFilterColumn } from '../Filter';

describe('src/components/Notifications/Filter', () => {
  it('NotificationFilterColumn only defines active filters and does not include ACTION', () => {
    expect(Object.values(NotificationFilterColumn)).toEqual(['name', 'application']);
    expect(Object.values(NotificationFilterColumn)).not.toContain('action');
    expect(NotificationFilterColumn.NAME).toBe('name');
    expect(NotificationFilterColumn.APPLICATION).toBe('application');
    expect((NotificationFilterColumn as Record<string, unknown>).ACTION).toBeUndefined();
  });
});
