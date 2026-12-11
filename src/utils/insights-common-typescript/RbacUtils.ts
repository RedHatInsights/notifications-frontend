import axios from 'axios';

const BASE_PATH = '/api/rbac/v1';

/**
 * Structural stand-ins for the rbac-client access pagination payload —
 * only the shape RbacPermissionsBuilder consumes. The generated client
 * moved to a functional API at 6.x; we only need this one request.
 */
interface AccessRecord {
  permission: string;
}

interface AccessPagination {
  data: Array<AccessRecord>;
}

const rbacAxios = axios.create({ baseURL: BASE_PATH });

type Verb = string;
type What = string;
type App = string;

type WhatPermissions = Array<Verb>;
type AppPermissions = Record<What, WhatPermissions>;
export type RbacPermission = Record<App, AppPermissions>;

const anything: Verb | What = '*';

export class Rbac {
  private permissions: RbacPermission = {};

  constructor(permissions: RbacPermission) {
    this.permissions = permissions;
  }

  public hasPermission(app: App, what: What, verb: Verb): boolean {
    const appPermission = this.permissions[app];
    if (!appPermission) {
      return false;
    }

    return this.hasAppPermission(appPermission, what, verb);
  }

  private hasWhatPermission(permissions: WhatPermissions, verb: Verb): boolean {
    return permissions.includes(verb) || permissions.includes(anything);
  }

  private hasAppPermission(permissions: AppPermissions, what: What, verb: Verb): boolean {
    const verbs = permissions[what];
    const specificPermission = verbs ? this.hasWhatPermission(verbs, verb) : undefined;

    if (specificPermission) {
      return specificPermission;
    } else if (what !== anything) {
      return this.hasAppPermission(permissions, anything, verb);
    }

    return false;
  }
}

export class RbacPermissionsBuilder {
  readonly accessPagination: AccessPagination;

  constructor(accessPagination: AccessPagination) {
    this.accessPagination = accessPagination;
  }

  public build(): RbacPermission {
    if (!this.accessPagination?.data || this.accessPagination.data.length === 0) {
      return {};
    }

    const permissions: RbacPermission = {};

    for (const access of this.accessPagination.data) {
      const [app, what, verb] = access.permission.split(':');

      if (!permissions[app]) {
        permissions[app] = {};
      }

      if (!permissions[app][what]) {
        permissions[app][what] = [];
      }

      permissions[app][what].push(verb);
    }

    return permissions;
  }
}

export const fetchRBAC = (appQuery: string): Promise<Rbac> =>
  rbacAxios
    .get('/access/', { params: { application: appQuery } })
    .then((response) => new RbacPermissionsBuilder(response.data))
    .then((builder: RbacPermissionsBuilder): Rbac => new Rbac(builder.build()));
