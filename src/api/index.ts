// The only module screens import data from. Accounts use the Rails API;
// properties, the watchlist and live updates still use the fake until the
// API has endpoints for them.
export {
  PAGE_SIZE,
  addToWatchlist,
  getProperty,
  getWatchlist,
  listProperties,
  removeFromWatchlist,
  subscribeToPropertyUpdates,
} from './fakeApi'
export {
  deleteUser,
  getUser,
  logIn,
  logOut,
  signUp,
  updateUser,
} from './authApi'
export * from './types'
