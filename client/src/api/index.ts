import { demoApi } from './demo';
import { httpApi } from './http';
import type { StoreApi } from './types';

/** `__DEMO__` is a build-time constant, so the unused implementation is tree-shaken away. */
export const api: StoreApi = __DEMO__ ? demoApi : httpApi;
export { ADMIN_TOKEN_KEY, ApiError } from './types';
