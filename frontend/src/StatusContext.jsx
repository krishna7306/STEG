import { createContext, useContext, useEffect, useState } from 'react'
import { getStatus } from './api'

const StatusContext = createContext(null)

/** Checks every 10 seconds whether the server is running. */
export function StatusProvider({ children }) {
  const [status, setStatus] = useState({ loading: true, online: false, device: '' })

  useEffect(() => {
    let active = true
    const check = () =>
      getStatus().then(
        ({ device }) => active && setStatus({ loading: false, online: true, device }),
        () => active && setStatus({ loading: false, online: false, device: '' }),
      )
    check()
    const id = setInterval(check, 10_000)
    return () => { active = false; clearInterval(id) }
  }, [])

  return <StatusContext.Provider value={status}>{children}</StatusContext.Provider>
}

export const useStatus = () => useContext(StatusContext)
