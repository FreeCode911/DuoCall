import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { initRealtime, useCallStore } from '@/store/useCallStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { parseRoute, buildCallUrl, type Route } from '@/services/router'
import { getIsWakingUp, subscribeWakeUp } from '@/services/socket'
import HomeScreen from '@/components/home/HomeScreen'
import VideoCall from '@/components/call/VideoCall'
import { PhoneShell } from '@/components/PhoneShell'
import { ServerWakeUp } from '@/components/common/ServerWakeUp'

function useRoute(): [Route, React.Dispatch<React.SetStateAction<Route>>] {
  const [route, setRoute] = useState<Route>(() =>
    parseRoute(window.location.pathname, window.location.search),
  )
  useEffect(() => {
    const onPop = () => {
      const next = parseRoute(window.location.pathname, window.location.search)
      setRoute(next)
      const s = useCallStore.getState()
      if (s.screen === 'call' && (next.name === 'home' || (next.name === 'call' && next.callId !== s.callId))) {
        s.hangUp()
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  return [route, setRoute]
}

function useWakeUp(): boolean {
  const [waking, setWaking] = useState(getIsWakingUp())
  useEffect(() => subscribeWakeUp(() => setWaking(getIsWakingUp())), [])
  return waking
}

export default function App() {
  const screen = useCallStore((s) => s.screen)
  const connect = useCallStore((s) => s.connect)
  const callId = useCallStore((s) => s.callId)
  const theme = useSettingsStore((s) => s.theme)
  const [route, setRoute] = useRoute()
  const isWakingUp = useWakeUp()

  useEffect(() => {
    initRealtime()
  }, [])

  useEffect(() => {
    if (route.name === 'call' && route.callId && route.callId !== callId) {
      connect(route.callId)
    }
  }, [route, callId, connect])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', theme === 'dark' ? '#0f0f0f' : '#f9f9f9')
  }, [theme])

  useEffect(() => {
    if (screen === 'home') {
      setRoute(parseRoute(window.location.pathname, window.location.search))
    }
  }, [screen, setRoute])

  const handleNavigateToCall = (callId: string) => {
    const url = buildCallUrl(callId)
    window.history.pushState(null, '', url)
    setRoute(parseRoute(window.location.pathname, window.location.search))
  }

  return (
    <PhoneShell>
      <div className="h-full w-full overflow-hidden">
        <AnimatePresence mode="wait">
          {screen === 'call' ? (
            <motion.div
              key="call"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="h-full w-full"
            >
              <VideoCall />
            </motion.div>
          ) : (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="h-full w-full"
            >
              <HomeScreen onNavigateToCall={handleNavigateToCall} />
            </motion.div>
          )}
        </AnimatePresence>
        {isWakingUp && <ServerWakeUp />}
      </div>
    </PhoneShell>
  )
}
