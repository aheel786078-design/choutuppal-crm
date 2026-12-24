'use client'

import { usePathname } from 'next/navigation'
import { MessageCircle } from 'lucide-react'
import { TenantConfig, DEFAULT_TENANT } from '@/lib/tenant-types'

interface WhatsAppFloatProps {
  tenant?: TenantConfig
}

export function WhatsAppFloat({ tenant = DEFAULT_TENANT }: WhatsAppFloatProps) {
  const pathname = usePathname()

  if (pathname.startsWith('/admin') || pathname.startsWith('/crm') || pathname.startsWith('/dashboard') || pathname.startsWith('/franchise')) return null

  const rawPhone = (tenant.whatsappNumber || tenant.adminPhone || '9494348175').replace(/\D/g, '')
  const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone || '919494348175'
  const messageText = encodeURIComponent('నమస్కారం, చౌటుప్పల్ యాప్ గురించి సమాచారం కావాలి.')
  const whatsappLink = `https://wa.me/${waPhone}?text=${messageText}`

  return (
    <a
      href={whatsappLink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp us"
      className="fixed bottom-20 right-3 z-40 grid h-14 w-14 place-items-center rounded-full bg-green-500 text-white shadow-lg transition-all hover:scale-110 md:bottom-5 md:right-5 print:hidden"
    >
      <MessageCircle className="h-6 w-6" />
    </a>
  )
}
