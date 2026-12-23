import { useEffect, useRef } from 'react'

// Renders Google's "Sign in with Google" button.
// Needs VITE_GOOGLE_CLIENT_ID set in the environment (or .env).
// The onSuccess callback receives the credential (ID token string).
export default function GoogleSignIn({ onSuccess, onError }) {
  const btnRef = useRef(null)
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

  useEffect(() => {
    if (!clientId || !window.google?.accounts?.id) return

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response.credential) {
          onSuccess(response.credential)
        } else {
          onError?.('Google sign-in was cancelled.')
        }
      },
    })

    window.google.accounts.id.renderButton(btnRef.current, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      width: btnRef.current?.offsetWidth ?? 320,
      text: 'signin_with',
    })
  }, [clientId, onSuccess, onError])

  if (!clientId) return null

  return <div ref={btnRef} className="w-full" />
}
