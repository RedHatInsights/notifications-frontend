import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import NotificationItem from '../NotificationItem';
import { NotificationData } from '../../../types/Drawer';

jest.mock('react-markdown', () => ({
  __esModule: true,
  default: ({ children }: { children: string }) => React.createElement('div', null, children),
}));
jest.mock('remark-gfm', () => ({ __esModule: true, default: () => {} }));

jest.mock('../../../api/helpers/notifications/update-read-status-helper', () => ({
  updateNotificationReadStatus: jest.fn(() => Promise.resolve()),
}));

const makeNotification = (id: string, read: boolean, selected = false): NotificationData => ({
  id,
  title: `Notification ${id}`,
  description: 'Test description',
  read,
  selected,
  source: 'test-source',
  bundle: 'rhel',
  created: new Date().toISOString(),
});

const renderNotificationItem = (
  notification: NotificationData,
  updateNotificationSelected = jest.fn(),
  updateNotificationRead = jest.fn(),
  onNavigateTo = jest.fn(),
  isOrgAdmin = true
) => {
  return render(
    <NotificationItem
      notification={notification}
      onNavigateTo={onNavigateTo}
      updateNotificationSelected={updateNotificationSelected}
      updateNotificationRead={updateNotificationRead}
      isOrgAdmin={isOrgAdmin}
    />
  );
};

describe('NotificationItem variant based on read status', () => {
  it('renders with info variant when notification is unread', () => {
    const notification = makeNotification('1', false);
    renderNotificationItem(notification);

    const listItem = screen.getByRole('listitem');
    expect(listItem).toHaveClass('pf-m-info');
  });

  it('renders with info variant when notification is read', () => {
    const notification = makeNotification('1', true);
    renderNotificationItem(notification);

    const listItem = screen.getByRole('listitem');
    expect(listItem).toHaveClass('pf-m-info');
  });

  it('applies isRead attribute when notification is read', () => {
    const notification = makeNotification('1', true);
    renderNotificationItem(notification);

    const listItem = screen.getByRole('listitem');
    expect(listItem).toHaveClass('pf-m-read');
  });

  it('does not apply isRead attribute when notification is unread', () => {
    const notification = makeNotification('1', false);
    renderNotificationItem(notification);

    const listItem = screen.getByRole('listitem');
    expect(listItem).not.toHaveClass('pf-m-read');
  });
});

describe('NotificationItem hover styling', () => {
  // pf-m-hoverable applies `cursor: pointer` to the whole item, which is misleading
  // because only the source label, description links, checkbox and kebab are clickable.
  it('is not hoverable', () => {
    const notification = makeNotification('1', false);
    renderNotificationItem(notification);

    const listItem = screen.getByRole('listitem');
    expect(listItem).not.toHaveClass('pf-m-hoverable');
  });
});

describe('NotificationItem read/unread toggle', () => {
  it('shows "Mark as read" option when notification is unread', async () => {
    const notification = makeNotification('1', false);
    renderNotificationItem(notification);

    await userEvent.click(screen.getByRole('button', { name: 'Notification actions dropdown' }));
    expect(screen.getByText('Mark as read')).toBeInTheDocument();
  });

  it('shows "Mark as unread" option when notification is read', async () => {
    const notification = makeNotification('1', true);
    renderNotificationItem(notification);

    await userEvent.click(screen.getByRole('button', { name: 'Notification actions dropdown' }));
    expect(screen.getByText('Mark as unread')).toBeInTheDocument();
  });
});

describe('NotificationItem interactions', () => {
  it('calls updateNotificationSelected when checkbox is toggled', async () => {
    const notification = makeNotification('1', false, false);
    const updateNotificationSelected = jest.fn();
    renderNotificationItem(notification, updateNotificationSelected);

    const checkbox = screen.getByRole('checkbox', {
      name: 'Select Notification 1 for action',
    });
    await userEvent.click(checkbox);

    expect(updateNotificationSelected).toHaveBeenCalledWith('1', true);
  });

  it('calls onNavigateTo when "Configure events" is clicked', async () => {
    const notification = makeNotification('1', false);
    const onNavigateTo = jest.fn();
    renderNotificationItem(notification, jest.fn(), jest.fn(), onNavigateTo);

    await userEvent.click(screen.getByRole('button', { name: 'Notification actions dropdown' }));
    await userEvent.click(screen.getByText('Configure events'));

    expect(onNavigateTo).toHaveBeenCalledWith(
      expect.stringContaining('/settings/notifications/configure-events')
    );
  });

  it('calls onNavigateTo when source label link is clicked', async () => {
    const notification = makeNotification('1', false);
    const onNavigateTo = jest.fn();
    renderNotificationItem(notification, jest.fn(), jest.fn(), onNavigateTo);

    const sourceLink = screen.getByRole('link');
    await userEvent.click(sourceLink);

    expect(onNavigateTo).toHaveBeenCalledWith(
      expect.stringContaining('/settings/notifications/user-preferences')
    );
  });
});

describe('NotificationItem description truncation', () => {
  const longDescription = 'A very long description that does not fit on two lines';

  // jsdom has no layout, so fake the clamped element's overflow
  const mockOverflow = (overflowing: boolean) => {
    jest
      .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
      .mockReturnValue(overflowing ? 100 : 40);
    jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(40);
  };

  afterEach(() => jest.restoreAllMocks());

  it('shows the full description in a tooltip on hover when truncated', async () => {
    mockOverflow(true);
    renderNotificationItem({ ...makeNotification('1', false), description: longDescription });

    await userEvent.hover(screen.getByText(longDescription));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(longDescription);
  });

  it('does not show a tooltip when the description fits', async () => {
    mockOverflow(false);
    renderNotificationItem(makeNotification('1', false));

    await userEvent.hover(screen.getByText('Test description'));

    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
