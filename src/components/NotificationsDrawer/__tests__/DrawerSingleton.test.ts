import { NotificationData } from '../../../types/Drawer';
import { MAX_NOTIFICATIONS } from '../constants';

// subscribe() kicks off initialize(), which would otherwise hit the network
jest.mock('../../../api/helpers/notifications/bundle-facets-helper', () => ({
  getBundleFacets: jest.fn(() => Promise.resolve([])),
}));
jest.mock('../../../api/helpers/notifications/drawer-entries-helper', () => ({
  getDrawerEntries: jest.fn(() => Promise.resolve({ data: [] })),
}));
jest.mock('../../../api/helpers/notifications/update-read-status-helper', () => ({
  updateNotificationReadStatus: jest.fn(() => Promise.resolve()),
}));

const makeNotification = (id: string, read = false): NotificationData => ({
  id,
  title: `Notification ${id}`,
  description: 'Test description',
  read,
  source: 'test',
  bundle: 'rhel',
  created: new Date().toISOString(),
});

// The singleton holds static state, so reload it for each test to start from a clean slate
const loadSingleton = () => {
  jest.resetModules();

  return jest.requireActual<typeof import('../DrawerSingleton')>('../DrawerSingleton')
    .DrawerSingleton;
};

describe('DrawerSingleton.addNotification', () => {
  it('adds a notification and flags the drawer as having unread entries', () => {
    const DrawerSingleton = loadSingleton();
    DrawerSingleton.Instance.addNotification(makeNotification('1'));

    expect(DrawerSingleton.getState().notificationData).toHaveLength(1);
    expect(DrawerSingleton.getState().hasUnread).toBe(true);
  });

  it('ignores a notification whose id is already in state', () => {
    const DrawerSingleton = loadSingleton();
    const notification = makeNotification('1');

    DrawerSingleton.Instance.addNotification(notification);
    DrawerSingleton.Instance.addNotification(notification);

    expect(DrawerSingleton.getState().notificationData).toHaveLength(1);
  });

  it('does not notify subscribers for a duplicate', () => {
    const DrawerSingleton = loadSingleton();
    const rerenderer = jest.fn();
    DrawerSingleton.subscribe(rerenderer);
    rerenderer.mockClear();

    DrawerSingleton.Instance.addNotification(makeNotification('1'));
    expect(rerenderer).toHaveBeenCalledTimes(1);

    DrawerSingleton.Instance.addNotification(makeNotification('1'));
    expect(rerenderer).toHaveBeenCalledTimes(1);
  });

  it('still adds distinct notifications', () => {
    const DrawerSingleton = loadSingleton();
    DrawerSingleton.Instance.addNotification(makeNotification('1'));
    DrawerSingleton.Instance.addNotification(makeNotification('2'));

    expect(DrawerSingleton.getState().notificationData.map((n) => n.id)).toEqual(['1', '2']);
  });
});

describe('DrawerSingleton live notification cap', () => {
  // Minute-spaced timestamps, oldest first: aged(0) is the oldest
  const aged = (id: string, index: number, read = false): NotificationData => ({
    ...makeNotification(id, read),
    created: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
  });

  const fillToCap = (DrawerSingleton: ReturnType<typeof loadSingleton>) => {
    for (let i = 0; i < MAX_NOTIFICATIONS; i++) {
      DrawerSingleton.Instance.addNotification(aged(`${i}`, i));
    }
  };

  it('keeps at most MAX_NOTIFICATIONS notifications as live ones arrive', () => {
    const DrawerSingleton = loadSingleton();
    fillToCap(DrawerSingleton);
    expect(DrawerSingleton.getState().notificationData).toHaveLength(MAX_NOTIFICATIONS);

    DrawerSingleton.Instance.addNotification(aged('live-1', 100));
    DrawerSingleton.Instance.addNotification(aged('live-2', 101));

    expect(DrawerSingleton.getState().notificationData).toHaveLength(MAX_NOTIFICATIONS);
  });

  it('evicts the oldest notification and keeps the newest arrival', () => {
    const DrawerSingleton = loadSingleton();
    fillToCap(DrawerSingleton);

    DrawerSingleton.Instance.addNotification(aged('live', 100));

    const ids = DrawerSingleton.getState().notificationData.map((n) => n.id);
    expect(ids).toContain('live');
    expect(ids).not.toContain('0');
    expect(ids).toContain('1');
  });

  it('evicts by creation time, not arrival order', () => {
    const DrawerSingleton = loadSingleton();
    fillToCap(DrawerSingleton);

    // A late-arriving but older-than-everything notification is the one that drops out
    DrawerSingleton.Instance.addNotification(aged('stale', -100));

    const ids = DrawerSingleton.getState().notificationData.map((n) => n.id);
    expect(ids).not.toContain('stale');
    expect(ids).toContain('0');
  });

  it('caps the unread count that drives the bell badge', () => {
    const DrawerSingleton = loadSingleton();
    for (let i = 0; i < MAX_NOTIFICATIONS + 10; i++) {
      DrawerSingleton.Instance.addNotification(aged(`${i}`, i));
    }

    const unread = DrawerSingleton.getState().notificationData.filter((n) => !n.read);
    expect(unread).toHaveLength(MAX_NOTIFICATIONS);
  });
});

describe('DrawerSingleton unread count', () => {
  it('derives unreadCount from loaded notifications on init', async () => {
    const DrawerSingleton = loadSingleton();
    const { getDrawerEntries } = jest.requireMock<
      typeof import('../../../api/helpers/notifications/drawer-entries-helper')
    >('../../../api/helpers/notifications/drawer-entries-helper');
    (getDrawerEntries as jest.Mock).mockResolvedValueOnce({
      data: [
        makeNotification('1', false),
        makeNotification('2', true),
        makeNotification('3', false),
      ],
      meta: { count: 50 },
    });

    await DrawerSingleton.Instance.initialize(true);

    expect(DrawerSingleton.getState().unreadCount).toBe(2);
  });

  it('does not reset unreadCount when a bundle filter is applied', async () => {
    const DrawerSingleton = loadSingleton();
    const { getDrawerEntries } = jest.requireMock<
      typeof import('../../../api/helpers/notifications/drawer-entries-helper')
    >('../../../api/helpers/notifications/drawer-entries-helper');
    // Init: 3 unread
    (getDrawerEntries as jest.Mock).mockResolvedValueOnce({
      data: [makeNotification('1'), makeNotification('2'), makeNotification('3')],
      meta: { count: 3 },
    });
    await DrawerSingleton.Instance.initialize(true);
    expect(DrawerSingleton.getState().unreadCount).toBe(3);

    // Filter returns only 1 notification
    (getDrawerEntries as jest.Mock).mockResolvedValueOnce({
      data: [makeNotification('1')],
      meta: { count: 1 },
    });
    await DrawerSingleton.Instance.setFilters(['uuid-rhel-123']);

    // Global unread count must stay at 3, not drop to 1
    expect(DrawerSingleton.getState().unreadCount).toBe(3);
  });

  it('increments unreadCount locally when a new unread notification arrives', () => {
    const DrawerSingleton = loadSingleton();
    DrawerSingleton.Instance.addNotification(makeNotification('1'));
    expect(DrawerSingleton.getState().unreadCount).toBe(1);

    DrawerSingleton.Instance.addNotification(makeNotification('2'));
    expect(DrawerSingleton.getState().unreadCount).toBe(2);
  });

  it('does not increment unreadCount for a read notification', () => {
    const DrawerSingleton = loadSingleton();
    DrawerSingleton.Instance.addNotification(makeNotification('1', true));
    expect(DrawerSingleton.getState().unreadCount).toBe(0);
  });

  it('decrements unreadCount when a notification is marked as read', () => {
    const DrawerSingleton = loadSingleton();
    DrawerSingleton.Instance.addNotification(makeNotification('1'));
    expect(DrawerSingleton.getState().unreadCount).toBe(1);

    DrawerSingleton.Instance.updateNotificationRead('1', true);
    expect(DrawerSingleton.getState().unreadCount).toBe(0);
  });

  it('only adjusts unreadCount for rows whose state actually changes in bulk', async () => {
    const DrawerSingleton = loadSingleton();
    // 2 unread + 1 already read
    DrawerSingleton.Instance.addNotification(makeNotification('1', false));
    DrawerSingleton.Instance.addNotification(makeNotification('2', false));
    DrawerSingleton.Instance.addNotification(makeNotification('3', true));
    expect(DrawerSingleton.getState().unreadCount).toBe(2);

    // Select the first three, then add an unselected unread notification
    DrawerSingleton.Instance.updateNotificationsSelected(true);
    DrawerSingleton.Instance.addNotification(makeNotification('4', false));
    expect(DrawerSingleton.getState().unreadCount).toBe(3);

    // Mark selected as read — only the 2 selected unread ones should change
    await DrawerSingleton.Instance.updateSelectedStatus(true);
    expect(DrawerSingleton.getState().unreadCount).toBe(1);
  });

  it('clamps unreadCount to 0 when bulk mark-as-read would go negative', async () => {
    const DrawerSingleton = loadSingleton();
    // Add an unread notification but force unreadCount out of sync (simulating drift)
    DrawerSingleton.Instance.addNotification(makeNotification('1', false));
    DrawerSingleton.getState().unreadCount = 0; // artificially low

    DrawerSingleton.Instance.updateNotificationsSelected(true);
    await DrawerSingleton.Instance.updateSelectedStatus(true);

    expect(DrawerSingleton.getState().unreadCount).toBe(0);
  });

  it('does not change unreadCount when marking an already-read notification as read', () => {
    const DrawerSingleton = loadSingleton();
    DrawerSingleton.Instance.addNotification(makeNotification('1', true));
    expect(DrawerSingleton.getState().unreadCount).toBe(0);

    DrawerSingleton.Instance.updateNotificationRead('1', true);
    expect(DrawerSingleton.getState().unreadCount).toBe(0);
  });

  it('does not make an API call when toggling read status', () => {
    const DrawerSingleton = loadSingleton();
    const { getDrawerEntries } = jest.requireMock<
      typeof import('../../../api/helpers/notifications/drawer-entries-helper')
    >('../../../api/helpers/notifications/drawer-entries-helper');
    (getDrawerEntries as jest.Mock).mockClear();

    DrawerSingleton.Instance.addNotification(makeNotification('1'));
    DrawerSingleton.Instance.updateNotificationRead('1', true);

    expect(getDrawerEntries).not.toHaveBeenCalled();
  });
});

describe('DrawerSingleton total count', () => {
  it('takes the total from meta.count and bumps it for each live arrival', async () => {
    const DrawerSingleton = loadSingleton();
    const { getDrawerEntries } = jest.requireMock<
      typeof import('../../../api/helpers/notifications/drawer-entries-helper')
    >('../../../api/helpers/notifications/drawer-entries-helper');
    (getDrawerEntries as jest.Mock).mockResolvedValueOnce({
      data: [makeNotification('1')],
      meta: { count: 137 },
    });

    await DrawerSingleton.Instance.initialize(false);
    expect(DrawerSingleton.getState().count).toBe(137);

    DrawerSingleton.Instance.addNotification(makeNotification('2'));
    expect(DrawerSingleton.getState().count).toBe(138);
  });
});
