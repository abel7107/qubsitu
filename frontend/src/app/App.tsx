import { RouterProvider } from 'react-router-dom'
import { router } from './router'
import { AuthProvider } from '../contexts/authContext'
import { PartyProvider } from '../features/parties/context/PartyContext'

function App() {
  return (
    <AuthProvider>
      <PartyProvider>
        <RouterProvider router={router} />
      </PartyProvider>
    </AuthProvider>
  )
}

export default App
