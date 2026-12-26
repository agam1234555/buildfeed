import ProfileView from './ProfileView'
import { DEMO, demoUsernames } from '@/services/demo'

// The static demo needs every profile page at build time. The live site renders them on request.
export const generateStaticParams = () => (DEMO ? demoUsernames.map((username) => ({ username })) : [])

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  return <ProfileView username={username} />
}
