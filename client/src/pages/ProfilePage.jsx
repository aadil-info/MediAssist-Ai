import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { ImageUpload, ProfileForm } from '@/components/profile'
import { Alert, Badge, Card } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { extractApiError } from '@/services/apiClient'
import {
  deleteMyAvatarRequest,
  getMyProfileRequest,
  updateMyProfileRequest,
  uploadMyAvatarRequest,
} from '@/services/userService'

/**
 * Reusable Profile Management page for both Patient and Doctor dashboards.
 * Syncs updated name and avatar back into AuthContext so navbars update immediately.
 */
export function ProfilePage({ onDoctorProfileUpdated }) {
  const { user, updateUser } = useAuth()
  const { showToast } = useToast()

  const [profileUser, setProfileUser] = useState(user)
  const [doctorProfile, setDoctorProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const [uploadPercent, setUploadPercent] = useState(0)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    let isMounted = true
    const loadProfile = async () => {
      try {
        const response = await getMyProfileRequest()
        if (!isMounted) return
        const fetchedUser = response?.data?.user
        const fetchedDoctor = response?.data?.doctorProfile || null
        if (fetchedUser) {
          setProfileUser(fetchedUser)
          updateUser(fetchedUser)
        }
        setDoctorProfile(fetchedDoctor)
      } catch (error) {
        if (!isMounted) return
        setLoadError(extractApiError(error, 'Unable to load your profile.'))
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadProfile()
    return () => {
      isMounted = false
    }
  }, [updateUser])

  const handleSaveProfile = async (payload) => {
    setIsSaving(true)
    try {
      const response = await updateMyProfileRequest(payload)
      const nextUser = response?.data?.user
      const nextDoctor = response?.data?.doctorProfile ?? doctorProfile
      if (nextUser) {
        setProfileUser(nextUser)
        updateUser(nextUser)
      }
      if (nextDoctor) {
        setDoctorProfile(nextDoctor)
        onDoctorProfileUpdated?.(nextDoctor)
      }
      showToast({
        type: 'success',
        title: 'Profile Updated',
        message: 'Your profile details have been saved.',
      })
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to update profile.')
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: parsed.message,
      })
      throw parsed
    } finally {
      setIsSaving(false)
    }
  }

  const handleUploadAvatar = async (file) => {
    setIsUploading(true)
    setUploadPercent(0)
    try {
      const response = await uploadMyAvatarRequest(file, (percent) =>
        setUploadPercent(percent)
      )
      const nextUser = response?.data?.user
      if (nextUser) {
        setProfileUser(nextUser)
        updateUser(nextUser)
      }
      showToast({
        type: 'success',
        title: 'Photo Updated',
        message: 'Your profile picture has been uploaded.',
      })
      return true
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to upload profile picture.')
      showToast({
        type: 'error',
        title: 'Upload Failed',
        message: parsed.message,
      })
      return false
    } finally {
      setIsUploading(false)
    }
  }

  const handleRemoveAvatar = async () => {
    setIsRemoving(true)
    try {
      const response = await deleteMyAvatarRequest()
      const nextUser = response?.data?.user
      if (nextUser) {
        setProfileUser(nextUser)
        updateUser(nextUser)
      }
      showToast({
        type: 'neutral',
        title: 'Photo Removed',
        message: 'Your profile picture has been removed.',
      })
    } catch (error) {
      const parsed = extractApiError(error, 'Unable to remove profile picture.')
      showToast({
        type: 'error',
        title: 'Remove Failed',
        message: parsed.message,
      })
    } finally {
      setIsRemoving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
        Loading profile…
      </div>
    )
  }

  if (loadError) {
    return <Alert variant="error" title={loadError.message} details={loadError.details} />
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              My Profile
            </h2>
            <p className="text-xs text-slate-500">
              Manage your photo and account information securely.
            </p>
          </div>
          <Badge tone="teal" className="capitalize">
            {profileUser?.role || user?.role}
          </Badge>
        </div>

        <ImageUpload
          currentAvatarUrl={profileUser?.avatarUrl}
          userName={profileUser?.name}
          onUpload={handleUploadAvatar}
          onRemove={handleRemoveAvatar}
          isUploading={isUploading}
          isRemoving={isRemoving}
          uploadPercent={uploadPercent}
        />

        <div className="my-6 border-t border-slate-100" />

        <ProfileForm
          user={profileUser}
          doctorProfile={doctorProfile}
          onSave={handleSaveProfile}
          isSaving={isSaving}
        />
      </Card>
    </div>
  )
}
