import React from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import Login from './Component/Auth/Login'
import Register from './Component/Auth/Register'
import "./App.css"
import IsGuest from './Component/Utils/IsGuest'
import Chat from './Component/Pages/Chat'
import IsAuth from './Component/Utils/IsAuth'
import ForgotPassword from './Component/Auth/Forgot'
import ResetPassword from './Component/Auth/ResetPassword'
import Profile from './Component/Pages/Profile'


const router = createBrowserRouter([
  { path: "/login", element: (<IsGuest><Login /></IsGuest>) },
  { path: "/register", element: (<IsGuest><Register /></IsGuest>) },
  { path: "/forgot-password", element: <ForgotPassword /> },
  { path: "/reset-password", element: <ResetPassword /> },
  { path: "/", element: (<IsAuth><Chat /></IsAuth>) },
  { path: "/profile", element: (<IsAuth><Profile /></IsAuth>) },





])


const App = () => {
  return (
    <RouterProvider router={router} />
  )
}

export default App