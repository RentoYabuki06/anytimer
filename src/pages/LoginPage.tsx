import { useState } from 'react'
import { Button } from '../components/ui'
import { supabase } from '../lib/supabase'

export function LoginPage() {
  const [error, setError] = useState<string | null>(null)

  const signIn = async () => {
    setError(null)
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setError(`ログインを始められませんでした: ${error.message}`)
  }

  return (
    <div className="mx-auto flex h-full max-w-md flex-col justify-center gap-6 px-6">
      <div>
        <h1 className="text-3xl font-bold">anytimer</h1>
        <p className="pt-2 text-muted">すぐ記録できて、伸びが見えて、友人と競える筋トレ記録。</p>
      </div>
      <Button variant="primary" className="w-full text-lg" onClick={signIn}>
        Google でログイン
      </Button>
      {error && <p className="text-danger">{error}</p>}
    </div>
  )
}
