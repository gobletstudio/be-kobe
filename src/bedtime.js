import { tr, lang } from './i18n.js'
const two = (n) => String(n).padStart(2, '0')
const label = (m) => two(Math.floor(m / 60)) + ':' + two(m % 60)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function makeAlarm(day, nav) {
  const el = (id) => document.getElementById(id)
  const alarm = el('alarm'),
    form = alarm.querySelector('form')
  const hours = el('wakeHour'),
    minutes = el('wakeMinute')
  const quick = [...alarm.querySelectorAll('[data-wake]')]
  for (const [select, count] of [
    [hours, 24],
    [minutes, 60],
  ])
    for (let i = 0; i < count; i++) select.add(new Option(two(i), String(i)))
  let start,
    resume,
    asleep = false
  const time = () => Number(hours.value) * 60 + Number(minutes.value)
  function refresh() {
    const end = time(),
      tomorrow = end <= start
    const duration = end - start + (tomorrow ? 1440 : 0)
    const h = Math.floor(duration / 60),
      m = duration % 60
    const gap = lang === 'cn' ? ' ' : ''
    el('alarmDuration').textContent =
      tr(tomorrow ? '次日' : '今天') + ' ' + label(end) + ' ' + tr('醒来　·　睡') + ' ' +
      (h ? h + gap + tr('小时') : '') + (m ? (h ? ' ' : '') + m + gap + tr('分钟') : '')
    for (const b of quick) b.setAttribute('aria-pressed', String(+b.dataset.wake === end))
  }
  function choose(m) {
    hours.value = Math.floor(m / 60)
    minutes.value = m % 60
    refresh()
  }
  for (const b of quick) b.onclick = () => choose(+b.dataset.wake)
  form.onchange = refresh
  el('keepResting').onclick = () => alarm.close()
  alarm.oncancel = (e) => {
    if (asleep) e.preventDefault()
  }
  alarm.onclose = () => {
    if (resume) day.run(true)
  }
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (asleep || !nav.seat?.bed) return
    const end = time()
    asleep = true
    form.inert = true
    alarm.classList.add('asleep')
    await wait(530)
    day.set(end / 60, true, end <= start)
    // Give the sky, crowds and interiors a complete frame under the fade.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await wait(250)
    alarm.classList.add('waking')
    nav.visit?.wake()
    await wait(550)
    alarm.close()
    alarm.classList.remove('waking', 'asleep')
    form.inert = asleep = false
    nav.toast(
      (end < 5 * 60 ? '夜深了' : end < 11 * 60 ? '早安' : end < 18 * 60 ? '午安' : '晚上好') + '　·　' + label(end),
    )
  }
  return function openSleep() {
    if (alarm.open || !nav.seat?.bed) return
    nav.free()
    resume = day.running
    day.run(false)
    start = Math.floor(day.state.hour * 60 + 1e-7) % 1440
    el('alarmNow').textContent = tr('现在') + ' ' + label(start)
    choose(start >= 18 * 60 || start < 6 * 60 ? 420 : (start + 60) % 1440)
    alarm.showModal()
  }
}
