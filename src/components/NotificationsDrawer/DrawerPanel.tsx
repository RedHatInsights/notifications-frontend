import React, { useEffect, useMemo, useState } from 'react';
import useChrome from '@redhat-cloud-services/frontend-components/useChrome';
import BulkSelect from '@redhat-cloud-services/frontend-components/BulkSelect';

import {
  NotificationDrawerBody,
  NotificationDrawerHeader,
  NotificationDrawerList,
} from '@patternfly/react-core/dist/dynamic/components/NotificationDrawer';
import { LabelGroup } from '@patternfly/react-core/dist/dynamic/components/Label';
import { Label } from '@patternfly/react-core/dist/dynamic/components/Label';
import { Button } from '@patternfly/react-core/dist/dynamic/components/Button';
import { Content } from '@patternfly/react-core/dist/dynamic/components/Content';
import Spinner from '@redhat-cloud-services/frontend-components/Spinner';

import orderBy from 'lodash/orderBy';
import { useIntl } from 'react-intl';
import { useNavigate } from 'react-router-dom';
import NotificationItem from './NotificationItem';
import { EmptyNotifications } from './EmptyNotifications';
import useNotificationDrawer from '../../hooks/useNotificationDrawer';
import { ActionDropdown, FilterDropdown } from './Dropdowns';
import messages from '../../properties/DefinedMessages';

const EVENT_LOG_PATH = '/settings/notifications/eventlog';
const SELECT_NONE_KEY = 'select-none';
const SELECT_ALL_KEY = 'select-all';

export type DrawerPanelProps = {
  panelRef: React.Ref<unknown>;
  toggleDrawer: () => void;
};

const DrawerPanelBase = ({ toggleDrawer }: DrawerPanelProps) => {
  const { auth } = useChrome();
  const intl = useIntl();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isOrgAdmin, setIsOrgAdmin] = useState(false);
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [initialOrderSnapshot, setInitialOrderSnapshot] = useState<string[]>([]);
  const {
    state: { ready, ...state },
    updateNotificationRead,
    updateSelectedStatus,
    updateNotificationsSelected,
    updateNotificationSelected,
    setFilters,
  } = useNotificationDrawer();
  const navigate = useNavigate();

  // Live notifications arrive through the listener DrawerSingleton registers on init, which
  // is active from page load rather than only while this panel is mounted.

  useEffect(() => {
    auth.getUser().then((user) => {
      if (user) {
        setIsOrgAdmin(!!user.identity.user?.is_org_admin);
      }
    });
  }, [auth]);

  // Capture initial sort order when notifications load (only if snapshot is empty)
  useEffect(() => {
    if (state.notificationData.length > 0 && initialOrderSnapshot.length === 0) {
      const sorted = orderBy(state.notificationData, ['read', 'created'], ['asc', 'desc']);
      setInitialOrderSnapshot(sorted.map((n) => n.id));
    }
  }, [state.notificationData, initialOrderSnapshot.length]);

  const snapshotPositions = useMemo(
    () => new Map(initialOrderSnapshot.map((id, index) => [id, index])),
    [initialOrderSnapshot]
  );

  // Client-side filtering for WebSocket notifications that arrive after filter is applied
  // Backend filtering happens in DrawerSingleton.setFilters() via API refetch
  const filteredNotifications = useMemo(() => {
    if (!state.filters || state.filters.length === 0) {
      return state.notificationData;
    }

    // Map bundle IDs (UUIDs) to bundle names for matching
    const selectedBundleNames = state.filters
      .map((bundleId) => state.bundleIdToNameMap.get(bundleId))
      .filter((name): name is string => name !== undefined);

    // Filter only newly arrived WebSocket notifications
    // (API-fetched notifications are already filtered by backend)
    return state.notificationData.filter((notification) =>
      selectedBundleNames.includes(notification.bundle)
    );
  }, [state.filters, state.notificationData, state.bundleIdToNameMap]);

  const onNotificationsDrawerClose = () => {
    setFilters([]);
    setInitialOrderSnapshot([]);
    toggleDrawer();
  };

  const onUpdateSelectedStatus = (read: boolean) => {
    updateSelectedStatus(read);
    setIsDropdownOpen(false);
  };

  const selectAllNotifications = (selected: boolean) => {
    updateNotificationsSelected(selected);
  };

  const onFilterSelect = (chosenFilter: string) => {
    state.filters.includes(chosenFilter)
      ? setFilters(state.filters.filter((filter) => filter !== chosenFilter))
      : setFilters([...state.filters, chosenFilter]);
  };

  const onNavigateTo = (link: string) => {
    navigate(link);
    onNotificationsDrawerClose();
  };

  const toggleDropdown = () => setIsDropdownOpen(!isDropdownOpen);

  // Rendered by calling this function rather than as a <Component />: a component declared inside
  // the render body is a new type on every render, so React would unmount and remount the whole
  // list on each state change, resetting the drawer body's scroll position to the top.
  const renderNotifications = () => {
    if (state.notificationData.length === 0) {
      return (
        <EmptyNotifications isOrgAdmin={isOrgAdmin} onLinkClick={onNotificationsDrawerClose} />
      );
    }

    const notificationsToSort =
      state.filters?.length > 0 ? filteredNotifications : state.notificationData;

    // Use snapshot order if available, otherwise sort by read status
    const sortedNotifications =
      initialOrderSnapshot.length > 0
        ? notificationsToSort.slice().sort((a, b) => {
            const indexA = snapshotPositions.get(a.id) ?? -1;
            const indexB = snapshotPositions.get(b.id) ?? -1;
            // If both are in snapshot, maintain snapshot order
            if (indexA !== -1 && indexB !== -1) {
              return indexA - indexB;
            }
            // If neither is in snapshot (arrived since the drawer opened), sort by created desc
            if (indexA === -1 && indexB === -1) {
              return new Date(b.created).getTime() - new Date(a.created).getTime();
            }
            // Otherwise the one missing from the snapshot is new, so it comes first
            return indexA === -1 ? -1 : 1;
          })
        : orderBy(notificationsToSort, ['read', 'created'], ['asc', 'desc']);

    return sortedNotifications.map((notification) => (
      <NotificationItem
        key={notification.id}
        notification={notification}
        onNavigateTo={onNavigateTo}
        updateNotificationSelected={updateNotificationSelected}
        updateNotificationRead={updateNotificationRead}
        isOrgAdmin={isOrgAdmin}
      />
    ));
  };

  if (!ready) {
    return <Spinner centered />;
  }

  const onRemoveFilter = (filterValue: string) => {
    setFilters(state.filters.filter((filter) => filter !== filterValue));
  };

  const getFilterLabel = (filterValue: string) => {
    const filterItem = state.filterConfig.find((item) => item.value === filterValue);
    return filterItem?.title || filterValue;
  };

  return (
    <>
      <NotificationDrawerHeader
        onClose={onNotificationsDrawerClose}
        title={intl.formatMessage(messages.notificationsTitle)}
        className="pf-u-align-items-center"
      >
        <FilterDropdown
          filterConfig={state.filterConfig}
          isDisabled={false}
          activeFilters={state.filters}
          setActiveFilters={setFilters}
          onFilterSelect={onFilterSelect}
          isFilterDropdownOpen={isFilterDropdownOpen}
          setIsFilterDropdownOpen={setIsFilterDropdownOpen}
        />
        <BulkSelect
          id="notifications-bulk-select"
          toggleProps={{
            'aria-label': intl.formatMessage(messages.bulkSelectToggleAria),
          }}
          onSelect={(checked) => selectAllNotifications(checked)}
          items={[
            {
              title: intl.formatMessage(messages.selectNone),
              key: SELECT_NONE_KEY,
              onClick: () => selectAllNotifications(false),
            },
            {
              title: intl.formatMessage(messages.selectAll, {
                count: state.notificationData.length,
              }),
              key: SELECT_ALL_KEY,
              onClick: () => selectAllNotifications(true),
            },
          ]}
          count={state.notificationData.filter(({ selected }) => selected).length}
          checked={
            state.notificationData.length > 0 &&
            state.notificationData.some(({ selected }) => selected)
              ? state.notificationData.every(({ selected }) => selected)
                ? true
                : null
              : false
          }
        />
        <ActionDropdown
          isDropdownOpen={isDropdownOpen}
          setIsDropdownOpen={toggleDropdown}
          selectedCount={state.notificationData.filter(({ selected }) => selected).length}
          onUpdateSelectedStatus={onUpdateSelectedStatus}
          onNavigateTo={onNavigateTo}
          isOrgAdmin={isOrgAdmin}
        />
      </NotificationDrawerHeader>
      <div className="pf-v6-u-px-md pf-v6-u-pb-sm">
        <Content component="small">
          {intl.formatMessage(messages.drawerSubtitle, {
            shown: filteredNotifications.length,
            total: state.count,
          })}{' '}
          <Button variant="link" isInline onClick={() => onNavigateTo(EVENT_LOG_PATH)}>
            {intl.formatMessage(messages.viewAll)}
          </Button>
        </Content>
      </div>
      {state.filters.length > 0 && (
        <div className="pf-v6-u-px-md pf-v6-u-pb-sm">
          <LabelGroup>
            {state.filters.map((filter) => (
              <Label key={filter} color="blue" onClose={() => onRemoveFilter(filter)}>
                {getFilterLabel(filter)}
              </Label>
            ))}
          </LabelGroup>
        </div>
      )}
      <NotificationDrawerBody id="notifications-drawer-body">
        <NotificationDrawerList>{renderNotifications()}</NotificationDrawerList>
      </NotificationDrawerBody>
    </>
  );
};

const DrawerPanel = React.forwardRef((props: DrawerPanelProps, panelRef: React.Ref<unknown>) => (
  <DrawerPanelBase panelRef={panelRef} toggleDrawer={props.toggleDrawer} />
));
DrawerPanel.displayName = 'DrawerPanel';

export default DrawerPanel;
