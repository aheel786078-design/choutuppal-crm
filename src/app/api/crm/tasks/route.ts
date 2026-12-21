import { NextResponse } from 'next/server'
import { loadStore, saveStore, FLAGSHIP_TERRITORY_ID } from '@/lib/store'
import { requireAuth, requireTerritoryAccess } from '@/lib/auth-server'
import type { CRMTask } from '@/lib/types'

export const dynamic = 'force-dynamic'

const DEFAULT_TASKS: CRMTask[] = [
  {
    id: 'task_seed_1',
    title: 'Follow up with NH-65 Open Plot Enquiry',
    description: 'Send DTCP layout brochure and schedule Sunday morning site visit.',
    type: 'SITE_VISIT',
    priority: 'HIGH',
    status: 'PENDING',
    dueAt: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
    contactName: 'Venkatesh Rao',
    contactPhone: '9848011223',
    assignedTo: 'Sales Desk',
    territoryId: FLAGSHIP_TERRITORY_ID,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'task_seed_2',
    title: 'Confirm Featured Plan Renewal on WhatsApp',
    description: 'Share payment link and updated analytics views count.',
    type: 'WHATSAPP',
    priority: 'MEDIUM',
    status: 'PENDING',
    dueAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    contactName: 'Sri Sai Ram Automobiles',
    contactPhone: '9848012345',
    assignedTo: 'Choutuppal CRM Team',
    territoryId: FLAGSHIP_TERRITORY_ID,
    createdAt: new Date().toISOString(),
  },
]

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const store = loadStore()
  if (!Array.isArray(store.crmTasks)) {
    store.crmTasks = [...DEFAULT_TASKS]
    saveStore(store)
  }

  const isSuper = auth.user.role === 'SUPER_ADMIN' || auth.user.role === 'PLATFORM_OPERATOR'
  const tasks = (store.crmTasks || [])
    .filter((t) => isSuper || (t.territoryId || FLAGSHIP_TERRITORY_ID) === auth.user.territoryId)
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'PENDING' ? -1 : 1
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
    })

  const contacts = (store.contacts || [])
    .filter((c) => isSuper || (c.territoryId || FLAGSHIP_TERRITORY_ID) === auth.user.territoryId)
    .slice(0, 100)
    .map((c) => ({ id: c.id, name: c.name, phone: c.phone }))

  return NextResponse.json({
    success: true,
    tasks,
    contacts,
  })
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuth(req)
    if (auth.errorResponse) return auth.errorResponse

    const body = await req.json().catch(() => ({}))
    const action = String(body.action || 'create')

    const store = loadStore()
    if (!Array.isArray(store.crmTasks)) store.crmTasks = [...DEFAULT_TASKS]

    if (action === 'delete') {
      const id = String(body.id || '')
      const existing = store.crmTasks.find((t) => t.id === id)
      if (!existing) {
        return NextResponse.json({ success: false, error: 'Task not found' }, { status: 404 })
      }
      const access = await requireTerritoryAccess(req, existing.territoryId || FLAGSHIP_TERRITORY_ID)
      if (access.errorResponse) return access.errorResponse

      store.crmTasks = store.crmTasks.filter((t) => t.id !== id)
      saveStore(store)
      return NextResponse.json({ success: true, message: 'Task deleted' })
    }

    if (action === 'toggle' || action === 'complete') {
      const id = String(body.id || '')
      const task = store.crmTasks.find((t) => t.id === id)
      if (!task) {
        return NextResponse.json({ success: false, error: 'Task not found' }, { status: 404 })
      }
      const access = await requireTerritoryAccess(req, task.territoryId || FLAGSHIP_TERRITORY_ID)
      if (access.errorResponse) return access.errorResponse

      const nextStatus =
        action === 'complete'
          ? 'COMPLETED'
          : task.status === 'COMPLETED'
            ? 'PENDING'
            : 'COMPLETED'
      task.status = nextStatus
      task.completedAt = nextStatus === 'COMPLETED' ? new Date().toISOString() : undefined
      if (typeof body.outcomeNotes === 'string' && body.outcomeNotes.trim()) {
        task.outcomeNotes = body.outcomeNotes.trim()
      }
      saveStore(store)
      return NextResponse.json({ success: true, task })
    }

    // Create task
    const title = String(body.title || '').trim()
    if (!title) {
      return NextResponse.json({ success: false, error: 'Task title is required' }, { status: 400 })
    }

    const territoryId =
      auth.user.role === 'SUPER_ADMIN' || auth.user.role === 'PLATFORM_OPERATOR'
        ? body.territoryId || auth.user.territoryId || FLAGSHIP_TERRITORY_ID
        : auth.user.territoryId

    const newTask: CRMTask = {
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      description: String(body.description || '').trim() || undefined,
      type: ['CALL', 'WHATSAPP', 'MEETING', 'SITE_VISIT', 'FOLLOW_UP'].includes(body.type)
        ? body.type
        : 'FOLLOW_UP',
      priority: ['HIGH', 'MEDIUM', 'LOW'].includes(body.priority) ? body.priority : 'MEDIUM',
      status: 'PENDING',
      dueAt: body.dueAt || new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      contactId: body.contactId || undefined,
      contactName: String(body.contactName || '').trim() || undefined,
      contactPhone: String(body.contactPhone || '').trim() || undefined,
      dealId: body.dealId || undefined,
      assignedTo: String(body.assignedTo || '').trim() || 'CRM Team',
      territoryId,
      createdAt: new Date().toISOString(),
    }

    store.crmTasks.unshift(newTask)
    saveStore(store)
    return NextResponse.json({ success: true, task: newTask, message: 'Follow-up task added!' })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
