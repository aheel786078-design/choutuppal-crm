import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAuthenticatedUser } from '@/lib/auth-server'
import { loadStore } from '@/lib/store'
import { UserDashboardView } from '@/components/dashboard/user-dashboard-view'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Merchant & User Dashboard | Choutuppal.in',
  description: 'Manage your Choutuppal business listings, real estate properties, and WhatsApp CRM leads.',
}

export default async function DashboardPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/login?redirect=/dashboard')
  }

  const store = loadStore()

  const normalizePhone10 = (value?: string | null) => {
    const digits = (value || '').replace(/\D/g, '')
    return digits.length >= 10 ? digits.slice(-10) : digits
  }

  const userPhone10 = normalizePhone10(user.phone)

  // Match listings strictly owned by user's normalized 10-digit phone
  const userListings = userPhone10
    ? (store.listings || []).filter((l) => normalizePhone10(l.phone) === userPhone10)
    : []

  // Match stories owned by user's phone or matching user's listings
  const userListingIds = new Set(userListings.map((l) => l.id))

  const userStories = (store.stories || []).filter((s) => {
    const sPhone10 = normalizePhone10(s.ownerPhone)
    return (userPhone10 && sPhone10 && sPhone10 === userPhone10) || userListingIds.has(s.businessId)
  })

  return <UserDashboardView user={user} listings={userListings} stories={userStories} />
}
