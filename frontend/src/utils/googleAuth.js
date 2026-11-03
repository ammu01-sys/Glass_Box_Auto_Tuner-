// Google Identity Services utility to trigger native Google account selection from the user's device
import { authGoogle } from '../api/client'

export function getGoogleClientId() {
  return (
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
    localStorage.getItem('glassbox_google_client_id') ||
    ''
  ).trim()
}

export function isGoogleSdkLoaded() {
  return Boolean(window.google?.accounts)
}

/**
 * Triggers the official Google OAuth device account chooser popup.
 * Uses prompt: 'select_account' so Google lists all accounts signed into the device.
 */
export async function triggerGoogleDeviceAuth({ onStart, onSuccess, onError, onNeedClientId }) {
  const clientId = getGoogleClientId()
  if (!clientId) {
    if (onNeedClientId) onNeedClientId()
    return
  }

  // Ensure Google Identity Services SDK is loaded
  if (!window.google?.accounts) {
    let attempts = 0
    while (!window.google?.accounts && attempts < 15) {
      await new Promise((res) => setTimeout(res, 200))
      attempts++
    }
    if (!window.google?.accounts) {
      if (onError) onError('Google Identity Services SDK failed to load. Please check your internet connection.')
      return
    }
  }

  if (onStart) onStart()

  try {
    // 1. Prefer Token Client with explicit 'select_account' prompt
    if (window.google.accounts.oauth2) {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'email profile openid',
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            if (onError) onError(tokenResponse.error_description || 'Google sign-in was closed or cancelled.')
            return
          }

          try {
            // Fetch the user's actual profile from Google using the authorized access token
            const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
            })
            const profile = await userRes.json()

            if (!profile || !profile.email) {
              throw new Error('Google did not return an email address for the selected account.')
            }

            const email = profile.email
            const fullName = profile.name || profile.given_name || email.split('@')[0]

            // Authenticate with our backend to retrieve a valid JWT session
            const authRes = await authGoogle(email, fullName)
            let finalUser = null

            if (authRes && authRes.status === 'ok' && authRes.access_token) {
              const userWithPic = {
                ...authRes.user,
                picture: profile.picture || null
              }
              localStorage.setItem('glassbox_auth_token', authRes.access_token)
              localStorage.setItem('glassbox_user', JSON.stringify(userWithPic))
              if (profile.picture) {
                localStorage.setItem('glassbox_avatar', profile.picture)
              }
              finalUser = userWithPic
            } else {
              const fallback = {
                id: profile.sub || 'usr_google_' + Date.now().toString(36),
                email: email,
                full_name: fullName,
                picture: profile.picture || null
              }
              localStorage.setItem('glassbox_auth_token', 'google_token_' + Date.now())
              localStorage.setItem('glassbox_user', JSON.stringify(fallback))
              if (profile.picture) {
                localStorage.setItem('glassbox_avatar', profile.picture)
              }
              finalUser = fallback
            }

            if (onSuccess) onSuccess(finalUser)
          } catch (err) {
            console.error('Failed to process Google profile:', err)
            if (onError) onError(err.message || 'Failed to authenticate Google user profile.')
          }
        }
      })

      // Explicitly prompt for account selection from device
      tokenClient.requestAccessToken({ prompt: 'select_account' })
      return
    }

    // 2. Fallback to Google ID One Tap / Prompt if oauth2 is not available
    if (window.google.accounts.id) {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            // Decode ID token
            const base64Url = response.credential.split('.')[1]
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
            const jsonPayload = decodeURIComponent(
              atob(base64)
                .split('')
                .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
            )
            const payload = JSON.parse(jsonPayload)

            const email = payload.email
            const fullName = payload.name || email.split('@')[0]

            const authRes = await authGoogle(email, fullName)
            let finalUser = null

            if (authRes && authRes.status === 'ok' && authRes.access_token) {
              const userWithPic = {
                ...authRes.user,
                picture: payload.picture || null
              }
              localStorage.setItem('glassbox_auth_token', authRes.access_token)
              localStorage.setItem('glassbox_user', JSON.stringify(userWithPic))
              if (payload.picture) {
                localStorage.setItem('glassbox_avatar', payload.picture)
              }
              finalUser = userWithPic
            } else {
              const fallback = {
                id: payload.sub || 'usr_google_' + Date.now().toString(36),
                email: email,
                full_name: fullName,
                picture: payload.picture || null
              }
              localStorage.setItem('glassbox_auth_token', 'google_token_' + Date.now())
              localStorage.setItem('glassbox_user', JSON.stringify(fallback))
              if (payload.picture) {
                localStorage.setItem('glassbox_avatar', payload.picture)
              }
              finalUser = fallback
            }

            if (onSuccess) onSuccess(finalUser)
          } catch (err) {
            if (onError) onError(err.message)
          }
        }
      })

      window.google.accounts.id.prompt()
    }
  } catch (err) {
    console.error('triggerGoogleDeviceAuth exception:', err)
    if (onError) onError(err.message || 'Failed to start Google account selection.')
  }
}
