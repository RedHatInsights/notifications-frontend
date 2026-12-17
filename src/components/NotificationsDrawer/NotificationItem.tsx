import React, { useEffect, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import {
  NotificationDrawerListItem,
  NotificationDrawerListItemBody,
  NotificationDrawerListItemHeader,
} from '@patternfly/react-core/dist/dynamic/components/NotificationDrawer';
import { PopoverPosition } from '@patternfly/react-core/dist/dynamic/components/Popover';
import { Checkbox } from '@patternfly/react-core/dist/dynamic/components/Checkbox';
import { Label } from '@patternfly/react-core/dist/dynamic/components/Label';
import {
  MenuToggle,
  MenuToggleElement,
} from '@patternfly/react-core/dist/dynamic/components/MenuToggle';
import {
  Dropdown,
  DropdownItem,
  DropdownList,
} from '@patternfly/react-core/dist/dynamic/components/Dropdown';
import { Divider } from '@patternfly/react-core/dist/dynamic/components/Divider';
import { Flex } from '@patternfly/react-core/dist/dynamic/layouts/Flex';
import { Tooltip } from '@patternfly/react-core/dist/dynamic/components/Tooltip';
import EllipsisVIcon from '@patternfly/react-icons/dist/dynamic/icons/ellipsis-v-icon';
import DateFormat from '@redhat-cloud-services/frontend-components/DateFormat';
import { NotificationData } from '../../types/Drawer';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { updateNotificationReadStatus } from '../../api/helpers/notifications/update-read-status-helper';
import messages from '../../properties/DefinedMessages';

const EVENT_LOG_PATH = '/settings/notifications/eventlog';
const CONFIGURE_EVENTS_PATH = '/settings/notifications/configure-events';
const EVENT_PARAM = 'event';
const TAB_PARAM = 'configuration';

const descriptionClampStyle: React.CSSProperties = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
};

interface NotificationItemProps {
  notification: NotificationData;
  onNavigateTo: (link: string) => void;
  updateNotificationSelected: (id: string, selected: boolean) => void;
  updateNotificationRead: (id: string, read: boolean) => void;
  isOrgAdmin: boolean;
}
const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onNavigateTo,
  updateNotificationSelected,
  updateNotificationRead,
  isOrgAdmin,
}) => {
  const intl = useIntl();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  // Only offer the full-text tooltip when the 2-line clamp actually cuts the description off
  useEffect(() => {
    const element = descriptionRef.current;
    if (!element) {
      return;
    }
    const measure = () => setIsTruncated(element.scrollHeight > element.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [notification.description]);

  const onCheckboxToggle = (e: React.FormEvent<HTMLInputElement>) => {
    e.stopPropagation();
    updateNotificationSelected(notification.id, !notification.selected);
  };

  const onMarkAsRead = () => {
    updateNotificationReadStatus({
      notification_ids: [notification.id],
      read_status: !notification.read,
    })
      .then(() => {
        updateNotificationRead(notification.id, !notification.read);
        setIsDropdownOpen(false);
      })
      .catch((e) => {
        console.error('failed to update notification read status', e);
      });
  };

  const notificationDropdownItems = [
    <DropdownItem key="read" onClick={onMarkAsRead}>
      {notification.read
        ? intl.formatMessage(messages.markAsUnread)
        : intl.formatMessage(messages.markAsRead)}
    </DropdownItem>,
    <Divider key="divider" />,
    <DropdownItem
      key="view-event-log"
      onClick={() => {
        // The event log's service filter is keyed on "<bundle>.<application>"; `source` is a
        // display label that does not reliably match either one.
        const params = new URLSearchParams(
          notification.application
            ? { service: `${notification.bundle}.${notification.application}` }
            : { bundle: notification.bundle }
        );
        params.set(EVENT_PARAM, notification.title);
        onNavigateTo(`${EVENT_LOG_PATH}?${params.toString()}`);
      }}
    >
      {intl.formatMessage(messages.viewInEventLog)}
    </DropdownItem>,
    <DropdownItem
      key="manage-my-notifications"
      onClick={() => {
        const url = `/settings/notifications/user-preferences?${new URLSearchParams({
          bundle: notification.bundle,
          ...(notification.application && { app: notification.application }),
        }).toString()}`;
        onNavigateTo(url);
      }}
    >
      {intl.formatMessage(messages.manageMyEventNotifications)}
    </DropdownItem>,
    !isOrgAdmin ? (
      <Tooltip
        key="manage-event-config-tooltip"
        content={intl.formatMessage(messages.adminAccessRequired)}
      >
        <span>
          <DropdownItem
            key="manage-event-config"
            onClick={() =>
              onNavigateTo(
                `${CONFIGURE_EVENTS_PATH}?${new URLSearchParams({
                  bundle: notification.bundle,
                  tab: TAB_PARAM,
                }).toString()}`
              )
            }
            isDisabled={true}
          >
            {intl.formatMessage(messages.manageEventConfiguration)}
          </DropdownItem>
        </span>
      </Tooltip>
    ) : (
      <DropdownItem
        key="manage-event-config"
        onClick={() =>
          onNavigateTo(
            `${CONFIGURE_EVENTS_PATH}?${new URLSearchParams({
              bundle: notification.bundle,
              tab: TAB_PARAM,
            }).toString()}`
          )
        }
      >
        {intl.formatMessage(messages.manageEventConfiguration)}
      </DropdownItem>
    ),
  ];
  return (
    <NotificationDrawerListItem
      aria-label={`Notification item ${notification.title}`}
      variant="info"
      isRead={notification.read}
      // The item itself is not clickable (only the source label, links in the
      // description, the checkbox and the kebab are), so suppress PatternFly's
      // hoverable styling, which applies `cursor: pointer` to the whole item.
      isHoverable={false}
    >
      <NotificationDrawerListItemHeader
        title={notification.title}
        srTitle={intl.formatMessage(messages.infoNotificationSrTitle)}
      >
        <Flex
          flexWrap={{ default: 'nowrap' }}
          alignItems={{ default: 'alignItemsCenter' }}
          spaceItems={{ default: 'spaceItemsXs' }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox
              isChecked={notification.selected}
              onChange={onCheckboxToggle}
              id={`notification-select-${notification.id}`}
              name={`notification-select-${notification.id}`}
              aria-label={intl.formatMessage(messages.selectNotificationForAction, {
                title: notification.title,
              })}
            />
          </div>
          <Dropdown
            toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
              <MenuToggle
                ref={toggleRef}
                aria-label={intl.formatMessage(messages.notificationActionsAria)}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDropdownOpen(!isDropdownOpen);
                }}
                id="notification-item-toggle"
                isExpanded={isDropdownOpen}
                variant="plain"
              >
                <EllipsisVIcon />
              </MenuToggle>
            )}
            isOpen={isDropdownOpen}
            onOpenChange={setIsDropdownOpen}
            popperProps={{
              position: PopoverPosition.right,
            }}
            id="notification-item-dropdown"
          >
            <DropdownList>{notificationDropdownItems}</DropdownList>
          </Dropdown>
        </Flex>
      </NotificationDrawerListItemHeader>
      <NotificationDrawerListItemBody timestamp={<DateFormat date={notification.created} />}>
        <a
          href={`/settings/notifications/user-preferences?${new URLSearchParams({
            bundle: notification.bundle,
            ...(notification.application && { app: notification.application }),
          }).toString()}`}
          onClick={(e) => {
            // Only intercept ordinary clicks; let browser handle context menu, new tab, etc.
            if (e.button === 0 && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              e.stopPropagation();
              // Extract pathname and search from the computed href
              const url = new URL(e.currentTarget.href);
              onNavigateTo(url.pathname + url.search);
            }
          }}
          style={{ textDecoration: 'none' }}
        >
          <Label variant="outline" isCompact className="pf-u-mb-md">
            {notification.source}
          </Label>
        </a>
        <div ref={descriptionRef} style={descriptionClampStyle}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{notification.description}</ReactMarkdown>
        </div>
        {isTruncated && (
          <Tooltip
            triggerRef={descriptionRef}
            position="left-start"
            content={
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{notification.description}</ReactMarkdown>
            }
          />
        )}
      </NotificationDrawerListItemBody>
    </NotificationDrawerListItem>
  );
};

export default NotificationItem;
