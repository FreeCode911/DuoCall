import { motion } from 'framer-motion'
import {
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Settings,
  Video,
  VideoOff,
} from 'lucide-react'
import { useCallStore } from '@/store/useCallStore'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { IconButton } from '@/components/common/IconButton'

export function BottomControls() {
  const cameraOn = useCallStore((s) => s.cameraOn)
  const micOn = useCallStore((s) => s.micOn)
  const screenSharing = useCallStore((s) => s.screenSharing)
  const chatOpen = useCallStore((s) => s.chatOpen)
  const toggleCamera = useCallStore((s) => s.toggleCamera)
  const toggleMic = useCallStore((s) => s.toggleMic)
  const toggleScreenShare = useCallStore((s) => s.toggleScreenShare)
  const toggleChat = useCallStore((s) => s.toggleChat)
  const setSettingsOpen = useCallStore((s) => s.setSettingsOpen)
  const hangUp = useCallStore((s) => s.hangUp)
  const isDesktop = useIsDesktop()

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.3 }}
      className="absolute inset-x-0 bottom-0 z-50 flex justify-center pb-[max(env(safe-area-inset-bottom),1rem)]"
    >
      <div className="flex items-center gap-3 rounded-3xl bg-black/45 px-4 py-2.5 backdrop-blur-xl">
        <IconButton
          label={micOn ? 'Mute microphone' : 'Unmute microphone'}
          onClick={toggleMic}
          active={!micOn}
        >
          {micOn ? <Mic size={20} /> : <MicOff size={20} />}
        </IconButton>

        <IconButton
          label={cameraOn ? 'Turn off camera' : 'Turn on camera'}
          onClick={toggleCamera}
          active={!cameraOn}
        >
          {cameraOn ? <Video size={20} /> : <VideoOff size={20} />}
        </IconButton>

        <IconButton
          label="End call"
          danger
          onClick={hangUp}
          className="h-14 w-14 border-2 border-white/20"
        >
          <PhoneOff size={22} />
        </IconButton>

        {isDesktop && (
          <IconButton
            label={screenSharing ? 'Stop sharing screen' : 'Share screen'}
            onClick={() => void toggleScreenShare()}
            active={screenSharing}
          >
            <MonitorUp size={20} />
          </IconButton>
        )}

        <IconButton label="Chat" onClick={toggleChat} active={chatOpen}>
          <MessageSquare size={20} />
        </IconButton>

        <IconButton label="Settings" onClick={() => setSettingsOpen(true)}>
          <Settings size={20} />
        </IconButton>
      </div>
    </motion.div>
  )
}
