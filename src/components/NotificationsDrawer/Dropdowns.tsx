import React from 'react';
import { defineMessages, useIntl } from 'react-intl';

import {
  MenuToggle,
  MenuToggleElement,
} from '@patternfly/react-core/dist/dynamic/components/MenuToggle';
import {
  Dropdown,
  DropdownItem,
  DropdownList,
} from '@patternfly/react-core/dist/dynamic/components/Dropdown';
import { Checkbox } from '@patternfly/react-core/dist/dynamic/components/Checkbox';
import { Divider } from '@patternfly/react-core/dist/dynamic/components/Divider';
import { PopoverPosition } from '@patternfly/react-core/dist/dynamic/components/Popover';
import { Tooltip } from '@patternfly/react-core/dist/dynamic/components/Tooltip';

import FilterIcon from '@patternfly/react-icons/dist/dynamic/icons/filter-icon';
import EllipsisVIcon from '@patternfly/react-icons/dist/dynamic/icons/ellipsis-v-icon';
import messages from '../../properties/DefinedMessages';

const EVENT_LOG_PATH = '/settings/notifications/eventlog';
const USER_PREFERENCES_PATH = '/settings/notifications/user-preferences';
const CONFIGURE_EVENTS_PATH = '/settings/notifications/configure-events';

const localMessages = defineMessages({
  notificationsFilterAria: {
    id: 'notificationsDrawer.dropdowns.notificationsFilterAria',
    defaultMessage: 'Notifications filter',
  },
  showNotificationsFor: {
    id: 'notificationsDrawer.dropdowns.showNotificationsFor',
    defaultMessage: 'Show notifications for...',
  },
  resetFilters: {
    id: 'notificationsDrawer.dropdowns.resetFilters',
    defaultMessage: 'Reset filters',
  },
  actionsDropdownAria: {
    id: 'notificationsDrawer.dropdowns.actionsDropdownAria',
    defaultMessage: 'Drawer actions dropdown',
  },
});

export const FilterDropdown = ({
  isFilterDropdownOpen,
  setIsFilterDropdownOpen,
  filterConfig,
  isDisabled,
  activeFilters,
  setActiveFilters,
  onFilterSelect,
}) => {
  const intl = useIntl();
  const isSelectingFilter = React.useRef(false);

  const handleFilterSelect = (_event?: React.MouseEvent, itemId?: string | number | undefined) => {
    // Mark that we're selecting a filter (don't close dropdown)
    isSelectingFilter.current = true;

    // Call filter selection handler
    if (itemId) {
      onFilterSelect(itemId as string);
    }

    // Reset the flag after a brief delay
    setTimeout(() => {
      isSelectingFilter.current = false;
    }, 10);
  };

  const handleOpenChange = (isOpen: boolean) => {
    // If closing due to filter selection, ignore it (keep dropdown open for multi-select)
    if (!isOpen && isSelectingFilter.current) {
      return;
    }

    // Otherwise, allow the state change (toggle button, click outside, escape, etc.)
    setIsFilterDropdownOpen(isOpen);
  };

  return (
    <Dropdown
      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
        <MenuToggle
          ref={toggleRef}
          onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
          id="notifications-filter-toggle"
          variant="plain"
          aria-label={intl.formatMessage(localMessages.notificationsFilterAria)}
        >
          <FilterIcon />
        </MenuToggle>
      )}
      isOpen={isFilterDropdownOpen}
      onOpenChange={handleOpenChange}
      shouldFocusToggleOnSelect={false}
      popperProps={{
        position: PopoverPosition.right,
      }}
      id="notifications-filter-dropdown"
    >
      <DropdownList>
        <DropdownItem key="filter-label" isDisabled className="pf-v6-u-font-weight-bold">
          {intl.formatMessage(localMessages.showNotificationsFor)}
        </DropdownItem>
        {filterConfig.map((source: { value: string; title: string }) => (
          <DropdownItem
            key={source.value}
            onClick={(e) => {
              e.stopPropagation();
              handleFilterSelect(undefined, source.value);
            }}
            isDisabled={isDisabled}
            icon={
              <Checkbox
                isChecked={activeFilters.includes(source.value)}
                onChange={() => {}}
                id={`notifications-filter-${source.value}`}
                aria-label={source.title}
              />
            }
          >
            {source.title}
          </DropdownItem>
        ))}
      </DropdownList>
      <Divider />
      <DropdownList>
        <DropdownItem
          key="reset-filter"
          id="notifications-filter-reset"
          isDisabled={activeFilters.length === 0}
          onClick={() => {
            setActiveFilters([]);
            setIsFilterDropdownOpen(false);
          }}
        >
          {intl.formatMessage(localMessages.resetFilters)}
        </DropdownItem>
      </DropdownList>
    </Dropdown>
  );
};

export const ActionDropdown = ({
  isDropdownOpen,
  setIsDropdownOpen,
  selectedCount,
  onUpdateSelectedStatus,
  onNavigateTo,
  isOrgAdmin,
}) => {
  const intl = useIntl();
  return (
    <Dropdown
      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
        <MenuToggle
          ref={toggleRef}
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          variant="plain"
          id="notifications-actions-toggle"
          aria-label={intl.formatMessage(localMessages.actionsDropdownAria)}
        >
          <EllipsisVIcon />
        </MenuToggle>
      )}
      isOpen={isDropdownOpen}
      onOpenChange={setIsDropdownOpen}
      popperProps={{
        position: PopoverPosition.right,
      }}
      id="notifications-actions-dropdown"
    >
      <ActionDropdownItems
        selectedCount={selectedCount}
        onUpdateSelectedStatus={onUpdateSelectedStatus}
        onNavigateTo={onNavigateTo}
        isOrgAdmin={isOrgAdmin}
      />
    </Dropdown>
  );
};

const ActionDropdownItems = ({
  selectedCount,
  onUpdateSelectedStatus,
  onNavigateTo,
  isOrgAdmin,
}) => {
  const intl = useIntl();
  const isBulkActionDisabled = selectedCount === 0;

  return (
    <>
      <DropdownList>
        <DropdownItem
          key="read selected"
          id="notifications-action-mark-read"
          onClick={() => onUpdateSelectedStatus(true)}
          isDisabled={isBulkActionDisabled}
        >
          {intl.formatMessage(messages.markSelectedAsRead, { count: selectedCount })}
        </DropdownItem>
        <DropdownItem
          key="unread selected"
          id="notifications-action-mark-unread"
          onClick={() => onUpdateSelectedStatus(false)}
          isDisabled={isBulkActionDisabled}
        >
          {intl.formatMessage(messages.markSelectedAsUnread, { count: selectedCount })}
        </DropdownItem>
      </DropdownList>
      <Divider />
      <DropdownList>
        <DropdownItem
          key="event log"
          id="notifications-action-view-event-log"
          onClick={() => onNavigateTo(EVENT_LOG_PATH)}
        >
          {intl.formatMessage(messages.viewEventLog)}
        </DropdownItem>
        <DropdownItem
          key="event notifications"
          id="notifications-action-manage-preferences"
          onClick={() => onNavigateTo(USER_PREFERENCES_PATH)}
        >
          {intl.formatMessage(messages.manageMyEventNotifications)}
        </DropdownItem>
        {!isOrgAdmin ? (
          <Tooltip content={intl.formatMessage(messages.adminAccessRequired)}>
            <span>
              <DropdownItem
                key="event configuration"
                id="notifications-action-configure-events"
                onClick={() => onNavigateTo(CONFIGURE_EVENTS_PATH)}
                isDisabled={true}
              >
                {intl.formatMessage(messages.manageEventConfiguration)}
              </DropdownItem>
            </span>
          </Tooltip>
        ) : (
          <DropdownItem
            key="event configuration"
            id="notifications-action-configure-events"
            onClick={() => onNavigateTo(CONFIGURE_EVENTS_PATH)}
          >
            {intl.formatMessage(messages.manageEventConfiguration)}
          </DropdownItem>
        )}
      </DropdownList>
    </>
  );
};
