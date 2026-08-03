import { AnimatePresence } from 'framer-motion'
import { AlertCircle, Home } from 'lucide-react'
import { useCallStore } from '@/store/useCallStore'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { RemoteVideo } from './RemoteVideo'
import { LocalVideo } from './LocalVideo'
import { CallHeader } from './CallHeader'
import { BottomControls } from './BottomControls'
import { CallOverlay } from './CallOverlay'
import { MessageNotification } from './MessageNotification'
import { ChatPanel } from '@/components/chat/ChatPanel'
import { ChatBottomSheet } from '@/components/chat/ChatBottomSheet'
import { SettingsModal } from '@/components/settings/SettingsModal'

export default function VideoCall() {
  const chatOpen = useCallStore((s) => s.chatOpen)
  const settingsOpen = useCallStore((s) => s.settingsOpen)
  const error = useCallStore((s) => s.error)
  const dismissError = useCallStore((s) => s.dismissError)
  const hangUp = useCallStore((s) => s.hangUp)
  const isDesktop = useIsDesktop()

  if (error) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-base p-6 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-danger/15">
          <AlertCircle size={30} className="text-danger" />
        </div>
        <p className="max-w-sm text-ink">{error}</p>
        <button
          onClick={() => {
            dismissError()
            hangUp()
          }}
          className="flex items-center gap-2 rounded-xl bg-brand px-6 py-2.5 font-semibold text-white shadow-float transition-transform active:scale-95"
        >
          <Home size={16} />
          Go back home
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-black md:flex-row">
      <div className="relative min-w-0 flex-1">
        <RemoteVideo />
        <LocalVideo />
        <CallHeader />
        <BottomControls />
        <CallOverlay />
        <MessageNotification />

        {!isDesktop && chatOpen && <ChatBottomSheet />}
      </div>

      {isDesktop && (
        <AnimatePresence>{chatOpen && <ChatPanel key="chat-panel" />}</AnimatePresence>
      )}

      {settingsOpen && <SettingsModal />}
    </div>
  )
}
