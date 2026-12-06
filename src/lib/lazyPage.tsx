import { lazy, useState, type ComponentType } from 'react'

/**
 * A page whose code is downloaded the first time it is shown, as its own file,
 * so the first visit does not download every page. Render it inside
 * <Suspense>, which shows while the file loads.
 *
 * preload() fetches the code ahead of time; a page whose code is already here
 * renders straight away instead of suspending first.
 */
export function lazyPage(load: () => Promise<{ default: ComponentType }>) {
  let loaded: ComponentType | null = null
  const preload = () =>
    load().then((module) => {
      loaded = module.default
      return module
    })
  const Lazy = lazy(preload)

  function Page() {
    // Chosen once, so a page never remounts when its code finishes loading.
    const [Component] = useState(() => loaded ?? Lazy)
    return <Component />
  }
  return Object.assign(Page, { preload })
}
