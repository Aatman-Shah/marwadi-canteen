import { createContext, useContext, useMemo, useState } from 'react'
import { clearCustomer, readCustomer, saveCustomer, signInCustomer } from '../lib/customer.js'
import { ownerApi } from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(readCustomer)
  const [owner, setOwner] = useState(ownerApi.readOwner)

  const value = useMemo(() => ({
    customer,
    owner,

    async customerSignIn(name, phone) {
      const next = await signInCustomer(name, phone)
      setCustomer(next)
      return next
    },

    customerSignOut() {
      clearCustomer()
      setCustomer(null)
    },

    async ownerSignIn(username, password) {
      const next = await ownerApi.login(username, password)
      setOwner(next)
      return next
    },

    ownerSignOut() {
      ownerApi.logout()
      setOwner(null)
    },
  }), [customer, owner])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
