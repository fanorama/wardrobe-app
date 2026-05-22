import { useAppStore } from '../store/useAppStore'

export default function Home() {
  useAppStore((state) => state.userUUID)

  return <div>Home</div>
}
