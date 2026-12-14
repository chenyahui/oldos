// Each simulated browser owns its address history. Cross-origin links inside a
// page cannot expose their destination to the surrounding desktop.
function webView({
  host,
  address,
  back,
  forward,
  reload,
  external,
  home,
  search,
  update,
  state,
  offline,
}) {
  const history = state || { urls: [home], index: 0 }
  const { urls } = history
  const current = () => urls[history.index]
  const start = host.firstElementChild
  const initialContent = start.textContent
  let frame
  function render() {
    const url = current()
    address.value = url === 'about:blank' ? '' : url
    back.disabled = !history.index
    forward.disabled = history.index === urls.length - 1
    external.hidden = url === home
    external.href = url === home ? 'about:blank' : url
    external.target = '_blank'
    external.rel = 'noopener noreferrer'
    frame?.remove()
    start.hidden = url !== home
    reload.disabled = url === home
    update?.(url, url !== home)
    if (url === home) {
      if (offline) start.textContent = initialContent
      return
    }
    if (offline) {
      start.hidden = false
      start.textContent = offline
      update?.(url, false)
      return
    }
    frame = document.createElement('iframe')
    frame.title = url
    frame.referrerPolicy = 'no-referrer'
    frame.sandbox = 'allow-scripts allow-forms'
    frame.style.cssText = 'display:block;width:100%;height:100%;border:0;background:white'
    frame.onload = () => update?.(url, false)
    frame.src = url
    host.append(frame)
  }
  function visit(value, query = false) {
    const raw = value.trim()
    let url = home
    if (raw && raw !== home) {
      try {
        const keyword =
          query ||
          (!/^https?:\/\//i.test(raw) && !/^(?:localhost|\[::1\]|[^\s/]+\.[^\s/]+)/i.test(raw))
        const target = new URL(
          keyword
            ? search + encodeURIComponent(raw)
            : /^https?:\/\//i.test(raw)
            ? raw
            : 'https://' + raw
        )
        if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password)
          throw Error()
        url = target.href
      } catch {
        address.focus()
        address.select()
        return
      }
    }
    if (url !== current()) urls.splice(++history.index, Infinity, url)
    render()
  }
  function stop() {
    if (!frame || current() === home) return
    frame.onload = null
    frame.remove()
    update?.(current(), false)
  }
  address.onfocus = () => address.select()
  address.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      address.blur()
      visit(address.value)
    }
  }
  back.onclick = () => {
    if (history.index) {
      history.index--
      render()
    }
  }
  forward.onclick = () => {
    if (history.index < urls.length - 1) {
      history.index++
      render()
    }
  }
  reload.onclick = render
  render()
  return { visit, stop, urls, current }
}
