// The only module screens import data from. Today it re-exports the fake;
// when the Rails API is ready, these functions call it instead.
export {
  PAGE_SIZE,
  addToWatchlist,
  getProperty,
  getWatchlist,
  listProperties,
  login,
  register,
  removeFromWatchlist,
  subscribeToPropertyUpdates,
} from './fakeApi'
export * from './types'
