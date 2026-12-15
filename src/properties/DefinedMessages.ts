import { defineMessages } from 'react-intl';

export default defineMessages({
  notifications: {
    id: 'notifications',
    description: 'Application name',
    defaultMessage: 'Notifications',
  },
  integrations: {
    id: 'integrations',
    description: 'Application name',
    defaultMessage: 'Integrations',
  },
  integrationsEmptyStateTitle: {
    id: 'integrationsEmptyStateTitle',
    description: 'Integrations Empty State title',
    defaultMessage: 'No integrations found',
  },
  integrationsTableEmptyStateBody: {
    id: 'integrationsTableEmptyStateBody',
    description: 'Integrations Empty State body',
    defaultMessage:
      'No integrations match the filter criteria. Remove all filters or clear all filters to show integrations.',
  },
  noFiredEventsTitle: {
    id: 'noFiredEventsTitle',
    description: 'No fired events title',
    defaultMessage: 'No fired events',
  },
  noFiredEventsDescription: {
    id: 'noFiredEventsDescription',
    description: 'No fired events description',
    defaultMessage:
      'Either you have not set up any events on the Hybrid Cloud Console or no have been fired yet.',
  },
  manageEvents: {
    id: 'manageEvents',
    description: 'Manage events button label',
    defaultMessage: 'Manage events',
  },
  event: {
    id: 'event',
    description: 'Event label',
    defaultMessage: 'Event',
  },
  service: {
    id: 'service',
    description: 'Service label',
    defaultMessage: 'Service',
  },
  date: {
    id: 'date',
    description: 'Date label',
    defaultMessage: 'Date',
  },
  integrationdropdownPause: {
    id: 'integrationdropdownPause',
    description: 'integrations drawer dropdown pause action',
    defaultMessage: 'Pause',
  },
  pauseDescription: {
    id: 'pauseDescription',
    description: 'integrations drawer dropdown pause action description',
    defaultMessage: 'Temporarily disable data collection',
  },
  resumeDescription: {
    id: 'resumeDescription',
    description: 'integrations drawer dropdown resume action description',
    defaultMessage: 'Enable data collection',
  },
  integrationdropdownRemove: {
    id: 'integrationdropdownRemove',
    description: 'integrations drawer dropdown remove action',
    defaultMessage: 'Remove',
  },
  removeDescription: {
    id: 'removeDescription',
    description: 'integrations drawer dropdown remove action description',
    defaultMessage: 'Permanently delete this integration and all collected data',
  },
  integrationdropdownEdit: {
    id: 'integrationdropdownEdit',
    description: 'integrations drawer dropdown edit action',
    defaultMessage: 'Edit',
  },
  integrationdropdownEditDescription: {
    id: 'integrationdropdownEditDescription',
    description: 'integrations drawer dropdown edit action description',
    defaultMessage: 'Edit this integration',
  },
  integrationdropdownTestDescription: {
    id: 'integrationdropdownTestDescription',
    description: 'integrations drawer dropdown test action description',
    defaultMessage: 'Execute test command for this integration',
  },
  integrationDetailsTabTitle: {
    id: 'integrationDetailsTabTitle',
    description: 'integration tab title',
    defaultMessage: 'Integration details',
  },
  associatedEventTypesTabTitle: {
    id: 'associatedEventTypesTabTitle',
    description: 'associated events tab title',
    defaultMessage: 'Associated event types',
  },
  endPointUrl: {
    id: 'endPointUrl',
    description: 'endpoint url',
    defaultMessage: 'Endpoint URL',
  },
  sslVerification: {
    id: 'sslVerification',
    description: 'ssl verification',
    defaultMessage: 'SSL Verification',
  },
  lastConnectionAttempt: {
    id: 'lastConnectionAttempt',
    description: 'last connection attempt',
    defaultMessage: 'Last connection attempt',
  },
  integrationType: {
    id: 'integrationType',
    description: 'integration type',
    defaultMessage: 'Integration type',
  },
  enabled: {
    id: 'enabled',
    description: 'is enabled',
    defaultMessage: 'Enabled',
  },
  integrationKey: {
    id: 'integrationKey',
    description: 'integration key',
    defaultMessage: 'Integration Key',
  },
  severity: {
    id: 'severity',
    description: 'severity',
    defaultMessage: 'Severity',
  },
  markSelectedAsRead: {
    id: 'markSelectedAsRead',
    description: 'Mark selected notifications as read',
    defaultMessage: 'Mark selected ({count}) as read',
  },
  markSelectedAsUnread: {
    id: 'markSelectedAsUnread',
    description: 'Mark selected notifications as unread',
    defaultMessage: 'Mark selected ({count}) as unread',
  },
  viewEventLog: {
    id: 'viewEventLog',
    description: 'View event log menu item',
    defaultMessage: 'View event log',
  },
  manageMyEventNotifications: {
    id: 'manageMyEventNotifications',
    description: 'Manage my notification preferences menu item',
    defaultMessage: 'Manage my notification preferences',
  },
  manageEventConfiguration: {
    id: 'manageEventConfiguration',
    description: 'Configure events menu item',
    defaultMessage: 'Configure events',
  },
  adminAccessRequired: {
    id: 'adminAccessRequired',
    description: 'Admin access required tooltip',
    defaultMessage: 'Admin-access required',
  },
  eventLogOnlyImpactingMe: {
    id: 'eventLogOnlyImpactingMe',
    description: 'Event log checkbox label to filter events impacting the current user',
    defaultMessage: 'Only show events impacting me',
  },
  eventLogOrgAdminRequired: {
    id: 'eventLogOrgAdminRequired',
    description: 'Tooltip shown when org admin access is required to view all organization events',
    defaultMessage: 'Org admin access required to view all organization events',
  },
  eventLogFilteredAlertTitle: {
    id: 'eventLogFilteredAlertTitle',
    description: 'Alert title shown to non-admin users whose events are filtered by privileges',
    defaultMessage: 'Events are being filtered out due to your privileges',
  },
  eventLogFilteredAlertBody: {
    id: 'eventLogFilteredAlertBody',
    description: 'Alert body shown to non-admin users explaining how to see all events',
    defaultMessage:
      'You are only seeing event instances that you have been given access to see. If you need to see all events for your entire organization, contact your org admin.',
  },
  markAsRead: {
    id: 'markAsRead',
    description: 'Mark notification as read',
    defaultMessage: 'Mark as read',
  },
  markAsUnread: {
    id: 'markAsUnread',
    description: 'Mark notification as unread',
    defaultMessage: 'Mark as unread',
  },
  viewInEventLog: {
    id: 'viewInEventLog',
    description: 'View in event log menu item',
    defaultMessage: 'View in event log',
  },
  drawerSubtitle: {
    id: 'drawerSubtitleShownOfTotal',
    description: 'Subtitle below the notifications drawer header',
    defaultMessage:
      '{total, plural, one {Showing {shown, number} out of # notification.} other {Showing {shown, number} out of # notifications.}}',
  },
  viewAll: {
    id: 'viewAll',
    description: 'Link to the event log from the notifications drawer subtitle',
    defaultMessage: 'View all',
  },
  readOnlyEmailTooltip: {
    id: 'readOnlyEmailTooltip',
    description: 'Tooltip for read-only system email integrations',
    defaultMessage:
      'This email integration is managed by your organization administrator and cannot be modified.',
  },
  notificationsTitle: {
    id: 'notificationsTitle',
    description: 'Title of the notifications drawer header',
    defaultMessage: 'Notifications',
  },
  selectNone: {
    id: 'selectNone',
    description: 'Bulk select option to clear the selection',
    defaultMessage: 'Select none (0)',
  },
  selectAll: {
    id: 'selectAll',
    description: 'Bulk select option to select every notification',
    defaultMessage: 'Select all ({count})',
  },
  infoNotificationSrTitle: {
    id: 'infoNotificationSrTitle',
    description: 'Screen reader title for a notification item',
    defaultMessage: 'Info notification:',
  },
  notificationActionsAria: {
    id: 'notificationActionsAria',
    description: 'Aria label for the notification actions dropdown',
    defaultMessage: 'Notification actions dropdown',
  },
  selectNotificationForAction: {
    id: 'selectNotificationForAction',
    description: 'Aria label for the checkbox on each notification card',
    defaultMessage: 'Select notification for action',
  },
  drawerActionsDropdownAria: {
    id: 'drawerActionsDropdownAria',
    description: 'Aria label for the multi-action dropdown in the drawer header',
    defaultMessage: 'Drawer actions dropdown',
  },
  bulkSelectToggleAria: {
    id: 'bulkSelectToggleAria',
    description: 'Aria label for the bulk select toggle in the drawer header',
    defaultMessage: 'Select or deselect all notifications',
  },
});
