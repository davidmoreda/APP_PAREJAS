import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { BottomNavigation } from '@/components/navigation'
import { AuthProvider } from '@/components/auth-provider'

export const dynamic = 'force-dynamic'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <AuthProvider>
      <div className="min-h-screen pb-20 safe-top">
        <main className="max-w-lg mx-auto">
          {children}
        </main>
        <BottomNavigation />
      </div>
    </AuthProvider>
  )
}
