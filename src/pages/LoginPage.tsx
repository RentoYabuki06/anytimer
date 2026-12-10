import { useState } from 'react'
import { CompactLanguagePicker } from '../components/LanguagePicker'
import { Button } from '../components/ui'
import { useT } from '../i18n'
import { supabase } from '../lib/supabase'

export function LoginPage() {
  const t = useT()
  const [error, setError] = useState<string | null>(null)

  const signIn = async () => {
    setError(null)
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setError(t('login.error', { message: error.message }))
  }

  return (
    <div className="mx-auto flex h-full max-w-md flex-col justify-center gap-6 px-6">
      <div>
        <h1 className="text-3xl font-bold">anytimer</h1>
        <p className="pt-2 text-muted">{t('login.tagline')}</p>
      </div>
      <Button variant="primary" className="w-full text-lg" onClick={signIn}>
        {t('login.google')}
      </Button>
      {error && <p className="text-danger">{error}</p>}
      <CompactLanguagePicker />
    </div>
  )
}
