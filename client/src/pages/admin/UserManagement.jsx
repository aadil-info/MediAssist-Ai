import { useCallback, useEffect, useState } from 'react'
import {
  Eye,
  Loader2,
  Search,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import {
  listAdminUsersRequest,
  updateAdminUserStatusRequest,
} from '@/services/adminService'
import { extractApiError } from '@/services/apiClient'

const ROLE_TONES = {
  admin: 'blue',
  doctor: 'teal',
  patient: 'neutral',
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function UserManagement() {
  const { user: currentAdmin } = useAuth()
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 })
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [feedback, setFeedback] = useState('')

  const [selectedUser, setSelectedUser] = useState(null)
  const [confirmTarget, setConfirmTarget] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const fetchUsers = useCallback(async (targetPage = 1) => {
    setIsLoading(true)
    setApiError(null)
    try {
      const response = await listAdminUsersRequest({
        search,
        role: roleFilter,
        isActive: statusFilter,
        page: targetPage,
        limit: 12,
      })
      setUsers(response?.data?.users || [])
      setPagination(response?.data?.pagination || { total: 0, totalPages: 1 })
      setPage(targetPage)
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to load users.'))
    } finally {
      setIsLoading(false)
    }
  }, [search, roleFilter, statusFilter])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers(1)
    }, search ? 300 : 0)
    return () => clearTimeout(timer)
  }, [search, roleFilter, statusFilter, fetchUsers])

  const handleToggleStatus = async (target) => {
    setBusyId(target.id)
    setApiError(null)
    setFeedback('')
    try {
      const nextActive = !target.isActive
      const response = await updateAdminUserStatusRequest(target.id, nextActive)
      const updated = response?.data?.user
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, ...updated } : u))
      )
      if (selectedUser?.id === target.id) {
        setSelectedUser((prev) => ({ ...prev, ...updated }))
      }
      setFeedback(response?.message || 'Account status updated.')
      setConfirmTarget(null)
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to update user status.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name or email…"
              className="block w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-3"
          >
            <option value="">All roles</option>
            <option value="patient">Patient</option>
            <option value="doctor">Doctor</option>
            <option value="admin">Admin</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by account status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-3"
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </Card>

      {feedback && <Alert variant="success" title={feedback} />}
      {apiError && <Alert variant="error" title={apiError.message} details={apiError.details} />}

      {/* Table */}
      <Card className="overflow-hidden p-0">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
            Loading users…
          </div>
        ) : users.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-slate-500">
            No users match your current search or filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.id === currentAdmin?.id
                  const isBusy = busyId === u.id
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {u.name}{' '}
                          {isSelf && (
                            <span className="text-xs font-normal text-brand-600">(You)</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={ROLE_TONES[u.role] || 'neutral'} className="capitalize">
                          {u.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={u.isActive ? 'teal' : 'neutral'}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedUser(u)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </Button>
                          {!isSelf && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setConfirmTarget(u)}
                              className={
                                u.isActive
                                  ? 'text-rose-600 hover:border-rose-200 hover:bg-rose-50'
                                  : 'text-teal-700 hover:border-teal-200 hover:bg-teal-50'
                              }
                            >
                              {u.isActive ? (
                                <>
                                  <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  Activate
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>{pagination.total} total users</span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => fetchUsers(page - 1)}
            >
              Previous
            </Button>
            <span>
              Page {page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => fetchUsers(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">User Details</h3>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Name</dt>
                <dd className="font-semibold text-slate-900">{selectedUser.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Email</dt>
                <dd className="truncate font-medium text-slate-900">{selectedUser.email}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Role</dt>
                <dd className="capitalize font-medium text-slate-900">{selectedUser.role}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Account Status</dt>
                <dd>
                  <Badge tone={selectedUser.isActive ? 'teal' : 'neutral'}>
                    {selectedUser.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Joined</dt>
                <dd className="text-slate-700">{formatDate(selectedUser.createdAt)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">
              {confirmTarget.isActive ? 'Deactivate User Account?' : 'Activate User Account?'}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {confirmTarget.isActive
                ? `${confirmTarget.name} will no longer be able to sign in until reactivated.`
                : `${confirmTarget.name} will regain access to MediAssist AI.`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmTarget(null)}>
                Cancel
              </Button>
              <Button
                variant={confirmTarget.isActive ? 'outline' : 'teal'}
                size="sm"
                disabled={busyId === confirmTarget.id}
                onClick={() => handleToggleStatus(confirmTarget)}
                className={
                  confirmTarget.isActive
                    ? 'border-rose-300 bg-rose-600 text-white hover:bg-rose-700'
                    : ''
                }
              >
                {busyId === confirmTarget.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : confirmTarget.isActive ? (
                  'Confirm Deactivate'
                ) : (
                  'Confirm Activate'
                )}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
