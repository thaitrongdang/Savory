import { redirect } from 'next/navigation'
import { Landing } from '@/components/landing/Landing'

export default function LandingPage() {
  if (process.env.NEXT_PUBLIC_DEPLOY_MODE === 'app') {
    redirect('/workspace')
  }
  return <Landing />
}
